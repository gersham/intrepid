"""Expedition pressure suit: pleated soft goods under a panelled hard torso. Faces +Y, 1.85 m."""
from atelier import *
from share import shared
import shells
from shells import fbox,form,surf,panel,on,decal,bolt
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
HELMET=((-.128,0,-.006,.236,.250),(-.085,0,-.002,.272,.296),(-.020,0,.002,.302,.334),(.045,0,.000,.306,.338),
        (.105,0,-.008,.276,.306),(.148,0,-.018,.212,.238),(.178,0,-.026,.112,.130))
def _mount(pos,u,v,h=0.):
 """Frame on the shell with X across, Z up the surface and Y outward."""
 p,x,z,n=on(pos,u,v,h);return frame(p,m=basis(x,n,z))
def helmet(p,paint='chalk',look=0):
 """Hard shell around a wide wrapped visor, with a sun brow, side bearings and lamps."""
 with frame(p,turn=look):
  form('slate',*HELMET,n=48,p=2.25,steps=4,roll=.016)
  pos=surf(*HELMET,p=2.25)
  # The pressure glass sits in a proud gasket and wraps well past each temple.
  glass=[(-.205,-.042),(-.120,-.074),(.120,-.074),(.205,-.042),(.212,.040),(.150,.088),(-.150,.088),(-.212,.040)]
  panel(pos,offset(rounded(glass,.03,3),-.010).tolist(),'black',.0060,.004,step=.016)
  panel(pos,glass,'visor',.0090,.034,step=.014,bevel=.004,base=.004)
  q=np.array(dense(rounded(glass,.034,4),.02));e=drape(pos,*offset(q,-.0035).T,np.full(len(q),.0075),True)
  _hose([*e,e[0]],.0021,'steel',6,1)
  # Crown cover and the two cheeks close around the opening with an even seam.
  panel(pos,[(-.262,.060),(-.222,.066),(-.158,.104),(.158,.104),(.222,.066),(.262,.060),(.236,.120),(.132,.147),(-.132,.147),(-.236,.120)],
        paint,.0135,.016,step=.016)
  form(paint,(.128,0,-.0135,.264,.292),(.155,0,-.0205,.206,.230),(.178,0,-.026,.134,.152),(.190,0,-.029,.050,.060),n=48,p=2.25,roll=.012)
  for i in (-1,1):
   with frame(mirror=i):
    panel(pos,[(.040,-.120),(.150,-.120),(.262,-.100),(.262,.044),(.226,.050),(.222,-.050),(.128,-.090),(.040,-.090)],paint,.0125,.012,step=.016)
    # The visor turns on this bearing. A lamp and camera pod share its bracket.
    _lathe((.150,-.022,.012),[(0,.046),(.012,.046),(.017,.042),(.017,.037),(.012,.035),(.012,.022),(.018,.020),(.018,.006)],'steel',X,30)
    ring((.1655,-.022,.012),.0325,.0295,.002,'orange' if paint!='orange' else 'chalk',X,24)
    _limb([((.158,-.010,.050),.018,.030,.4),((.160,.032,.082),.024,.034,.4),((.146,.080,.092),.026,.032,.4)],'black',Z,steps=4,ends=.4)
    n=V((.10,1,-.10)).normalized()
    _lathe(V((.146,.086,.092)),[(0,.0135),(.006,.0135),(.008,.012),(.0045,.011),(.0045,.004)],'steel',n,20)
    cyl(V((.146,.086,.092))+n*.005,.0105,.002,'softL',n,16)
  panel(pos,[(-.032,-.116),(.032,-.116),(.036,-.090),(-.036,-.090)],'iron',.0110,.005,[slot(j*.013,-.103,.0045,.014) for j in (-2,-1,0,1,2)],.016)
  # Rear equalising cover and the air return.
  with frame(turn=180):
   back=surf(*((z,x,-y,w,d) for z,x,y,w,d in HELMET),p=2.25)
   panel(back,[(-.196,-.112),(.196,-.112),(.196,.052),(.150,.112),(-.150,.112),(-.196,.052)],paint,.0125,.020,step=.02)
   panel(back,[(-.046,-.060),(.046,-.060),(.038,.030),(-.038,.030)],'black',.0155,.008,louvre(0,-.014,.052,.060,5),step=.024,base=.010)
  # The rotating half of the neck bearing.
  _lathe((0,-.004,-.146),[(0,.126),(.003,.131),(.018,.131),(.021,.127),(.030,.124)],'steel',n=44)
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
  _number(number,paint)
  shared('Suit '+paint+(' worn' if worn else ''),lambda:_suit(worn,paint))
TORSO=((1.070,0,-.012,.290,.206),(1.120,0,-.010,.318,.232),(1.230,0,-.006,.382,.264),(1.340,0,-.006,.414,.268),
       (1.420,0,-.012,.384,.246),(1.475,0,-.014,.302,.224))
BELT=((.852,0,-.006,.262,.170),(.900,0,-.006,.322,.212),(.955,0,-.005,.336,.226),(1.000,0,-.005,.312,.212))
PACK=((1.030,0,-.224,.250,.110),(1.075,0,-.232,.318,.150),(1.250,0,-.236,.344,.164),(1.400,0,-.232,.336,.156),(1.485,0,-.218,.276,.122))
def _number(number,paint):
 with _mount(surf(*TORSO),.110,1.408,.0118):
  label(str(number).zfill(2),(0,0,0),.026,'ink' if paint=='chalk' else 'paint',X,Z,1)
def _suit(worn,paint):
 soft='bolster' if not worn else 'olive'
 accent='orange' if paint=='chalk' else 'chalk'
 for i in (-1,1):
  s=i*.097 if worn else 0
  ankle=V((i*.108,-.008+s,.175));knee=V((i*.112,.022+s*.55,.505));hip=V((i*.092,-.004,.895))
  # Boot: a lugged two-part sole, moulded lower, tall shaft and two ratchet straps.
  with frame((i*.110,.020+s,0)):
   o=rounded([(-.040,-.122),(.040,-.122),(.049,-.085),(.046,-.01),(.059,.080),(.050,.142),(.028,.166),(-.028,.166),(-.050,.142),(-.059,.080),(-.046,-.01),(-.049,-.085)],.022,3)
   shell([[(x,y,z) for x,y in offset(o,q)] for z,q in ((.008,.004),(.011,0),(.030,0),(.033,.003),(.033,.006))],'rubber')
   shell([[(x,y,z) for x,y in offset(o,q)] for z,q in ((.032,.005),(.035,.0025),(.042,.0025),(.045,.006),(.045,.009))],'iron')
   for y,w in ((-.106,.070),(-.083,.084),(-.060,.082),(.030,.088),(.056,.100),(.082,.108),(.108,.104),(.133,.088)):box((0,y,.006),(w,.014,.012),'rubber')
   _limb([((0,-.030,.262),.112,.124,.47),((0,-.034,.200),.106,.128,.47),((0,-.030,.130),.098,.142,.47),((0,-.020,.082),.098,.190,.46),((0,-.012,.044),.094,.214,.44)],soft,X,steps=4,ends=.12)
   _limb([((0,.040,.096),.088,.062,.46),((0,.086,.076),.104,.052,.46),((0,.124,.063),.098,.036,.46),((0,.156,.052),.064,.020,.46)],paint,X,steps=4,ends=.45)
   heel=surf((.044,0,.028,.100,.186),(.110,0,.030,.098,.150),(.165,0,.034,.100,.134))
   with frame(turn=180):panel(heel,[(-.105,.050),(.105,.050),(.088,.108),(.046,.150),(-.046,.150),(-.088,.108)],'iron',.006,.016,step=.022)
   shin=surf((.160,0,-.032,.104,.134),(.262,0,-.030,.112,.124))
   panel(shin,[(-.052,.168),(.052,.168),(.062,.250),(-.062,.250)],paint,.009,.013,step=.022)
   for y,z in ((.043,.122),(.030,.150)):
    _limb([((-.053,y-.050,z-.020),.018,.006),((-.030,y-.006,z+.004),.018,.007),((0,y+.008,z+.010),.018,.007),((.030,y-.006,z+.004),.018,.007),((.053,y-.050,z-.020),.018,.006)],'black',V((0,.45,-.9)),steps=3)
    fillet((i*.040,y-.018,z-.002),.012,.022,.020,.004,'steel',.002,2)
  sleeve([(ankle+Z*.045,.058),(ankle+Z*.09,.064),(lerp(ankle,knee,.62),.074),(knee-Z*.05,.071),(knee+Z*.02,.075),(knee+Z*.09,.080),(lerp(knee,hip,.6),.096),(hip-Z*.02,.106),(hip+Z*.04,.09)],soft,22,[(.24,.52,6),(.88,.97,2)],.0060)
  fr=V((i*.24,1,0)).normalized()
  # Two-part shin guard, articulated knee and a long thigh cover.
  w=wrap(lerp(ankle,knee,.30),lerp(ankle,knee,.88),.073,.080,fr)
  plate(w,0,w.l*.50,.142,w.l*.92,paint,.010,.026,.014);plate(w,0,w.l*.50,.018,w.l*.62,'slate',.0125,.006);plate(w,0,w.l*.74,.018,.010,accent,.0140,.003)
  k0=wrap(knee-Z*.058,knee+Z*.070,.081,.087,fr)
  plate(k0,0,.064,.146,.122,paint,.012,.040,.012);plate(k0,0,.064,.096,.078,'grip',.0175,.028)
  for z in (.044,.064,.084):plate(k0,0,z,.066,.007,'black',.0195,.003)
  for q in (-1,1):_lathe(knee+V((q*.076,-.004,.004)),[(0,.027),(.010,.027),(.014,.023),(.014,.008)],'steel',X*q,20)
  t=wrap(lerp(knee,hip,.27),lerp(knee,hip,.84),.088,.108,V((i*.55,.85,0)))
  plate(t,0,t.l*.5,.172,t.l*.94,paint,.010,.032,.012);plate(t,-i*.030,t.l*.80,.070,.012,'slate',.0150,.005)
  # Outer pocket with a flap, a pull and a strap around the leg.
  t2=wrap(lerp(knee,hip,.30),lerp(knee,hip,.68),.094,.106,V((i*1,-.32,0)))
  plate(t2,0,t2.l*.46,.104,t2.l*.86,'slate',.026,.014);plate(t2,0,t2.l*.80,.110,t2.l*.30,soft,.031,.010);plate(t2,0,t2.l*.70,.020,.026,accent,.034,.004)
  q=lerp(knee,hip,.24);_lathe(q-Z*.009,[(0,.084),(.003,.0868),(.017,.0876),(.021,.084)],'strap',(hip-knee).normalized(),26)
 # Pelvis, load belt and a pleated waist between two rigid rings.
 form(soft,*BELT,n=36,roll=.022)
 belt=surf(*BELT)
 panel(belt,[(-.044,.868),(.044,.868),(.070,.936),(-.070,.936)],paint,.009,.014,step=.022)
 for i in (-1,1):
  with frame(mirror=i):panel(belt,[(.098,.884),(.190,.884),(.206,.936),(.094,.936)],paint,.009,.014,step=.022)
 shell([[((.166+e)*x,-.005+(.111+e)*y,z) for x,y in _ring(44)] for z,e in ((.944,-.004),(.946,.002),(.984,.002),(.986,-.004))],'strap')
 with frame((0,.113,.965)):
  fbox((0,0,0),.060,.044,.014,'steel',.003,.010);fbox((0,.007,0),.036,.022,.006,'black',.002,.005);box((0,.0112,0),(.020,.002,.004),accent)
 for a,m in ((-76,'slate'),(-44,'slate'),(44,'slate'),(76,'slate')):
  with frame(turn=a):
   r=1/sqrt((sin(radians(a))/.170)**2+(cos(radians(a))/.115)**2)
   fillet((0,r+.018,.950),.062,.036,.088,.010,m,.006,3);fillet((0,r+.020,.982),.066,.040,.030,.010,'black',.005,3);fillet((0,r+.041,.976),.016,.005,.020,.003,'steel',.0015,2)
 rows=[]
 for k in range(4*5+1):
  z=.988+k*.0046;a=(0,.0055,.0075,.0055)[k%4];rows.append([((.142+a)*x,-.006+(.098+a)*y,z) for x,y in _ring(40)])
 shell(rows,'rubber')
 # Hard torso. Dark composite tub, white covers and an exposed bearing at each shoulder.
 form('slate',*TORSO,n=48,steps=4,roll=.016)
 pos=surf(*TORSO)
 shell([[(x*(.152+e),-.012+y*(.110+e),z) for x,y in _ring(44)] for z,e in ((1.066,0),(1.069,.004),(1.086,.004),(1.089,0))],'steel')
 for i in (-1,1):
  with frame(mirror=i):
   # Breast, flank and lower rib covers.
   panel(pos,[(.026,1.362),(.120,1.362),(.158,1.384),(.150,1.436),(.108,1.458),(.026,1.462)],paint,.0110,.013,step=.018)
   panel(pos,[(.146,1.214),(.206,1.196),(.262,1.206),(.268,1.312),(.180,1.330),(.150,1.312)],paint,.0095,.016,step=.022)
   panel(pos,[(.058,1.098),(.170,1.098),(.196,1.176),(.136,1.192),(.066,1.176)],paint,.0095,.013,step=.022)
   bolt(pos,.078,1.374,.0112);bolt(pos,.140,1.402,.0112);bolt(pos,.158,1.120,.0098)
   # Umbilical socket low on the ribs, with the hose led back over the hip.
   c,x,z,n=on(pos,.112,1.142,.008);n=(n-Z*.12).normalized()
   _lathe(c,[(0,.022),(.004,.024),(.014,.024),(.018,.020),(.024,.017)],'steel' if i<0 else 'orange',n,22)
   _hose([c+n*.018,c+n*.048-Z*.010,V((.196,.090,1.090)),V((.222,.000,1.070)),V((.205,-.105,1.082)),V((.150,-.190,1.120))],.0100,'rubber',10,6)
   # Harness webbing from the chest clip over the collarbone to the pack.
   band([[V((.049+d+(.030 if y<.09 else .008 if y<.13 else 0),y+(.004 if y>.08 else 0),z)) for y,z in ((.1375,1.372),(.1345,1.410),(.121,1.448),(.086,1.480),(.02,1.500),(-.07,1.502),(-.15,1.488))] for d in (.017,-.017)],'strap')
   fbox((.049,.1410,1.390),.042,.024,.010,'steel',.002,.005);fbox((.049,.1465,1.390),.026,.010,.005,'black',.001,.003)
 decal('INTREPID',pos,-.113,1.414,.0120,.0085,'ink' if paint=='chalk' else 'paint')
 with _mount(pos,-.113,1.398,.0116):box((0,0,0),(.050,.0014,.0035),accent)
 # Control unit: tilted display, three gloved knobs and a guarded purge handle.
 panel(pos,[(-.122,1.216),(.122,1.216),(.136,1.244),(.130,1.340),(-.130,1.340),(-.136,1.244)],'iron',.0190,.014,step=.022)
 with _mount(pos,-.038,1.290,.0190):
  fbox((0,.001,0),.126,.082,.008,'black',.002,.010);box((0,.0058,0),(.112,.0012,.068),'void')
  for j in range(5):box((-.016*(j%3),.0068,.024-j*.012),(.076-.032*(j%3),.0014,.0034),'dim' if j in (1,3) else 'tealL')
 for k in range(3):
  p,x,z,n=on(pos,.060+.026*k,1.312,.0190);knob(p,.0085,.012,n,'black','titanium','paint',12,-.4*k)
 with _mount(pos,.086,1.268,.0190):
  fbox((0,.001,0),.076,.030,.006,'black',.002,.006)
  hose([(-.026,.002,0),(-.024,.018,0),(-.014,.022,0),(.014,.022,0),(.024,.018,0),(.026,.002,0)],.0042,accent if paint!='chalk' else 'red',8,3)
 for k in range(6):
  with _mount(pos,-.090+k*.013,1.231,.0190):box((0,0,0),(.008,.002,.0038),'amberL' if k==5 else 'tealL' if k<4 else 'dim')
 # Collar: the fixed half of the neck bearing on a raised, padded deck.
 form(soft,(1.462,0,-.012,.290,.222),(1.492,0,-.008,.276,.258),(1.512,0,-.006,.262,.256),n=40,p=2.2,roll=.010)
 _lathe((0,-.002,1.502),[(0,.126),(.004,.137),(.016,.139),(.020,.136),(.022,.131),(.026,.131)],'metal',n=44)
 for k in range(3):
  with frame((0,-.002,0),turn=(k-1)*62):fbox((0,.139,1.513),.030,.018,.010,accent if k==1 else 'black',.002,.004)
 for i in (-1,1):
  S_=V((i*.200,-.008,1.368));e=V((i*.268,.012,1.112));h=V((i*.264,.084,.888))
  if worn:e+=Y*(-i*.10);h+=Y*(-i*.20)+Z*(.03 if i>0 else .13)
  ax=V((i*.9,.02,-.42)).normalized()
  _lathe(S_-ax*.024,[(0,.084),(.006,.090),(.020,.090),(.024,.086),(.024,.082),(.034,.082),(.038,.078)],'steel',ax,34)
  ring(S_-ax*.011,.0912,.0885,.004,accent,ax,32)
  sleeve([(S_+ax*.006,.077),(S_+ax*.050-Z*.022,.080),(lerp(S_,e,.55)+X*i*.012,.064),(e+Z*.02,.058),(lerp(e,h,.12),.058),(lerp(e,h,.55),.055),(h,.044)],soft,20,[(.08,.22,3),(.41,.62,6),(.86,.96,2)],.0052)
  # Deltoid cover with a unit bar, elbow cup, split gauntlet and a wrist lock.
  a=wrap(S_+ax*.030+Z*.050,lerp(S_,e,.64)+X*i*.012,.076,.070,V((i*1,.20,.15)))
  plate(a,0,a.l*.50,.176,a.l*.90,paint,.011,.034,.024);plate(a,0,a.l*.22,.094,.014,accent,.0150,.004);plate(a,0,a.l*.58,.062,.052,'slate',.0170,.009)
  b=wrap(e+Z*.040,e-Z*.032,.064,.062,V((i*.45,-1,0)));plate(b,0,b.l*.5,.092,b.l*.98,'grip',.010,.026)
  g=wrap(lerp(e,h,.22),lerp(e,h,.86),.060,.052,V((i*.8,.55,.1)))
  plate(g,0,g.l*.5,.140,g.l*.96,paint,.009,.020,.010)
  if i>0:
   # Left forearm computer. The right one carries a cuff checklist rail.
   plate(g,0,g.l*.50,.066,g.l*.62,'black',.0155,.007);plate(g,0,g.l*.56,.050,g.l*.36,'void',.0170,.003)
   for j in range(4):plate(g,.004*(j%2),g.l*(.44+.075*j),.034-.012*(j%2),.0030,'tealL',.0180,.001)
  else:
   for j in range(3):plate(g,0,g.l*(.30+.20*j),.056,.010,accent if j==1 else 'slate',.0135,.003)
  d=(h-e).normalized();_lathe(h-d*.014,[(0,.045),(.003,.050),(.010,.050),(.012,.047),(.016,.047),(.018,.050),(.025,.050),(.028,.045)],'steel',d,28);_lathe(h+d*.012,[(0,.044),(.020,.041)],'black',d,24)
  glove(h+d*.024,d,i,(Y+X*-i*.5).normalized())
 # Life-support pack: a dark frame with removable covers, twin bottles and a hand rail.
 form('slate',*PACK,n=44,roll=.018,p=3.4)
 with frame(turn=180):
  back=surf(*((z,x,-y,w,d) for z,x,y,w,d in PACK),p=3.4)
  panel(back,[(-.106,1.216),(.106,1.216),(.112,1.300),(.100,1.440),(-.100,1.440),(-.112,1.300)],paint,.0100,.018,step=.024)
  panel(back,[(-.098,1.068),(.098,1.068),(.106,1.200),(-.106,1.200)],paint,.0100,.014,louvre(0,1.134,.130,.080,6),.024)
  for i in (-1,1):
   with frame(mirror=i):
    panel(back,[(.132,1.084),(.216,1.084),(.226,1.260),(.208,1.424),(.124,1.436),(.134,1.300)],paint,.0100,.015,step=.024)
    # Bottles are recessed into the lower corners.
    _lathe((.132,.276,1.052),[(0,.012),(.004,.020),(.016,.026),(.120,.026),(.132,.020),(.136,.012)],'metal',Z,20)
    for z in (1.082,1.150):ring((.132,.276,z),.0275,.0255,.008,'black',Z,20)
  if not WEB:
   decal('07',back,0,1.368,.0104,.046,'ink' if paint=='chalk' else 'paint');decal('LIFE SUPPORT',back,0,1.320,.0104,.0095,'ink' if paint=='chalk' else 'paint')
   with _mount(back,0,1.262,.0100):
    fbox((0,.001,0),.104,.036,.007,'black',.002,.006);box((-.014,.0052,0),(.060,.0014,.006),'tealL');box((.034,.0052,0),(.014,.0014,.014),'amberL')
 hose([(-.074,-.226,1.476),(-.074,-.230,1.508),(-.060,-.232,1.522),(.060,-.232,1.522),(.074,-.230,1.508),(.074,-.226,1.476)],.0085,accent,10,4)
 for i in (-1,1):_lathe((i*.118,-.226,1.462),[(0,.017),(.014,.017),(.018,.014),(.026,.014),(.028,.010)],'steel',Z,18)
 tube((.118,-.226,1.486),(.124,-.230,1.600),.0022,'black',6)
 helmet((0,.004,1.655),paint,-16 if worn else 0)
