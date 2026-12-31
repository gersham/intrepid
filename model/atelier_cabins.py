"""Soft furnishing and built-in joinery that close rooms down to a comfortable size."""
from atelier import *
from atelier_mess import down,cham,ccw,plate_tag,worktop,HAB
from interior import WW,DAY
def armchair(p,turn=0,mat='aniline',shellmat='joinery'):
 """Swivel tub chair. The back is at +Y, so the occupant looks along -Y."""
 with frame(p,turn):
  import seatmap
  seatmap.register('chair','Armchair',(0,-.043,1.215))
  lathe((0,0,0),[(0,.235),(.01,.235),(.016,.228),(.02,.20),(.032,.07),(.05,.045),(.23,.04),(.25,.09),(.262,.15)],'slate',n=36)
  spun((0,-.01,0),.64,.62,[(.25,.12,.18),(.256,.05,.22),(.28,.012,.24),(.30,.002,.25),(.315,.004,.25)],shellmat,7)
  top=lambda a:.60+.30*ease((np.cos(a)+.18)/.95)
  A=np.linspace(-2.18,2.18,45);rows=[]
  for a in A:
   m=min(1,(2.18-abs(a))/.13);k=max(0,1-(1-m)**2)**.5;t=float(top(a))
   r0=.315;w=.046*(.35+.65*k);z0=.27;t=t-.035*(1-k)
   sec=rounded([(r0-w/2,z0),(r0+w/2,z0),(r0+w/2+.028,t),(r0-w/2+.028,t)],[.008,.008,.02,.02],3)
   rows.append([V(((r)*sin(a),(r)*cos(a)*.98,z)) for r,z in sec])
  shell([r[::-1] for r in rows],shellmat)
  inner=lambda u,v:np.stack([(.288+.06*v)*np.sin(u/.29),(.288+.06*v)*np.cos(u/.29)*.98,.40+v],-1)
  o=[(a*.29,.0) for a in np.linspace(-1.95,1.95,15)]+[(a*.29,float(top(a))-.40-.022) for a in np.linspace(1.95,-1.95,27)]
  o=list(sh.Polygon(o).buffer(-.02).buffer(.02).exterior.simplify(.0008).coords)[:-1]
  cushion(ccw(o),inner,.045,mat,.026,.008,[[(a*.29,-.05),(a*.29,.5)] for a in np.linspace(-1.5,1.5,9)],.010,.010,.022,flip=False,welt='strapwelt')
  seat=lambda u,v:np.stack([u,v,.318-.02*(v+.25)],-1)
  cushion(rounded([(-.235,-.29),(.235,-.29),(.262,.03),(.15,.225),(-.15,.225),(-.262,.03)],[.07,.07,.1,.1,.1,.1],5),seat,.105,mat,.04,.016,(),step=.03,welt='strapwelt')
def stool(p):
 with frame(p):
  import seatmap
  seatmap.register('stool','Galley stool',(0,0,1.42),pitch=-.25)
  lathe((0,0,0),[(0,.165),(.008,.165),(.013,.16),(.016,.14),(.028,.04),(.05,.026),(.56,.022),(.59,.05),(.60,.09)],'steel',n=30)
  torus((0,0,.24),.135,.009,'steel',Z,30,8)
  for k in range(3):
   a=k*tau/3+.4;tube((0,0,.24),(.135*cos(a),.135*sin(a),.24),.006,'steel',8)
  cushion([(.172*a,.172*b) for a,b in polar(28)],lambda u,v:np.stack([u,v,np.full_like(u,.60)],-1),.055,'aniline',.026,.008,(),step=.03,welt='strapwelt')
def books(w,h=.23,d=.15,seed=1,lean=True):
 """Mixed spines standing on local z=0, spines facing +Y."""
 r=random.Random(seed);x=-w/2
 while x<w/2-.03:
  t=r.uniform(.014,.034);a=h*r.uniform(.72,1.);c=r.choice(['iron','aniline','burnt','resin','olive','joinery','slate','creamTin'])
  o=-d*r.uniform(0,.08);fillet((x+t/2,o,a/2),t,d*.94,a,.002,c,.0015,2)
  if r.random()<.45:box((x+t/2,o+d*.47,a*r.choice([.72,.8,.84])),(t*.62,.0012,.004),'creamTin')
  x+=t+.0012
def lamp(p,h=.30):
 """Opal reading lamp on a turned stem; the only soft-shaped light in the room."""
 with frame(p):
  lathe((0,0,0),[(0,.055),(.01,.055),(.014,.05),(.018,.012),(h*.62,.009),(h*.64,.02)],'brass',n=28)
  lathe((0,0,h*.62),[(0,.03),(.01,.062),(.05,.078),(.095,.07),(.125,.045),(.135,.012)],'coveL',n=28)
  light('Lounge reading lamp',(0,0,h+.03),(0,0,2),7,(1,.62,.32),.08,kind='POINT')
def curtain(x1,x2,z1,z2,mat='bedding',folds=9,y=0.):
 n=folds*8;u=np.linspace(0,1,n+1);rows=[]
 for t in np.linspace(0,1,7):
  z=lerp(z2,z1,t);a=.012+.012*t
  rows.append([(lerp(x1,x2,q)+.004*sin(9*q+3*t),y+a*sin(q*folds*tau)+.005*sin(q*31+t*4)*t,z) for q in u])
 band(rows[::-1],mat);band([[(a,b+.002,c) for a,b,c in r] for r in rows],mat)
 tube((x1-.02,y,z2+.012),(x2+.02,y,z2+.012),.006,'steel',10)
def rug(x,y,w,d,mat='strap',turn=0):
 with frame((x,y,0),turn):
  fillet((0,0,.006),w,d,.014,.05,mat,.006,5)
  for s in (-1,1):
   for k in (.11,.135):box((0,s*(d/2-k),.0135),(w-.2,.007,.0012),'strapwelt')
def niche_wall(w,h,cols,rows,seed=1,back='aniline'):
 """Open shelving in a facing frame. Origin is centre bottom; 0.24 m deep."""
 t=.02;d=.24;cw=(w-t)/cols;ch=(h-t)/rows
 geom([(-w/2,0,-d),(w/2,0,-d),(w/2,h,-d),(-w/2,h,-d)],[(0,1,2,3)],back)
 for k in range(cols+1):fillet((-w/2+t/2+k*cw,h/2,-d/2),t,h,d,.003,'joinery',.003,2)
 for k in range(rows+1):fillet((0,t/2+k*ch,-d/2),w,t,d-.004,.003,'wood',.003,2)
 r=random.Random(seed)
 for i in range(cols):
  for j in range(rows):
   x=-w/2+t/2+(i+.5)*cw;y=t+j*ch;q=r.random()
   with frame((x,y,-d/2),m=basis(X,Z,Y)):
    if q<.55:books(cw-t-.03,min(.25,ch-.06),.15,seed*17+i*5+j)
    elif q<.72:fillet((0,0,.085),cw*.72,.17,.17,.012,'olive',.008,3);fillet((0,.087,.10),cw*.3,.006,.022,.006,'black',.002,3)
    elif q<.86:lathe((0,0,0),[(0,.035),(.02,.05),(.09,.055),(.14,.03),(.16,.026),(.17,.03)],'burnt',n=24)
    else:lathe((-.03,0,0),[(0,.05),(.004,.05),(.01,.012),(.09,.01)],'brass',n=20);orb((-.03,0,.13),(.045,.045,.045),'blueblk',20,12)
  bar((-w/2+t/2+(i+.12)*cw,h-t-.004,-.02),(-w/2+t/2+(i+.88)*cw,h-t-.004,-.02),.006,.005,'coveL')
def divider(p,l,turn=0):
 """Waist-high planter and bookcase; gives the sitting area an edge without closing it off."""
 from living import plant
 with frame(p,turn):
  box((0,0,.05),(l-.08,.24,.10),'void',.004)
  for s in (-1,1):
   with frame(turn=0 if s>0 else 180):
    with facing((0,.145,0)):
     hole=rect(0,.46,l-.16,.50,.04,5) if s>0 else None
     skin(cham(-l/2,l/2,.09,.82,.03,.01),flat,.012,-.02,'joinery',.004,[hole] if hole else [slot(0,.72,l*.5,.012)],.8)
     if hole:
      with frame((0,.215,.0)):niche_wall(l-.17,.50,3,1,5)
  for s in (-1,1):fillet((s*(l/2-.01),0,.455),.02,.30,.73,.006,'joinery',.004,3)
  aperture((0,0,.82),l+.012,.324,[(-.02,0,.03),(.012,0,.03),(.02,.004,.028),(.022,.014,.022),(.016,.024,.018),(-.05,.03,.016)],'wood',4)
  box((0,0,.79),(l-.05,.26,.012),'leather')
  r=random.Random(4)
  n=round(l/.2)
  for k in range(n):
   x=(k-(n-1)/2)*(l-.16)/max(1,n-1)
   # Foliage only: the crowns emerge from the trough.
   for i in range(11):
    with frame((x,r.uniform(-.05,.05),.795),turn=i*137+k*40):
     h=r.uniform(.12,.30);w=r.uniform(.07,.17);path=[V((w*u**1.4,0,h*(u*1.5-.56*u*u))) for u in (0,.28,.55,.82,1)];st=[]
     for j,v in enumerate(path):
      q=.024*sin(j*pi/4)**.6+.0006;st.extend([v-Y*q,v+Z*q*.4,v+Y*q])
     geom(st,[(j,j+3,j+4,j+1) for j in range(12) if j%3!=2],'leaf' if (i+k)%3 else 'olive2',smooth=True)
def peninsula(p,w,d=.56):
 """Breakfast bar between galley and lounge, slatted on the sitting side (+Y)."""
 from living import mug
 with frame(p):
  box((0,-.05,.05),(w-.12,d-.24,.10),'void',.004)
  box((0,-.07,.47),(w-.03,d-.17,.76),'black',.004)
  with facing((0,.122,0)):
   n=round((w-.04)/.052)
   for k in range(n):fillet(((k-(n-1)/2)*.052,.48,.0),.040,.74,.026,.006,'wood',.004,2)
  with facing((0,-.262,0),-X,Z,-Y):
   from atelier_mess import counter_front
   counter_front(w-.04,.13,.84,2,'BR','linen','DB')
  for s in (-1,1):fillet((s*(w/2-.012),-.07,.48),.024,d-.13,.80,.008,'joinery',.004,3)
  with frame((0,0,.905)):spun((0,0,0),w+.06,d,[(-.034,.03,.07),(-.03,.008,.08),(-.026,.001,.085),(-.02,0,.085),(-.006,0,.085),(-.002,.002,.084),(0,.008,.08)],'wood',6)
  bar((-w/2+.08,.13,.862),(w/2-.08,.13,.862),.009,.007,'coveL')
  light('Lounge bar underlight',(0,.18,.85),(0,.25,0),1.4,(1,.62,.34),w-.2,.03)
  for s in (-1,1):
   with facing((s*(w/2),-.07,0),Y*(-s),Z,X*s):
    for k in range(7):fillet(((k-3)*.052,.48,.004),.040,.74,.016,.005,'wood',.003,2)
  mug(-w*.22,.04,.905,'chalk');lathe((w*.18,-.02,.905),[(0,.06),(.004,.065),(.03,.115),(.055,.135),(.058,.133),(.034,.108),(.01,.06)],'burnt',n=40)
  # Five pieces nest against the sloped bowl with space between them.
  for k in range(5):
   a=k*tau/5+.2;r=.059+.003*(k%2)
   orb((w*.18+r*cos(a),-.02+r*sin(a),.948+.002*(k%2)),(.033,.033,.031),['olive2','burnt','olive2','tan','burnt'][k],16,10)
def throw(points,w,mat='bedding'):
 """A blanket falling over an edge, with hem and slight folds."""
 p=np.array(points,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];c=CubicSpline(t,p);rows=[]
 for q in np.linspace(0,t[-1],26):
  a=V(c(q));d=V(c(q,1)).normalized();n=X.cross(d).normalized();f=.3+.7*q/t[-1]
  rows.append([a+X*(u*w)+n*(.007*sin(u*17+q*3)*f+.004*sin(u*37)*f+.008) for u in np.linspace(-.5,.5,30)])
 band(rows,mat);band([[a-Z*.0+V((0,0,-.004)) for a in r[::-1]] for r in rows],mat)
def work_desk(p,turn,warm,w=2.05):
 """Built-in desk under a lit shelf; its reveal wraps the user."""
 from living import mug,tablet
 with frame(p,turn):
  with facing((0,-.20,0)):
   hole=rect(0,1.28,w-.14,.92,.08,7)
   skin(cham(-w/2,w/2,.80,2.30,.07,.015),flat,.09,-.12,'linen' if warm else 'joinery',.01,[hole],.9)
   aperture((0,1.28,.05),w-.14,.92,[(.0395,-.004,.084),(.0415,0,.08),(.036,.01,.074),(-.05,.022,.064),(-.09,.03,.05)],'slate',7)
   quilt=lambda u,v:np.stack([u,v,np.full_like(u,-.05)],-1)
   n=12;cw=(w-.2)/n;cushion(rect(0,1.28,w-.18,.88,.05,4),quilt,.02,'aniline' if warm else 'cushion',.02,.006,[[(-w/2+.1+cw*q,.8),(-w/2+.1+cw*q,1.8)] for q in range(1,n)],.008,.009,.06)
   # Both display backs reach the liner through the quilt, leaving the
   # machined lip and the glass proud of the return.
   for x,z,width,height,key in [(-.2,1.33,.94,.52875,1 if warm else 6),(.62,1.36,.34,.19,8)]:
    spun((x,z,0),width+.062,height+.062,[(-.061,.006,.018),(-.048,0,.024),(.019,0,.024),(.025,.006,.018)],'black',3)
    with frame((x,z,.026)):screen(width,height,key)
   bar((-w/2+.14,1.725,.055),(w/2-.14,1.725,.055),.012,.008,'coveL')
   light('Quarters desk cove',(0,1.70,.09),(0,.8,.25),5.5,(1,.66,.38) if warm else (1,.76,.56),1.7,.03)
  box((0,-.192,.785),(w-.16,.126,.085),'slate',.005,.018)
  fillet((0,-.05,1.83),w-.1,.26,.022,.01,'wood',.004,3)
  with frame((-.52,-.05,1.841)):books(.7,.22,.15,31 if warm else 32)
  with frame((.5,-.05,1.841)):lathe((0,0,0),[(0,.04),(.03,.06),(.1,.055),(.13,.03),(.15,.034)],'burnt',n=26)
  with frame((0,.07,.78)):spun((0,0,0),w,.70,[(-.036,.05,.05),(-.032,.012,.06),(-.026,.001,.066),(-.02,0,.066),(-.006,0,.066),(-.002,.002,.065),(0,.008,.06)],'wood' if warm else 'joinery',5)
  fillet((0,.12,.7815),.86,.44,.003,.02,'aniline',.001,4)
  for s in (-1,1):
   x=s*(w/2-.235)
   box((x,-.012,.04),(.368,.486,.08),'black',.006,.032)
   box((x,.02,.404),(.42,.54,.692),'black',.004)
   with facing((x,.296,0)):
    from atelier_mess import counter_front
    counter_front(.42,.07,.735,1,'', 'linen' if warm else 'joinery','D')
   fillet((x-s*.212,.03,.40),.018,.56,.70,.005,'joinery',.003,2)
  tablet((.252,.13,.7855),.29,4 if warm else 5,-9);mug(-.52,.16,.78,'iron')
  with frame((-.2,.16,.7835)):
   fillet((0,0,.004),.42,.14,.009,.01,'slate',.002,3);keyboard(0,0,17,5,.0232,.0245,{(3,0):'dim'},.0088,3)
  lamp((.86,.026,.78),.32)
def captain():
 """Port cabin: a sleeping alcove, a sitting nook and a study around one short path."""
 from living import bench,table,lockers,cabinet,mug,tablet,plant,pad
 from quarters import mattress
 work_desk((-2.344,21.877,0),180,True)
 armchair((-2.44,21.22,0),192)
 with frame((-4.519,21.903,0),turn=180):lockers(0,0,3,.608,'CS',color='joinery')
 # Bed enclosure: platform, headboard, lined hull side and dropped canopy.
 with frame((-4.086,17.415,0)):
  spun((0,0,0),1.60,2.33,[(.0,.12,.1),(.10,.12,.1),(.105,.02,.10),(.12,.002,.11),(.13,0,.11),(.29,0,.11),(.302,.004,.108),(.306,.015,.1)],'wood',7)
  bar((.70,-1.0,.085),(.70,1.0,.085),.01,.008,'coveL')
 mattress(-4.086,17.415,.36,1.468,True)
 with frame((-4.086,16.20,0)):
  with facing((0,.06,0)):
   n=8;w=1.72/n
   fillet((0,1.02,-.079),1.768,.922,.162,.064,'joinery',.01,4)
   cushion(rect(0,1.02,1.72,.86,.05,4),flat,.055,'aniline',.034,.012,[[(-.86+w*k,.5),(-.86+w*k,1.6)] for k in range(1,n)],.013,.012,.035,welt='strapwelt')
   fillet((0,1.485,.045),1.78,.024,.12,.008,'wood',.004,3)
   for s in (-1,1):
    with frame((s*.60,1.27,.057)):
     lathe((0,0,0),[(0,.026),(.012,.026),(.016,.02)],'brass',n=24)
     limb([((0,0,.012),.011,.011,.49),((0,.03,.06),.011,.011,.49),((0,.02,.11),.011,.011,.49)],'brass',X)
     lathe((0,.02,.11),[(-.005,.016),(.03,.034),(.05,.036),(.05,.03),(.03,.027)],'black',(0,-.5,.86),24)
     light('Quarters bed reader',(0,.0,.15),(0,-.5,.75),9,(1,.62,.33),.03,kind='SPOT',spot=70)
   with frame((-.2,1.497,.045),m=Matrix([(1,0,0,0),(0,0,1,0),(0,1,0,0),(0,0,0,1)])):books(.5,.2,.09,44)
 with down((-4.103,17.42,2.20)):
  skin(cham(-.95,.95,-1.17,1.17,.12,.03),flat,.03,-.26,'linen',.012,[rect(0,0,1.3,1.66,.12,6)],.9,edge='joinery')
  for k in range(13):fillet(((k-6)*.099,0,.0),.076,1.62,.024,.006,'wood',.003,2)
  for a,b in (((-.72,-.9),(-.72,.9)),((.72,-.9),(.72,.9))):bar((*a,.04),(*b,.04),.008,.006,'coveL')
  light('Quarters bed canopy',(0,0,.05),(0,0,2),26,(1,.66,.40),1.2,1.5)
 # Shelved partition at the foot separates sleep from the sitting nook.
 with frame((-4.208,18.74,0)):
  box((0,-.10,1.1),(1.84,.02,2.18),'joinery',.004);box((0,.02,2.33),(1.878,.28,.26),'joinery',.004)
  with facing((0,.15,.0)):
   with frame((0,.10,0)):niche_wall(1.84,2.05,4,6,9)
  for s in (-1,1):fillet((s*.925,.02,1.11),.028,.28,2.2,.008,'joinery',.005,3)
  fillet((0,.02,.05),1.84,.26,.10,.006,'slate',.004,2)
  with facing((0,-.112,1.15),-X,Z,-Y):
   n=9;w=1.8/n;cushion(rect(0,0,1.8,1.4,.05,4),flat,.03,'bolster',.024,.008,[[(-.9+w*k,-.8),(-.9+w*k,.8)] for k in range(1,n)],.01,.011,.06)
 with frame((-5.063,17.5,0),turn=-82.525):
  with facing((0,.02,0)):
   skin(cham(-1.05,1.05,.62,2.12,.08,.02),flat,.05,-.1,'joinery',.01,[rect(0,1.45,1.60,.90,.05,5)],.9)
   spun((0,1.45,0),1.64,.94,[(-.04,0,.061),(.012,0,.061),(.018,.006,.055)],'black',4)
   with frame((0,1.45,.02)):screen(1.50,.84375,'feed')
 # Sitting nook.
 rug(-4.05,20.18,2.0,1.95)
 bench((-4.986,20.182,0),1.899,.72,2,-82.525,'cushion',True)
 table((-4.18,20.2,0),.52,.92,.50)
 lamp((-4.2,19.9,.512),.26);mug(-4.09,20.42,.512,'iron')
 with frame((-4.24,20.33,.5135),turn=20):
  for k,m in enumerate(['burnt','resin']):fillet((0,0,.0105+.022*k),.2-.02*k,.145,.022,.003,m,.0015,2)
 armchair((-3.339,20.072,0),82)
 for x,y,t,c in [(-4.99,19.52,70,'strapwelt'),(-5.02,20.78,112,'cushion')]:
  with frame((x,y,.66),turn=t,pitch=-18):pad((0,0,0),.40,.14,.38,c,.6,.008,36,20)
 # Low credenza on the inboard wall, clear of the door.
 with frame((-1.324,20.622,0),turn=90):
  cabinet(0,0,1.0,'CB',3,.80,'wood','joinery');plant(-.36,.02,.80,.8)
  with frame((.12,-.05,.80)):books(.36,.22,.15,51)
 with facing((-1.033,20.72,0),Y,Z,-X):
  skin(cham(-.52,.52,1.05,2.05,.05,.015),flat,.03,-.03,'linen',.008,(),.8)
  label('INTREPID',(0,1.62,.0315),.07,'slate',X,Y,1,.3);label('SC 07    /    DEEP SURVEY',(0,1.52,.0315),.018,'burnt',X,Y,1,.3)
 light('Quarters study pool',(-2.4,20.6,2.32),(-2.4,20.9,.5),150,(1,.72,.48),.06,kind='SPOT',spot=70)
 light('Quarters aisle pool',(-2.784,18.516,2.30),(-2.899,18.385,0),108,(1,.72,.48),.06,kind='SPOT',spot=74)
 light('Quarters nook pool',(-4.1,20.2,2.32),(-4.15,20.15,.5),210,(1,.68,.42),.06,kind='SPOT',spot=66)
