"""Expedition pressure suit: pleated soft goods under thin wrapped shells. Faces +Y, 1.86 m."""
from atelier import *
from share import shared
# The web exporter sets WEB for a lighter mesh. Cycles and the native files keep full detail.
WEB=False
def _ring(n):return polar(round(n*.75/2)*2 if WEB else n)
def _limb(rows,mat,up=X,**k):
 if WEB:k.update(steps=max(2,k.get('steps',6)//2),seg=2,roll=(0,.12,.5))
 limb(rows,mat,up,**k)
def _lathe(p,profile,mat,axis=Z,n=28,cap=True):lathe(p,profile,mat,axis,round(n*.67) if WEB else n,cap)
def _skin(*a,**k):
 if WEB:
  a=[*a]
  if len(a)>7:a[7]*=1.8
  else:k['step']=k.get('step',.05)*1.8
  k['lean']=True
 skin(*a,**k)
def _hose(p,r,mat,n=8,steps=4):hose(p,r,mat,max(6,n-3) if WEB else n,max(1,steps//2) if WEB else steps)
def sleeve(points,mat,n=18,pleats=(),amp=.004,flat=1.,up=X,steps=7):
 """Soft limb. points are (position, radius). pleats are (start, end, count) along 0..1."""
 p=np.array([[*a[0]] for a in points],float);r=np.array([a[1] for a in points],float)
 t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
 c=CubicSpline(t,p,bc_type='natural') if len(t)>2 else (lambda q,nu=0:p[0]+(p[1]-p[0])*q/t[-1] if nu==0 else (p[1]-p[0])/t[-1])
 rad=PchipInterpolator(t,r);T=set(np.round(np.linspace(0,1,(3 if WEB else steps)*(len(t)-1)+1),5))
 for a,b,k in pleats:T|=set(np.round(np.linspace(a,b,(2 if WEB else 4)*k+1),5))
 rows=[]
 for q in sorted(T):
  o=V(c(q*t[-1]));d=V(c(q*t[-1],1)).normalized();x=(V(up)-d*V(up).dot(d)).normalized();y=d.cross(x);w=float(rad(q*t[-1]))
  for a,b,k in pleats:
   if a<=q<=b:w-=amp*(.5+.5*cos(tau*k*(q-a)/(b-a)))
  rows.append([o+(x*u+y*v*flat)*w*(1+.012*sin(5*u+31*q)) for u,v in _ring(n)])
 shell(rows,mat)
def wrap(a,b,ra,rb,front=Y):
 """Sheet around a limb: u is arc length from `front`, v runs from a to b."""
 a=V(a);b=V(b);d=(b-a);l=d.length;d.normalize();f=(V(front)-d*V(front).dot(d)).normalized();s=d.cross(f);m=(ra+rb)/2
 A,D,F,S_=(np.array([*q]) for q in (a,d,f,s))
 def pos(u,v):
  u,v=np.broadcast_arrays(np.asarray(u,float),np.asarray(v,float));t=(u/m)[...,None];r=(ra+(rb-ra)*v/l)[...,None]
  return A+D*v[...,None]+(F*np.cos(t)+S_*np.sin(t))*r
 pos.l=l;return pos
def plate(pos,u,v,w,h,mat,cap=.009,r=.02,taper=0.,holes=(),cut=0.):
 o=rounded([(u-w/2,v-h/2),(u+w/2,v-h/2),(u+w/2-taper,v+h/2-cut),(u+w/2-taper-cut,v+h/2),(u-w/2+taper+cut,v+h/2),(u-w/2+taper,v+h/2-cut)] if cut else [(u-w/2,v-h/2),(u+w/2,v-h/2),(u+w/2-taper,v+h/2),(u-w/2+taper,v+h/2)],r,3)
 _skin(o,pos,cap,-.004,mat,.003,holes,.022)
def helmet(p,paint='chalk',look=0):
 """Hard shell with one wide moulded visor, a brow and flush side bearings."""
 with frame(p,turn=look):
  rows=[]
  for k in range(15):
   a=-.86+(pi/2+.86)*k/14;c=max(.02,cos(a)**.86);z=.022+.172*sin(a)
   rows.append([((.150*c)*x,-.012+(.164*c)*y-(.012 if y>0 else 0)*c,z) for x,y in _ring(36)])
  shell(rows,paint)
  def bowl(u,v):
   a=u/.158;b=v/.165;return np.stack([.1575*np.sin(a)*np.cos(b)**.8,-.006+.169*np.cos(a)*np.cos(b)**.8,.022+.166*np.sin(b)],-1)
  o=rounded([(-.172,-.028),(-.10,-.088),(.10,-.088),(.172,-.028),(.165,.055),(.09,.098),(-.09,.098),(-.165,.055)],.045,5)
  _skin(o,bowl,.004,-.01,'visor',.002,step=.02,flip=True)
  q=drape(bowl,*np.array(offset(dense(o,.02),-.004)).T,np.full(len(dense(o,.02)),.0035),True);_hose([*q,q[0]],.0052,'black',8,1)
  # Neck gasket and locking ring.
  _lathe((0,0,-.150),[(0,.128),(.004,.135),(.016,.135),(.02,.129),(.03,.127),(.05,.128)],'steel',n=40)
  _lathe((0,0,-.128),[(0,.131),(.012,.134),(.03,.13)],'black',n=40)
  for i in (-1,1):
   _lathe((i*.146,-.02,.018),[(0,.040),(.006,.040),(.010,.036),(.010,.028),(.007,.026),(.007,.004)],'steel',X*i,30)
   # Slim lamp let into the brow above each temple.
   n=V((i*.62,.52,.58)).normalized();q=V((i*.098,.079,.128));_limb([(q-V((i*.026,-.026,-.006)),.02,.017),(q+n*.004,.026,.022),(q+V((i*.022,-.034,-.016)),.018,.016)],'black',Z,steps=4)
   orb(q+n*.0115,(.0075,.0045,.0075),'softL',12,8)
  _limb([((-.045,.139,-.088),.02,.022),((0,.151,-.096),.028,.026),((.045,.139,-.088),.02,.022)],'black',Z,steps=4)
def glove(w,d,i,front):
 """Relaxed hand: palm, four curled fingers and a thumb."""
 f=V(front);d=V(d).normalized();s=d.cross(f).normalized()
 _limb([(w-d*.012,.066,.052,.45),(w+d*.045,.082,.042,.42),(w+d*.088,.080,.034,.42)],'bolster',s,steps=5)
 for k in range(4):
  o=w+d*.080+s*((k-1.5)*.0195);l=[.86,1,.97,.8][k]
  _limb([(o,.0185,.021,.48),(o+d*.036*l+f*.008,.0175,.019,.48),(o+d*.056*l+f*.026,.0155,.017,.48),(o+d*.056*l+f*.044,.012,.013,.48)],'bolster',s,steps=3,seg=2)
 o=w+d*.022+s*(i*.034)+f*.006
 _limb([(o,.024,.026,.48),(o+d*.03+f*.028+s*i*.006,.021,.022,.48),(o+d*.058+f*.04,.014,.015,.48)],'bolster',s,steps=3,seg=2)
def suit(p,turn=0,number=1,worn=False,paint='chalk'):
 with frame(p,turn=turn):
  _number(number)
  shared('Suit '+paint+(' worn' if worn else ''),lambda:_suit(worn,paint))
def _chest(u,v):return np.stack([u,.1335-.95*u*u-.55*(v-1.29)**2,v],-1)
def _number(number):label(str(number).zfill(2),V(_chest(np.array(.070),np.array(1.309)))+Y*.0135,.026,'paint',X,Z,1)
def _suit(worn,paint):
 soft='bolster' if not worn else 'olive'
 with frame():
  for i in (-1,1):
   s=i*.097 if worn else 0
   ankle=V((i*.105,-.012+s,.13));knee=V((i*.112,.024+s*.55,.515));hip=V((i*.092,-.004,.90))
   # Boot: lugged sole, one-piece upper and a wrapped ankle.
   with frame((i*.108,.028+s,0)):
    o=rounded([(-.040,-.135),(.040,-.135),(.048,-.04),(.053,.07),(.036,.155),(-.036,.155),(-.053,.07),(-.048,-.04)],.03,4)
    shell([[(x,y,z) for x,y in offset(o,q)] for z,q in ((0,.004),(.004,0),(.026,0),(.031,.004))],'rubber',True,False)
    _limb([((0,-.128,.066),.078,.072,.45),((0,-.06,.085),.092,.118,.45),((0,.02,.083),.098,.112,.45),((0,.09,.062),.102,.072,.45),((0,.150,.050),.076,.044,.45)],soft,X,steps=5,ends=.4)
    _limb([((0,.075,.070),.106,.080,.46),((0,.118,.058),.100,.060,.46),((0,.154,.050),.078,.046,.46)],'iron',X,steps=4,ends=.2)
    for k in range(2):_limb([((-.050,.012-k*.036,.085+k*.026),.016,.006),((0,.030-k*.036,.142+k*.018),.016,.006),((.050,.012-k*.036,.085+k*.026),.016,.006)],'black',Y,steps=5)
   sleeve([(ankle-Z*.03,.056),(ankle+Z*.06,.064),(lerp(ankle,knee,.55),.078),(knee-Z*.05,.074),(knee+Z*.02,.078),(knee+Z*.09,.082),(lerp(knee,hip,.6),.098),(hip-Z*.02,.108),(hip+Z*.04,.09)],soft,20,[(.02,.13,3),(.40,.62,5),(.90,.98,2)],.0065)
   fr=V((i*.28,1,0)).normalized()
   w=wrap(lerp(ankle,knee,.08),lerp(ankle,knee,.86),.071,.086,fr)
   plate(w,0,w.l*.52,.165,w.l*.88,paint,.012,.03,.018,[slot(0,w.l*.80,.07,.006),slot(0,w.l*.77,.05,.006)])
   k0=wrap(knee-Z*.056,knee+Z*.066,.086,.090,fr);plate(k0,0,.061,.135,.118,'iron',.018,.045);plate(k0,0,.063,.080,.066,'black',.022,.025)
   t=wrap(lerp(knee,hip,.26),lerp(knee,hip,.84),.092,.112,V((i*.75,.8,0)))
   plate(t,0,t.l*.5,.18,t.l*.96,paint,.011,.035,.012,[slot(0,t.l*.86,.09,.006)])
   # Cargo pocket and a retention strap on the outer thigh.
   t2=wrap(lerp(knee,hip,.30),lerp(knee,hip,.64),.100,.111,V((i*1,-.25,0)));plate(t2,0,t2.l*.5,.11,t2.l*.92,'slate',.026,.014);plate(t2,0,t2.l*.80,.114,t2.l*.26,soft,.030,.010)
   q=lerp(knee,hip,.22);_lathe(q-Z*.008,[(0,.088),(.003,.0905),(.016,.0915),(.02,.088)],'black',(hip-knee).normalized(),26)
  # Pelvis, pleated waist and load belt.
  _limb([((0,-.005,.845),.26,.16,.48),((0,-.005,.90),.335,.215,.48),((0,-.005,.97),.34,.225,.48),((0,-.003,1.01),.32,.21,.48)],soft,X,steps=6,ends=.35)
  rows=[]
  for k in range(17):
   z=.995+k*.0075;a=.008*(k%4==2)+.005*(k%4 in (1,3));rows.append([((.150+a)*x,-.003+(.100+a)*y,z) for x,y in _ring(30)])
  shell(rows,'rubber')
  shell([[((.168+e)*x,-.004+(.113+e)*y,z) for x,y in _ring(36)] for z,e in ((.945,-.004),(.947,0),(.983,0),(.985,-.004))],'strap')
  fillet((0,.113,.965),.052,.012,.046,.006,'steel',.003,3)
  for a,m in ((-62,'slate'),(-33,'slate'),(33,'slate'),(62,'slate')):
   with frame(turn=a):
    r=1/sqrt((sin(radians(a))/.17)**2+(cos(radians(a))/.115)**2);fillet((0,r+.016,.955),.070,.040,.088,.010,m,.006,3);fillet((0,r+.018,.985),.074,.044,.032,.010,'black',.005,3)
  # Hard torso: one tapered casting with a parting line, collar and shoulder bearings.
  _limb([((0,-.012,1.085),.310,.215,.46),((0,-.008,1.16),.350,.240,.44),((0,-.004,1.27),.405,.268,.42),((0,-.008,1.38),.420,.262,.42),((0,-.014,1.455),.360,.232,.46),((0,-.012,1.505),.265,.215,.49)],paint,X,steps=6,ends=.12,seg=6)
  shell([[((.1625+e)*x*1.0,-.010+(.113+e)*y,z) for x,y in _ring(36)] for z,e in ((1.078,0),(1.08,.004),(1.094,.004),(1.096,0))],'steel')
  chest=_chest
  # Chest module sits flush in the casting.
  _skin(rounded([(-.118,1.205),(.118,1.205),(.135,1.262),(.112,1.352),(-.112,1.352),(-.135,1.262)],.016,3),chest,.008,-.02,'slate',.003,step=.03,flip=True)
  _skin(rect(-.036,1.292,.120,.074,.008,3),chest,.0115,.004,'void',.0015,step=.04,flip=True)
  for j in range(5):
   y=1.316-j*.012;q=V(chest(np.array(-.036),np.array(y)))+Y*.0132;box(q-X*(.010*(j%3)),(.098-.02*(j%3),.0015,.0032),'tealL' if j not in (1,3) else 'dim')
  for k in range(3):knob(V(chest(np.array(.047+k*.024),np.array(1.268)))+Y*.0075,.0072,.010,Y,'black','titanium','paint',10)
  bar(V(chest(np.array(-.095),np.array(1.223)))+Y*.0088,V(chest(np.array(.095),np.array(1.223)))+Y*.0088,.0035,.0012,'orange',0,Y)
  fillet((-.105,.111,1.405),.075,.010,.022,.003,'iron',.002,2) if False else None
  label('INTREPID',V((0,.1385 if WEB else .1365,1.384)),.012,'ink' if paint!='orange' else 'paint',X,Z,1,.22)
  for i in (-1,1):
   # Umbilicals plug into the lower torso and run back over the hip.
   c=V((i*.128,.098,1.165));n=V((i*.45,1,-.05)).normalized();_lathe(c-n*.01,[(0,.024),(.016,.024),(.02,.021),(.03,.018)],'steel' if i<0 else 'iron',n,22)
   _hose([c+n*.014,c+n*.045+V((i*.018,0,-.012)),V((i*.205,.075,1.10)),V((i*.226,-.03,1.085)),V((i*.19,-.15,1.12)),V((i*.13,-.205,1.15))],.0105,'rubber',10,6)
   # Harness webbing over each shoulder.
   band([[V((i*(.098+d),y,z)) for y,z in ((.1345,1.362),(.131,1.40),(.104,1.455),(.05,1.505),(-.03,1.522),(-.11,1.490))] for d in (.016*i,-.016*i)],'strap')
   S_=V((i*.198,-.008,1.385));e=V((i*.262,.012,1.125));h=V((i*.262,.092,.895))
   if worn:e+=Y*(-i*.10);h+=Y*(-i*.20)+Z*(.03 if i>0 else .13)
   ax=V((i*.9,.02,-.42)).normalized();_lathe(S_-ax*.012,[(0,.082),(.010,.086),(.020,.086),(.026,.081)],'steel',ax,30)
   sleeve([(S_,.080),(S_+ax*.045-Z*.02,.084),(lerp(S_,e,.55)+X*i*.012,.066),(e+Z*.02,.060),(lerp(e,h,.12),.060),(lerp(e,h,.55),.057),(h,.044)],soft,18,[(.10,.24,2),(.40,.62,5),(.86,.96,2)],.0055)
   # Deltoid shell, forearm gauntlet and wrist lock.
   a=wrap(S_+ax*.02+Z*.052,lerp(S_,e,.60)+X*i*.012,.078,.072,V((i*1,.18,.15)));plate(a,0,a.l*.50,.170,a.l*.86,paint,.012,.036,.022)
   plate(a,0,a.l*.24,.060,.010,'orange' if paint!='orange' else 'chalk',.0135,.003)
   g=wrap(lerp(e,h,.24),lerp(e,h,.88),.062,.052,V((i*.8,.55,.1)));plate(g,0,g.l*.5,.135,g.l*.94,paint,.010,.022,.010,[slot(0,g.l*.22,.06,.005)])
   d=(h-e).normalized();_lathe(h-d*.012,[(0,.046),(.003,.050),(.017,.050),(.02,.046)],'steel',d,26);_lathe(h+d*.008,[(0,.046),(.018,.042)],'black',d,24)
   glove(h+d*.022,d,i,(Y+X*-i*.5).normalized())
  # Life-support pack: single moulding with a service door, vents and a pair of lamps.
  _limb([((0,-.205,1.02),.285,.120,.40),((0,-.225,1.10),.345,.165,.36),((0,-.228,1.30),.360,.175,.34),((0,-.215,1.46),.330,.150,.38),((0,-.19,1.535),.27,.10,.42)],paint,X,steps=6,ends=.35,seg=5)
  # The rack hides the service door, so the browser copy leaves it off.
  if not WEB:
   with facing((0,-.3165,1.27),-X,Z,-Y):
    _skin(rounded([(-.125,-.14),(.125,-.14),(.11,.13),(-.11,.13)],.02,3),flat,.0045,-.01,'slate',.002,louvre(0,-.085,.17,.06,5),.2)
    label('07',(0,.035,.005),.06,'paint',X,Y,1);label('LIFE SUPPORT',(0,-.012,.005),.010,'paint',X,Y,1,.2)
  _limb([((-.09,-.19,1.53),.02,.022),((-.07,-.20,1.578),.018,.02),((.07,-.20,1.578),.018,.02),((.09,-.19,1.53),.02,.022)],'black',Y,steps=5)
  _lathe((0,-.004,1.488),[(0,.132),(.012,.142),(.03,.142),(.036,.136),(.052,.134)],'steel',n=40)
  helmet((0,.008,1.690),paint,-16 if worn else 0)
