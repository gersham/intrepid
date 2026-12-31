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

def work_lights():
 # Soft reflected light from the amber side passages and overhead task fixtures.
 for sign in [-1,1]:
  light('Inspection bounce',(2.911*sign,63.22,1.431),(0,63.87,-.197),131,(.561,.719,1),.39,5.627)
  light('Rear return',(2.886*sign,69.883,1.396),(.122,66.738,-1.601),163,(.91,.925,1),1.571,.498)
  light('Outer rack',(6.353*sign,67.162,2.631),(7.363*sign,67.29,-.43),74,(.723,.849,1),1.774,.398)
  light('Transfer aisle',(6.293*sign,62.112,2.21),(6.723*sign,62.473,-2.351),36,WW,1.154,.299)
  light('Stairhead',(4.484*sign,56.274,2.212),(3.165*sign,56.335,-.332),33,(.72,.81,1),1.21,.481)
  light('Tie down',(4.198*sign,63.93,-.261),(1.242*sign,65.113,-1.822),114,WW,.712,1.204)
 light('Rail spill',(0,59.264,3.10),(0,62.006,-.411),161,(.621,.787,1),2.428,.271)
 light('Aft brow',(0,70.409,3.04),(0,69.061,-1.148),118,(.492,.696,1),3.27,.204)
