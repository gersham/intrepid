"""One schedule for moving fittings in Cycles, the native file and Three.js.

Construction uses the ship axes (X starboard, Y aft, Z up). Convert to viewer
axes here, once. Parts have one pivot plus a sequence of eased strokes.
"""
import math
import kit as k
from mathutils import Vector, Quaternion, Matrix

MOTION={}
ROOTS={}

def web(q):
    return [round(float(q[i]),8) for i in (0,2,1)]

def slide(start,end,translation):
    return dict(start=start,end=end,by=web(translation))

def turn(start,end,axis,degrees):
    return dict(start=start,end=end,axis=web(Vector(axis).normalized()),angle=-math.radians(degrees))

def moving(label,key,*steps,pivot=(0,0,0),host=None):
    k.part(label)
    rule=dict(gate=key,pivot=web(pivot),steps=steps)
    if host:rule['host']=host
    if label in MOTION:assert MOTION[label]==rule,label
    MOTION[label]=rule

def eased(v):
    t=max(0.,min(1.,v))
    return t*t*(3-2*t)

def transform(spec,t):
    # Right-handed viewer space. The translations are expressed in the
    # fixed frame, even when a pivot also rotates during its stroke.
    d=Vector((0.,0.,0.))
    r=Quaternion()
    for step in spec['steps']:
        p=eased((t-step['start'])/(step['end']-step['start']))
        if 'axis' in step:r=Quaternion(step['axis'],p*step['angle'])@r
        else:d+=Vector(step['by'])*p
    return d,r

def attach():
    ROOTS.clear()
    for label,spec in MOTION.items():
        if label not in k.groups:continue
        collection=k.groups[label]
        items=list(collection.objects)
        root=k.bpy.data.objects.new('Rig • '+label.rsplit(' / ',1)[-1],None)
        ROOTS[label]=root
        collection.objects.link(root)
        root.empty_display_size=.068
        root.empty_display_type='PLAIN_AXES'
        root.rotation_mode='QUATERNION'
        root['mechanism']=spec['gate']
        x,z,y=spec['pivot']
        root.location=(x,-y,z)
        for obj in items:
            obj.parent=root
            obj.matrix_parent_inverse=Matrix.Translation(-root.location)

def pose(values,frame=None):
    for label,obj in ROOTS.items():
        spec=MOTION[label]
        if frame is not None and spec['gate'] not in values and spec.get('host') not in values:continue
        d,q=transform(spec,values.get(spec['gate'],0.))
        p=Vector(spec['pivot'])+d
        if spec.get('host')=='separate':
            p.y-=k.SHIP['escapePod']['release']*eased(values.get('separate',0.))
        obj.location=(p.x,-p.z,p.y)
        obj.rotation_quaternion=(q.w,q.x,-q.z,q.y)
        if frame is not None:
            obj.keyframe_insert('location',frame=frame)
            obj.keyframe_insert('rotation_quaternion',frame=frame)

def sequence(first,keys,duration=69,hold=28):
    for f in range(0,duration+1,3):
        v={key:f/duration for key in keys}
        pose(v,first+f)
        pose(v,first+2*duration+hold-f)
    return first+2*duration+hold
