"""Check the delivered scene in a new process, then render from packed data."""
from pathlib import Path
import math,sys
import bpy
base=Path(__file__).resolve().parents[1]
filename=base/sys.argv[1]
bpy.ops.wm.open_mainfile(filepath=str(filename))
s=bpy.context.scene
assert s.camera and s.camera.name in ('orbit','parked')
assert s.render.resolution_x==2880 and s.render.resolution_y==1620
assert s.unit_settings.system=='METRIC' and s.render.fps==24
used=[i for i in bpy.data.images if i.users and i.source=='FILE']
assert len(used)>=20 and all(i.packed_file and i.packed_file.size>0 for i in used)
assert 'hull.shell' in bpy.data.materials and all('lcd.'+s in bpy.data.materials for s in ('panorama','horizon'))
print(filename.name, 'packed files',len(used),'cameras',len(bpy.data.cameras),'geometry batches',len(bpy.data.meshes))
doors=[o for o in s.objects if o.name.startswith('Launch door ')]
assert len(doors)==4
assert len([c for c in bpy.data.collections if c.name.startswith('Machinery / Magazine / Round ')])==s['Magazine']
assert s.camera.name==('orbit' if 'flight' in filename.name else 'parked')
for f in [1,72,144,1]:
 s.frame_set(f)
 for d in doors:
  assert len(d.children)>5 and d.animation_data
  assert abs(math.degrees(d.rotation_euler.y)-(102*d['side'] if f==72 else 0))<.0001
print('Hinges at rest, open and closed correctly.')
assert s['Crew complement']==3 and s['Guest berths']==2
cabins=[o for o in s.objects if o.get('fitting')]
assert sorted(o['fitting'] for o in cabins)==['bridgeSeats']*4+['bunks']*2+['shopSeats']*2
assert all(o.children and o.animation_data for o in cabins)
hatches=[o for o in s.objects if o.name.startswith('Freight hatch • ')]
assert len(hatches)==2 and all(o.children for o in hatches)
landed=s['Configuration'] in ('pad','master')
start=1008 if landed else 144
assert s.frame_end==start+240+(0 if landed else 132)
shutters=[o for o in s.objects if o.get('scoopTravel') is not None]
assert len(shutters)==12 and all(o.children for o in shutters)
for f in [1,start+240,start+280,start+332,s.frame_end,1]:
 s.frame_set(min(f,s.frame_end))
 opened=not landed and start+280<=f<=start+332
 assert all(abs(o.location.z-o['scoopTravel']*opened)<1e-5 and
            abs(o.location.y+o['scoopRecess']*opened)<1e-5 and
            abs(o.location.x-o['scoopInboard']*opened)<1e-5 for o in shutters)
if not landed:
 for f in (start+250,start+362):
  s.frame_set(f)
  assert all(o.location.y<-.025 and abs(o.location.x)>.06 and abs(o.location.z)<1e-6 for o in shutters)
 s.frame_set(1)
print('Paired scoop shutters stay shut on the apron and in orbit, retract in atmosphere.')
covers=[o for o in s.objects if o.get('fuelCover')]
assert len(covers)==4 and all(o.children for o in covers)
assert [o['fuelCover'] for o in covers].count('fuelP')==2
for f in ([1,836,847,876,948,977,988,s.frame_end,1] if landed else [1,144,s.frame_end,1]):
 s.frame_set(f)
 for o in covers:
  dx,dy,dz=o['drop']
  x,y,z=o['slide']
  if f in (847,977):
   assert .034<o.location.length<.0351 and abs(o.location.y)<.0001
  elif f in (876,948):
   assert max(abs(a-b) for a,b in zip(o.location,(x+dx,-z-dz,y+dy)))<.00001
  else:assert o.location.length<.00001
print('Four flush fuel leaves checked at the stops and through plug release.')
import json
inventory=json.loads((base/'model/plan.json').read_text())['gates']
sliders=[o for o in s.objects if o.get('door')]
assert len(sliders)==2*sum(g['kind']!='lift' for g in inventory)
kinds={g['id']:g['kind'] for g in inventory}
closed={g['id'] for g in inventory if g['closed'] and g['kind']!='external'}
assert s['Internal pressure doors']==sum(kind=='pressure' for kind in kinds.values())
assert all(o.children and o.animation_data for o in sliders)
for t in (0,36,68,104,138,174,185,224,240):
 s.frame_set(start+t)
 for o in sliders:
  k=o['door']
  moved=(kinds[k]=='pressure' and 36<=t<=185) or (kinds[k]=='external' and 104<=t<=138) or k in closed
  assert (o.location.length>.35)==moved,(k,t,o.location[:])
print('Verified',len(sliders),'sliding leaves, sealed stairheads and both docking interlocks.')
assert all('lcd.'+panel in bpy.data.materials for panel in ('jump','plantP','plantS','torchP','torchS'))
leds=[m for m in bpy.data.materials if m.name.startswith('busLed')]
assert len(leds)==16
drivers=[m.node_tree.animation_data.drivers[0] for m in leds]
states=set()
for frame in range(1,50,4):
 s.frame_set(frame)
 states.add(tuple(round(m.node_tree.path_resolve(d.data_path),3) for m,d in zip(leds,drivers)))
s.frame_set(1)
assert all(d.is_valid for d in drivers) and len(states)>8
print('Verified 16 independent avionics lamp phases and five machinery displays.')
for camera in ('torchroom','torchservice','crown','bilge','crossover','baylock','rescuehatch','refuel','rescuelid','sternmark'):
 assert s.objects.get(camera) and s.objects[camera].type=='CAMERA',camera
for offset in (0,36,68,104,116,164,192,240):
 s.frame_set(start+offset)
 for o in cabins:
  berth=o['fitting']=='bunks'
  angle=90 if berth and offset in (164,192) else 87 if not berth and offset in (36,68) else 0
  assert abs(math.degrees(o.rotation_euler.to_quaternion().angle)-angle)<.0001, (o.name,offset)
print('Guest berths and six folding seats verified in the saved timeline.')
if landed:
 for f in (1,816,888,936,1008):
  s.frame_set(f)
  for d in hatches:
   assert d.animation_data and len(d.children)>1
   target=math.copysign(100,d.location.x) if f in (888,936) else 0
   assert abs(math.degrees(d.rotation_euler.z)-target)<.0001
 print('Port and starboard cargo leaves verified at both ends of the 100 degree swing.')
else:
 assert all(abs(d.rotation_euler.z)<.00001 for d in hatches)
s.frame_set(1)
if landed:
 from ramp_motion import pose,solve,STOW,DOWN,A1,MAXIMUM,HEAD,HINGE,STAGES,SHOE,label,RAMP
 from drop import LOCK,name_for,CARRIER,STEP,TRACKS,ease,MOTION,transform
 import mathutils
 for f,h in ((1,1.),(220,.5),(296,0.),(312,0.),(464,1.),(816,1.)):
  s.frame_set(f)
  truck=s.objects[name_for(CARRIER)]
  step=s.objects[name_for(STEP)]
  for key,motion in MOTION.items():
   pivot=s.objects[name_for(key)]
   target,_=transform(motion,h)
   assert (pivot.location-target).length<.00001,(f,key,pivot.location[:],target[:])
  expected=ease(*TRACKS['travel'],h)
  assert abs(truck.location.z+LOCK['travel']*expected)<.00001
  assert abs(step.location.y-.513*ease(*TRACKS['step'],h))<.00001
 for f in range(480,817):
  s.frame_set(f)
  angle=DOWN-s.objects[label(RAMP)].rotation_euler.x
  ram,total=solve(angle)
  for key,ratio in STAGES.items():
   obj=s.objects[label(key)]
   assert abs(A1-obj.rotation_euler.x-ram)<.00001
   shift=mathutils.Vector((0,-math.cos(ram),math.sin(ram)))*((total-MAXIMUM)*ratio)
   assert (obj.location-shift-mathutils.Vector((0,-HEAD[1],HEAD[2]))).length<.00005
  if f in (480,630,666,816):assert abs(angle-(DOWN if f in (480,816) else STOW))<.000001
 print('Packed lift stroke, step and actuator alignment verified across the ramp animation.')
 s.frame_set(1)
if len(sys.argv)>2:
 s.render.resolution_percentage=31
 s.cycles.samples=8;s.render.threads_mode='FIXED';s.render.threads=14
 s.render.use_persistent_data=True
 for name in sys.argv[2:]:
  s.camera=bpy.data.objects[name]
  s.frame_set(start+104 if name=='dockopen' else start+36 if name in ('sealed','containment') else 72 if name in ('wells','battery') else 862 if name=='refuelmid' else 888 if name in ('refuelopen','cargoopen','cargoarc','cargolane','cargoback') else start+164 if name in ('guestnight','guestbeds','bunks') else start+36 if name in ('jumpopen','auxopen') else 1)
  s.render.filepath=str(base/'renders'/'packed'/(s['Configuration']+'-'+name+'.png'))
  bpy.ops.render.render(write_still=True)

