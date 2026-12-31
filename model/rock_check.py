"""Check the 46 sole cassettes on the actual quantised test strip after bevels."""
import functools
import math
from collections import defaultdict
import numpy as np
from kit import bpy, data, lights, scene, bake, loft_section, SHIP
from mathutils.bvhtree import BVHTree
from undercarriage import legs
import rockbed as r
import landing_pads as pads

def verify():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    data.clear();lights.clear()
    with loft_section():legs(False)
    @functools.lru_cache(None)
    def material(key):return bpy.data.materials.new(key)
    bake(material)
    dep=bpy.context.evaluated_depsgraph_get()
    bodies=defaultdict(list)
    for obj in scene.objects:
        if obj.type!='MESH':continue
        label=obj.users_collection[0].name
        if ' / Tread ' not in label:continue
        mesh=obj.evaluated_get(dep).data
        xyz=np.empty(3*len(mesh.vertices),dtype='f')
        mesh.vertices.foreach_get('co',xyz)
        faces=[list(f.vertices) for f in mesh.polygons]
        bodies[label].append((xyz.reshape(-1,3),faces))
    assert len(bodies)==46
    for i,where in enumerate(r.CENTRES):
        previous=[];clashes=[];free=[];clear=[];heights=[];angles=[]
        for label,pieces in bodies.items():
            idx,at,spring,(rise,a,b)=r.settle()[label]
            if idx!=i:continue
            m=np.array(r.transform(label))
            loc=[];polygons=[]
            for xyz,faces in pieces:
                v=(xyz@m[:3,:3].T+m[:3,3])*[1,-1,1]-[*where,r.DATUM]
                polygons.extend(tuple(j+len(loc) for j in f) for f in faces)
                loc.extend(v.tolist())
            def pose(d):
                return BVHTree.FromPolygons((np.array(loc)+[0,0,d]).tolist(),polygons)
            tree=pose(0.)
            assert not r.tree(idx).overlap(tree),('rock penetration',label)
            if not r.tree(idx).overlap(pose(-.001)):free.append(label)
            for other,peer in previous:
                if peer.overlap(tree):clashes.append((label,other))
            previous.append((label,tree))
            assert not spring
            heights.append(rise);angles.append(math.degrees(math.atan(math.hypot(a,b))))
            # Upper stop and the back of the rigid tray.
            assert max(p[2] for p in loc)<pads.BEAM
            clear.append(pads.BEAM-max(p[2] for p in loc))
        print('Nose Port Starboard'.split()[i],len(previous),'supported pads. Rise mm',round(min(heights)*1000,1),
              round(max(heights)*1000,1),'tilt',round(max(angles),2),'headroom mm',round(min(clear)*1000,1),
              'gaps',free,'overlaps',clashes,flush=True)
        assert not clashes and not free
if __name__=='__main__':verify()
