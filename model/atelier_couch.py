"""Acceleration couch. One draped sheet defines the occupant surface; shell, upholstery and belts
are all measured from it. The occupant faces -Y."""
from atelier import *
from cabin import webbing
from share import shared
line=np.array([(-.375,.468),(-.335,.512),(-.24,.527),(-.08,.503),(.06,.49),(.142,.507),(.196,.575),(.212,.69),
      (.243,.87),(.302,1.07),(.352,1.235),(.386,1.38),(.402,1.468)])
T=np.r_[0,np.cumsum(np.linalg.norm(np.diff(line,axis=0),axis=1))]
CURVE=CubicSpline(T,line,bc_type='natural');END=T[-1]
_z=np.linspace(0,END,1200);_c=CURVE(_z);_k=np.argmin(abs(_z-T[6]))
def at(z):
 """Arc length of a height on the back."""
 return float(np.interp(z,_c[_k:,1],_z[_k:]))
WIDTH=PchipInterpolator([0,.05,.3,.5,at(.62),at(.8),at(1.08),at(1.2),at(1.28),at(1.36),END],
                        [.196,.243,.262,.262,.247,.243,.281,.262,.186,.168,.142])
CUP=PchipInterpolator([0,.1,.45,at(.65),at(.95),at(1.12),at(1.25),at(1.36),END],[.012,.042,.052,.085,.118,.104,.064,.082,.05])
def seat(u,v,h=0.):
 u=np.asarray(u,float);v=np.asarray(v,float)
 c=CURVE(v);d=CURVE(v,1);l=np.hypot(d[...,0],d[...,1]);w=WIDTH(np.clip(v,0,END))
 q=np.abs(u)/w;r=CUP(np.clip(v,0,END))*np.clip((q-.34)/.66,0,1.1)**2.1+h
 # Normal of the centreline points towards the occupant.
 return np.stack([u*(1-.05*np.clip(q-.6,0,.5)),c[...,0]-d[...,1]/l*r,c[...,1]+d[...,0]/l*r],-1)
def spot(u,v,h=0.):return V(drape(seat,np.array([u]),np.array([v]),np.array([h]))[0])
def outer(u,v):
 """Rear face of the composite shell, spine and all. Read from behind."""
 w=WIDTH(np.clip(v,0,END));q=np.abs(u)/w
 back=ease((v-.62)/.25)
 spine=.052*np.exp(-(u/.088)**4)*back*(1-.45*ease((v-at(1.12))/.2))
 return seat(u,v,-(.05-.028*np.clip(q,0,1)**3+spine))
def shell_form(mat):
 rows=[]
 vs=np.r_[.0,.004,.012,np.linspace(.03,END-.03,34),END-.012,END-.004,END]
 for v in vs:
  e=min(v,END-v)/.03;k=1 if e>=1 else max(.05,1-(1-e)**2)**.5
  w=float(WIDTH(v))*(1-.02*(1-k))
  u=np.sin(np.linspace(-1,1,25)*pi/2)*.25+np.linspace(-1,1,25)*.75
  f=seat(u*w,np.full(25,v),-.006)
  b=outer(u[::-1]*w,np.full(25,v))
  m=(f+b[::-1])/2
  f=m+(f-m)*k;b=m[::-1]+(b-m[::-1])*k
  side=lambda p,q:[p+(q-p)*t+((q-p)@np.array([[0,0,0],[0,0,0],[0,0,0]])) for t in (.5,)]
  rows.append([V(a) for a in [*f,*side(f[-1],b[0]),*b,*side(b[-1],f[0])]])
 shell([r[::-1] for r in rows],mat)
def upholstery(main,flank,accent,cmd):
 z=at
 # Pan: a relieved centre and two thigh supports.
 cushion(rounded([(-.138,.052),(.138,.052),(.15,.2),(.142,.495),(-.142,.495),(-.15,.2)],.03),seat,.03,main,.026,.01,
  [[(-.15,k),(.15,k)] for k in (.155,.255,.355)],.008,.011,thread='stitch')
 for s in (-1,1):
  cushion([(s*a,b) for a,b in rounded([(.146,.047),(.219,.054),(.246,.2),(.246,.47),(.15,.495),(.158,.2)],.026)],seat,.034,flank,.026,.012,welt='strapwelt')
  # Lumbar bolster rises over the hip and hands over to the shoulder wing.
  cushion([(s*a,b) for a,b in rounded([(.142,.536),(.222,.525),(.229,z(.8)),(.152,z(.905)),(.147,z(.72))],.026)],seat,.036,flank,.026,.013,
   [[(s*.14,z(.735)),(s*.24,z(.71))]],.006,welt='strapwelt')
  cushion([(s*a,b) for a,b in rounded([(.157,z(.921)),(.233,z(.815)),(.263,z(1.06)),(.247,z(1.165)),(.136,z(1.172)),(.144,z(1.03))],.026)],seat,.031,flank,.026,.01,
   [[(s*.14,z(1.046)),(s*.27,z(1.03))]],.006,welt='strapwelt')
  cushion([(s*a,b) for a,b in rounded([(.102,z(1.262)),(.166,z(1.272)),(.152,z(1.398)),(.106,z(1.414))],.022)],seat,.026,flank,.02,.008,welt='strapwelt')
 cushion(rounded([(-.135,.512),(.135,.512),(.14,z(.72)),(.144,z(.896)),(-.144,z(.896)),(-.14,z(.72))],.028),seat,.034,main,.026,.012,
  [[(-.15,z(k)),(.15,z(k))] for k in (.655,.735,.815)],.008,.011,thread='stitch')
 cushion(rounded([(-.144,z(.905)),(.144,z(.905)),(.136,z(1.03)),(.128,z(1.166)),(-.128,z(1.166)),(-.136,z(1.03))],.028),seat,.028,main,.024,.009,
  [[(-.15,z(k)),(0,z(k)-.022),(.15,z(k))] for k in (.99,1.075)],.0075,.011,thread='stitch')
 cushion(rounded([(-.094,z(1.258)),(.094,z(1.258)),(.098,z(1.33)),(.08,z(1.43)),(-.08,z(1.43)),(-.098,z(1.33))],.024),seat,.04,main,.028,.012,
  [[(-.1,z(1.302)),(.1,z(1.302))]],.006)
 # The neck bridge carries the belt guides.
 skin(rounded([(-.112,z(1.18)),(.112,z(1.18)),(.104,z(1.25)),(-.104,z(1.25))],.012),seat,.008,-.006,accent,.003)
 for s in (-1,1):
  tube(spot(s*.03,z(1.213),.011),spot(s*.095,z(1.213),.011),.0045,'rim',10)
def belts(cmd):
 z=at
 for s in (-1,1):
  p=[spot(s*.062,z(1.232),.004),spot(s*.063,z(1.222),.014),spot(s*.068,z(1.19),.036),spot(s*.083,z(1.1),.056),spot(s*.09,z(.96),.061),
     spot(s*.074,z(.8),.068),spot(s*.044,z(.69),.076),spot(s*.024,z(.645),.081)]
  webbing(p,.043,.0032,s)
  lap=[spot(s*.232,.5,.03),spot(s*.2,.485,.055),spot(s*.13,.472,.077),spot(s*.06,z(.63)-.012,.088),spot(s*.03,z(.63),.086)]
  webbing(lap,.043,.0032,s+3)
  a=spot(s*.088,z(1.0),.062);d=(spot(s*.083,z(1.1),.057)-spot(s*.0905,z(.96),.062)).normalized()
  n=(spot(s*.088,z(1.),.1)-a).normalized();x=d.cross(n)
  with frame(a,m=basis(x,d,n)):
   fillet((0,0,.004),.056,.034,.007,.005,'titanium',.002,3)
   fillet((0,.002,.009),.046,.01,.004,.002,'black',.001,2)
   cushionless=[(-.02,-.075),(.02,-.075),(.024,-.03),(-.024,-.03)]
   fillet((0,-.074,.003),.053,.088,.01,.012,'bolster',.004,3)
 c=spot(0,z(.645),.089);n=(spot(0,z(.645),.12)-c).normalized();u=(spot(0,z(.7),.1)-spot(0,z(.6),.1)).normalized();u=(u-n*u.dot(n)).normalized()
 with frame(c,m=basis(u.cross(n),u,n)):
  lathe((0,0,-.008),[(0,.024),(.002,.03),(.011,.031),(.015,.029),(.0165,.026)],'black')
  lathe((0,0,.008),[(0,.0245),(.003,.024),(.0042,.0225),(.0042,.017),(.003,.0155)],'titanium')
  for k in range(4):
   with frame(turn=90*k+45):fillet((.0205,0,.0125),.007,.012,.0016,.002,'ember' if k%2 else 'steel',.0006,2)
def controller(s,throttle,cmd):
 """Control pod at the end of an arm. Local origin is on the top face, -Y ahead."""
 lathe((0,0,-.004),[(0,.037),(.004,.0365),(.006,.034),(.006,.029)],'titanium')
 if throttle:
  # Offset hand throttle on a short radius arc.
  fillet((0,.002,.0025),.03,.115,.004,.012,'void',.001,4)
  for k in range(6):box((.0215,-.043+k*.018,.004),(.005,.0018,.001),'sign')
  limb([((0,.0,-.004),.013,.024),((0,-.006,.03),.012,.02),((0,-.011,.055),.018,.026)],'steel',X)
  limb([((-.048*s,-.004,.071),.034,.03,.48),((-.022*s,-.012,.076),.043,.037,.48),((.01*s,-.014,.076),.041,.038,.48),((.047*s,-.008,.07),.029,.029,.48)],'grip',Y,ends=.8)
  for k in (-1,0,1):lathe((k*.02*s,-.034,.083),[(0,.0055),(.002,.0052),(.0032,.0035)],['ember','black','steel'][k+1],(0,-.7,.72),12)
  fillet((-.005*s,.012,.093),.03,.013,.006,.005,'black',.002,3)
  return
 lathe((0,0,0),[(0,.032),(.007,.031),(.009,.026),(.012,.0285),(.016,.028),(.019,.0225),(.022,.0245),(.026,.0235),(.029,.018),(.033,.0165)],'rubber',n=24)
 # A palm swell, finger relief and thumb shelf in one sculpted sweep.
 lean=V((-.0*s,-.13,1)).normalized()
 rows=[]
 for h,w,d,x,y,a in [(.026,.028,.030,0,.0,0),(.034,.033,.037,0,0,2),(.046,.034,.041,.0005,.001,4),(.064,.035,.044,.001,.003,7),(.082,.0335,.042,.0,.004,9),
   (.1,.032,.039,-.001,.002,10),(.116,.036,.042,-.003,-.001,12),(.129,.043,.047,-.0045,-.003,14),(.142,.047,.048,-.005,-.004,15),(.151,.044,.044,-.005,-.004,15),(.156,.034,.034,-.005,-.004,15),(.157,.012,.012,-.005,-.004,15)]:
  t=radians(a)*s;c,q=cos(t),sin(t);row=[]
  for m,n in corners(w,d,.47*min(w,d),5):
   ridge=.0016*sin((h-.05)*300)*(1 if n<-.3*d and .045<h<.108 else 0)
   n-=ridge
   row.append(V((x*s+m*c-n*q,y+m*q+n*c,0))+lean*h)
  rows.append(row)
 shell(rows,'grip')
 with frame(lean*.149+V((-.006*s,.0,0)),pitch=13,turn=13*s):
  lathe((-.008*s,.009,.006),[(0,.0085),(.003,.008),(.004,.0055),(.007,.0058),(.0085,.0045)],'black',n=16)
  lathe((.011*s,.002,.005),[(0,.0062),(.0025,.006),(.0034,.0048)],'ember',n=14)
  lathe((.004*s,-.013,.004),[(0,.0052),(.0025,.005),(.0032,.0042)],'steel',n=14)
 limb([(lean*.124+V((-.004*s,-.026,0)),.012,.006),(lean*.113+V((-.003*s,-.033,0)),.012,.007),(lean*.099+V((-.002*s,-.029,0)),.011,.005)],'ember' if cmd else 'steel',X)
 limb([(lean*.047+V((0,-.0245,0)),.013,.005),(lean*.037+V((0,-.031,0)),.012,.006)],'black',X)
def arm(s,cmd):
 """A single tapered casting from the hinge to the hand. The pad and pod are let into it."""
 limb([((s*.297,.255,.66),.04,.088,.42),((s*.316,.2,.695),.05,.082,.42),((s*.335,.1,.72),.066,.06,.4),((s*.342,-.08,.722),.074,.048,.4),((s*.342,-.27,.72),.078,.047,.4),((s*.342,-.405,.712),.066,.034,.4)],'iron',X,steps=7,ends=.5)
 top=lambda u,v:np.stack([s*.341+u,v,.7445-.012*ease((v-.06)/.12)-.05*(u**2)/.04],-1)
 cushion(rounded([(-.031,-.2),(.031,-.2),(.031,.115),(.024,.14),(-.024,.14),(-.031,.115)],.016),top,.013,'aniline',.014,.004,welt='strapwelt',step=.016)
 pod=lambda u,v:np.stack([s*.342+u,v,np.full_like(u,.7435)],-1)
 skin(rounded([(-.036,-.385),(.036,-.385),(.043,-.33),(.037,-.214),(-.037,-.214),(-.043,-.33)],.012),pod,.004,-.012,'black',.002)
 with frame((s*.342,-.305,.7475)):controller(s,s<0,cmd)
 for k in range(3):plane((s*(.342)+(k-1)*.012,-.222,.7478),X,Y,.007,.0022,['led','sign','amberL'][k])
 # Hinge drum and its index plate.
 lathe((s*.27,.246,.642),[(0,.05),(.004,.052),(.018,.052),(.022,.049),(.0225,.034),(.02,.032)],'steel',X*s,30)
 lathe((s*.291,.246,.642),[(0,.03),(.004,.029),(.0055,.026)],'titanium',X*s,24)
 for k in range(5):
  a=k*tau/5;cap((s*.2973,.246+.019*cos(a),.642+.019*sin(a)),.0028,X*s)
def back(role,tag,accent,cmd):
 z=at;rev=lambda u,v:outer(-u,v)
 # Two formed panels straddle the spine with a constant 4 mm shadow gap.
 for s in (-1,1):
  o=[(s*a,b) for a,b in rounded([(.098,z(.7)),(.196,z(.74)),(.218,z(.9)),(.24,z(1.06)),(.216,z(1.15)),(.112,z(1.165)),(.104,z(1.0))],.018)]
  h=[slot(s*.158,z(.79)+.021*k,.06,.007,s*.3) for k in range(5)]
  skin(o,outer,.0045,-.012,accent,.0022,h,.03,flip=True)
  for a,b in [(.118,.735),(.21,1.02),(.128,1.145)]:
   p=drape(outer,np.array([s*a]),np.array([z(b)]),np.array([.0045]),True)[0];q=drape(outer,np.array([s*a]),np.array([z(b)]),np.array([.02]),True)[0]
   cap(p,.0045,(V(q)-V(p)).normalized())
 # Spine cover and life-support umbilical.
 skin(rounded([(-.047,z(.66)),(.047,z(.66)),(.052,z(.86)),(.044,z(1.09)),(-.044,z(1.09)),(-.052,z(.86))],.012),outer,.004,-.008,'black',.002,[slot(0,z(.71)+.017*k,.056,.0055) for k in range(6)],.03,flip=True)
 for s in (-1,1):
  p=drape(outer,np.full(9,s*.064),np.linspace(z(.62),z(1.13),9),np.full(9,.007),True)
  hose(list(p),.0062,'rubber',7,3)
  for k in (2,6):cyl(p[k],.0085,.015,'steel',V(p[k+1]-p[k-1]).normalized(),12)
 def mark(text,b,size,mat='paint',w=.09,u=0):
  p=V(drape(outer,np.array([u]),np.array([z(b)]),np.array([.0052]),True)[0]);d=V(outer(np.array(0.),np.array(z(b)+.02))-outer(np.array(0.),np.array(z(b)-.02))).normalized()
  label(text,p,size,mat,X,d,1,.12,w)
 mark(tag,.985,.05);mark(role,.93,.0125,w=.078)
 p=drape(outer,np.array([-.02,.02]),np.array([z(1.045)]*2),np.array([.0052]*2),True)
 bar(p[0],p[1],.0035,.002,'amberL' if cmd else 'led',0,Y)
 # Pressed collar under the headrest.
 skin(rounded([(-.1,z(1.27)),(.1,z(1.27)),(.108,z(1.33)),(.085,z(1.42)),(-.085,z(1.42)),(-.108,z(1.33))],.018),outer,.004,-.01,accent,.0022,[slot(0,z(1.305),.09,.01)],.03,flip=True)
def undercarriage(cmd):
 # Turntable flush with the deck, one offset casting, and a pair of dampers.
 lathe((0,.03,0),[(0,.302),(.012,.302),(.018,.296),(.0195,.286),(.0195,.262),(.016,.258),(.016,.2)],'iron',n=56)
 lathe((0,.03,.012),[(0,.246),(.012,.246),(.019,.238),(.021,.226),(.022,.12)],'steel',n=56)
 for k in range(12):
  a=(k+.5)*tau/12;cap((.274*cos(a),.03+.274*sin(a),.0195),.0065)
 for k in range(24):
  with frame((0,.03,.034),turn=15*k):box((.214,0,0),(.014,.003,.0012),'sign' if k%6==0 else 'metal')
 limb([((0,.085,.018),.31,.27,.42),((0,.1,.075),.215,.19,.42),((0,.128,.19),.148,.128,.4),((0,.113,.32),.158,.14,.4),((0,.05,.415),.265,.31,.3),((0,.03,.455),.33,.4,.25)],'iron',X,steps=8,ends=.02)
 rear=lambda u,v:np.stack([u,CubicSpline([.08,.19,.3],[.19,.193,.183])(v),v],-1)
 skin(rounded([(-.036,.12),(.036,.12),(.031,.2),(.037,.285),(-.037,.285),(-.031,.2)],.009),rear,.006,-.01,'black',.002,louvre(0,.2,.04,.1,6),.04,flip=True)
 for s in (-1,1):
  a=V((s*.128,.115,.052));b=V((s*.165,-.045,.42));m=a.lerp(b,.52)
  tube(a,m,.0185,'black',16);tube(m,b,.0105,'rim',14)
  lathe(m,[(-.012,.021),(.002,.021),(.006,.016)],'steel',b-a,16)
  for p in (a,b):cyl(p,.017,.036,'titanium',X,16)
  hose([(s*.06,.21,.4),(s*.085,.235,.29),(s*.075,.222,.15),(s*.115,.2,.03)],.0075,'rubber',7,5)
 # Pan tray: hides the join between casting and shell.
 spun((0,.02,.438),.43,.46,[(-.026,.05,.09),(-.02,.014,.1),(-.004,.002,.105),(.018,0,.105),(.03,.004,.1)],'slate',8)
 for s in (-1,1):
  limb([((s*.13,-.16,.448),.036,.032),((s*.13,-.25,.43),.032,.03),((s*.128,-.37,.37),.026,.024),((s*.12,-.43,.24),.026,.024),((s*.115,-.475,.17),.03,.028)],'steel',X,steps=4)
 limb([((-.18,-.49,.158),.026,.075,.45),((.18,-.49,.158),.026,.075,.45)],'iron',Z)
 for s in (-1,1):
  with frame((s*.1,-.49,.176),pitch=-14):
   fillet((0,0,0),.13,.07,.012,.014,'rubber',.004,4)
   for k in range(4):box((0,-.022+k*.0145,.0065),(.106,.005,.003),'black')
def exoframe(cmd):
 """Load path from the pan to the head: forged rails standing just off the composite."""
 z=at
 for s in (-1,1):
  rail=[(.95,.60),(.985,.72),(.97,.9),(.9,1.06),(.86,1.17),(.93,1.265)]
  rows=[]
  for q,h in rail:
   v=z(h);p=V(outer(np.array(s*q*float(WIDTH(v))),np.array(v)))
   rows.append((p+V((s*.009,.008,0)),.024,.036,.36))
  rows=[(V((s*.2,.17,.462)),.036,.06,.36)]+rows
  limb(rows,'steel',X,steps=4,ends=.5)
  for q,h in ((.985,.76),(.93,1.02)):
   v=z(h);p=V(outer(np.array(s*q*float(WIDTH(v))),np.array(v)))
   lathe(p+V((s*.008,.03,0)),[(-.014,.02),(.012,.02),(.015,.017),(.0155,.009)],'steel',V((s*.25,1,.1)),20)
   cap(p+V((s*.008,.03,0))+V((s*.25,1,.1)).normalized()*.0155,.005,V((s*.25,1,.1)),'titanium')
  # Yoke tying the arm hinge into the pan.
  limb([((s*.15,.09,.432),.05,.13),((s*.235,.16,.47),.046,.12),((s*.262,.225,.57),.04,.1),((s*.264,.247,.66),.034,.09)],'iron',Y,steps=6,ends=.5)
 # Shoulder yoke with load cell and a recovery handle.
 def shoulder(u):return V(outer(np.array(u),np.array(z(1.13))))
 a=shoulder(0.)
 limb([(shoulder(-.168)-Y*.008,.022,.02),(a+V((-.13,.012,.003)),.03,.03),(a+V((-.07,.022,.005)),.032,.034),(a+V((.07,.022,.005)),.032,.034),(a+V((.13,.012,.003)),.03,.03),(shoulder(.168)-Y*.008,.022,.02)],'steel',Z,steps=5)
def couch(role,num,tag=None):
 cmd=num==4
 def common():undercarriage(cmd);shell_form('ceramic2');exoframe(cmd);belts(cmd)
 def trim():
  upholstery('aniline' if cmd else 'leather','leather' if cmd else 'bolster','black',cmd)
  for s in (-1,1):arm(s,cmd)
 shared('Couch',common)
 if cmd:trim()
 else:shared('Couch crew trim',trim)
 back(role,tag or str(num+1).zfill(2),'creamTin' if cmd else 'titanium',cmd)
