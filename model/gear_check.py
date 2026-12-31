"""Check exported end stops, then sweep the actual shoes and girders in ship space."""
import realtime,ramp_motion
from kit import *
import numpy as np
from undercarriage import legs,ramp,belly,beam_leg,shoe,flap,gear_angles,stays,runners
import landing_pads as pads
from ramp_check import boxes,bvh

def points(flight):
 data.clear()
 with loft_section():legs(flight);ramp(flight)
 return {k:np.vstack([v[0] for o,v in data.items() if o[0]==k])[:,[0,2,1]]*[1,1,-1] for k in realtime.ARMS}

def endpoints():
 stowed=points(True);deployed=points(False)
 for key,d in realtime.ARMS.items():
  pivot=d['pivot']
  matrix=np.array(Matrix.Rotation(d.get('angle',0),3,d.get('axis','x').upper()))
  delta=np.array(d.get('delta',(0,0,0)),dtype=float)
  if d.get('flap'):
   # The toe plate's pin rides on the leaf, so carry it through the leaf's swing.
   leaf=realtime.ARMS[ramp_motion.RAMP]
   swing=np.array(Matrix.Rotation(leaf['angle'],3,'X'))
   delta=swing@(np.array(pivot)-leaf['pivot'])+leaf['pivot']-pivot
  result=(stowed[key]-pivot)@matrix.T+pivot+delta
  low=result[:,1].min()
  err=np.max(abs(result-deployed[key]))
  if ' / Tread ' not in key and ' / Mount ' not in key:print(key,'max error',round(err,7),'lowest point',round(low,4))
  assert err<.00002 and low>=SPEC['groundElevation']-.00002

def surrounding():
 # The folded doors stand against the sidewalls during travel. Test the
 # closed outer facets separately at the stowed stop only.
 import hull,atelier_hull_belly as armour,atelier_bridge,structure,workshop,systems,hangar
 data.clear();lights.clear()
 with loft_section():
  hull.skin(True);hull.weapons();hull.nacelles(True);armour.clear()
  for side in [-1,1]:
   with frame(mirror=side):
    armour.belly(side);armour.settle()
    structure.reservoirs(side);structure.intake(side)
  legs(False);belly(True);structure.voids()
 import escape
 escape.build()
 with frame((0,SHIFT,0)):
  part('Crew deck / Command / Bridge')
  atelier_bridge.deck_with_wells(*SPEC['stations'][6:8])
  workshop.workshop();systems.major();hangar.transverse()
 # Fixed well returns must clear the service rack ahead of the nose,
 # the operator footwells and the workshop floor as well as the moving gear.
 def is_gear(k):return k.startswith(('Airframe / Landing gear /','Airframe / Landing covers'))
 gear=boxes(is_gear)
 n=SHIP['noseGear'];stairs=SHIP['bayStairs']
 occupants=boxes(lambda k:k.startswith(('Crew deck /','Machinery /','Vehicle deck /','Airframe / Coil',
                                        'Airframe / Plasma','Airframe / Escape','Airframe / Magazine')),
                 [-11,n['wellFore']-.2,-5.1],[11,stairs['fore']+.2,.01])
 hits=bvh(gear).overlap(bvh(occupants))
 assert not hits,(gear[2][hits[0][0]],occupants[2][hits[0][1]])
 # Check the fixed shoulders and return rails against both the closed
 # covers and the surrounding armour, including the apron lamp housings.
 covers='Airframe / Landing covers'
 liners=boxes(lambda k:is_gear(k) and k not in realtime.ARMS and k!=covers)
 shell=boxes(lambda k:k in (covers,'Airframe / Pressure shell','Airframe / Belly armour','Airframe / Ventral systems'))
 hits=bvh(liners).overlap(bvh(shell))
 assert not hits,(liners[2][hits[0][0]],shell[2][hits[0][1]])
 lamps=boxes(lambda k:k=='Airframe / Ventral systems')
 closed=bvh(boxes(lambda k:k==covers))
 assert not closed.overlap(bvh(lamps))
 print('Cover clearance to lamps',round(min(closed.find_nearest(v)[3] for v in lamps[0]),4),
       'm, to fixed frames',round(min(closed.find_nearest(v)[3] for v in liners[0]),4),'m')
 # These bounds include every stationary member and all three deployed shoes.
 points=gear[0]
 assert points[:,2].max()<0
 # The outer armour seam continues under the sill. Keep the whole stair
 # envelope clear at and above its floor, as in refit_check.verify().
 assert not boxes(is_gear,[-5.39,stairs['fore']+.03,-2.627],[5.39,stairs['aft']-.041,2.155])[1]
 assert points[:,1].min()>SHIP['lift']['station']+SHIP['lift']['radius']
 forward=points[:,1]<SHIP['stations'][7]
 assert (forward|(points[:,1]>SHIP['stations'][10])).all()
 assert np.abs(points[forward,0]).max()<3.8
 result=[]
 for nose in [True,False]:
  d=SHIP['noseGear' if nose else 'mainGear']
  fore=d['wellFore'];aft=d['wellAft'] if nose else SHIP['bayStairs']['fore']
  x=d['wellEdge']+.2 if nose else d['pivot']+d['halfPad']+.2
  if nose:aft=max(aft,SHIP['landingGear'][0][1]+d['halfPad'])
  lo=[-x,fore-.2,SHIP['groundElevation']-.1];hi=[x,aft+.2,.01]
  fixed=boxes(lambda k:k not in realtime.ARMS and k!=covers,lo,hi)
  doors=boxes(lambda k:k==covers,lo,hi)
  result.append((bvh(fixed),fixed[2],bvh(doors)))
 return result

def components(nose):
 d=SHIP['noseGear' if nose else 'mainGear']
 length=-SHIP['groundElevation']-d['depth']-d['padDrop']
 data.clear()
 part('girder');beam_leg(length,nose)
 part('shoe');shoe(d)
 if not nose:
  for i,name in [(-1,'inboard'),(1,'outboard')]:part(name);flap(d,i)
  for name in ('inboard','outboard'):
   part(name+' slide');runners()
   part(name+' stay');stays()
 return [boxes(lambda label:label==n or label.startswith(n+' / ')) for n in ['girder','shoe']+
         ([] if nose else ['inboard','outboard','inboard slide','inboard stay','outboard slide','outboard stay','shoe forward dog','shoe aft dog'])]

def posed(k,meshes,t):
 nose=k==0
 x,y=SHIP['landingGear'][k]
 d=SHIP['noseGear' if nose else 'mainGear']
 length=-SHIP['groundElevation']-d['depth']-d['padDrop']
 pivot=np.array([x,y,-d['depth']])
 basis=np.array([[0,-1,0],[1,0,0],[0,0,1]]) if nose else np.diag([np.sign(x),1,1])
 a,b=gear_angles(t,nose)
 R=basis@np.asarray(rot(a,'Y'))[:3,:3]
 S=basis@np.asarray(rot(b,'Y'))[:3,:3]
 ankle=pivot-R[:,2]*length
 assert abs(np.linalg.norm(ankle-pivot)-length)<1e-6
 if not t and not nose:assert np.allclose(-S[:,2],[-np.sign(x),0,0],atol=1e-6)
 if nose:assert np.allclose(S[:,2],Z) and ankle[1]>=y-length-1e-6
 if t==1:assert np.allclose(ankle,[x,y,SHIP['groundElevation']+d['padDrop']])
 transforms=[(R,pivot),(S,ankle)]
 if not nose:
  for i in [-1,1]:
   hinge=ankle+S@np.array([i*d['hingeOffset'],0,d['hingeHeight']-d['padDrop']])
   transforms.append((basis,hinge))
  shift,elevation=pads.stay(t)
  for i,(_,hinge) in zip((-1,1),transforms[2:]):
   R=basis@np.diag([i,1,1])
   origin=hinge+R@np.array([shift-d['hingeOffset'],0,pads.LOW-d['hingeHeight']])
   transforms.append((R,origin))
   transforms.append((R@np.asarray(rot(math.degrees(elevation),'Y'))[:3,:3],origin))
  for sign,label in pads.DOGS:
   transforms.append((S,ankle+S@np.array([0,sign*(pads.dog(t)-pads.dog(1)),0])))
 return [(mesh[0]@rotation.T+position,*mesh[1:]) for mesh,(rotation,position) in zip(meshes,transforms)]

def plan_area(meshes):
 polys=[];blocks=[]
 for p,f,labels in meshes:
  for face,(_,material) in zip(f,labels):
   xy=p[list(face)]
   poly=sh.Polygon(xy[:,:2])
   if poly.area<1e-9:continue
   if material=='rubber' and max(xy[:,2])<SHIP['groundElevation']+.00001:
    blocks.append(poly)
   if not poly.is_valid:poly=poly.buffer(0)
   polys.append(poly)
 plan=sh.union_all(polys)
 return plan.area,sh.union_all(blocks).area,len(blocks)

def swept(k,obstacles):
 nose=k==0;x,y=SHIP['landingGear'][k]
 g=SHIP['groundElevation'];d=SHIP['noseGear' if nose else 'mainGear']
 meshes=components(nose)
 fixed,labels,doors=obstacles
 nearest=cover=float('inf')
 for step in range(181):
  moved=posed(k,meshes,step/180)
  members=[]
  for xyz,faces,parts in moved:
   if not nose:
    nearest=min(nearest,np.min(xyz[:,0]*np.sign(x)))
    assert nearest>.1,(k,step,nearest)
   assert xyz[:,2].min()>=g-1e-5,(k,step,parts[0])
   tree=bvh((xyz,faces))
   hits=fixed.overlap(tree)
   assert not hits,(k,step,labels[hits[0][0]],parts[hits[0][1]])
   # Check each moving pair, including the continuous shafts inside
   # the moving leaf bores and the axle pins within both bearing pairs.
   for other,names in members:
    hits=other.overlap(tree)
    assert not hits,(k,step,names[hits[0][0]],parts[hits[0][1]])
   members.append((tree,parts))
   if not step:
    assert not doors.overlap(tree),('cover',k,parts[0])
    cover=min(cover,min(doors.find_nearest(v)[3] for v in xyz))
    assert cover>.03
 pads=moved[1:]
 size=np.ptp(np.vstack([p[0] for p in pads])[:,:2],0)
 w,l=2*d['halfPad'],2*d['halfLength']
 assert np.allclose(size,[l,w] if nose else [w,l])
 # Count only projected metal and rubber. Even with the cut corners
 # and joint gaps each exceeds three of the old bounding rectangles.
 area,contact,count=plan_area(pads)
 assert area>=3*(2.8*3.36 if nose else 2.5*4.12)
 assert count==(48 if nose else 45) and contact>=3*(7.809 if nose else 8.444),(area,contact,count)
 print(('Nose','Port','Starboard')[k],size.round(3),'m,',round(area,3),'m² plan,',count,'blocks,',
       round(contact,3),'m² contact, 181 poses clear, stowed cover gap',round(cover,3),
       'm' if nose else f'm, minimum inboard gap {nearest:.3f} m to centre')

def as_built():
 # Evaluate Blender's actual edge breaks on the CPU and count only flat
 # faces at the apron. Side bevels do not contribute to bearing area.
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 data.clear();lights.clear()
 with loft_section():legs(False)
 @functools.lru_cache(None)
 def material(k):return bpy.data.materials.new(k)
 bake(material)
 deps=bpy.context.evaluated_depsgraph_get()
 areas=defaultdict(list)
 for obj in scene.objects:
  if obj.type!='MESH' or obj.data.materials[0].name.split('.')[-1]!='rubber':continue
  name=obj.users_collection[0].name.split(' / ')[2]
  mesh=obj.evaluated_get(deps).data
  v=np.empty(3*len(mesh.vertices),dtype='f');mesh.vertices.foreach_get('co',v)
  xyz=v.reshape(-1,3)
  for face in mesh.polygons:
   pts=xyz[list(face.vertices)]
   if pts[:,2].max()<=SHIP['groundElevation']+.00001:areas[name].append(sh.Polygon(pts[:,:2]))
 for name in ['Nose','Port','Starboard']:
  blocks=[p for label,polys in areas.items() if label.startswith(name) for p in polys]
  contact=sh.union_all(blocks)
  previous=6.96108 if name=='Nose' else 7.44685
  assert len(blocks)==(48 if name=='Nose' else 45) and contact.area>=3*previous,(name,len(blocks),contact.area)
  print(name,'bevelled rubber',round(contact.area,3),'m²,',round(contact.area/previous,3),'× previous')

if __name__=='__main__':
 endpoints()
 nose,mains=surrounding()
 for k in range(len(SHIP['landingGear'])):swept(k,mains if k else nose)
 as_built()
