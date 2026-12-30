"""Motion for the lounge wall. Onboard starboard camera, full 3D scene, 8:3 sensor.
The hull stays fixed to the camera. The planet drifts across its field of view.
"""
from render import *
def run():
 p=argparse.ArgumentParser()
 p.add_argument('--metal',action='store_true')
 p.add_argument('--width',type=int,default=1280)
 p.add_argument('--samples',type=int,default=16)
 p.add_argument('--threads',type=int,default=12)
 p.add_argument('--out',default='horizon')
 p.add_argument('--frames',type=int,default=480)
 p.add_argument('--step',type=int,default=1)
 p.add_argument('--angle',default='vista')
 args=p.parse_args();args.stage='orbit';args.lighting='transit';args.exposure=-.21
 forward=args.angle=='ahead'
 settings(args);build('feed' if forward else 'orbit',args)
 scene.render.fps=24;scene.render.resolution_y=round(args.width*(.25 if forward else .375))
 shot=cams[args.angle];cam=camera(args.angle,shot);scene.camera=cam
 # This view deliberately includes a corner of the wing, for parallax.
 cam.rotation_euler=(cam.rotation_euler.to_quaternion()@Quaternion(X,radians(-2.37))).to_euler()
 for o in bpy.data.objects:
  if o.type=='MESH' and o.data.materials[0].name in ('planet','air'):
   o.visible_shadow=o.visible_diffuse=o.visible_glossy=o.visible_transmission=False
   o['orb']=True
 scene.render.image_settings.compression=12
 out=ROOT/'renders'/args.out
 for i in range(0,args.frames,args.step):
  path=out/f'{i+1:04}.png'
  if path.is_file():continue
  theta=tau*i/args.frames
  for o in bpy.data.objects:
   if not o.get('orb',False):continue
   location=V((934+223*sin(theta),-2770+141*cos(theta),-2490+73*sin(theta)))
   if forward:location=V((-1411+197*sin(theta),-2786+113*cos(theta),-2369-61*sin(theta)))
   o.location=cam.location+cam.rotation_euler.to_quaternion()@location
   o.rotation_euler=(.139+.049*cos(theta),-.384+.086*sin(theta),-.472+.134*cos(theta)+.021*sin(theta))
   if forward:o.rotation_euler=(.56+.118*sin(theta),-.04+.041*cos(theta),1.823+.113*cos(theta))
  scene.render.filepath=str(path)
  bpy.ops.render.render(write_still=True)
if __name__=='__main__':
 run()
 if sys.platform=='darwin':
  sys.stdout.flush();sys.stderr.flush();os._exit(0)
