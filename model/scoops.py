"""Intrepid's two wing intakes. Three staggered blades retract into each lip.
All dimensions live in a local frame on the swept leading edge, in metres.
Mirrored tracks withdraw along the local wing normal, clearing the jambs.
"""
from kit import *

FIXED='Airframe / Atmosphere processors'
PITCH=.1615
CLEAR=.484
SEAT=.0815
BLADE=.152
# The six slats per wing have to clear the wing skin before they stack.
a,b=SPEC['fuel']['scoopStart'],SPEC['fuel']['scoopEnd']
theta=atan2(beam(b)-beam(a),b-a)
MOTION={FIXED+' / '+('Port' if side<0 else 'Starboard')+(' upper' if s>0 else ' lower')+' shutter '+str(i+1):
        dict(delta=s*(3-i)*PITCH,setback=d*sin(theta),inboard=-side*d*cos(theta),side=side,rank=i,upper=s>0)
        for side in (-1,1) for s in (1,-1) for i,d in enumerate((.292,.204,.107))}
def smooth(t):
 t=min(1.,max(0.,t));return t*t*(3-2*t)
def travel(m,p):
 r=smooth(p/.36)
 return (m['inboard']*r,m['setback']*r,m['delta']*smooth((p-.36)/.64))

def contour(h):
 # Common leading-edge camber of the shutter faces and their surround.
 return .41-.195*h*h
def limits(length):return .441,length-.742

def strip(span,side,key,m):
 a,b=limits(span)
 s=1 if m['upper'] else -1
 i=m['rank']
 part(key)
 mid=s*(SEAT+i*PITCH);lo,hi=mid-BLADE/2,mid+BLADE/2
 def face(x0,x1,z0,z1,color,th=.016,offset=0.,bev=.002):
  pts=[(x,contour(z)+offset,z) for x,z in ((x0,z0),(x0,z1),(x1,z1),(x1,z0))]
  plate(pts,color,th,bev,Y)
 face(a+.008,b-.008,lo,hi,'tungsten',.021)
 span=b-a
 for j in range(3):
  x=a+j*span/3
  face(x+.021,x+span/3-.021,lo+.012,hi-.012,'tile' if j!=1 else 'shell',.005,.0025,.001)
  for u in (x+.078,x+span/3-.078):
   cyl((u,contour(mid)+.002,mid),.014,.006,'iron',Y,12)
  if j==1:
   for shift,width in ((0.,.171),(.234,.042)):
    x0=x+.88+shift
    mark=[(x0+u+z*.421,contour(z)+.004,z) for u,z in
          ((0,lo+.015),(0,hi-.015),(width,hi-.015),(width,lo+.015))]
    plate(mark,'mustard',.003,.0005,Y)
  if j==0 and i==0 and s==1:
   # Stencilling follows the local slope of the pressure face.
   with frame((x+span/6,contour(mid)+.005,mid),pitch=math.degrees(atan2(.39*mid,1))):
    label('INTAKE    /    '+('P 01' if side<0 else 'S 02'),(0,0,0),.078,'stencil',-X*side,Z,1,.158)

def lip(length):
 from atelier_hull import Loft,Skin,Poly,rect,film
 a,b=limits(length)
 # Distances along the swept edge. The two ends merge back into the adjacent
 # flank panels, running from the upper shell to the plated belly.
 section=[]
 roll=[(contour(h),h) for h in (.685,.49,.324,0.,-.324,-.49,-.685)]
 for v in (-.36,0.,length/2,length,length+.66):
  t=max(0.,min(1.,v/length))
  line=[(.041,lerp(1.30,.966,t)),(.214,lerp(1.002,.828,t))]
  line.extend(roll)
  line+=[(.201,lerp(-1.022,-.793,t)),(.032,lerp(-1.298,-.95,t))]
  section.append((v,line))
 with frame(m=basis(Y,X,Z)):
  S=Loft(section,out=(1,0,0),pitch=.76,roll=.057)
  # Lengthen the skins at their outer radius to follow the true station
  # cuts on the forward and aft cheeks of the wing.
  sweep=(beam(SPEC['fuel']['scoopEnd'])-beam(SPEC['fuel']['scoopStart']))/length
  def ends(offset):
   return [(k,offset+d*sweep/sqrt(1-sweep*sweep)) for k,(d,_) in enumerate(section[0][1])]
  field=Poly(ends(-.297)+ends(length+.298)[::-1]).difference(rect(3,a,7,b))
  cuts=[[(0,a),(10,a)],[(0,b),(10,b)],[(1,-.4),(1,length+.7)],[(9,-.4),(9,length+.7)]]
  for t in (1/3,2/3):
   v=a+(b-a)*t
   cuts+=[[(0,v),(3,v)],[(7,v),(10,v)]]
  skin=Skin(S,field,cuts,lambda u,v,i:'tile' if 1<u<9 else 'shell',
            th=.019,lip=.004,gap=.012,corner=.022,name='inlet')
  film(S,field,-.02,'iron')
  # Camber is constant along the span here. Each exposed metal edge of
  # the return fits under the painted lip as a single straight strip.
  for u in (2.91,7.):
   plate(S.lift([(u,a),(u+.09,a),(u+.09,b),(u,b)],-.017),'metal',0,normal=X)
  # Flush ochre witness marks pick out the ends of the intake.
  for x in (a+.18,b-.39):
   for u in (2.,7.1):skin.paint(rect(u,x,u+.85,x+.212),'mustard',.0015)
  for u in (2.47,7.53):
   skin.scribe([(u,a+.52),(u,b-.5)],.008)
 # Pocket floors behind the retracting blades. The inner bevel is visible
 # only with the shutters fully retracted.
 for sign in (-1,1):
  box((length/2,-.234,sign*.535),(length-.05,.569,.115),'iron',.008)
  box((length/2,.026,sign*.518),(length-.17,.054,.053),'tungsten',.007)
  box((length/2,.168,sign*.684),(length-.085,.285,.032),'blueblk',.004)
 # Close both ends all the way from the back wall into the rolled skin.
 # The inner faces stay at the original stops outside the blade sweep.
 jamb=[(-.494,-.685),(-.494,.685)]+[(d-.012,z) for d,z in roll]
 for x,n in ((a-.0005,X),(b+.0005,-X)):
  plate([(x,d,z) for d,z in jamb],'steel',.117,.004,n)
 # Staggered stator vanes and deep backing in a single continuous throat.
 box(((a+b)/2,-.512,0),(b-a+.075,.068,1.123),'void',.017)
 for j in range(15):
  x=a+.11+j*(b-a-.22)/14
  with frame((x,-.223,0),turn=-12):
   # Taper the trailing edge and seat the wear strip in two root shoes.
   prism([(-.009,-.2175),(.009,-.2175),(.029,.136),(.016,.216),
          (-.016,.216),(-.029,.136)],-.4865,.4865,'iron',.006)
   box((0,.216,0),(.034,.031,.959),'metal' if j%7 else 'tungsten',.009)
   for s in (-1,1):
    box((0,.167,s*.451),(.096,.116,.085),'steel',.005)
    if j%7==0:box((0,.232,s*.308),(.022,.004,.071),'mustard')
 for s in (-1,1):
  for j in range(7):
   y=-.41+j*.051
   box(((a+b)/2,y,s*.4675),(b-a,.018,.027),'silt',.004)

def intake(side):
 part(FIXED)
 a=SPEC['fuel']['scoopStart'];b=SPEC['fuel']['scoopEnd']
 with along((beam(a),a,1.25),(beam(b),b,1.25)) as length:
  with frame(m=basis(X,-Y,Z)):
   lip(length)
   for key,m in MOTION.items():
    if m['side']==side:
     # The stencil and pin heads fit inside the nominal flow surface too.
     with frame((0,-.0085,0)):strip(length,side,key,m)
 part(FIXED)

def attach():
 for key,m in MOTION.items():
  if key not in groups:continue
  collection=groups[key]
  items=list(collection.objects)
  obj=bpy.data.objects.new(key.split(' / ')[-1],None)
  obj.empty_display_type='PLAIN_AXES';obj.empty_display_size=.066
  obj['scoopTravel']=m['delta']
  obj['scoopRecess']=m['setback']
  obj['scoopInboard']=m['inboard']
  collection.objects.link(obj)
  for item in items:item.parent=obj

def pose(progress,frame=None):
 for key,m in MOTION.items():
  obj=bpy.data.objects.get(key.split(' / ')[-1])
  if obj is None:continue
  obj.location.x,aft,dz=travel(m,progress)
  obj.location.y=-aft
  obj.location.z=dz
  if frame is not None:
   for k in (0,1,2):obj.keyframe_insert('location',index=k,frame=frame)

