"""Check the delivered scene in a new process, then render from packed data."""
from pathlib import Path
import json,math,sys
import bpy
from mathutils import Vector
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
assert len(doors)==8 and s['Magazine']==72
from tankage import register, BANK, SERVICE
for name in BANK.values():
 group=bpy.data.collections['Machinery / Tanks / '+name]
 assert len(group.objects)>4 and all(o.type=='MESH' for o in group.objects)
for kind,title in SERVICE.items():
 cells=[c for c in register()['cells'] if c['kind']==kind]
 assert s[title].startswith(f"{len(cells)} vessels / {sum(c['volume'] for c in cells):.3f} m³")
 assert f"{sum(c['massKg'] for c in cells)/1000:.3f} t" in s[title]
print('Five storage groups present. Reference masses in scene agree with the register.')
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
assert s['Freight capacity (TEU)']==24
roof=[o for o in s.objects if o.get('roofLift')]
assert len(roof)==7 and all(o.children for o in roof)
if landed:
 for f in (1,24,78,146,207,248,292,360,396,546,731,732,1):
  s.frame_set(f)
  byRole={o['roofLift']:o for o in roof}
  assert all(o.animation_data for o in roof)
  assert min(abs(byRole[role].location.x) for role in ('inner','outer'))<1.e-6
  if f in (1,24,732):assert abs(byRole['platen'].location.z)<1e-6
  if f in (207,248):assert abs(byRole['platen'].location.z-2.75)<1e-6
  if f in (360,396):assert abs(byRole['platen'].location.z-5.14)<1e-6 and abs(byRole['outer'].location.x)>.66
 print('DR-01 transfers to the weather deck through two interlocked pressure gates.')
start=1008 if landed else 144
demonstrations=start+240+(0 if landed else 132)+4*166
if landed:
 assert s['Freight start']==demonstrations+151+72
 assert s['Freight secured']-s['Freight start']==144*s.render.fps
 assert s.frame_end==s['Freight secured']+72
else:assert s.frame_end==demonstrations
motions=[o for o in s.objects if o.get('mechanism')]
assert len(motions)>=74 and all(o.children for o in motions)
ship=json.loads((base/'ship.json').read_text())
checks={'Maintenance':{h['id'] for h in ship['overhauls']},
        'Bridge escape hatch':{'podHatch'}}
if landed:checks.update({'Wing security':{'guard'},'Atmospheric drones':{'quad'}})
else:checks.update({'Separation':{'separate'},'Space drones':{f'orb{i}' for i in range(1,7)}})
s.frame_set(1)
rest=[m.matrix_world.copy() for m in motions]
for label,keys in checks.items():
 s.frame_set(s[label])
 diff=[o for o,t in zip(motions,rest) if max(abs(a-b) for u,v in zip(o.matrix_world,t) for a,b in zip(u,v))>.0001]
 assert keys.issubset({o['mechanism'] for o in diff}),label
 if label=='Separation':
  assert all(o['mechanism'] in ('separate','podHatch') for o in diff)
  assert any(abs(a.location.z-r[2][3]+ship['escapePod']['release'])<.0001 for a,r in zip(motions,rest))
 else:assert {o['mechanism'] for o in diff}==keys
 if label=='Space drones':
  # Check the actual authored pivots in the packed scene, in Blender axes.
  cfg=ship['orbital']
  probes=[(o,r.translation) for o,r in zip(motions,rest) if o.name.startswith('Rig • Orbital drone ')]
  assert len(probes)==len(keys) and {o['mechanism'] for o,_ in probes}==keys
  for o,p in probes:
   i=int(o['mechanism'][3:])-1
   side=1 if i%2 else -1
   d=o.matrix_world.translation-p
   assert abs(p.y+cfg['stations'][i//2])<.0001 and abs(p.z-cfg['height'])<.0001
   assert abs(d.x-side*cfg['travel'])<.0001 and abs(d.y)+abs(d.z)<.0001
   assert abs(math.degrees(o.rotation_quaternion.angle)-cfg['tilt'])<.001
  s.frame_set(s[label]-24)
  for o,p in probes:
   d=o.matrix_world.translation-p
   assert 0<abs(d.x)<cfg['travel'] and abs(d.y)+abs(d.z)<.0001
   assert o.rotation_quaternion.angle<.001
s.frame_set(s.frame_end)
assert all(max(abs(a-b) for u,v in zip(o.matrix_world,t) for a,b in zip(u,v))<.0001 for o,t in zip(motions,rest))
print('Mission demonstrations cycled and returned to rest.',s['Mission guide'])
if landed:
 # Evaluate both halves of the animation in the saved file. Checking only the
 # extremities misses interpolation error between the keys on the two links.
 arms=[]
 for ref in ('DP','DS','VP','VS'):
  def member(label):return s.objects['Rig • '+ref+' '+label]
  foot,top=member('Sleeve 1'),member('Sleeve 3')
  dz=(top.location.z-foot.location.z)/2
  reach=math.sqrt(.75**2-dz**2)
  arms.append((foot,top,Vector((0,reach,dz)),Vector((0,reach,-dz)),member('Head'),top.location.z))
 error=0.
 for f in range(s['Wing security']-69,s['Wing security']+98):
  s.frame_set(f)
  for foot,top,p,q,head,rest_z in arms:
   error=max(error,(foot.matrix_world@p-top.matrix_world@q).length)
   assert abs(top.location.z-rest_z-head.location.z)<.00001,top.name
 assert error<.0021,error
 print('All four wing mechanisms through 167 frames, maximum pin error %.3f mm'%(error*1000))
 s.frame_set(1)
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
assert len(covers)==8 and all(o.children for o in covers)
assert all([o['fuelCover'] for o in covers].count(k)==2 for k in ('fuelP','fuelS','reactP','reactS'))
for f in ([1,836,847,876,948,977,988,s.frame_end,1] if landed else [1,144,s.frame_end,1]):
 s.frame_set(f)
 for o in covers:
  dx,dy,dz=o['drop']
  x,y,z=o['slide']
  if f in (847,977):
   assert .99*Vector(o['drop']).length<o.location.length<=Vector(o['drop']).length+1e-6 and abs(o.location.y)<.0001
  elif f in (876,948):
   assert max(abs(a-b) for a,b in zip(o.location,(x+dx,-z-dz,y+dy)))<.00001
  else:assert o.location.length<.00001
print('Eight flush torch fuel and diamond port leaves checked at the stops and through plug release.')
import json
inventory=json.loads((base/'model/plan.json').read_text())['gates']
sliders=[o for o in s.objects if o.get('door')]
from collections import Counter
leaves=Counter(o['door'] for o in sliders)
assert leaves=={g['id']:5 if g['id'].startswith(('shaft','storeP4','storeS4')) else 2
                for g in inventory if g['kind']!='lift'},leaves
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
for camera in ('autodoctor','medical','nameplate','crossstairs','fieldkit','boardkit','cycles','hydraulics','compressor','guarddetail' if landed else 'probeclose','torchroom','torchservice','crown','bilge','crossover','baylock','rescuehatch','refuel','rescuelid','sternmark'):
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
 from ramp_motion import pose,solve,STOW,DOWN,A1,MAXIMUM,HEAD,HINGE,STAGES,SHOE,label,RAMP,TOE,toe,STATION,DECK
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
 for f in (*range(480,631),816,888,936,*range(1008,1159)):
  s.frame_set(f)
  angle=DOWN-s.objects[label(RAMP)].rotation_euler.x
  ram,total=solve(angle)
  for key,ratio in STAGES.items():
   obj=s.objects[label(key)]
   assert abs(A1-obj.rotation_euler.x-ram)<.00001
   shift=mathutils.Vector((0,-math.cos(ram),math.sin(ram)))*((total-MAXIMUM)*ratio)
   assert (obj.location-shift-mathutils.Vector((0,-HEAD[1],HEAD[2]))).length<.00005
  plate=s.objects[label(TOE)]
  (y,z),pitch=toe((STOW-angle)/(STOW-DOWN))
  assert (plate.location-mathutils.Vector((0,-STATION-y,DECK+z))).length<.0005,f
  assert abs(toe(1.)[1]-plate.rotation_euler.x-pitch)<.002,f
  if f in (480,630,816,888,936,1008,1158):assert abs(angle-(DOWN if f in (480,1158) else STOW))<.000001
 print('Packed lift stroke, step and actuator alignment verified across the ramp animation.')
 # Read the keyed objects back from disk, including visibility on the vehicle
 # restraints, twist locks and every pair of boxes. No animation solver here.
 from freight import APC, slots, MID, SEAT, BH, cam_name, CORNERS
 from stations import physical
 assert 'crossrail' in s.objects
 def present(key):
  meshes=[o for o in bpy.data.collections[key].all_objects if o.type=='MESH']
  assert meshes and all(o.hide_viewport==o.hide_render==meshes[0].hide_render for o in meshes),key
  return not meshes[0].hide_render
 def deckkey(slot,role):return f'Load / {slot} / {role}'
 cfg=ship['freight']
 loc={slot:(x,physical(y)) for bay in 'CPS' for slot,x,y in slots(bay)}
 def inventory(vehicles):
  assert present(APC)==vehicles
  assert all(present(deckkey(bay+'1','vehicles'))==vehicles for bay in 'PS')
  return sum(present(deckkey(k,t)) for k in loc for t in ('lower','upper'))
 assert len(loc)==12
 s.frame_set(1)
 assert inventory(True)==4
 first,last=s['Freight start'],s['Freight secured']
 stride=(last-first)//(2*len(cfg['pairs']))
 def secured(f):
  s.frame_set(f)
  assert abs(DOWN-s.objects[label(RAMP)].rotation_euler.x-STOW)<1e-6,f
  assert all(abs(abs(math.degrees(d.rotation_euler.z))-100)<.0001 for d in hatches),f
 for j,pair in enumerate(cfg['pairs']):
  for tier,t in enumerate(('lower','upper')):
   index=2*j+tier
   begin=first+stride*index
   secured(begin)
   for side,slot,sign in zip('PS',pair,(-1,1)):
    box=deckkey(slot,t)
    p=s.objects[box].location
    assert present(box) and abs(p.x-sign*MID)<.0001 and abs(p.y+cfg['side']['pickup'])<.0001
   secured(begin+round(.60*stride))
   for side,slot,sign in zip('PS',pair,(-1,1)):
    p=s.objects[deckkey(slot,t)].location
    head=s.objects[deckkey(side,'spreader')].location
    assert (p+Vector((0,0,BH))-head).length<.0001
    if slot[0]=='C':
     assert abs(p.y+cfg['centre']['stations'][-1])<.0001 and loc[slot][0]*sign<p.x*sign<MID
    else:assert abs(p.x-sign*MID)<.0001
   secured(begin+round(.82*stride))
   assert inventory(False)==2*(index+1)
   for slot in pair:
    x,y=loc[slot]
    p=s.objects[deckkey(slot,t)].location
    assert (p-Vector((x,-y,ship['bayElevation']+SEAT+tier*(BH+SEAT)))).length<.0001
    key=deckkey(slot,'upper' if tier else 'seat')
    # Survey saddles start locked on the deck only. P2/S2 start locked on both tiers.
    locked=slot in ('P2','S2') or (not tier and slot in ship['vehicleBays']['slots'])
    for u,v in CORNERS:
     angle=s.objects[cam_name(key,u,v)].rotation_euler.z
     assert abs(angle-(0 if locked else math.pi/2))<1e-5
 secured(last)
 s.frame_set(s.frame_end)
 assert inventory(False)==24 and all(abs(d.rotation_euler.z)<1e-6 for d in hatches)
 assert abs(DOWN-s.objects[label(RAMP)].rotation_euler.x-STOW)<1e-6
 s.frame_set(1)
 assert inventory(True)==4
 print('Landed master verified. Twelve paired picks, twelve centre berths, 24 TEU secured and ramp latched.')
if len(sys.argv)>2:
 s.render.resolution_percentage=31
 s.cycles.samples=8;s.render.threads_mode='FIXED';s.render.threads=14
 s.render.use_persistent_data=True
 for name in sys.argv[2:]:
  s.camera=bpy.data.objects[name]
  s.frame_set(s['Freight crossover'] if name=='crossrail' else start+104 if name=='dockopen' else start+36 if name in ('sealed','containment') else 72 if name in ('wells','battery') else 862 if name=='refuelmid' else 888 if name in ('refuelopen','cargoopen','cargoarc','cargolane','cargoback') else start+164 if name in ('guestnight','guestbeds','bunks') else start+36 if name in ('jumpopen','auxopen') else 1)
  s.render.filepath=str(base/'renders'/'packed'/(s['Configuration']+'-'+name+'.png'))
  bpy.ops.render.render(write_still=True)

