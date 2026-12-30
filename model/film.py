"""Render true animated camera moves using Cycles. Preview and final use the same splines."""
from render import *
import flights
from flights import FPS
def pose(cam,shot,seconds):
 a,b,lens,roll=shot.at(seconds)
 cam.data.lens=lens
 cam.location=MIRROR@V(a)
 q=(MIRROR@V(b)-cam.location).to_track_quat('-Z','Y') @ Quaternion(Z,radians(roll))
 if cam.rotation_quaternion.dot(q)<0:q.negate()
 cam.rotation_quaternion=q
def program(cam,shot):
 cam.animation_data_clear();cam.data.animation_data_clear()
 cam.data.clip_start=shot.near
 if shot.backdrop is not None:
  pose(cam,shot,shot.duration*.5)
  for name in ['planet','air']:
   obj=next((o for o in bpy.data.objects if o.type=='MESH' and o.data.materials[0].name==name),None)
   if obj:
    obj.visible_shadow=False;obj.visible_diffuse=False;obj.visible_glossy=False;obj.visible_transmission=False
    obj.location=cam.location+cam.rotation_quaternion@V(shot.backdrop)
 for f in range(0,shot.frames+2):
  pose(cam,shot,(f-.5)/FPS)
  cam.keyframe_insert(data_path='location',frame=f)
  cam.keyframe_insert(data_path='rotation_quaternion',frame=f)
  cam.data.keyframe_insert(data_path='lens',frame=f)
 for block in [cam,cam.data]:
  action=block.animation_data.action
  for layer in action.layers:
   for strip in layer.strips:
    for bag in strip.channelbags:
     for curve in bag.fcurves:
      for k in curve.keyframe_points:k.interpolation='LINEAR'
 scene.frame_start=1;scene.frame_end=shot.frames
 if shot.name=='loading':
  import ramp_motion
  for f in range(0,shot.frames+2):
   ramp_motion.pose(drop.ease(16,179,f),f)
   cargo_hatches.pose(drop.ease(35,154,f),f)
 if shot.stage=='inside':
  for item in bpy.data.objects:
   if item.get('door') is not None:item.animation_data_clear()
  gates.pose()
  if shot.name=='passgate':
   for f in (0,12,46,shot.frames+1):
    gates.pose(closed={'fwdP'} if f<=12 else (),frame=f)
  for key,kind,d in folding.hinges():
   item=bpy.data.objects.get(key.rsplit(' / ',1)[-1])
   if item:item.animation_data_clear()
  folding.pose()
  if shot in flights.fittings:
   for f in range(0,shot.frames+2):
    folding.pose(drop.ease(18,94,f) if shot.name=='guestroom' else 0,
                 drop.ease(9,45,f) if shot.name!='guestroom' else 0,f)
 if shot.name=='surface':
  for f in range(0,shot.frames+2):
   drop.pose(max(0.,min(1.,(f-11)/187)),f)
 if shot.stage=='orbit':
  # Advect the fine jet detail as the camera moves through the exhaust wash.
  for j,material_name in enumerate(['plume','plume2']):
   tree=bpy.data.materials[material_name].node_tree
   tree.animation_data_clear()
   time=tree.nodes['Plasma turbulence'].inputs['W']
   for fr,val in [(0,j+.31),(shot.frames+1,j+.31+.053*(shot.frames+1))]:
    time.default_value=val;time.keyframe_insert('default_value',frame=fr)
   for layer in tree.animation_data.action.layers:
    for strip in layer.strips:
     for bag in strip.channelbags:
      for curve in bag.fcurves:
       for k in curve.keyframe_points:k.interpolation='LINEAR'
def main():
 p=argparse.ArgumentParser()
 p.add_argument('stage',choices=['orbit','inside','pad','hangar'])
 p.add_argument('shots',nargs='*')
 p.add_argument('--width',type=int,default=1920)
 p.add_argument('--samples',type=int,default=24)
 p.add_argument('--threads',type=int,default=14)
 p.add_argument('--metal',action='store_true');p.add_argument('--sky',default='dusk')
 p.add_argument('--lighting',choices=['survey','dawn','polar','transit'],default='survey')
 p.add_argument('--exposure',type=float,default=0)
 p.add_argument('--preview',type=int,default=0)
 p.add_argument('--start',type=int,default=1);p.add_argument('--end',type=int)
 p.add_argument('--out',default='reels')
 p.add_argument('--shutter',type=float,default=.378)
 p.add_argument('--gpu-denoise',action='store_true')
 p.add_argument('--no-glow',action='store_true')
 p.add_argument('--save',default='')
 args=p.parse_args()
 stage=args.stage
 shots=[shot for shot in (flights.exterior+flights.interior+flights.tests) if shot.stage==stage and (not args.shots or shot.name in args.shots)]
 if not shots:raise ValueError((stage,args.shots))
 settings(args)
 scene.render.fps=FPS;scene.render.use_overwrite=False
 scene.cycles.use_animated_seed=False
 scene.cycles.denoising_use_gpu=args.gpu_denoise
 if args.no_glow:scene.render.use_compositing=False
 scene.render.image_settings.compression=7
 if not args.preview and args.shutter>0:
  scene.render.use_motion_blur=True;scene.render.motion_blur_shutter=args.shutter
  scene.render.motion_blur_position='CENTER'
 if stage=='hangar':args.stage='pad'
 build('orbit' if stage=='orbit' else 'bridge',args)
 if stage in ('inside','hangar'):
  import feeds
  feeds.sequence()
 cam=camera('Tracking',shots[0].at(0));cam.rotation_mode='QUATERNION';scene.camera=cam
 for shot in shots:
  folder=ROOT/'renders'/args.out/shot.name;folder.mkdir(parents=True,exist_ok=True)
  program(cam,shot)
  t=time.time()
  print('SHOT',shot.name,shot.duration,flush=True)
  if args.save:
   scene.frame_set(1)
   bpy.ops.file.pack_all()
   bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/args.save),compress=True,relative_remap=True)
  if args.preview:
   for k in range(args.preview):
    f=round(1+k*(shot.frames-1)/max(1,args.preview-1))
    scene.frame_set(f)
    scene.render.filepath=str(folder/f'{f:04}.png')
    bpy.ops.render.render(write_still=True)
  else:
   lo=max(args.start,1);hi=min(args.end or shot.frames,shot.frames)
   scene.render.filepath=str(folder/'####.png')
   missing=[f for f in range(lo,hi+1) if not (folder/f'{f:04}.png').exists()]
   if missing:
    scene.frame_start=missing[0];scene.frame_end=missing[-1];scene.frame_set(missing[0])
    bpy.ops.render.render(animation=True)
  print('SHOT DONE',shot.name,round(time.time()-t,1),flush=True)
if __name__=='__main__':
 main()
 if sys.platform=='darwin':
  sys.stdout.flush();sys.stderr.flush();os._exit(0)
