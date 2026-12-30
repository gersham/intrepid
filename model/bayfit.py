"""The load bay is a welded pressure vessel. Recessed wall chases, flanged
frames, flush anchors and an overhead trolley keep the clear aisles usable."""
from interior import *
from share import shared
from press import aperture,fillet,spun,shell,corners

F,A=SPEC['bayStairs']['aft'],SPEC['stations'][-1]
W=SPEC['bayWidth']/2
Z0=SPEC['bayElevation']
ACCESS=SPEC['cargoAccess']
OUT=SPEC['cargoEdge']
END=SPEC['cargoEnd']
CENTRE=SPEC['apcStation']

def folded_frame(y):
 # Roll-formed I section with a generous continuous haunch at the ceiling.
 # The flanges and waist follow the same swept spine.
 def rib(r,width,thick,mat,offset=0):
  curve=[(W-.233,-2.431,0),(W-.233,-2.381,0),(W-.233,1.147,0)]
  for j in range(1,17):
   t=j*pi/32
   curve.append((W-.233-r+r*cos(t),1.147+r*sin(t),t))
  curve.extend([(W-.26-r,1.147+r,pi/2),(.01,1.147+r,pi/2)])
  sides=corners(thick,width,min(.009,.21*thick),2)
  rows=[[(x+cos(a)*(h+offset),y+v,z+sin(a)*(h+offset)) for h,v in sides] for x,z,a in curve]
  shell(rows,mat)
 rib(1.048,.083,.328,'navy')
 rib(1.048,.258,.044,'metal',-.15)
 rib(1.048,.216,.042,'iron',.15)
 rib(1.048,.112,.014,'titanium',-.174)
 # The frame foot sits outside the two-metre path even at full width.
 for z in (-2.358,1.047):
  fillet((W-.264,y,z),.59,.484,.176,.053,'iron',.016,3)
  for j in (-1,1):
   for k in (-1,1):fastener((W-.264+j*.204,y+k*.16,z+.087),Z,.026)
 for j in (-1,1):
  for a in [.19,.48,.785,1.09,1.38]:
   x=W-1.281+1.048*cos(a);z=1.147+1.048*sin(a)
   cyl((x,y+.051*j,z),.066,.031,'steel',Y,18,.006)
   cyl((x,y+.073*j,z),.037,.017,'nickel',Y,6,.003)
 for z in (-1.749,-1.664):
  box((W-.427,y,z),(.015,.238,.039),'safety',.004)

def bayhousing(n,c):
 fillet((0,0,-.062),.72,.251,.149,.066,'iron',.023,4)
 aperture((0,0,0),.687,.202,[(0,0,.049),(.021,.008,.048),(.032,.024,.035),(.014,.036,.024)],'nickel',4)
 fillet((0,0,.017),.627,.145,.016,.026,'void',.005,3)
 for k in range(n):
  x=(k-(n-1)/2)*.586/n
  fillet((x,0,.032),.587/n-.013,.107,.009,.019,'softL' if c==DAY else 'silkL',.003,3)
def baylight(p,target,w,n=4,c=DAY,angle=51):
 v=(V(target)-V(p)).normalized();u=Y-v.dot(Y)*v
 if u.length<.001:u=X
 u.normalize()
 with frame(p,m=basis(u,v.cross(u),v)):
  shared('Bay light %d %s'%(n,'day' if c==DAY else 'warm'),lambda:bayhousing(n,c))
  light('Bay pool',(0,0,.117),(0,0,3.3),w*2.86,c,.093,kind='SPOT',spot=angle)
  light('Bay diffuser',(0,0,.064),(0,0,3.3),w*.057,c,.613,.116)

def side_locker(y,l,serial,side):
 # Service panels with continuous skirts, shaped wells and paired recessed pulls.
 with frame((W-.062,y,0),turn=90):
  fbox((0,0,-.018),l-.061,4.661,.104,'blueblk',.018,.137)
  with frame((0,.063,-.524),m=basis(X,Z,Y)):
   aperture((0,0,0),l-.236,2.771,[(0,0,.202),(.057,.03,.194),(.067,.054,.181),(.069,.093,.159),(.027,.127,.118)],'metal',6)
   fillet((0,0,.029),l-.472,2.535,.042,.116,'resin',.012)
   for i in [-1,1]:
    x=i*(l/2-.408)
    fillet((x,-.269,.061),.106,.473,.061,.043,'black',.009,4)
    fillet((x,-.261,.096),.053,.243,.031,.024,'titanium',.008)
    box((x,-.113,.098),(.047,.021,.021),'safety',.002)
    for t in [-1,1]:fastener((x,1.12*t,.053),Z,.016)
   if serial==1:
    label('EQUIPMENT',(0,.693,.057),.076,'shell',X*side,Y,1,.186)
    for t in range(2):
     fillet((0,.38-t*.146,.056),.754,.092,.018,.046,'carbon',.004,4)
   if serial==0 or serial==3:
    label('BAY',(0,.404,.057),.108,'silt',X*side,Y,1,.212)
    label('02',(0,.027,.057),.566,'wall2',X*side,Y,1,.025)
  p=l-.392
  for h in (-2.052,1.054):
   fbox((0,.156,h),p,.297,.179,'black',.017,.044)
   for j in [-1,0,1]:
    with frame((0,.25,h+j*.074),pitch=13):box((0,0,0),(p-.119,.072,.028),'titanium',.008)
  # Colour is reserved for service type, catches and warning paint.
  box((0,.141,-1.774),(p-.073,.072,.062),'burnt',.008,.015)
  fbox((0,.09,1.718),l-.157,.83,.129,'iron',.025,.079)
  for j in range(4):
   cyl((0,.19,1.411+.132*j),.062,l-.108,['cu','metal','rubber','rubber'][j],X,12)
   for i in [-1,1]:cyl((i*(l*.5-.43),.191,1.411+.132*j),.075,.047,'rim',X,12,.007)
  if serial in (0,3):
   strip(0,.259,-2.229,p*.72,'coveL',False,.037)
   light('Side sill',(0,.297,-2.202),(0,.581,-2.5),7,WW,p*.7,.05)
  if serial==1:
   with frame((0,.142,-.349)):
    monitor((0,.007,.182),min(.72,l-.88),6,'black')
    grab(-.359,.013,-.211,.429,'safety',False)
    rocker((.261,.08,-.25),'tealL')

def tunnel(side):
 # Main wall material returns inside the freight passage, unbroken above it.
 with frame((W*side,ACCESS,Z0),turn=90*side):
  door(2.,'FREIGHT    /    '+('P' if side<0 else 'S'),True,dark=True)
  for j in (-1,1):
   rocker((1.311*j,.208,1.362),'amberL')
   if ACCESS+1.578<A or j*side<0:grab(1.436*j,.129,1.114,.691,'safety')
  fbox((0,.043,3.417),2.727,1.682,.143,'navy',.026,.169)
  label('P' if side<0 else 'S',(-.531,.13,3.442),.671,'tile',X,Z,1)
  label('FREIGHT',(.307,.131,3.535),.199,'shell',X,Z,1)
  label('D E C K    0 2',(.31,.131,3.205),.081,'safety',X,Z,1)
  strip(0,.142,2.807,2.052,'coveL',False,.026)
  baylight((0,.397,2.508),(0,.975,.1),106,c=WW,angle=64)
  for s in (-1,1):
   box((1.298*s,.037,3.56),(.129,.289,2.181),'iron',.023,.043)
   box((1.297*s,.186,3.341),(.073,.022,1.733),'burnt',.004)

def deck():
 flatdeck([(-W,F),(W,F),(W,A),(-W,A)],z=Z0,mat='carbon')
 floorfield(-W,W,F,A,z=Z0,w=1.82,l=1.77,mat='nonslip')
 for sign in [-1,1]:
  with frame(mirror=sign):
   # Recessed rails. Flush fittings only in the walkways.
   for x in [1.916,3.612]:
    box((x,CENTRE,Z0+.002),(.177,A-F-.241,.009),'titanium',.002,.039)
    box((x,CENTRE,Z0+.006),(.11,A-F-.269,.007),'black',.002,.036)
    for j in range(16):
     y=57.486+j*.871
     cyl((x,y,Z0+.009),.078,.006,'metal',Z,20,.002)
     ring((x,y,Z0+.014),.064,.045,.009,'rim',Z,20,.002)
     cyl((x,y,Z0+.014),.045,.005,'void',Z,16)
     box((x,y,Z0+.018),(.082,.022,.009),'rim',.002,.003)
   for x,dx in [(2.061,.051),(2.135,.012),(3.812,.033)]:
    box((x,CENTRE,Z0+.006),(dx,13.312,.005),'safety' if x<3 else 'paint')
   for j in range(8):
    y=57.94+j*1.73
    fillet((3.972,y,Z0+.004),.151,1.472,.011,.046,'metal',.004,3)
    for k in range(10):box((3.97,y+(k-4.5)*.14,Z0+.011),(.097,.061,.009),'void',.002,.012)
   for y in (58.43,69.17):
    for j in range(6):
     bar((2.241+j*.207,y-.105,Z0+.012),(2.384+j*.207,y+.113,Z0+.012),.077,.007,'safety',.001)
   for y in [59.66,68.35]:
    box((1.214,y,Z0+.007),(1.071,.055,.008),'safety',.002)
 for y in [58.131,69.932]:
  for k in range(3):
   x=(k-1)*.43
   bar((x-.172,y-.1,Z0+.009),(x,y+.103,Z0+.009),.072,.008,'safety')
   bar((x+.172,y-.1,Z0+.009),(x,y+.103,Z0+.009),.072,.008,'safety')
 label('KEEP    CLEAR',(0,69.217,Z0+.01),.182,'tile',X,-Y,1,.248)

def overhead():
 # Isolated moving hoist and twin load rails. Dark recesses between light pools.
 for side in (-1,1):
  with frame(mirror=side):
   for x in [.14,.332,.554,2.912,3.14,3.316]:
    cyl((x,CENTRE,2.397),.071,13.945,'titanium' if x==.554 else 'black',Y,16)
   for x in [1.53,2.734]:
    box((x,CENTRE,2.331),(.167,13.865,.202),'iron',.012)
    box((x,CENTRE,2.202),(.256,13.886,.047),'titanium',.01)
   for y in [60.221,62.551,65.643,67.887]:
    with frame((0,y,0)):shared('Hold frame',lambda:folded_frame(0))
   for j,y in enumerate([58.846,61.392,64.034,66.977,69.529]):
    box((2.126,y,2.397),(.922,2.244,.154),'resin',.021,.123)
    box((.984,y,2.389),(.43,2.238,.136),'iron',.023,.057)
    if j in (0,2,4):
     baylight((2.025,y,2.156),(1.94 if j==2 else .724,y-.298,-1.324),612 if j!=2 else 725,5,DAY,49)
    else:
     baylight((3.81,y,1.622),(2.391,y,-1.937),537,3,WW,41)
    if j:hose([(4.327,y-.97,1.852),(4.172,y-.372,1.654),(4.156,y+.462,1.612),(4.285,y+1,1.796)],.061,'rubber',10)
   # Continuous track edges and low egress lines.
   box((1.541,CENTRE,1.937),(.109,13.794,.151),'steel',.022)
   box((1.538,CENTRE,1.853),(.202,13.782,.056),'metal',.008)
   box((1.434,CENTRE,1.872),(.014,13.687,.042),'brass',.002)
  with frame((1.47*side,58.469,1.799)):
   fillet((0,0,0),.612,.931,.314,.143,'burnt',.039)
   for j in [-1,1]:cyl((0,.282*j,.05),.12,.641,'metal',X,22,.009)
 box((0,58.467,1.834),(3.723,.361,.322),'steel',.019,.073)
 box((0,58.662,1.772),(2.642,.04,.112),'safety',.009,.016)
 with frame((-.36,58.47,1.631)):
  cyl((0,0,0),.197,.722,'black',Y,28,.016)
  for i in (-1,1):
   cyl((.071*i,0,-.266),.017,.224,'titanium',Z,12)
   ring((0,.375*i,0),.194,.103,.047,'iron',Y,20,.007)
  ring((0,0,-.416),.107,.077,.067,'safety',Y,28,.007)


def work_lights():
 # Soft reflected light from the amber side passages and overhead task fixtures.
 for sign in [-1,1]:
  light('Inspection bounce',(2.911*sign,63.22,1.431),(0,63.87,-.197),131,(.561,.719,1),.39,5.627)
  light('Rear return',(2.886*sign,69.883,1.396),(.122,66.738,-1.601),163,(.91,.925,1),1.571,.498)
  light('Outer rack',(5.325*sign,67.162,1.471),(6.363*sign,67.29,-.43),74,(.723,.849,1),1.774,.398)
  light('Transfer aisle',(5.293*sign,62.112,.95),(5.723*sign,62.473,-2.351),36,WW,1.154,.299)
  light('Stairhead',(4.484*sign,56.274,2.212),(3.165*sign,56.335,-.332),33,(.72,.81,1),1.21,.481)
  light('Tie down',(4.198*sign,63.93,-.261),(1.242*sign,65.113,-1.822),114,WW,.712,1.204)
 light('Rail spill',(0,59.264,1.897),(0,62.006,-.411),161,(.621,.787,1),2.428,.271)
 light('Aft brow',(0,70.409,1.912),(0,69.061,-1.148),118,(.492,.696,1),3.27,.204)
