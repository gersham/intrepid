"""Key the landed master from the same 12 paired lifts as the viewer."""
import json
import math
import subprocess
import bpy
import cargo_hatches, drop, freight, ramp_motion
from kit import ROOT, V, groups, tr


def pivot(collection, position, parent=None):
    items=list(collection.objects)
    obj=bpy.data.objects.new(collection.name,None)
    collection.objects.link(obj)
    obj.empty_display_size=.08 if parent else .19
    obj.parent=parent
    obj.location=position
    origin=position if not parent else position+parent.location
    for mesh in items:
        mesh.parent=obj
        mesh.matrix_parent_inverse=tr(-origin)
    return obj


def visibility(collection, visible, frame):
    for obj in list(collection.all_objects):
        if obj.type=='EMPTY':continue
        obj.hide_viewport=obj.hide_render=not visible
        obj.keyframe_insert('hide_viewport',frame=frame)
        obj.keyframe_insert('hide_render',frame=frame)


def animate(key,rule,track,trim,begin):
    group=groups[key]
    x,h,z=rule['pivot']
    role=rule['role']
    root=pivot(group,V((x,-z,h)))
    cams=[]
    if role in ('seat','upper','spreader'):
        for u,v in freight.CORNERS:
            child=groups[freight.cam_name(key,u,v)]
            cams.append(pivot(child,V((u,-v,0)),root))
    # A cut changes from the survey complement to a clear freight deck. Keep
    # the initial transform right through the last frame of the first fit.
    first=track['initial']
    keys=[(1,first),(trim-1,first),(trim,track['keys'][0][1])]
    keys.extend((begin+offset,value) for offset,value in track['keys'])
    visible=None
    for f,value in keys:
        if visible!=(value is not None):
            visible=value is not None
            visibility(group,visible,f)
        if not visible:continue
        root.location=value[:3]
        root.keyframe_insert('location',frame=f)
        if role in ('stay','jack'):
            root.rotation_euler.x=value[3]
            root.keyframe_insert('rotation_euler',index=0,frame=f)
        if role=='ropes':
            root.scale.z=value[4]
            root.keyframe_insert('scale',index=2,frame=f)
        for cam in cams:
            cam.rotation_euler.z=value[5]-(math.pi/2 if rule.get('locked') else 0)
            cam.keyframe_insert('rotation_euler',index=2,frame=f)


def install(scene):
    result=subprocess.run(['node','model/loading_drill.mjs'],cwd=ROOT,
        input=json.dumps(dict(fps=scene.render.fps,rig=freight.RIG)),
        text=True,stdout=subprocess.PIPE,check=True)
    clip=json.loads(result.stdout)
    base=scene.frame_end
    trim=base+151
    begin=trim+72
    stop=begin+clip['frames']
    for i in range(0,151,2):
        ramp_motion.pose(1-drop.ease(0,150,i),base+i)
    for f,v in ((trim,0),(begin,1),(stop,1),(stop+72,0)):
        cargo_hatches.pose(v,f)
    visibility(groups[freight.APC],True,1)
    visibility(groups[freight.APC],False,trim)
    for key,rule in freight.RIG.items():
        animate(key,rule,clip['tracks'][key],trim,begin)
    cross=begin+round(.05*clip['frames'])
    scene.frame_end=stop+72
    scene['Freight start']=begin
    scene['Freight crossover']=cross
    scene['Freight secured']=stop
    scene['Loading drill']=f'{begin}–{stop} / two door hoists / ramp secured / 24 TEU'
    for name,f in [('End survey fit',base),('Clear deck',trim),('Twin pickup',begin),
                   ('Cross to centre',cross),('24 TEU seated',stop),('Hatches secured',stop+72)]:
        scene.timeline_markers.new(name,frame=f)
    print('Freight drill:',scene['Loading drill'],flush=True)
