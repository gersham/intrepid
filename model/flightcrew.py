"""Ground crew in worn hard/soft suits. The path along each joint is in metres."""
from kit import *
from press import fillet,spun,shell,aperture
from shellwork import panel
from interior import fbox,indicator,wallGrille,fastener
from living import pad
from eva import helmet
@contextlib.contextmanager
def axis(a,b):
 z=(b-a).normalized()
 x=Y.cross(z).normalized()
 if x.length<.3:x=X
 with frame(a,m=basis(x,z.cross(x),z)):yield (b-a).length

def textile(a,b,radii,m='strap',phase=0.):
 # Fold length and amplitude grow under compression and gather against a seal.
 with axis(a,b) as length:
  rows=[]
  for j in range(34):
   t=j/33;z=length*t;h=sample(radii,t)
   fall=sin(pi*t)
   crease=.21+.79*abs(2*(t-.5))
   row=[]
   for c,s in polar(27):
    wrinkle=.0075*crease*(.74*sin(51*t+s*2.9+phase)+.62*cos(73*t+c*3.7-1.6*phase))
    ridge=.0037*sin(31*t+c*1.9+s*2.12)
    r=h+fall**.39*(wrinkle+ridge+.00193*cos(9*c+7*s+9*t+phase))
    row.append((r*c,r*1.063*s,z+.00123*sin(7*c+4*s+phase+t*10)))
   rows.append(row)
  shell(rows,m)
def straps(a,b,u,r,d,m):
 with axis(a,b) as l:
  p=(0,0,u*l)
  cyl(p,r,d,m,Z,24,.004)
  for k in [-1,1]:
   torus((0,0,u*l+k*(d/2-.004)),r,.0019,'stitch' if m=='strap' else 'iron',Z,20,5)

def pack(paint,num):
 with frame((0,-.175,1.288),pitch=3):
  fillet((0,-.043,-.016),.38,.185,.52,.081,'blueblk',.032,6)
  for s in [-1,1]:
   cyl((.171*s,-.056,-.025),.056,.379,'iron',Z,24,.027)
   for z in [-.152,.108]:
    cyl((.171*s,-.056,z),.061,.042,'slate',Z,16,.005)
    cyl((.171*s,-.056,z+.006),.062,.016,'brass',Z,16,.003)
   hose([(.164*s,-.047,.13),(.197*s,-.065,.208),(.179*s,.117,.253),(.185*s,.278,.118)],.018,'rubber',10,6)
   hose([(.142*s,-.023,-.215),(.207*s,.045,-.274),(.205*s,.173,-.218),(.139*s,.27,-.133)],.013,'metal',8,5)
  with frame(m=basis(X,Z,-Y)):
   fillet((0,.006,.122),.369,.514,.107,.079,'steel',.027)
   panel([(-.169,-.147),(-.115,-.213),(.114,-.213),(.161,-.167),(.161,.154),(.072,.231),(-.124,.231),(-.169,.178)],
    [[(-.12,.089),(.102,.089),(.102,.151),(-.088,.151)]],.157,.196,paint,.011,'metal',.014)
   fillet((-.01,.12,.181),.212,.043,.015,.011,'void',.005)
   for k in range(4):fillet((-.086+.049*k,.121,.189),.034,.016,.004,.002,'softL' if k==0 else 'led',.001,3)
   fillet((0,-.109,.191),.312,.139,.04,.041,'carbon',.011)
   for k in range(6):fillet((0,-.146+.015*k,.212),.22-.006*k,.009,.011,.003,'metal',.003,3)
   for i in [-1,1]:
    for j in [-1,1]:
     fastener((.128*i,.171*j,.198),Z,.0064)
    fillet((.157*i,.015,.18),.029,.147,.042,.012,'leather')
    fillet((.156*i,.047,.204),.03,.056,.015,.004,'tan')
   cyl((.106,.15,.208),.017,.016,'black',Z,16,.003)
  label('SC   /   '+str(num).zfill(2),(0,-.1974,.013),.048,'ink',-X,Z,1,.082)
  label('SURFACE     OPS',(0,-.1975,-.025),.012,'ink',-X,Z,1)
  if num%2:
   tube((-.138,-.077,.168),(-.142,-.135,.391),.006,'steel',10,.004)
   cyl((-.14,-.122,.325),.008,.036,'rubber',Z,10)

def boot(p,s,turn,paint):
 with frame(p,turn=turn):
  fillet((0,.028,.044),.168,.317,.063,.054,'leather',.019)
  for j in range(6):
   y=-.101+.054*j
   for side in [-1,1]:
    with frame((side*.037,y,.018),turn=side*23):
     box((0,0,0),(.08,.026,.035),'rubber',.006)
  spun((0,.024,0),.166,.307,[(.055,.01,.042),(.058,0,.046),(.079,0,.048),(.099,.004,.046),
       (.133,.014,.051),(.148,.025,.046)],'grip')
  pad((0,-.017,.163),.166,.203,.188,'leather',.73,.004,18,12)
  fillet((0,.118,.116),.163,.123,.067,.044,'slate',.018)
  for k in range(2):fillet((0,.033-k*.067,.16+k*.04),.177,.047,.026,.016,'strap',.008)
  fillet((0,-.097,.127),.15,.065,.11,.032,'metal')
  box((0,-.129,.114),(.09,.007,.026),paint,.003)

def limb(s,paint,pose):
 # Knees are flexed independently, heels anchored on the apron.
 foot=V((s*.151,.161*s if pose==0 else (.121 if pose==2 else -.077)*s,0))
 hip=V((s*.105,.009,.907 if s>0 else .902))
 knee=V((s*.136,foot.y*.51+.078,.535))
 ankle=foot+Z*.194
 boot(foot,s,-s*11-4,paint)
 textile(ankle,knee,[(0,.078),(.21,.085),(.64,.096),(.84,.092),(1,.078)],'strap',s*.677)
 textile(knee,hip,[(0,.08),(.124,.097),(.43,.101),(.79,.114),(1,.098)],'olive' if pose==0 else 'cushion',s*1.496)
 for t in [.139,.657]:
  straps(ankle,knee,t,.096 if t<.2 else .103,.032,'iron' if t<.2 else 'strap')
 straps(knee,hip,.73,.126,.034,'strap')
 straps(knee,hip,.29,.102,.031,'strap')
 pad(knee,.199,.206,.163,'leather',.68,.004,20,12)
 fbox(knee+Y*.085,.148,.167,.069,'black',.018,.036)
 fbox(knee+Y*.121,.116,.118,.024,paint,.009,.034)
 with axis(ankle,knee) as d:
  fillet((0,.064,d*.438),.132,.069,.176,.021,'iron',.017)
  fillet((0,.093,d*.464),.092,.031,.111,.013,paint,.012)
  fillet((0,-.094,d*.612),.083,.021,.104,.007,'leather',.008)
  box((0,-.111,d*.69),(.065,.008,.014),'creamTin',.001)
 with frame(lerp(knee,hip,.533),turn=-s*85,roll=7*s):
  fillet((0,.114,0),.168,.075,.209,.03,'strap',.02)
  pad((0,.145,.013),.157,.067,.179,'olive2',.55,.006,20,12)
  fillet((0,.181,.061),.161,.022,.061,.011,paint,.007)
  for i in [-1,1]:box((.043*i,.189,.034),(.024,.019,.089),'strap',.005)
  label('SUPPLY',(0,.183,-.035),.012,'paint',X,Z,1)
 # Diagonal tension tapes crossing the back of the calf.
 for a in [-1,1]:
  hose([lerp(ankle,knee,.16)+X*.068*a-Y*.069,lerp(ankle,knee,.401)-Y*.103,lerp(ankle,knee,.67)-X*.068*a-Y*.069],.0071,'resin')

def arm(s,paint,pose):
 p=V((s*.224,.021,1.403))
 joint=V((s*.304,-.104*s,1.126))
 wrist=V((s*.301,.062-s*.161,.916+.084*(1-s)))
 if pose==1:
  joint=V((s*.293,.09,1.128));wrist=V((s*.162,.309,1.181+s*.024))
 if pose==2 and s==1:
  joint=V((s*.423,.111,1.26));wrist=V((s*.484,.35,1.411))
 textile(joint,p,[(0,.076),(.12,.082),(.457,.085),(.887,.098),(1,.079)],'cushion',s)
 textile(wrist,joint,[(0,.064),(.33,.067),(.642,.081),(1,.073)],'strap',s+.71)
 straps(joint,p,.505,.095,.049,'leather')
 straps(wrist,joint,.112,.078,.052,'rubber')
 straps(wrist,joint,.238,.076,.037,paint)
 straps(wrist,joint,.71,.086,.035,'strap')
 with frame(joint):
  pad((0,0,0),.163,.16,.163,'rubber',.671,.005,18,10)
  pad((s*.029,-.041,.004),.139,.135,.138,'slate',.632,.003,18,10)
 with frame(p,turn=11*s,roll=s*-18):
  pad((0,0,0),.221,.238,.218,paint,.699,.001,24,14)
  pad((0,.0,-.069),.203,.202,.105,'navy',.737,.004,20,12)
  cyl((s*.103,0,0),.071,.027,'steel',X,16,.006)
  cyl((s*.116,0,0),.058,.012,'rubber',X,24,.004)
  label('07',(s*.124,0,0),.045,'paint',-Y*s,Z,1)
 # Follow the wrist tangent in the open glove. Flexible finger joints around the palm.
 with axis(joint,wrist) as d:
  pad((0,.004,d+.056),.118,.101,.139,'leather',.556,.002,17,12)
  fillet((s*.043,.004,d+.051),.042,.082,.079,.015,'iron')
  for k in range(4):
   yy=(k-1.5)*.024
   a=V((0,yy,d+.095));b=V((-.009*s,yy-.006,d+.135+.01*sin(k)));end=b+V((-.035*s,.003,.023))
   tube(a,b,.016,'rubber',9,.014,.004)
   orb(b,(.015,.014,.015),'grip',10,6)
   tube(b,end,.014,'leather',9,.011,.006)
  tube((-.02*s,.042,d+.031),(-.06*s,.055,d+.082),.022,'leather',9,.017,.006)

def officer(p,turn,number,paint,pose=0):
 with frame(p,turn=turn):
  for s in [-1,1]:limb(s,paint,pose)
  pad((0,0,.904),.432,.302,.263,'strap',.657,.003,26,12)
  pad((0,.021,1.197),.411,.344,.593,'cushion',.612,.008,30,24)
  pad((0,.021,1.397),.497,.357,.274,'navy',.589,.004,30,16)
  for k in range(4):
   fbox((0,.163,1.062+.063*k),.319+(k-1)*.018,.089,.071,'resin',.019,.036)
  for s in [-1,1]:
   bar((s*.145,.149,1.496),(s*.161,.173,1.047),.049,.035,'strap',.009)
   bar((s*.16,.0,1.519),(s*.145,.169,1.476),.042,.042,'leather',.008)
  fbox((0,.191,1.372),.347,.191,.078,paint,.019,.047)
  fbox((.033,.236,1.362),.199,.126,.035,'black',.01,.024)
  plane((.033,.255,1.363),X,Z,.179,.101,'lcd.5')
  for k in range(3):indicator(-.109,.233,1.309+k*.044,'amberL' if k==1 else 'softL',.032)
  for j in range(12):
   with frame(turn=j*30):
    box((0,.166,1.009),(.109,.103,.101),'rubber',.017,.024)
    box((0,.217,1.006),(.078,.042,.071),'metal',.008)
    box((0,.241,1.015),(.055,.011,.017),'slate' if j else 'safety',.004)
  pack(paint,number)
  for s in [-1,1]:arm(s,paint,pose)
  if pose==1:
   with frame((0,.383,1.184),pitch=-34,roll=3):
    fillet((0,0,0),.343,.228,.029,.024,'metal')
    plane((0,0,.016),X,-Y,.311,.179,'lcd.1')
    fillet((0,0,-.019),.306,.194,.014,.017,'slate',.005)
  cyl((0,0,1.537),.171,.097,'black',Z,26,.01)
  cyl((0,0,1.57),.184,.047,'rim',Z,32,.006)
  with frame((0,.025,1.691),turn=[21,-13,28][pose],pitch=[4,-17,0][pose]):
   helmet((0,0,0),paint)
   with frame(m=basis(X,Z,-Y)):
    fillet((0,.046,.151),.195,.126,.043,.047,'iron')
    fillet((0,.049,.17),.169,.083,.029,.027,'black',.007)
    for k in range(4):fillet((0,.067-k*.014,.187),.129,.007,.008,.003,'metal',.002,3)
    fillet((0,.106,.164),.106,.021,.027,.006,'redL',.006,4)
   for s in [-1,1]:
    hose([(.13*s,-.024,-.021),(.136*s,-.107,-.056),(.089*s,-.175,-.083),(.063*s,-.192,-.175)],.012,'steel',10)

