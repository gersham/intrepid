"""Physical access checks on the fitted SC-07, in ship-space metres."""
import numpy as np
from kit import *
from ramp_check import boxes,bvh
from clearance import obstructions
from mathutils.bvhtree import BVHTree

def pair():
 import eva,hull,structure
 with frame((0,SHIFT,0)):
  for side in (-1,1):eva.torch_access(side)
 with loft_section():
  for side in (-1,1):
   with frame(mirror=side):structure.reservoirs(side)
  hull.nacelles(True)
 import tank_art
 tank_art.build('F')

def torches():
 tank=json.loads((ROOT/'model/plan.json').read_text())['wingCells']
 q=SHIP['torchAccess'];y=(q['aft']+q['fore'])/2
 offset=SHIP['engine']['offset'];edge=SHIP['storeEdges'][-1]
 for key in ('1','1aft'):
  room=sh.box(edge,q['fore'],offset,q['aft'])
  assert room.distance(sh.Polygon(tank[key]))>=SHIP['fuel']['clearance']-1e-6
 for side in (-1,1):
  # Measure the aisle and the inspection recess from this fit's engine
  # centreline. A fixed clip box misses the jacket on the wider freight fit.
  face=offset-sample(q['casing'],y)
  lo,hi=sorted((side*5.327,side*(face-.40)))
  through=obstructions((lo,y-.348,.235),(hi,y+.348,1.831),('Crew deck / Doors /',))
  assert not through,('blocked torch access',side,through)
  lo,hi=sorted((side*edge,side*(offset-.40)))
  hits=obstructions((lo,q['fore'],0),(hi,q['aft'],2.5),('Crew deck /','Airframe /'))
  assert not hits,('service recess intersects systems',side,hits)
  casing=boxes(lambda k:k=='Airframe / Coil packs',(lo,q['fore'],.2),(hi,q['aft'],2.2))
  engine=bvh(casing)
  service=bvh(boxes(lambda k:k.endswith(' / Torch access'),(lo,q['fore'],0),(hi,q['aft'],2.5)))
  assert engine.overlap(service),'inspection bosses must join the torch'
  for z in np.linspace(q['fore']+.14,q['aft']-.14,29):
   target=offset-sample(q['casing'],z)
   point=engine.ray_cast((side*edge,z,1.25),(side,0,0),offset-edge)[0]
   assert point is not None and abs(abs(point.x)-target)<.001,(side,z,point,target)
  print('S' if side>0 else 'P','29 casing sections agree to 1 mm. Unobstructed aisle, no tank, fittings touch the jacket.')

def keel_sightlines():
 """Check the stowed ship from below with the actual working parts installed."""
 import escape,freight
 v,f,k=boxes(lambda p:not p.startswith('Effects /'),(-4.6,0,-4),(4.6,75.2,.2))
 tree=bvh((v,f,k))
 count=0
 def grid(title,x0,x1,y0,y1,limit):
  nonlocal count
  for side in (-1,1):
   for x in np.linspace(x0,x1,31):
    for y in np.linspace(y0,y1,33):
     hit,_,i,_=tree.ray_cast((side*x,y,-5.),(0.,0.,1.))
     assert hit is not None and hit.z<limit and k[i][0].startswith('Airframe /'),(
      title,round(side*x,4),round(y,4),None if hit is None else (tuple(hit),k[i]))
     count+=1
 # Include the turned edges on both sides of each armour joint.
 for title,y in (('jump casing',46.2),('reactor skirt',52.4)):
  grid(title,3.40,3.76,y-.056,y+.056,-2.68)
 for s in (-1,1):
  y=escape.Y0+s*escape.XL
  grid('escape shield',escape.XW-.046,escape.XW+.012,y-.045,y+.045,-2.36)
  grid('shield centre joint',0,.062,y-.035,y+.035,-2.36)
  y=SHIP['lift']['station']+s*.236
  grid('guide keeper',1.645,1.696,y-.034,y+.034,-1.20)
 # All six rows of locks at the aft end of the centre hold.
 last=SHIP['freight']['centre']['stations'][-1]+freight.HY
 for x in (freight.HX,SHIP['freight']['centre']['lanes'][-1]-freight.HX,
           SHIP['freight']['centre']['lanes'][-1]+freight.HX):
  grid('freight locks',x-.116,x+.116,last-.116,last+.116,SHIP['bayElevation']-.218)
 grid('hinge return',3.945,4.015,74.96,75.09,-2.56)
 print(count,'keel sightlines end on exterior skins')

def docking():
 import gates
 for side in (-1,1):
  g=gates.GATES['outer'+('S' if side>0 else 'P')]
  a=SHIP['bridge']['exitStation']
  assert g['z']==a
  pos=V((side*world_beam(a),a,1.25))
  d=V((side,world_beam(a-1)-world_beam(a),0)).normalized()
  body=boxes(lambda p: p not in gates.MOTION,(pos.x-1.35,a-2.1,0),(pos.x+1.35,a+2.1,2.5))
  fixed=bvh(body)
  assert fixed.ray_cast(pos-d*.721,d,1.6)[0] is None
  for k,r in gates.MOTION.items():
   if r['gate']!=g['id']:continue
   x,h,z=r['delta']
   v,f,labels=boxes(lambda p:p==k)
   for step in range(81):
    points=v+np.array([x,z,h])*(step/80-r['rest'])
    collisions=fixed.overlap(BVHTree.FromPolygons(points.tolist(),f))
    if collisions:
     u,vv=collisions[0]
     raise AssertionError((k,step,body[2][u],labels[vv]))
  print(g['id'],'aligned, both plug leaves clear over 81 positions')
def sliding():
 # Work from the actual mesh vertices, including every label, finger pull
 # and fastener. Project each leaf into its own plane, then evaluate its
 # full translation. The extrema of a rigid linear slide occur at the stops.
 import gates
 data_by_gate={}
 for key,track in gates.MOTION.items():
  g=gates.GATES[track['gate']]
  if g['kind']=='external':continue
  a=np.radians(g['angle'])
  forward=np.array([np.cos(a),np.sin(a),0.])
  normal=np.array([-np.sin(a),np.cos(a),0.])
  centre=np.array([g['x'],g['z'],g['y']])
  v=boxes(lambda p:p==key)[0]-centre
  x,h,z=track['delta'];delta=np.array([x,z,h])
  assert track['rest']==1 and abs(delta@normal)<1e-5
  closed=v-delta
  n=v@normal
  if g['travel']=='up':
   assert v[:,2].min()>2.118 and abs(n).max()<.051,(key,n.min(),n.max())
   if ' slat ' in key:
    assert v[:,2].max()<2.57 and abs(closed[:,2].min()-(.002+.417*(int(key[-1])-1)))<.003
   else:assert abs(closed[:,2].min()-(1.041 if h<2 else .002))<.003
   data_by_gate.setdefault(g['id'],[]).append((n.min(),n.max()))
  else:
   direction=np.sign(delta@forward)
   assert abs(n).max()<.046,(key,n.min(),n.max())
   assert (v@forward*direction).min()>g['width']*.5+.027,key
   # All grip geometry at hand height stays inside the 76 mm pull pocket.
   grip=(v[:,2]>.853)&(v[:,2]<1.285)
   assert grip.any() and abs(n[grip]).max()<.0381,(key,abs(n[grip]).max())
   assert (closed@forward*direction).min()>=-.005,key
   assert (closed@forward*direction).max()>=g['width']*.5-.001,key
   data_by_gate.setdefault(g['id'],[]).append(None)
 assert set(data_by_gate)=={key for key,g in gates.GATES.items() if g['kind']!='external'}
 for key,leaves in data_by_gate.items():
  assert len(leaves)==(5 if key.startswith(('shaft','storeP4','storeS4')) else 2)
  if leaves[0] is not None:
   for one,two in zip(sorted(leaves),sorted(leaves)[1:]):
    assert one[1]+.006<two[0],(key,one,two)
 print('Clear at both stops and in transit:',sum(1 for l in data_by_gate.values() if l[0] is None),'split doors and',sum(1 for l in data_by_gate.values() if l[0] is not None),'overhead doors')

def glazing():
 import gates
 # Each pane must be a real clear opening through every layer of its
 # leaf. Sample the centre and both axes against opaque faces only.
 seen=set();count=0
 for key,rule in gates.MOTION.items():
  g=gates.GATES[rule['gate']]
  v,f,l=boxes(lambda k:k==key)
  glass=[face for face,(_,mat) in zip(f,l) if mat=='glass']
  if not glass:continue
  seen.add(g['id']);count+=1
  angle=radians(g['angle']);u=np.array([cos(angle),sin(angle),0])
  n=np.array([-u[1],u[0],0])
  p=v[list(set(i for face in glass for i in face))]
  centre=p.mean(axis=0)
  opaque=bvh((v,[face for face,(_,mat) in zip(f,l) if mat!='glass']))
  for point in [centre,centre+.041*u,centre-.041*u,centre+[0,0,.049],centre-[0,0,.049]]:
   assert opaque.ray_cast(point-.12*n,n,.24)[0] is None,(key,'blind glazing',point)
 assert seen=={g['id'] for g in gates.GATES.values() if not gates.private(g)}
 print('Clear sightlines through',count,'panes in',len(seen),'public doors. Cabin, head and torch room doors are solid.')

def rescue():
 import rooflift,airframe_check
 y=SHIP['crossroads']['rescue'];d=SHIP['roofLift']
 assert d['lid']-d['lock']>2.2 and d['lock']-.11>d['inner']+.04
 airframe_check.check_rescue_lid()
 # Exact full strokes against the complete pressure barrel, corridor, tanks
 # and roof skins. The weather leaves unseat vertically before moving aside.
 scene=boxes(lambda k:k not in rooflift.RIG,(-1.61,y-.8,-.20),(1.61,y+.8,5.6))
 tree=bvh(scene)
 clear=obstructions((-.299,y-.29,.02),(.299,y+.29,d['roof']+.22),('Roof lift /',))
 assert not clear,('blocked dorsal lift',clear)
 for k,rule in rooflift.RIG.items():
  role=rule['role'];side=rule['side']
  verts,faces,_=boxes(lambda path:path==k)
  for q in np.linspace(0,1,81):
   z=x=0
   if role=='outer':
    z=min(1,q*4)*d['unseat']
    x=side*d['stroke']*max(0,(q-.25)/.75)
   elif role=='inner':x=side*d['stroke']*q
   elif role=='platen':z=d['roof']*q
   elif role=='filler':z=.12*q
   elif role=='columns':
    assert verts[:,2].max()<0 and max(np.linalg.norm(verts[:,:2]-(0,y),axis=1))<.539
    continue
   else:raise AssertionError(role)
   tree2=BVHTree.FromPolygons((verts+[x,0,z]).tolist(),faces)
   hits=tree.overlap(tree2)
   if hits:
    u,v=hits[0]
    raise AssertionError((k,q,scene[2][u],scene[0][list(scene[1][u])].round(4),verts[list(faces[v])].round(4)))
 print('Dorsal airlock and lift clear at 81 poses on the junction axis at',y)

def tubes():
 # Sweep a box through the fitted cylinder clearances and every trunk.
 # Build the broad phase once and include every face, even a whole deck
 # panel spanning a shaft with no vertex in the clear box.
 from collections import Counter
 import itertools
 t=SHIP['tubes'];x=t['x'];c=t['cross']
 vertices,faces,labels=boxes(lambda p: True,(-6.25,t['bow'],t['lower']),(6.25,t['tail'],t['tailHeight']+1.06))
 tree=bvh((vertices,faces))
 problems={}
 def check(name,a,b,rise=0.):
  corners=[(x,y,z+rise*(y-a[1])/(b[1]-a[1])) for x,y,z in itertools.product(*zip(a,b))]
  panels=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
  collisions=tree.overlap(BVHTree.FromPolygons(corners,panels))
  if collisions:
   counter=Counter(labels[u] for u,_ in collisions)
   problems[name]=counter
 for lvl in ('lower','upper'):
  lo=t[lvl]+.129;hi=t[lvl]+.979
  check(lvl,(-x-.201,c-.206,lo),(x+.201,c+.206,hi))
  for side in (-1,1):
   i=x*side
   check((lvl,side),(i-.206,c-.193,lo),(i+.206,t['end']-.245,hi))
 def straight(key,x1,y1,x2,y2,h,rise=0.):
  # The aft trunk sits over the cranes. Its 1.06 m envelope gives
  # 943 mm to the ribs, including 196 mm above the viewer eye.
  height=.921 if min(y1,y2)>e else .969
  check(key,(min(x1,x2)-.197,min(y1,y2),h+.088),(max(x1,x2)+.197,max(y1,y2),h+height),rise)
 h=t['upper'];f=t['bowBend'];e=t['tailBend'];r=t['width']/2
 straight('bow',0,t['bow']+.245,0,f+.18,h)
 straight('forward elbow',0,f-.18,t['bowX'],f+.18,h)
 straight('through avionics',t['bowX'],f,t['bowX'],c,h)
 for side in (-1,1):
  i=side*x;j=side*t['tailX'];u=t['elbowHeight'];v=t['tailHeight']
  straight(('first incline',side),i,t['end']-.245,i,e-r,h,u-h)
  straight(('elbow',side),i,e-.189,j,e+.189,u)
  straight(('second incline',side),j,e+r,j,t['tailRise'],u,v-u)
  straight(('overhead',side),j,t['tailRise'],j,t['tail']-.245,v)
 for y in t['ladders']:
  for i in (-x,x):
   check((i,y),(i-.232,y-.227,t['lower']+.183),(i+.232,y+.227,t['upper']+.958))
 assert not problems,problems
 print('Bow trunk, four inclines, two stern runs, upper and lower transfers and four ladder shafts clear')
if __name__=='__main__':
 if '--slides' in sys.argv:
  import gates
  gates.build()
  sliding()
  glazing()
  sys.exit(0)
 if '--pair' in sys.argv:pair()
 else:
  import render
  render.exterior(True)
  render.interiors()
 torches()
 if '--pair' not in sys.argv:
  sliding()
  glazing()
  docking()
  keel_sightlines()
  rescue()
  tubes()
