"""Compare the saved freight drill with the live viewer at every native frame."""
import argparse
import json
import math
from pathlib import Path
import subprocess
import sys

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'model'))
from ramp_motion import DOWN, RAMP, STOW, label

# Start from the web export. Do not re-use the Blender keyframe compressor.
# These are the viewer's native coordinates, including boxes absent at pickup.
SAMPLE = """
import {handlingTime, manifest, transform} from './viewer/control/freight.js'
import meta from './viewer/payload/manifest.json' with {type:'json'}
const end=handlingTime*Number(process.argv[1])
const data=new Float64Array((end+1)*meta.loadRig.length*6).fill(NaN)
for(let frame=0;frame<=end;frame++){
  const state=manifest('empty',frame/end)
  for(const [index,rig] of meta.loadRig.entries()){
    const p=transform(rig,state)
    if(p)data.set([p.x,p.y,p.z,p.angle??0,p.scale??1,p.turn??0],
                  6*(frame*meta.loadRig.length+index))
  }
}
process.stdout.write(Buffer.from(data.buffer))
"""


def curve(obj, frames, path, axis):
    """Read the packed curves without re-evaluating the whole ship for each sample."""
    ad = obj.animation_data
    if ad and ad.action:
        for layer in ad.action.layers:
            for strip in layer.strips:
                bag = strip.channelbag(ad.action_slot)
                fc = bag and bag.fcurves.find(path, index=axis)
                if fc:
                    return np.fromiter((fc.evaluate(f) for f in frames), dtype=float)
    value = getattr(obj, path)
    return np.full(len(frames), value[axis] if hasattr(value, '__len__') else value, dtype=float)


def check(file):
    bpy.ops.wm.open_mainfile(filepath=str(file))
    scene = bpy.context.scene
    frames = range(scene['Freight start'], scene['Freight secured'] + 1)
    rig = json.loads((ROOT / 'viewer/payload/manifest.json').read_bytes())['loadRig']
    raw = subprocess.check_output(['node', '--input-type=module', '-e', SAMPLE,
                                   str(scene.render.fps)], cwd=ROOT)
    expected = np.frombuffer(raw, dtype=np.float64).reshape(len(frames), len(rig), 6)
    pins = 0
    worst = 0

    def match(obj, path, axis, target, visible=True):
        actual = curve(obj, frames, path, axis)
        error = np.where(visible, np.abs(actual - target), 0)
        index = int(np.argmax(error))
        assert error[index] <= 1.e-5, (obj.name, path, axis, frames[index], actual[index],
                                       np.broadcast_to(target, actual.shape)[index])
        return float(error[index])

    # Never permit a key in the middle of a lift to move the pressure boundary.
    match(scene.objects[label(RAMP)], 'rotation_euler', 0, DOWN - STOW)
    doors = [obj for obj in scene.objects if obj.name.startswith('Freight hatch • ')]
    assert len(doors) == 2
    for door in doors:
        angle = curve(door, frames, 'rotation_euler', 2)
        assert np.allclose(np.abs(angle), math.radians(100), rtol=0, atol=1.e-5)

    for index, item in enumerate(rig):
        role = item['role']
        key = f"Load / {item.get('slot', item['bay'])} / {role}"
        obj = scene.objects[key]
        x, y, z, tilt, scale, turn = expected[:, index].T
        visible = np.isfinite(x)
        # The packaged scene uses Z up and negative Y aft. Visibility is
        # keyed on the meshes, whereas the empty carries their shared pose.
        for mesh in bpy.data.collections[key].all_objects:
            if mesh.type == 'MESH':
                for flag in ('hide_render', 'hide_viewport'):
                    match(mesh, flag, 0, ~visible)
        for axis, position in enumerate((x, -z, y)):
            worst = max(worst, match(obj, 'location', axis, position, visible))
        if role in ('stay', 'jack'):
            match(obj, 'rotation_euler', 0, tilt, visible)
        if role == 'ropes':
            match(obj, 'scale', 2, scale, visible)
        if role in ('seat', 'upper', 'spreader'):
            for corner in ('LF', 'LA', 'RF', 'RA'):
                cam = scene.objects[key + ' / Cam ' + corner]
                angle = turn - (math.pi / 2 if item.get('locked') else 0)
                match(cam, 'rotation_euler', 2, angle, visible)
                pins += 1
    print(f'{len(frames)} frames, {len(rig)} moving groups, {pins} locks. '
          f'Largest position difference on any axis {worst*1000:.4f} mm. Ramp sealed.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--scene', type=Path, default=ROOT / 'Intrepid-landed.blend')
    check(parser.parse_args().scene)
