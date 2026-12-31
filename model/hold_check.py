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
 # Measure the first physical barrier holding the other three edges at 2 m.
 for k,sign,desc in [(0,-1,'port'),(0,1,'starboard'),(1,-1,'fore'),(1,1,'aft')]:
  a,b=lo.copy(),hi.copy()
  if sign<0:a[k]-=1.6
  else:b[k]+=1.6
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

def freight():
 from freight import RIG
 from ramp_check import bvh,boxes
 # In the patrol fit, both forward stations carry one locked pair. Verify
 # the actual meshes leave the cross-door and receiving lane walkable.
 for role in ('seat','lower','upper'):
  assert sorted(r['slot'] for r in RIG.values() if r['role']==role and r['locked'])==['P1','P2','S1','S2']
 assert sum(r['role'] in ('lower','upper') for r in RIG.values())==8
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
   assert hit is None,('patrol freight access',side,hit)
  for x in (mid-1.21,mid,mid+1.21):
   for z in (-2.35,.1,2.91):
    p=hold.ray_cast((sign*x,60.23,z),(0,1,0),19.61)[0]
    assert p is None,('freight divider',side,p)
  # The permanent bulkhead is separate from the pallet fittings. Sample
  # it on either side of the access door from inside the vehicle hold.
  walls=bvh(boxes(lambda p:p=='Vehicle deck / Hold'))
  for y in (62.7,64.4,68.1,70.1,72.1,74.71):
   for z in (-2.12,-.3,1.43):
    p=walls.ray_cast((4.46*sign,y,z),(sign,0,0),1.22)[0]
    assert p is not None,('missing hold bulkhead',side,y,z)
  for y in (SHIP['cargoAccess']-.76,SHIP['cargoAccess'],SHIP['cargoAccess']+.76):
   for z in (-2.13,-1.37,-.77):
    assert walls.ray_cast((4.75*sign,y,z),(sign,0,0),1.64)[0] is None,('aft cargo access',side,y,z)
 print('8 TEU locked, both receiving lanes accessible, vehicle bulkheads retained.')

if __name__=='__main__':
 import render
 for flight in (True,False):
  data.clear();lights.clear()
  render.exterior(flight);render.interiors()
  if not clear():sys.exit(1)
  check_liner()
  freight()
