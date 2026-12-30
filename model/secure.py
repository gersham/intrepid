"""Restraints for the parked survey vehicle. All signed station offsets are
relative to the vehicle centre. The clearance audit includes every protrusion."""
from kit import *
from press import fillet
TIES='Vehicle deck / Survey APC / Restraints'
def link(x,pitch,phase,wire=.0098,material='titanium'):
 # Oval links alternate planes. Pitch is adjusted for each tensioned run.
 r=wire*2.32
 d=(pitch+2.03*wire)*.5-r
 verts=[];faces=[];n=14;m=8
 for i in range(n):
  a=(i%7/6-.5)*pi+(pi if i>=7 else 0)
  u,v=cos(a),sin(a)
  for j in range(m):
   t=j*tau/m;b=r+wire*cos(t);q=wire*sin(t)
   y=b*v*cos(phase)-q*sin(phase)
   z=b*v*sin(phase)+q*cos(phase)
   verts.append((x+b*u+(d if i<7 else -d),y,z))
   p=i*m+j;p2=(i+1)%n*m+j;t2=(j+1)%m
   faces.append((p,p2,p2-j+t2,p-j+t2))
 geom(verts,faces,material,smooth=True)
def dock(p,r=.109):
 x,y,z=p
 with frame((x,y,.002)):
  cyl((0,0,.002),r+.018,.014,'steel',Z,32,.003)
  ring((0,0,.01),r,r-.027,.015,'metal',Z,32,.003)
  cyl((0,0,.011),r-.026,.009,'void',Z,32,.003)
  for j in range(6):
   with frame(turn=j*60):fastener((r-.014,0,.018),Z,.007)
  for k in [-1,1]:box((.052*k,0,.032),(.031,.076,.047),'iron',.006,.008)
  cyl((0,0,.052),.017,.159,'rim',X,12,.003)
  # Pivoting ring connects to the hook at the foot of each tensioner.
  torus((0,0,.081),.045,.013,'titanium',Y,20,8)
def body(length,handed):
 # Short, machined take-up body. The handle and keeper sit on top.
 with frame((length*.48,0,0)):
  cyl((0,0,0),.045,length*.79,'iron',X,16,.004)
  for k in [-1,1]:
   x=k*length*.347
   cyl((x,0,0),.051,.046,'metal',X,10,.004)
   cyl((x+.029*k,0,0),.037,.024,'black',X,16,.003)
   cyl((x+.046*k,0,0),.025,.066,'rim',X,16,.003)
   for i in range(3):ring((x+(.051+i*.007)*k,0,0),.029,.024,.003,'steel',X,12)
  cyl((-.018,0,0),.063,.123,'safety',X,12,.004)
  cyl((-.014,0,0),.067,.066,'steel',X,16,.004)
  for j in range(16):
   with frame(roll=j*22.5):box((-.014,.068,0),(.044,.012,.012),'titanium',.002)
  cyl((-.04,0,.053),.028,.149,'metal',Y,12,.004)
  for k in (-1,1):
   bar((-.036,.044*k,.045),(.069,.033*k,.074),.022,.03,'safety',.004)
   cyl((-.04,k*.068,.053),.018,.022,'black',Y,8,.002)
  bar((.044,0,.074),(.214,.0,.059),.053,.025,'safety',.005)
  box((.178,0,.067),(.082,.057,.034),'rubber',.006,.013)
  fastener((.058,0,.089),Z,.013)
def restrain(start,end,handed):
 # The projected eye is 12 cm above the finished cargo floor.
 dock(start)
 a,b=V(start),V(end)
 u=(b-a).normalized();v=Z.cross(u).normalized()
 distance=(b-a).length
 with frame(a,m=basis(u,v,u.cross(v))):
  # The deck hook and the clevises swivel with the tie, not the vehicle.
  torus((.019,0,0),.034,.013,'nickel',Y,18,7)
  cyl((.079,0,0),.019,.1,'metal',X,16,.004)
  for k in (-1,1):
   bar((.074,.017*k,0),(.142,.039*k,0),.024,.041,'steel',.004)
  length=.303
  with frame((.119,0,0),roll=-9*handed):body(length,handed)
  first=.119+length+.023
  last=distance-.045
  for x in [first,last]:
   torus((x,0,0),.029,.012,'titanium',Y,16,7)
   cyl((x,0,0),.014,.103,'rim',Y,14,.002)
   for k in [-1,1]:cyl((x,k*.045,0),.018,.02,'steel',Y,8,.002)
  cyl((last+.034,0,0),.022,.072,'metal',X,14,.003)
  count=max(2,round((last-first-.043)/.072))
  pitch=(last-first-.043)/count
  for i in range(count):
   link(first+.0215+(i+.5)*pitch,pitch,pi/2*(i%2)+.16*handed,.0107,'titanium' if i%4 else 'rim')
  torus((distance-.002,0,0),.043,.014,'rim',Y,20,7)
def wedge():
 # Chock profiled to the 1.13 m tyre, with two replaceable traction pads.
 box((0,.089,.027),(.437,.535,.048),'black',.008,.047)
 with frame(m=basis(Y,Z,X)):
  p=[(-.147,.035),(.274,.035),(.309,.084),(.237,.256),(.168,.288),(.087,.263),(-.018,.149),(-.134,.074)]
  prism(p,-.181,.181,'safety',.013)
  for k in [-1,1]:
   prism([(-.041,.081),(.227,.081),(.191,.226),(.122,.217)],.181*k,.187*k,'iron',.003)
   for y in [.055,.17]:cyl((y,.114,.19*k),.02,.012,'titanium',Z,8,.003)
   box((.171,.281,.063*k),(.07,.026,.064),'black',.004)
 for i in range(5):
  q=i/5
  bar((-.137,.004+.096*q,.166+.108*q),(.137,.004+.096*q,.166+.108*q),.031,.015,'grip',.003)
 for k in [-1,1]:
  fastener((k*.172,.288,.054),Z,.024)
  tube((k*.10,.27,.089),(k*.10,.339,.161),.014,'steel',12)
 tube((-.102,.339,.161),(.102,.339,.161),.016,'steel',12)
def side_lock(k):
 # Short over-centre clamp, with a bolted seat at the empty inter-axle space.
 with frame((1.601,1.904,.0)):
  box((0,0,.027),(.246,.312,.054),'steel',.009,.051)
  box((0,0,.057),(.168,.215,.052),'iron',.007,.03)
  for a in (-1,1):
   for b in [-1,1]:fastener((a*.086,b*.097,.056),Z,.014)
   box((0,.059*a,.106),(.13,.036,.136),'metal',.009,.028)
  cyl((0,0,.146),.031,.202,'nickel',Y,14,.003)
 a=V((1.603,1.904,.148));b=V((1.453,1.793,.681))
 tube(a,b,.038,'metal',16,bv=.005)
 for p,q,r,m in [(.08,.24,.054,'black'),(.17,.63,.062,'safety'),(.60,.68,.067,'steel'),(.71,.91,.035,'nickel')]:
  tube(lerp(a,b,p),lerp(a,b,q),r,m,16,bv=.006)
 for sign in [-1,1]:
  bar(b+Y*.049*sign,a*.216+b*.784+Y*.05*sign,.031,.036,'iron',.006)
  box((1.46,1.793+.065*sign,.681),(.143,.038,.177),'olive2',.013,.021)
 cyl(b,.049,.236,'steel',Y,16,.006)
 cyl(b+Y*.115,.039,.028,'rim',Y,8)
 bar((1.621,1.893,.254),(1.572,1.839,.484),.038,.033,'iron',.004)
def build():
 part(TIES)
 for fore in (-1,1):
  for side in (-1,1):
   with frame((0,SPEC['apcStation'],SPEC['bayElevation']),m=basis(X*side,Y*fore,Z)):
    # Tie the crossed pair to separate pins so they pass clear at the centre.
    h=.793+.064*side
    box((.78,3.863,.816),(.278,.188,.242),'olive',.022,.043)
    for j in (-1,1):
     box((.779+j*.146,3.936,.817),(.046,.184,.231),'steel',.011,.02)
     fastener((.784+j*.143,4.029,.828),Y,.021)
    cyl((.779,3.999,.812),.044,.394,'safety',X,20,.006)
    for j in (-1,1):
     cyl((.779+j*.183,3.999,.812),.057,.04,'steel',X,12,.003)
    torus((.693,3.984,h),.067,.017,'titanium',X,22,8)
    torus((.86,3.998,.793),.052,.017,'titanium',X,20,8)
    restrain((-.951,4.342+.049*side,.119),(.684,4.027,h),side)
    restrain((1.522,4.287,.119),(.861,4.04,.773),-side)
    with frame((1.309,3.034 if fore<0 else 3.024,0)):wedge()
    side_lock(side)

