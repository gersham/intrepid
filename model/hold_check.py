"""Measured clearances at the widest projections of the APC, in metres.
Clip every overlapping model face against the working envelope. Rails and
drain inserts less than 25 mm above the deck are part of its tread surface.
"""
from kit import *
import numpy as np

def clipped(verts,lo,hi):
 poly=list(verts)
 for k in range(3):
  for limit,sgn in ((lo[k],1),(hi[k],-1)):
   out=[]
   for p,q in zip(poly,poly[1:]+poly[:1]):
    a,b=sgn*(p[k]-limit)>0,sgn*(q[k]-limit)>0
    if a:out.append(p)
    if a!=b:out.append(p+(q-p)*(limit-p[k])/(q[k]-p[k]))
   if not out:return []
   poly=out
 return poly

def areas(lo,hi,ignore):
 p0=np.asarray(lo);p1=np.asarray(hi)
 for (path,mat,*_),(vertices,faces,_) in data.items():
  if path.startswith(ignore) or not vertices:continue
  pts=np.asarray(vertices)*[1.,-1.,1.]
  if (pts.max(axis=0)<p0).any() or (pts.min(axis=0)>p1).any():continue
  # Only clip faces which might cross at least one of the envelope boundaries.
  flags=np.packbits(np.hstack((pts<p0,pts>p1)),axis=1)[:,0].tolist()
  for face in faces:
   reject=255
   for i in face:
    reject&=flags[i]
    if not reject:break
   if reject:continue
   a=clipped(pts[list(face)],p0,p1)
   if a:yield path,mat,np.array(a)

def clear():
 apc='Vehicle deck / Survey APC'
 vec=np.vstack([v[0] for k,v in data.items() if k[0].startswith(apc)])*[1.,-1.,1.]
 lower,upper=vec.min(0),vec.max(0)
 print('APC bounds',lower.round(4),upper.round(4),'size',(upper-lower).round(4))
 # Certify a 2 m clear rectangle around the outermost points of the whole
 # fitted vehicle, including mirrors, hull extremities and tires on both sides.
 margin=SPEC['walkClearance'];deck=SPEC['bayElevation']
 lo=lower-[margin,margin,0];hi=upper+[margin,margin,0]
 lo[2]=deck+.025;hi[2]=upper[2]+.005
 failures={}
 for group,mat,q in areas(lo,hi,(apc,)):
  if (group,mat) not in failures:failures[group,mat]=q[0].round(4).tolist()
 print('Clearance volume',lo.round(4),hi.round(4),'intrusions',len(failures))
 if failures:
  for elem,point in list(failures.items())[:20]:print('  ',elem,point)
  return False
 # Measure the first barrier past each edge, including the new columns.
 for k,sign,desc in [(0,-1,'port'),(0,1,'starboard'),(1,-1,'fore'),(1,1,'aft')]:
  a,b=lo.copy(),hi.copy()
  if sign<0:a[k]-=2.1
  else:b[k]+=2.1
  closest=float('inf');target=''
  for group,mat,q in areas(a,b,(apc,)):
   d=(q[:,k]-upper[k]).min() if sign>0 else (lower[k]-q[:,k]).min()
   if d<closest:closest=d;target=group+' / '+mat
  print(f'  {desc:10} {closest:.3f} m to {target}')
  assert closest>=margin-1e-6
 return True

def check_liner():
 # Isolate the pressure boundary. The mission cartridge above the ceiling
 # and the retracted undercarriage below the floor must not mask a hole.
 from ramp_check import boxes,bvh
 y=SHIP['bayStairs']['aft']
 floor=SHIP['bayElevation']
 roof=floor+SHIP['bayHeight']
 edge=SHIP['bayWidth']/2
 parts={'Vehicle deck / Hold','Vehicle deck / Cross stairs'}
 skin=bvh(boxes(parts.__contains__,(-edge,y-.4,floor-.14),(edge,y+.4,roof+.07)))
 count=0
 def ray(origin,direction):
  nonlocal count
  assert skin.ray_cast(origin,direction,.55)[0] is not None,('open bay liner',origin,direction)
  count+=1
 # Look straight up and down, and forward across both bevels. Include
 # the sub-millimetre seam along the face of the stair bulkhead.
 for x in np.linspace(.01-edge,edge-.01,157):
  for dy in (-.038,-.007,-.001,-.00025,0,.00025,.001,.007,.038):
   for z,sign in ((roof,1),(floor,-1)):
    for slope in (0,.5,2.5):
     ray((x,y+dy+.125*slope,z-.125*sign),(0,-slope,sign))
 # Check both reveals where the stairwell narrows relative to the bay.
 for side in (-1,1):
  for x in np.arange(5.245,edge,.004):
   for z in np.linspace(floor+.025,roof-.025,67):
    ray((x*side,y+.18,z),(0,-1,0))
 print(count,'ceiling, sill and stair jamb rays stopped by the bay liner')

def stair_flights():
 """Sample the actual riser faces, tread pans and both banks of locker pulls."""
 from ramp_check import bvh,boxes
 flight=bvh(boxes(lambda path:path=='Vehicle deck / Cross stairs'))
 s=SHIP['bayStairs']
 floor=SHIP['bayElevation']
 rise=-floor/s['risers']
 for side in (-1,1):
  for k in range(s['risers']):
   x=s['top']-k*s['going']
   for y in np.linspace(s['station']-.45,s['station']+.45,7):
    for depth in (.25,.5,.75):
     pt=(side*(x-.04),y,-(k+depth)*rise)
     assert flight.ray_cast(pt,(side,0,0),.083)[0] is not None,('open riser',k,pt)
    if k:
     pt=(side*(x+s['going']/2),y,-k*rise+.033)
     assert flight.ray_cast(pt,(0,0,-1),.057)[0] is not None,('open tread',k,pt)
  # The raised handles project just over 5 cm beyond the stairwell return.
  for x,h in ((2.345,.231),(2.871,.338),(2.871,.703),(3.456,.32),(3.456,.878)):
   pt=(side*x,s['aft']+.09,floor+h)
   assert flight.ray_cast(pt,(0,-1,0),.056)[0] is not None,('missing locker pull',pt)
 print('Two solid stair flights and ten locker pulls on the vehicle deck.')


def freight():
 from freight import RIG
 from ramp_check import bvh,boxes
 # A vehicle saddle uses all four deck pins, with no upper-tier locks.
 for role,want in [('seat',['P1','P2','S1','S2']),('lower',['P2','S2']),
                   ('upper',['P2','S2']),('vehicles',['P1','S1'])]:
  assert sorted(r['slot'] for r in RIG.values() if r['role']==role and r.get('locked',True))==want
 assert sum(r['role'] in ('lower','upper') for r in RIG.values())==4
 aisle=SHIP['cargoAccess']
 floor=SHIP['bayElevation']
 # An uninterrupted sightline up each ISO lane catches partitions
 # between adjacent stations. Check both sides of the swept load.
 for sign,side in ((-1,'Port'),(1,'Starboard')):
  hold=bvh(boxes(lambda p:p=='Vehicle deck / '+side+' freight'))
  mid=(SHIP["bayWidth"]/2+SHIP["cargoEdge"])/2
  x=mid*sign
  for left,right,fore,aft in ((min(4.95*sign,x),max(4.95*sign,x),aisle-.5,aisle+.5),
                              (x-.46,x+.46,aisle,SHIP['cargoEnd']-.4)):
   hit=next(areas((left,fore,floor+.09),(right,aft,floor+1.95),()),None)
   assert hit is None,('survey freight access',side,hit)
  for x in (mid-1.21,mid,mid+1.21):
   for z in (-2.35,.1,2.91):
    p=hold.ray_cast((sign*x,60.23,z),(0,1,0),19.61)[0]
    assert p is None,('freight divider',side,p)
  # No liner, door pocket or leftover window across the vehicle and freight spans.
  walls=bvh(boxes(lambda p:p=='Vehicle deck / Hold'))
  posts=SHIP['vehicleBays']['columns']
  for z in (floor+.21,floor+1.5,floor+3.12):
   for y in posts:
    assert walls.ray_cast((4.46*sign,y,z),(sign,0,0),1.22)[0] is not None,('column',side,y,z)
   for start,end in zip(posts,posts[1:]):
    for y in np.arange(start+.28,end-.28,.04):
     assert walls.ray_cast((4.46*sign,y,z),(sign,0,0),1.32)[0] is None,('blocked span',side,y,z)
 print('P1 and S1 field saddles, 4 TEU locked, four open spans, both receiving lanes accessible.')


def dispatch():
 """Geometric transfer to the ramp, one unit at a time, with the APC tied down.

 Check the trail bike rolled in on its wheel shoes and the walker
 pivoting in place. The route starts at the edge of the released saddle.
 The actual loading pass checks the rest of the ramp and the open hatches.
 """
 from ramp_check import boxes
 from freight_check import ensure_clear
 cfg=SHIP['vehicleBays']
 floor=SHIP['bayElevation']
 for side,slot in ((-1,'P1'),(1,'S1')):
  rig='Load / '+slot+' / vehicles'
  pts=np.vstack([v[0] for k,v in data.items() if k[0]==rig])*[1,-1,1]
  assert pts[:,2].min()>=floor and pts[:,2].max()<floor+3.1
  assert abs(pts[:,0]).min()>SHIP['bayWidth']/2+.23
  assert pts[:,1].max()<SHIP['freight']['side']['stations'][1]-SHIP['freight']['box'][1]/2
  # Keep the APC, tie-downs, neighbouring loads, sill and posts in the test.
  mesh=boxes(lambda p:p!=rig, [-8,61,floor+.025],[8,75.1,floor+3.25])
  def route(label,limits,h):
   prisms=[]
   for x,u,y,v in limits:
    l,r=sorted((side*x,side*u))
    prisms.append(((l,y,floor+.025),(r,v,floor+h)))
   ensure_clear(slot+' '+label,mesh,prisms)
  b=cfg['bike']['station']
  m=cfg['mech']['station']
  # The wheels span 2.127 m. After turning, the wider of the two walkers
  # fits a 2 m lane. Allow a full 2.14 m square for its 90 degree pivot.
  assert m-.99>b+1.08
  route('trail bike',[(3.06,5.842,b-1.08,b+1.08),
                      (3.06,3.84,b-1.08,74.48),
                      (1.82,3.84,72.32,74.48),
                      (1.82,2.62,72.32,75)],1.85)
  route('mech',[(2.7,5.842,m-.99,m+.99),
                (2.38,4.52,m-1.07,m+1.07),
                (2.45,4.45,m-.67,74.25),
                (.65,4.45,72.89,74.25),
                (.65,2.65,72.89,75)],3.12)


if __name__=='__main__':
 import render
 for flight in (True,False):
  data.clear();lights.clear()
  render.exterior(flight);render.interiors()
  if not clear():sys.exit(1)
  check_liner()
  stair_flights()
  freight()
  if not flight:dispatch()
