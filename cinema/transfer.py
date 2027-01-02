"""Print the working freight transfer in the packed landed master, without resaving it."""
from pathlib import Path
import argparse
import bpy
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[1]
# Camera, focus, lens in mm and offset from the first inboard transfer.
SHOTS={
 'rigwide':((.31,61.23,-.48),(.05,70.28,1.04),15.6,0),
 'rigdoor':((-12.581,91.24,2.164),(-6.44,81.86,1.51),25.3,1106),
 'rigside':((-3.39,63.63,-.49),(3.61,70.75,1.36),20.9,-2),
 'rigrail':((1.23,68.06,2.78),(-4.48,71.25,3.164),22.5,-5),
}

def v(x,station,z):
    return Vector((x,-station,z))

def softbox(s,p,at,size,power,tint):
    light=bpy.data.lights.new('Freight work light','AREA')
    light.shape='RECTANGLE'
    light.size,light.size_y=size
    light.color=tint
    light.energy=power
    lamp=bpy.data.objects.new(light.name,light)
    s.collection.objects.link(lamp)
    lamp.location=v(*p)
    lamp.rotation_euler=(v(*at)-lamp.location).to_track_quat('-Z','Y').to_euler()
    return lamp


def photograph(args):
    out=ROOT/'renders'/args.out
    out.mkdir(exist_ok=True,parents=True)
    bpy.ops.wm.open_mainfile(filepath=str(args.scene))
    s=bpy.context.scene
    if 'Freight crossover' not in s:
        raise ValueError('Generate the landed master with studio.py native landed first')
    keys=[]
    for x in (-1,1):
        keys.append(softbox(s,(3.46*x,65.42,2.96),(4*x,68.32,1.26),(2.14,.57),185 if x>0 else 250,(1,.79,.52)))
        softbox(s,(5.33*x,70.91,-1.55),(4.22*x,70.08,1.91),(.45,3.86),148,(.53,.72,1))
        softbox(s,(2.96*x,65.93,.1),(2.4*x,71.19,3.64),(3.9,1.6),261,(.61,.81,1))
        softbox(s,(7.21*x,75.15,2.42),(6.35*x,71,1.84),(1.35,1.31),201,(.62,.77,1))
    softbox(s,(0,71.36,3.9),(0,70.38,-2.41),(4,.61),167,(1,.89,.69))
    softbox(s,(.0,61.22,.32),(.0,68.77,-.15),(4.35,1.24),175,(.58,.73,1))
    s.render.resolution_percentage=100
    s.render.resolution_x=args.width
    s.render.resolution_y=round(args.width*9/16)
    s.render.threads_mode='FIXED'
    s.render.threads=args.threads
    s.cycles.samples=args.samples
    s.render.use_persistent_data=True
    if args.metal:
        devices=bpy.context.preferences.addons['cycles'].preferences
        devices.compute_device_type='METAL'
        devices.refresh_devices()
        for d in devices.devices:
            d.use=d.type=='METAL'
        if not any(d.use for d in devices.devices):
            raise RuntimeError('No Metal device available')
        s.cycles.device='GPU'
        s.cycles.denoising_use_gpu=True
    s.camera=s.objects['crossrail']
    s.view_settings.exposure=.30
    for name in args.shots or SHOTS:
        # Flag the two near work lamps for the frontal photograph. Their
        # reflections otherwise wipe out the lane code on the port container.
        for lamp in keys:
            lamp.visible_glossy=name!='rigwide'
        p,aim,lens,offset=SHOTS[name]
        s.frame_set(s['Freight crossover']+offset)
        s.camera.location=v(*p)
        s.camera.rotation_euler=(v(*aim)-s.camera.location).to_track_quat('-Z','Y').to_euler()
        s.camera.data.lens=lens
        s.render.filepath=str(out/(name+'.png'))
        bpy.ops.render.render(write_still=True)
        print('RENDER',name,s.frame_current,flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--scene',type=Path,default=ROOT/'Intrepid-landed.blend')
    parser.add_argument('--out',default='work/motorpool')
    parser.add_argument('--width',type=int,default=2880)
    parser.add_argument('--samples',type=int,default=22)
    parser.add_argument('--threads',type=int,default=6)
    parser.add_argument('--metal',action='store_true')
    parser.add_argument('shots',nargs='*',help='One or more of '+', '.join(SHOTS))
    args=parser.parse_args()
    for shot in args.shots:
        if shot not in SHOTS:
            parser.error('Unknown transfer view '+shot)
    photograph(args)
