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
  lo,hi=sorted((side*5.327,side*9.286))
  through=obstructions((lo,y-.348,.235),(hi,y+.348,1.831),('Crew deck / Doors /',))
  assert not through,('blocked torch access',side,through)
  lo,hi=sorted((side*7.25,side*10.59))
  hits=obstructions((lo,q['fore'],0),(hi,q['aft'],2.5),('Crew deck /','Airframe /'))
  assert not hits,('service recess intersects systems',side,hits)
  casing=boxes(lambda k:k=='Airframe / Coil packs',(lo,q['fore'],.2),(hi,q['aft'],2.2))
  engine=bvh(casing)
  service=bvh(boxes(lambda k:k.endswith(' / Torch access'),(lo,q['fore'],0),(hi,q['aft'],2.5)))
  assert engine.overlap(service),'inspection bosses must join the torch'
  for z in np.linspace(q['fore']+.14,q['aft']-.14,29):
   target=offset-sample(q['casing'],z)
   point=engine.ray_cast((side*edge,z,1.25),(side,0,0),4)[0]
   assert point is not None and abs(abs(point.x)-target)<.001,(side,z,point,target)
  print('S' if side>0 else 'P','29 casing sections agree to 1 mm. Unobstructed aisle, no tank, fittings touch the jacket.')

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
   assert abs(closed[:,2].min()-(1.041 if h<2 else .002))<.003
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
  assert len(leaves)==2
  if leaves[0] is not None:
   one,two=sorted(leaves)
   assert one[1]+.006<two[0],(key,one,two)
 print('Clear at both stops and in transit:',sum(1 for l in data_by_gate.values() if l[0] is None),'split doors and',sum(1 for l in data_by_gate.values() if l[0] is not None),'overhead doors')

def rescue():
 y=SHIP['crossroads']['rescue']
 xx=boxes(lambda p:p=='Airframe / Rescue hatch')
 assert abs(np.mean([min(xx[0][:,1]),max(xx[0][:,1])])-y)<.01
 clear=obstructions((-.278,y-.283,2.568),(.278,y+.283,5.024))
 assert not clear,('blocked rescue hatch',clear)
 print('Rescue barrel clear on common axis at',y)

def tubes():
 # Sweep a box through the fitted cylinder clearances and every trunk.
 # Build the broad phase once and include every face, even a whole deck
 # panel spanning a shaft with no vertex in the clear box.
 from collections import Counter
 import itertools
 t=SHIP['tubes'];x=t['x'];c=t['cross']
 vertices,faces,labels=boxes(lambda p: True,(-6.25,c-.3,t['lower']),(6.25,t['end'],t['upper']+1.06))
 tree=bvh((vertices,faces))
 problems={}
 def check(name,a,b):
  corners=list(itertools.product(*zip(a,b)))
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
 for y in t['ladders']:
  for i in (-x,x):
   check((i,y),(i-.232,y-.227,t['lower']+.183),(i+.232,y+.227,t['upper']+.958))
 assert not problems,problems
 print('Upper and lower transfers, longitudinal runs and four ladder shafts clear')
if __name__=='__main__':
 if '--slides' in sys.argv:
  import gates
  gates.build()
  sliding()
  sys.exit(0)
 if '--pair' in sys.argv:pair()
 else:
  import render
  render.exterior(True)
  render.interiors()
 torches()
 if '--pair' not in sys.argv:
  sliding()
  docking()
  rescue()
  tubes()
