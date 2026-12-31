"""Prepare Intrepid's two pressure-suit meshes from the CC0 Grab3D rig.

Pass the rigged GLB linked in CREDITS.md. This is a one-time conversion.
Regular builds use the included meshes and maps and need no network access.
"""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import struct
import subprocess

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SOURCE = '9a6eade71e81c8f6b742a37e847f031d72e55ccc56bf7ed3269ad161f311326b'
OUT = ROOT / 'model/assets/crew'
WORK = ROOT / 'renders/work/suits'


def unpack(path):
    """Read the one skinned primitive in gltfpack's uncompressed output."""
    with path.open('rb') as stream:
        assert stream.read(4) == b'glTF'
        stream.seek(12)
        size, kind = struct.unpack('<I4s', stream.read(8))
        assert kind == b'JSON'
        doc = json.loads(stream.read(size))
        size, kind = struct.unpack('<I4s', stream.read(8))
        assert kind == b'BIN\0'
        blob = stream.read(size)

    def buffer(n):
        v = doc['bufferViews'][n]
        o = v.get('byteOffset', 0)
        return blob[o:o + v['byteLength']]

    def read(n):
        a = doc['accessors'][n]
        v = doc['bufferViews'][a['bufferView']]
        t = np.dtype({5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']])
        dim = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)[a['type']]
        return np.ndarray((a['count'], dim), t, buffer(a['bufferView']),
                          a.get('byteOffset', 0), (v.get('byteStride', dim*t.itemsize), t.itemsize))

    skin, = doc['skins']
    mesh, = doc['meshes']
    prim, = mesh['primitives']
    names = [doc['nodes'][n]['name'] for n in skin['joints']]
    # Only the joint centres are needed for the four shipboard poses.
    # Convert Y-up to the shipyard's Z-up system once, reversing winding.
    inv = read(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
    pivots = np.linalg.inv(inv)[:, :3, 3]
    attrs = {key: read(k) for key, k in prim['attributes'].items()}
    assert attrs['WEIGHTS_0'].dtype == np.dtype('u1')
    uv = attrs['TEXCOORD_0'].copy()
    uv[:, 1] = 1 - uv[:, 1]
    geometry = dict(position=attrs['POSITION'][:, [0, 2, 1]],
                    faces=read(prim['indices']).reshape(-1, 3)[:, ::-1],
                    uv=uv, names=names, pivots=pivots[:, [0, 2, 1]],
                    joints=attrs['JOINTS_0'], weights=attrs['WEIGHTS_0'])
    maps = {i['name']: buffer(i['bufferView']) for i in doc['images']}
    return geometry, {name + '.jpg': maps[key] for name, key in
                      [('base', 'rig_basecolor'), ('normal', 'rig_normal'),
                       ('metalrough', 'rig_metallic-rig_roughness')]}


def save(results):
    OUT.mkdir(exist_ok=True)
    textures = {}
    for name, path in results.items():
        mesh, maps = unpack(path)
        if textures:
            assert maps == textures
        textures = maps
        stream = io.BytesIO()
        np.savez_compressed(stream, **mesh)
        write(name+'.npz', stream.getvalue())
        print(name, len(mesh['faces']), 'triangles')
    for name, contents in textures.items():
        write(name, contents)


def write(name, contents):
    path = OUT / name
    if not path.exists() or path.read_bytes() != contents:
        path.write_bytes(contents)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('glb', type=Path)
    args = parser.parse_args()
    if hashlib.sha256(args.glb.read_bytes()).hexdigest() != SOURCE:
        parser.error('Expected the rigged lunar geologist GLB listed in CREDITS.md')
    modules = Path(os.environ.get('NODE_PATH', str(ROOT / 'viewer/node_modules')).split(os.pathsep)[0])
    WORK.mkdir(exist_ok=True, parents=True)
    results = {}
    for name, ratio in [('live', '.13'), ('print', '.24')]:
        target = WORK / (name + '.glb')
        subprocess.run([modules / '.bin/gltfpack', '-i', args.glb, '-o', target,
                        '-si', ratio, '-noq', '-kn', '-ke', '-km'], check=True)
        results[name] = target
    save(results)


if __name__ == '__main__':
    main()
