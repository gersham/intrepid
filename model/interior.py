"""Common pressure partitions, deck plates, lighting and access hardware.
Around each room, walls run clockwise in plan. Their local +Y faces into the room.
"""
from kit import *
from random import Random
from hull import grill
from atelier import fillet,lathe
CW=(.57,.78,1);DAY=(.83,.91,1);WW=(1,.67,.4);COOL=(.22,.56,1);RED=(1,.096,.02)
def fbox(p,w,h,d,mat,bv=.014,c=.035):
 with frame(p,pitch=-90):box((0,0,0),(w,h,d),mat,bv,c)
def sbox(p,w,h,d,mat,r=.012,b=.004):
 """Moulded plate facing +Y, with a rolled edge that survives the realtime export."""
 with frame(p,pitch=-90):fillet((0,0,0),w,h,d,r,mat,b)
def frame_panel(x,y,z,w,h,mat='wall',c=.065,depth=.054,bv=.012):
 fbox((x,y,z),w,h,depth,mat,bv,c)
def screw(x,y,z,r=.013):fastener((x,y,z),Y,r)
def grab(x,y,z,l=.42,mat='safety',vert=True):
 """Bent handrail on two low cast feet."""
 axis=Z if vert else X
 p=V((x,y,z))
 for i in [-1,1]:
  v=p+axis*i*l*.5
  lathe(v-Y*.075,[(0,.034),(.082,.034),(.09,.03),(.094,.017)],'black',Y,18)
 e=l*.5;q=.036
 hose([p-axis*e+Y*.0,p-axis*e+Y*.075,p-axis*(e-q)+Y*.112,p+Y*.114,p+axis*(e-q)+Y*.112,p+axis*e+Y*.075,p+axis*e],.0145,mat,12,5)
def monitor(p,w,screen,mat='black',h=None,tilt=0,small=False):
 """Edge-to-edge panel in a thin moulded back. `small` only trims the border."""
 if h is None:h=w*9/16
 e=.007 if small else .011
 with frame(p,pitch=tilt):
  sbox((0,-.028,0),w+2*e+.014,h+2*e+.014,.086,mat,.016,.006)
  sbox((0,.0168,0),w+2*e,h+2*e,.007,'void',.011,.0015)
  plane((0,.0215,0),X,Z,w,h,'lcd.'+str(screen))
def indicator(x,y,z,c='tealL',w=.14):
 """Hairline status lamp under a dark lens."""
 sbox((x,y+.006,z),w+.026,.024,.022,'black',.008,.003)
 box((x,y+.0178,z),(w,.0022,.0048),c)
def wallGrille(x,y,z,w,h,n=5):
 fbox((x,y,z),w,h,.04,'void',.009,.03)
 for k in range(n):box((x,y+.024,z+(k-(n-1)/2)*h*.86/n),(w-.05,.035,min(.028,.53*h/n)),'metal',.006)
def strip(x,y,z,length,mat='softL',vertical=True,width=.044):
 w,h=(width,length) if vertical else (length,width)
 sbox((x,y,z),w+.03,h+.03,.062,'black',.016,.005)
 fbox((x,y+.031,z),w*.62 if w<h else w,h*.62 if h<=w else h,.012,mat,.002,.006)
def ceilinglight(x,y,z,w,l,mat='whiteL',power=42,col=DAY):
 box((x,y,z),(w+.16,l+.16,.083),'iron',.018,.089)
 box((x,y,z-.046),(w+.04,l+.04,.05),'void',.012,.041)
 box((x,y,z-.073),(w,l,.032),mat,.012,.046)
 if power:light('Overhead',(x,y,z-.11),(x,y,z-2),power,col,w,l)
def trim(x,y,z,w,h,tag='',dark=False):
 fbox((x,y,z),w,h,.062,'black',.008,.05)
 fbox((x,y+.035,z),w-.035,h-.046,.037,'iron' if dark else 'wall',.009,.04)
 for i in [-1,1]:
  for j in [-1,1]:screw(x+(w/2-.065)*i,y+.06,z+(h/2-.068)*j,.009)
 fbox((x,y+.062,z-h*.5+.14),w*.32,.065,.023,'black',.004,.017)
 if tag:label(tag,(x,y+.065,z+.08),min(w*.117,.091),'paint' if dark else 'ink',X,Z,1,maxw=w-.07)
def rocker(p,kind='tealL'):
 """Door station: one glass face, four hairline bars and a ringed touch point."""
 x,y,z=p
 sbox((x,y,z),.104,.236,.052,'black',.02,.006)
 sbox((x,y+.0262,z),.088,.22,.005,'sensor',.014,.0015)
 for j in range(4):box((x-.012,y+.0295,z+.078-.017*j),(.044-j*.007,.0014,.0036),kind)
 for r,m in ((.0265,'steel'),(.0215,'void')):cyl((x,y+.029,z-.058),r,.004 if m=='steel' else .0052,m,Y,28)
 ring((x,y+.0322,z-.058),.0165,.0138,.0014,kind,Y,28)
def door(width=1.5,name='',opened=True,c='orange',dark=False):
 # Fitted frame arrises clear of the opening. The two sliding leaves pocket into the jambs.
 m='silt' if dark else 'wall2'
 w=width/2
 for i in [-1,1]:
  with frame(mirror=i):
   for x,y,th,k in [(w+.093,.042,.2,'black'),(w+.131,.107,.114,m),(w+.014,.089,.042,'rim')]:
    bar((x,y,0),(x,y,1.82),.105,th,k,.012,X)
    bar((x,y,1.8),(x-.224,y,2.094),.105,th,k,.012,X)
    box(((x-.224)*.5,y,2.099),(x-.2,.11,th),k,.01)
   for z in [.18,1.7]:
    sbox((w+.13,.164,z),.104,.23,.05,'iron',.014,.006)
    sbox((w+.13,.19,z),.07,.19,.006,'black',.01,.002)
    for q in (-1,1):fastener((w+.13,.194,z+q*.078),Y,.007)
    box((w+.13,.1938,z),(.0075,.0022,.092),c)
   box((w+.064,.156,.742),(.017,.012,.77),'titanium')
   box((w+.064,.165,1.066),(.012,.006,.061),'tealL' if opened else 'amberL')
   # Opening leaves and their motion are shared with the exporter in gates.py.
 box((0,0,.012),(width+.1,.23,.026),'metal',.009,.035)
 for j in [-1,1]:box((0,.061*j,.03),(width,.024,.013),'black',.003)
 fbox((0,.112,2.237),width+.34,.198,.13,'black',.016,.051)
 # The side-specific name plates are fitted by gates.seal using the door schedule.
 for j in [-1,1]:box((j*(w+.04),.1785,2.24),(.085,.004,.009),'tealL' if opened else 'amberL')
def wallspan(x1,x2,dark=False,utility=False,z0=0,h=2.5,accent=None,thin=False,plain=False):
 span=x2-x1
 if span<.015:return
 if span<.22 or h<.5:
  box(((x1+x2)/2,0,z0+h/2),(span,.102,h),'iron' if dark else 'wall2',.008);return
 box(((x1+x2)/2,-.013,z0+h/2),(span,.078,h),'carbon',.006)
 num=max(1,round(span/(1.28 if utility else 1.72)))
 w=span/num
 for i in range(num):
  x=x1+(i+.5)*w
  main=('iron' if i%3 else 'resin') if dark else ('wall' if i%3 else 'porcelain')
  if utility:main='metal' if i%3==0 else 'silt'
  fbox((x,.052,z0+h*.52),w-.026,h*.776,.064,main,.009,.062 if w>.3 else .02)
  if thin:continue
  if w>.6:
   fbox((x,.083,z0+h*.523),w-.136,h*.643,.019,'black' if dark else 'wall2',.006,.084)
   fbox((x,.098,z0+h*.523),w-.161,h*.643-.026,.022,main,.006,.08)
   for q in [-1,1]:
    for r in [-1,1]:screw(x+q*(w/2-.147),.111,z0+h*.523+r*h*.292)
   if utility or i%4==1:
    wallGrille(x,.116,z0+h*.29,w*.62,.18)
   if w>.9 and i%3==0:
    box((x-.12,.111,z0+h*.732),(.17,.008,.044),'steel' if dark else 'iron',.002)
    label('SVC   /   0'+str(i+1),(x-.12,.1155,z0+h*.732),.019,'paint')
  if i!=num-1 and not plain:
   fbox((x+w/2,.082,z0+h*.523),.087,h*.8,.116,'metal' if dark else 'tile',.012,.021)
   if accent:box((x+w/2,.148,z0+.65),(.013,.031,.38),accent,.003)
 if not thin and not plain:
  for z,th,cap in [(z0+.111,.22,'black'),(z0+.294,.136,'iron'),(z0+h-.148,.28,'iron' if dark else 'tile')]:
   box(((x1+x2)/2,.06,z),(span,.18,th),cap,.014)
  box(((x1+x2)/2,.124,z0+.38),(span,.058,.039),accent or 'metal',.006)
  for z in [z0+.16,z0+h-.188]:
   box(((x1+x2)/2,.16,z),(span,.056,.056),'silt' if dark else 'metal',.009)
def wall(a,b,gaps=(),**kw):
 # gaps are (distance along wall, clear width, sign, isOpen).
 with along((*a,0),(*b,0)) as length:
  pos=0
  for center,w,name,op in sorted(gaps):
   wallspan(pos,center-w/2,**kw)
   wallspan(center-w/2,center+w/2,kw.get('dark',False),z0=2.08,h=.42)
   with frame((center,0,0)):door(w,name,op,dark=kw.get('dark',False))
   pos=center+w/2
  wallspan(pos,length,**kw)
def flatdeck(pts,z=0,ceiling=2.5,mat='deck',over='iron',grated=False):
 # The navigation bake needs a continuous walking surface even with open mesh.
 if not grated:prism(pts,z-.118,z-.022,mat,.003)
 if ceiling is not None:prism(pts,ceiling,ceiling+.117,over,.006)
def floorfield(x1,x2,a,b,z=0,w=1.12,l=1.26,mat='walk',busy=False):
 nx=max(1,round((x2-x1)/w));ny=max(1,round((b-a)/l));w=(x2-x1)/nx;l=(b-a)/ny
 for i in range(nx):
  for j in range(ny):
   x=x1+(i+.5)*w;y=a+(j+.5)*l
   box((x,y,z-.016),(w-.014,l-.014,.032),mat,.004,.035)
   if busy:
    for s in [-1,1]:
     box((x+s*(w*.5-.081),y,z+.001),(.028,l-.148,.006),'grip',.001)
     box((x,y+s*(l*.5-.115),z+.003),(w*.185,.038,.006),'void',.001)
     for t in [-1,1]:cyl((x+s*(w*.5-.088),y+t*(l*.5-.077),z+.002),.017,.007,'steel',Z,8)
def roomdeck(x1,x2,y1,y2,mat='walk',busy=False):
 flatdeck([(x1,y1),(x2,y1),(x2,y2),(x1,y2)],mat='carbon')
 floorfield(x1,x2,y1,y2,mat=mat,busy=busy)
def runner(x,a,b,width,edge='safety',z=0):
 box((x,(a+b)/2,z+.002),(width,b-a,.012),'grip',.004,.031)
 for i in [-1,1]:
  xx=x+i*(width/2-.04)
  box((xx,(a+b)/2,z+.0095),(.03,b-a-.02,.005),'black',.0015)
  box((xx,(a+b)/2,z+.0125),(.0085,b-a-.05,.003),edge)
  for k in range(int((b-a)/1.1)):cyl((xx-i*.05,a+.47+1.1*k,z+.0088),.011,.003,'steel',Z,12)
def hatchfloor(x,y,size=.4,z=.0):
 cyl((x,y,z+.004),size,.018,'steel',Z,12,.003)
 ring((x,y,z+.014),size*.79,size*.72,.015,'rim',Z,12)
 cyl((x,y,z+.017),size*.55,.014,'void',Z,12)
 box((x,y,z+.026),(.082,size*1.04,.015),'silt',.006)
def crossbeam(x,w,y,z,accent='steel'):
 with frame((x,y,z)):
  box((0,0,-.068),(w,.15,.136),'black',.018)
  box((0,0,-.136),(w-.1,.095,.044),accent,.009)
  for i in [-1,1]:
   bar(((w/2-.018)*i,0,-.55),((w/2-.566)*i,0,-.04),.19,.19,'metal',.018)
   bar(((w/2-.03)*i,0,-.6),((w/2-.63)*i,0,-.04),.2,.067,accent,.012)
def crate(p,w=.72,d=.59,h=.51,mat='olive',id='07'):
 """Rotationally moulded transit case: ribbed body, gasketed lid, recessed latches."""
 with frame(p):
  g=h*.74
  fillet((0,0,g*.5+.008),w-.024,d-.024,g-.012,.045,mat,.012)
  fillet((0,0,(h+g)*.5+.004),w-.012,d-.012,h-g-.006,.05,mat,.02)
  box((0,0,g+.002),(w-.04,d-.04,.018),'black',0,.04)
  for i in (-1,1):
   for j in (-1,1):
    box((i*(w*.5-.047),j*(d*.5-.047),.028),(.08,.08,.056),'black',.007,.02)
    box((i*(w*.5-.047),j*(d*.5-.047),h-.008),(.08,.08,.03),'black',.007,.02)
   # Stiffening ribs either side of a shallow panel, then handle and latches.
   for j in (-1,1):box((j*w*.33,i*(d*.5-.012),g*.52),(.030,.026,g*.76),mat,.006)
   box((0,i*(d*.5-.011),g*.68),(w*.30,.018,g*.30),'black',.005)
   bar((-w*.115,i*(d*.5+.008),g*.70),(w*.115,i*(d*.5+.008),g*.70),.016,.022,'iron',.005)
   for j in (-1,1):
    box((j*w*.235,i*(d*.5-.005),g+.004),(.044,.022,.085),'steel',.004)
    box((j*w*.235,i*(d*.5+.0075),g+.018),(.026,.007,.03),'black',.002)
   box((-w*.09,i*(d*.5-.0095),g*.33),(w*.30,.004,g*.17),'creamTin',.001)
   label(id,(-w*.09,i*(d*.5-.007),g*.33),min(.034,g*.10),'ink',X*i,Z,1,maxw=.26*w)
  for k in (-1,1):box((k*w*.2,0,h+.003),(w*.24,d*.62,.012),mat,.004,.03)
