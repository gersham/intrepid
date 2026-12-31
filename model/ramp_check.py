"""Packaging tests on the model, in metres. These are geometric tests,
not a dynamics model. The eight wheels can rock about the crest of the leaf.
"""
from math import sqrt,cos,sin,tan,degrees
import numpy as np
from kit import SHIP as SPEC,data,frame,SHIFT,loft_section
from mathutils.bvhtree import BVHTree
from ramp_motion import STATION,DECK,DOWN,STOW,HEAD,STAGES,RAMP,solve,A1,MAXIMUM,WIDTH,EDGE,PIN,WEB,GASKET,PAN,LAND,CREST,CREST_RUN,profile,TOE,toe,toe_height,LAY,PLATE
from scipy.optimize import brentq

APC='Vehicle deck / Survey APC'
RADIUS=.566
FACE=.034
WHEELS=[-2.69+1.79*k for k in range(4)]
GROUND=SPEC['groundElevation']
def wheel_z(y):
 # Height of a wheel centre rolling over the crest radius. Rise to the
 # raised grip bars along the arc, then run down to the toe.
 r=RADIUS+FACE
 s=y-STATION;t=s+CREST_RUN
 if t<=0:return DECK+r
 end=(CREST+r)*sin(-DOWN)
 if t<end:
  q=t/end
  return DECK-CREST+sqrt((CREST+r)**2-t*t)+(.015/cos(DOWN))*q*q*(3-2*q)
 return max(GROUND+RADIUS,DECK+tan(DOWN)*s+(r+.015)/cos(DOWN),DECK+toe_height(s,r+.010))
def pose(station):
 def pairs(a):
  h=[wheel_z(station+t*cos(a))-t*sin(a) for t in WHEELS]
  return max(h[:2]),max(h[2:])
 def gap(a):
  a0,a1=pairs(a)
  return a1-a0
 a=brentq(gap,DOWN-.05,.05)
 return a,max(pairs(a))

def boxes(parts,lo=None,hi=None):
 vertices=[];faces=[];labels=[]
 for (p,m,*_),(v,f,_) in data.items():
  if not v or not parts(p):continue
  xyz=np.asarray(v)*[1.,-1.,1.]
  if lo is not None:
   if (xyz.max(0)<lo).any() or (xyz.min(0)>hi).any():continue
   outside=np.packbits(np.hstack((xyz<lo,xyz>hi)),axis=1)[:,0].tolist()
   def hit(face):
    mask=255
    for i in face:
     mask&=outside[i]
     if not mask:return True
    return False
   f=[q for q in f if hit(q)]
  if not f:continue
  start=len(vertices)
  vertices.extend(xyz.tolist())
  faces.extend([tuple(i+start for i in q) for q in f])
  labels.extend([(p,m)]*len(f))
 return np.asarray(vertices),faces,labels
def bvh(mesh):
 return BVHTree.FromPolygons(mesh[0].tolist(),mesh[1])
def rotate(p,a):
 x,y,z=p.T
 return np.c_[x,y*cos(a)-z*sin(a),y*sin(a)+z*cos(a)]
def compare(static,start,end,mesh_at):
 import os
 scene=bvh(static)
 labels=static[2]
 for v in np.linspace(*start):
  m=mesh_at(v)
  for i,j in scene.overlap(bvh(m)):
   pair=(labels[i],m[2][j])
   if pair not in end:
    p=m[0][list(m[1][j])]
    end[pair]=(round(float(v),3),np.round(p.mean(0),3).tolist())
    if os.environ.get('EXPLAIN'):
     q=static[0][list(static[1][i])]
     print('CONTACT',pair,'at',round(float(v),3),'fixed',q.min(0).round(3),q.max(0).round(3),'moving',p.min(0).round(3),p.max(0).round(3),flush=True)
def plate_at(v,down):
 o=np.array([0.,STATION,DECK]);(y,z),a=toe(down);(y1,z1),a1=toe(1.)
 return rotate(v-o-[0,y1,z1],a-a1)+o+[0,y,z]
def fold():
 """The toe plate against the leaf and the apron, through the whole travel."""
 v,f,l=boxes(lambda p:p==TOE)
 lv,lf,ll=boxes(lambda p:p==RAMP)
 o=np.array([0.,STATION,DECK])
 # Lugs and pins turn inside one another. Test everything beyond the knuckles.
 far=[j for j,q in enumerate(f) if (v[list(q),1]-STATION-toe(1.)[0][0]).min()>.075]
 f,l=[f[j] for j in far],[l[j] for j in far]
 hits={};ground=[];reach=0.
 for down in np.linspace(0.,1.,201):
  u=plate_at(v,down);ground.append(u[:,2].min()-GROUND)
  reach=max(reach,u[:,1].max()-STATION)
  # Bring the plate into the frame of the lowered leaf.
  w=rotate(u-o,(DOWN-STOW)*(1-down))+o
  for i,j in bvh((lv,lf,ll)).overlap(bvh((w,f,l))):hits.setdefault((ll[i][1],l[j][1]),(round(float(down),3),np.round(w[list(f[j])].mean(0)-o,3).tolist()))
 print('Toe plate: lies at %.2f deg, tip %.3f m beyond the leaf, reach in travel %.3f m, least height in travel %.4f m, contacts'%(
  degrees(LAY),v[:,1].max()-STATION-sqrt(5.70087712549569**2-2.5**2),reach,min(ground)),hits,flush=True)
 assert not hits and min(ground)>-.0005 and ground[-1]<.006
def swing():
 # Isolate separate moving members from the jamb and surrounding overhang.
 # Deliberate contact at co-axial mounting pins is outside the aperture.
 fixed=boxes(lambda p:p not in STAGES and p not in (RAMP,TOE,GASKET) and not p.startswith(APC),
     [-WEB,STATION+.32,GROUND+.01],[WEB,STATION+6.,2.1])
 for name in (RAMP,TOE,*STAGES):
  v,f,l=boxes(lambda p:p==name)
  def part_at(t):
   a=DOWN+(STOW-DOWN)*t
   if name==RAMP:
    o=np.array([0.,STATION,DECK])
    u=rotate(v-o,a-DOWN)+o
   elif name==TOE:u=plate_at(v,1-t)
   else:
    b,L=solve(a)
    u=rotate(v-HEAD,b-A1)+HEAD+np.array([0.,cos(b),sin(b)])*((L-MAXIMUM)*STAGES[name])
    # A few vertices on opposite sides of the opening would also leave
    # room for an erroneous cross-brace. Test the full triangles for
    # that case once, then check each ram through the complete sweep.
    if t==0:assert all((v[list(face),0]>0).all() or (v[list(face),0]<0).all() for face in f),name
    assert np.min(abs(u[:,0]))>=EDGE+.15,(name,t)
   return u,f,l
  hits={}
  compare(fixed,(0.,1.,91),hits,part_at)
  print(name,len(hits),list(hits.items())[:12],flush=True)
  assert not hits,name
def seal():
 # Cast against the actual closed triangles, in the plane of the inclined
 # door. Check the whole rectangle, including the part behind both rams.
 from ramp_motion import LENGTH as length
 from mathutils import Vector
 origin=np.array([0.,STATION,DECK])
 def posed(name,angle):
  v,f,m=boxes(lambda p:p==name)
  return bvh((rotate(v-origin,-angle),f,m))
 leaf=posed(RAMP,DOWN)
 rubber=posed(GASKET,STOW)
 frame=posed(LAND,STOW)
 def height(mesh,x,y,reverse=False):
  d=1 if reverse else -1
  point=mesh.ray_cast(Vector((x,y,-d*.55)),Vector((0,0,d)),1.1)[0]
  return point[2] if point is not None else None
 across=np.linspace(-PAN+.012,PAN-.012,401)
 along=np.linspace(.014,length-.014,293)
 for y in along:
  for x in across:assert height(leaf,x,y) is not None,('hole through raised leaf',x,y)
 # The same tread-side ray must touch gasket before it reaches hard metal.
 # Follow the continuous seal more finely than the inner lip width.
 contact=[]
 edge=PAN-.018
 def landing(x,y):
  a=height(leaf,x,y);b=height(rubber,x,y,True);c=height(frame,x,y,True)
  assert None not in (a,b,c) and b<=a<c,('unseated gasket',x,y,a,b,c)
  contact.append(a-b)
 for y in np.linspace(.018,length-.088,581):
  for side in (-1,1):landing(side*edge,y)
 for x in np.linspace(-edge,edge,783):landing(x,length-.088)
 # The heel turns about a transverse wiper, with no fixed bar over the tyre path.
 for x in across:
  y=.012
  a=height(leaf,x,y)
  b=height(rubber,x,y,True)
  assert b is not None and b<=a,('heel leak',x,a,b)
 print('Raised ramp:',len(across)*len(along),'leaf rays,',len(contact)+len(across),
       'seal samples, no openings. Side/toe compression (mm)',np.round(np.array([min(contact),max(contact)])*1000,1),flush=True)
def min_reach(p):
 return np.min([np.hypot(p[:,1]-y,p[:,2]) for y in WHEELS],0)
def drive():
 # The deck clamps, wedges, tie-downs and their removable fittings have been released.
 # Tyres touch the deck intentionally. Their tread contact is not a collision.
 fixed=boxes(lambda p:not p.startswith(APC),[-1.63,59.,GROUND-.01],[1.63,86.+SHIFT,2.08])
 v,raw,materials=boxes(lambda p:p==APC)
 v-=[0,SPEC['apcStation'],DECK+FACE+RADIUS]
 use=[j for j,q in enumerate(raw) if min(v[i,2] for i in q)>-RADIUS+.092]
 used=np.unique([i for j in use for i in raw[j]])
 idx=np.zeros(len(v),dtype=np.int32);idx[used]=np.arange(len(used))
 v=v[used];f=[tuple(idx[i] for i in raw[j]) for j in use];m=[materials[j] for j in use]
 def car_at(station):
  a,height=pose(station)
  return rotate(v,a)+[0.,station,height],f,m
 hits={}
 compare(fixed,(SPEC['apcStation'],81.5+SHIFT,351),hits,car_at)
 # The apron is not part of the ship, so the sweep above cannot see it. Measure the
 # hull against the true running surface, from the bay deck to the ground.
 hull=np.unique(np.vstack([np.linspace(v[q[k-1]],v[q[k]],12) for q in f for k in range(len(q))
                 if min(v[q[k]][2],v[q[k-1]][2])<.35]).round(3),axis=0)
 # Tyres and hubs roll on the surface. Leave them out.
 hull=hull[~((abs(hull[:,0])>.95)&(min_reach(hull)<RADIUS+FACE+.02))]
 grid=np.linspace(-14.,16.,6001);floor=np.array([profile(s) for s in grid])
 zones=dict(belly=(abs(hull[:,1])<2.7)&(abs(hull[:,0])<.95),bow=hull[:,1]>2.7,stern=hull[:,1]<-2.7)
 room={k:(9.,0.) for k in zones}
 for station in np.arange(STATION-5.,STATION+9.5,.05):
  a,height=pose(station)
  w=rotate(hull,a)+[0.,station,height]
  gap=w[:,2]-DECK-np.interp(w[:,1]-STATION,grid,floor)
  for k,use in zones.items():room[k]=min(room[k],(round(float(gap[use].min()),3),round(float(station-STATION),2)))
 print('Least room over the crest and at the toe (m, station from hinge)',room,flush=True)
 assert room['belly'][0]>.22 and room['bow'][0]>.06 and room['stern'][0]>.10,room
 arms=boxes(lambda p:p in STAGES)[0]
 width=2*abs(arms[:,0]).min()
 vehicle=boxes(lambda p:p==APC)[0]
 vehicle_width=np.ptp(vehicle[:,0])
 print(f'Minimum clear width at actuators {width:.4f}, vehicle {vehicle_width:.4f}, per side {(width-vehicle_width)*.5:.4f}',flush=True)
 print('Drive off',len(hits),list(hits.items())[:20],flush=True)
 assert abs(WIDTH-6.4)<.0001
 assert width>=WIDTH+.30,'A moving strut projects onto the driving surface'
 assert (width-vehicle_width)*.5>1.6
 assert not hits
if __name__=='__main__':
 import render,hangar
 render.exterior(False)
 with frame((0,SHIFT,0)):hangar.build()
 import tank_art,structure
 with loft_section():structure.stern()
 tank_art.build('T')
 print('Built',len(data),flush=True)
 swing()
 fold()
 seal()
 drive()
