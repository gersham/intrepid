"""Inhabited deck fittings: linings, seating, joinery and the galley.

Faces are trimmed sheets with 3 mm shut lines. Pulls are shadow gaps, not applied handles."""
from atelier import *
from interior import CW,WW,DAY,COOL
def down(p):return frame(p,m=basis(X,Y,-Z))
def ccw(o):return o if sh.Polygon(o).exterior.is_ccw else o[::-1]
def shift(o,x=0,y=0,s=1):return ccw([(s*a+x,b+y) for a,b in o])
def cham(x1,x2,y1,y2,c=.03,r=.01):
 return rounded([(x1+c,y1),(x2-c,y1),(x2,y1+c),(x2,y2-c),(x2-c,y2),(x1+c,y2),(x1,y2-c),(x1,y1+c)],r,3)
class Lining:
 """Wall sheet swept from a (depth, height) section in a frame whose +Y faces the room."""
 def __init__(self,rows):
  a=np.array(rows);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(a,axis=0),axis=1))]
  self.c=CubicSpline(t,a,bc_type='natural');self.end=t[-1];self.f=np.linspace(0,t[-1],900);self.z=self.c(self.f)[:,1]
 def rise(self,z):return float(np.interp(z,self.z,self.f))
 def pos(self,u,v):c=self.c(v);return np.stack([u,c[...,0],c[...,1]],-1)
 def at(self,u,z,h=0.):return V(drape(self.pos,np.array([u]),np.array([self.rise(z)]),np.array([h]),True)[0])
 def on(self,u,z,h=0.):
  p=self.at(u,z);n=(self.at(u,z,.05)-p).normalized();y=self.at(u,z+.02)-self.at(u,z-.02);y=(y-n*y.dot(n)).normalized()
  return frame(p+n*h,m=basis(X,y,n))
 def patch(self,x1,x2,z1,z2,c=.04,r=.012):return cham(x1,x2,self.rise(z1),self.rise(z2),c,r)
 def skin(self,o,mat,holes=(),cap=.012,bevel=.004,step=.07):skin(o,self.pos,cap,-.02,mat,bevel,holes,step,flip=True,wide=.7)
 def pad(self,o,mat,t=.02,**k):cushion(o,self.pos,t,mat,flip=True,**k)
 def back(self,a,b,mat='void',depth=.03):
  n=30;band([[V(p) for p in drape(self.pos,np.full(n,x),np.linspace(0,self.end,n),np.full(n,-depth),True)] for x in (b,a)],mat)
HAB=Lining([(.30,.03),(.33,.14),(.325,.30),(.27,.50),(.235,.75),(.235,1.2),(.25,1.65),(.30,1.92),(.42,2.16),(.64,2.33),(.90,2.41)])
def plate_tag(x,y,z,a,b='',dark=False):
 fillet((x,y,z+.0008),.088,.024,.0022,.004,'steel',.0008,2)
 label(a,(x-.037,y+.0035,z+.0025),.0078,'ink',X,Y,1,.1,.074,-1)
 label(b or 'ISV 07',(x-.037,y-.0065,z+.0025),.0042,'ink',X,Y,0,.12,.074,-1)
def hab_rib(x,mat='joinery'):
 rows=[]
 for z,w,d in [(.02,.12,.09),(.35,.115,.085),(.58,.08,.055),(1.2,.07,.045),(1.75,.075,.052),(2.05,.095,.075),(2.27,.105,.08),(2.39,.1,.07)]:
  rows.append((HAB.at(x,z,.006),w,d,.32))
 limb(rows,mat,X,steps=5,ends=.03)
 for z in (.46,.66,1.86,2.04):
  p=HAB.at(x,z,.006);n=(HAB.at(x,z,.3)-p).normalized();d=np.interp(z,[.35,.58,1.2,1.75,2.05],[.085,.055,.045,.052,.075])
  cap(p+n*(d/2+.0003),.0065,n,'steel')
def contours(cx,cz,h):
 for k in range(13):
  p=[]
  for m in range(72):
   a=m*pi/36;r=.105+k*.031+.034*sin(3*a+.18*k)+.018*cos(7*a+.011*k)+.011*sin(11*a-.264*k)
   p.append((cx+r*cos(a)*1.157+.042*cos(.32*k),cz+r*sin(a)*.8+.026*sin(.5*k)))
  a=drape(HAB.pos,*offset(ccw(p),0).T,np.full(72,h),True);w=.0011 if k%3 else .0021
  b=drape(HAB.pos,*offset(ccw(p),w).T,np.full(72,h),True)
  geom([*map(tuple,a),*map(tuple,b)],sides(72),'burnt' if k==4 else 'slate')
def builder_plate():
 """Cast letters and a compass rose on a satin enamel ground. Local +Z faces the room."""
 # The wood slats land behind the plate. A narrow shadow joint and a
 # brushed return on the perimeter catch the light under the upper cove.
 fillet((0,0,.013),1.323,.342,.042,.049,'aniline',.008,7)
 fillet((0,0,.036),1.301,.322,.017,.042,'brass',.006,7)
 fillet((0,0,.045),1.275,.297,.013,.034,'blueblk',.004,6)
 for s in (-1,1):
  for t in (-1,1):cap((s*.604,t*.113,.052),.0075,Z,'brass')
 # An open sight ring with a long north point and split orbital track.
 with frame((-.451,0,.05)):
  ring((0,0,.005),.091,.086,.008,'brass',Z,64,.001)
  for d in (0,90,180,270):
   with frame(turn=d):
    reach=.122 if d==0 else .105 if d==180 else .11
    for s,metal in ((-1,'gold'),(1,'brass')):
     with frame(mirror=s):
      pts=[(.0007,.013),(.028,.027),(.0007,reach)]
      skin(pts,flat,.018,.001,metal,.0011,step=.15,edge='cu')
  cyl((0,0,.009),.016,.019,'nickel',Z,24,.002)
  cyl((0,0,.019),.009,.004,'navy',Z,20,.001)
  for d in (45,135,225,315):
   with frame(turn=d):fillet((0,.082,.009),.006,.034,.014,.002,'nickel',.001,2)
 fillet((-.291,0,.053),.004,.188,.006,.001,'brass',.001,2)
 # Preserve the counters in P, R and D. Form a rolled highlight along
 # every contour and a darker 10 mm return, visible from the passage.
 letters=[glyph(1,c) for c in 'INTREPID']
 caph=fonts[1]['OS/2'].sCapHeight
 spacing=.24*caph
 scale=min(.104/caph,.78/(sum(adv for adv,_ in letters)+7*spacing))
 x=.126-.5*scale*(sum(adv for adv,_ in letters)+7*spacing)
 for advance,tris in letters:
  paths=sh.union_all([sh.Polygon([(x+u*scale,.028+scale*(v-.5*caph)) for u,v in tri]) for tri in tris])
  for p in sh.get_parts(paths):
   outline=list(p.exterior.coords)[:-1]
   counters=[list(h.coords)[:-1] for h in p.interiors]
   skin(outline,flat,.065,.050,'creamTin',.0019,counters,.16,edge='brass')
  x+=(advance+spacing)*scale
 label('SC  07     /     DEEP  SURVEY',(.126,-.079,.0545),.018,'linen',X,Y,1,.267,.535)
 for s in (-1,1):
  fillet((.126+s*.309,-.079,.054),.127,.004,.006,.001,'brass',.001,2)
 # The low hood conceals the strip from seated eye level.
 fillet((0,.225,.046),1.099,.022,.086,.009,'aniline',.004,5)
 fillet((0,.213,.075),1.01,.006,.009,.002,'coveL',.001)
 light('Lounge nameplate',(0,.203,.081),(0,-.067,.043),3.25,(1,.765,.49),1.017,.016)
def recessed_wall(length,port):
 """Pressed cabin lining: a quilted wainscot, one deep ledge and a clean upper shell."""
 l=length;w=1.72;R=HAB.rise
 HAB.back(.22,l-.22,depth=.115 if port else .03)
 for k in range(4):hab_rib(l/2+(k-1.5)*w)
 shellmat='linen' if port else 'joinery'
 for j in range(3):
  x=l/2+(j-1)*w;a,b=x-w/2+.052,x+w/2-.052
  HAB.skin(HAB.patch(a,b,.05,.355,.04),'slate',[slot(x+(k-1.5)*.36,R(.15)+m*.022,.3,.009) for k in range(4) for m in range(5)])
  bar(HAB.at(a+.05,.392,.004),HAB.at(b-.05,.392,.004),.009,.007,'coveL',0,Y)
  # Upholstered lower wall at shoulder height when seated.
  n=6;mw=(b-a)/n
  HAB.pad(HAB.patch(a,b,.43,.985,.035,.012),'aniline' if port else 'bolster',.022,r=.02,crown=.008,seams=[[(a+mw*k,R(.42)),(a+mw*k,R(1.0))] for k in range(1,n)],depth=.009,width=.009,step=.024,thread='stitch' if port else None)
  # Rail between fabric and shell doubles as a hand hold.
  for s in (-1,1):
   limb([(HAB.at(x+s*.62,1.028,-.01),.022,.03),(HAB.at(x+s*.62,1.028,.032),.02,.026)],'steel',X)
  limb([(HAB.at(a+.03,1.028,.034),.026,.017,.48),(HAB.at(b-.03,1.028,.034),.026,.017,.48)],'aniline',Z,ends=.6)
  if j==1 or not port:
   o=HAB.patch(a,b,1.07,1.93,.11,.018);h=[slot(b-.19,R(1.12),.16,.02)]
   HAB.skin(o,shellmat,h,.014,.005)
   if port:
    contours(x-.05,R(1.50),.0156)
    with HAB.on(x+.55,1.21,.0142):plate_tag(0,0,0,'CALDERA  IX','SURVEY PLATE  04')
   else:
    for k in range(26):
     HAB.skin(rect(x+(k-12.5)*.0535,R(1.53),.04,.60,.006,2),'wood',cap=.026,bevel=.003,step=.15)
    if j==2:
     with HAB.on(x,1.54,.025):builder_plate()
  else:
   # The shelf spans the full depth of the niche, in front of the liner.
   nx=x+(.0 if j else .02);nw,nh=.98,.46
   hole=rect(nx,R(1.53),nw,nh,.07,6)
   o=HAB.patch(a,b,1.07,1.93,.11,.018)
   HAB.skin(o,shellmat,[hole,slot(nx,R(1.15),.3,.016)],.014,.005)
   with HAB.on(nx,1.53,0):
    aperture((0,0,0),nw,nh,[(.0145,-.004,.073),(.0155,0,.07),(.012,.007,.065),(-.09,.02,.055),(-.1,.03,.05),(-.105,.05,.04)],'slate',7)
    geom([(p,q,-.10) for p,q in corners(nw-.05,nh-.05,.05,5)],[tuple(range(24))],'aniline')
    shelf=-nh/2+.033
    fillet((0,shelf-.006,-.043),nw-.05,.012,.108,.005,'wood',.002,4)
    bar((-nw/2+.09,nh/2-.022,-.02),(nw/2-.09,nh/2-.022,-.02),.007,.005,'coveL')
    r=random.Random(5+j);px=-nw/2+.1
    for k in range(11 if j else 7):
     t=r.uniform(.017,.036);hh=r.uniform(.17,.235);px+=t/2
     with frame((px,shelf+hh/2,-.055)):
      fillet((0,0,0),t,hh,.072,.003,['iron','aniline','burnt','resin','olive','joinery'][r.randrange(6)],.0015,2)
      fillet((0,hh*.32,.0362),t*.7,.012,.001,.001,'paint',.0003,2)
     px+=t/2+.0015
    if j==0:
     lathe((.3,shelf,-.046),[(0,.034),(.005,.036),(.13,.036),(.151,.024),(.16,.024)],'nickel',Y,16)
     cyl((.3,shelf+.169,-.046),.026,.021,'aniline',Y,16)
    light('Lounge niche',(0,nh/2-.04,-.015),(0,-nh/2,-.05),1.1,(1,.66,.38),nw*.7,.02)
  # Upper cove with a real louvre, following the ceiling turn.
  HAB.skin(HAB.patch(a,b,1.985,2.385,.04),'slate' if port else 'iron',[slot(x,R(2.15)+m*.028,1.05,.0095) for m in range(4)])
  bar(HAB.at(a+.04,1.957,.005),HAB.at(b-.04,1.957,.005),.011,.008,'silkL' if port else 'coveL',0,Y)
 light('Lounge wall cove',HAB.at(l/2,1.95,.05),HAB.at(l/2,1.1,.12),4.2,(1.,.64,.36),l-1.4,.03)
def horizon():
 """Lounge feature: 3.20 x 1.20 m exterior view on the forward partition."""
 from atelier_bridge import letterbox
 W,H=3.20,1.20
 with frame((2.93,15.80,1.70),m=basis(-X,Z,-Y)):
  hole=rect(0,0,W+.06,H+.06,.045,6)
  o=rounded([(-1.745,-.60),(-1.66,-.685),(1.66,-.685),(1.745,-.60),(1.745,.58),(1.62,.70),(-1.62,.70),(-1.745,.58)],.04)
  skin(o,flat,.05,-.18,'slate',.012,[hole],1.2)
  shell([[(a,b,z) for a,b in offset(hole,q)] for z,q in [(.0,.02),(.004,.0195),(.016,.016),(.0485,.003),(.0512,-.003),(.0502,-.01)]],'black',False)
  geom([(a,b,.001) for a,b in offset(hole,-.01)],[tuple(range(len(hole)))],'void')
  ok=(ASSETS/'lcd.horizon.png').exists();v=letterbox('horizon' if ok else 'feed',W/H)
  geom([(-W/2,-H/2,.004),(W/2,-H/2,.004),(W/2,H/2,.004),(-W/2,H/2,.004)],[(0,1,2,3)],'lcd.horizon' if ok else 'lcd.feed',uv=[(0,v[0]),(1,v[0]),(1,v[1]),(0,v[1])])
  for s in (-1,1):
   for y in (-.45,0,.45):cap((s*1.695,y,.0502),.0055)
  bar((-1.55,.712,.0),(1.55,.712,.0),.012,.01,'coveL')
  light('Lounge screen halo',(0,.73,.01),(0,.9,.5),1.4,(1,.62,.34),3.,.03)
  light('Lounge exterior screen',(0,0,.08),(0,-.6,2.),15,(.55,.74,1),3.0,1.0)
def dining_light():
 """Shallow pressed coffer with a slim opal blade held in a dark trough."""
 with down((0,0,-.012)):
  hole=rect(0,0,.62,3.3,.12,7)
  skin(cham(-1.32,1.32,-2.68,2.68,.24,.05),flat,.055,-.03,'linen',.016,[hole,*[rect(s*.86,(k-2)*.92,.13,.72,.02,3) for s in (-1,1) for k in range(5)]],.9)
  aperture((0,0,0),.62,3.3,[(.0545,-.004,.124),(.0565,0,.12),(.05,.012,.11),(-.02,.075,.07),(-.028,.09,.06),(-.028,.12,.05)],'joinery',7)
  geom([(x,y,-.027) for x,y in corners(.5,3.15,.06,4)],[tuple(range(20))],'slate')
  for s in (-1,1):
   for k in range(5):
    y=(k-2)*.92
    fillet((s*.86,y,.028),.126,.716,.012,.018,'black',.003,3)
    for m in range(11):fillet((s*.86,y+(m-5)*.06,.038),.108,.024,.012,.004,'slate',.003,2)
   for k in range(6):cap((s*1.2,(k-2.5)*.9,.0552),.006)
  for k in range(3):
   y=(k-1)*1.02
   fillet((0,y,.0),.21,.94,.05,.05,'slate',.012,5)
   aperture((0,y,.026),.15,.86,[(-.004,-.002,.03),(.0012,0,.028),(-.003,.006,.024),(-.012,.008,.022)],'brass',4)
   fillet((0,y,.0252),.128,.84,.004,.022,'silkL',.0012,4)
   light('Lounge table pool',(0,y,.045),(0,y,1.7),34,(1,.74,.5),.13,.84)
  for s in (-1,1):
   bar((s*.262,-1.5,-.012),(s*.262,1.5,-.012),.008,.006,'coveL')
def overhead(x,y,w,d,daylight=False,slats=False):
 """Ceiling tray for any cabin: rolled rim, recessed field and two concealed blades."""
 with down((x,y,2.468)):
  m='wall2' if daylight else 'iron';iw,id_=w-.62,d-.62
  hole=rect(0,0,iw,id_,.12,6)
  skin(rounded([(p,q) for p,q in cut(w,d,.17)],.04),flat,.04,-.03,m,.012,[hole],1.)
  aperture((0,0,0),iw,id_,[(.0395,-.004,.124),(.0415,0,.12),(.034,.012,.11),(-.008,.03,.095),(-.012,.04,.09),(-.012,.09,.05)],'slate',6)
  geom([(p,q,-.011) for p,q in corners(iw-.05,id_-.05,.08,4)],[tuple(range(20))],'black')
  e=iw/2-.115
  if slats:
   n=max(4,round((iw-.42)/.105))
   for k in range(n):fillet(((k-(n-1)/2)*.105,0,.004),.082,id_-.2,.022,.008,'wood',.004,3)
  else:
   n=max(2,round(id_/.95));q=(id_-.12)/n
   for k in range(n):
    yy=(k-(n-1)/2)*q
    skin(rect(0,yy,iw-.42,q-.012,.045,4),flat,.008,-.012,m if k%2 else 'slate',.004,[slot(0,yy+(t-3)*.03,(iw-.42)*.5,.011) for t in range(7)] if k%2==0 else (),.8)
    for s in (-1,1):
     for t in (-1,1):cap((s*(iw/2-.26),yy+t*(q/2-.05),.0083),.005)
  for s in (-1,1):
   fillet((s*e,0,.002),.066,id_-.13,.026,.02,'slate',.006,4)
   fillet((s*e,0,.0155),.018,id_-.2,.003,.006,'softL' if daylight else 'silkL',.001,3)
   light('Cabin blade',(s*e,0,.035),(s*e,0,2),max(7,(d-.6)*(7.5 if daylight else 4.2)),DAY if daylight else WW,.05,id_-.2)
def counter_front(w,z1,z2,n,tag='',mat='linen',plan=None):
 """Drawer and door faces in a facing frame. Returns nothing; origin is mid-width on the floor."""
 q=w/n;H=z2-z1
 for k in range(n):
  x=(k-(n-1)/2)*q;kind=(plan or 'DBPA')[k%len(plan or 'DBPA')];a,b=x-q/2+.0017,x+q/2-.0017
  def face(lo,hi,holes=(),m=mat):skin(rect((a+b)/2,(lo+hi)/2,b-a,hi-lo,.006,2),flat,.016,-.01,m,.0025,holes,.6)
  if kind=='D':
   hs=[H*.26,H*.32,H*.42];z=z2
   for t,h in enumerate(hs):
    face(z-h+.003,z,());cap((b-.03,z-h+.03,.0162),.0035)
    z-=h
    if t<2:pass
  elif kind=='A':
   # Built-in appliance: smoked glass, a turned dial and a fine readout.
   face(z1,z2,[rect(x,z1+H*.43,q*.8,H*.62,.02,4)],'slate')
   with frame((x,z1+H*.43,-.002)):
    fillet((0,0,0),q*.8+.004,H*.62+.004,.012,.02,'panelglass',.004,4)
    fillet((0,0,.006),q*.6,H*.4,.002,.014,'void',.001,3)
    fillet((0,H*.26,.012),q*.62,.012,.014,.005,'steel',.003,3)
   for s in (-1,1):knob((x+s*q*.3,z2-H*.1,.016),.0125,.014,turn=s)
   plane((x,z2-H*.1,.0165),X,Y,q*.2,.012,'dim')
  elif kind=='P':
   face(z1,z2,[slot(x,z1+.05+t*.02,q*.6,.0085) for t in range(6)])
  else:face(z1,z2)
  if tag and kind!='A':
   if q>.3:plate_tag(a+.062,z2-.03,.016,tag+'  0'+str(k+1),'GALLEY' if tag=='GL' else 'STOWAGE')
def worktop(w,d,h,mat,th=.036,basin=None):
 profile=[(-.004,.03,.03),(0,.008,.035),(.003,.002,.036),(.007,0,.036),(th-.006,0,.036),(th-.002,.002,.035),(th,.007,.031)]
 if basin is None:return spun((0,0,h-th),w,d,profile,mat,5)
 # Match the four corner arcs on the slab and the sink cut-out. The
 # large flat annulus is a separate face so the bullnose shades cleanly.
 from living import sink
 x,y,bw,bd=basin
 rows=[[(u,v,h-th+z) for u,v in corners(w-2*s,d-2*s,r,5)] for z,s,r in profile]
 shell(rows,mat,False)
 for edge,sign in [(rows[-1],1),(rows[0],-1)]:
  hole=[(x+u,y+v,edge[0][2]) for u,v in corners(bw,bd,.069,5)]
  geom(edge+hole,[face[::sign] for face in sides(len(edge))],mat)
 sink(x,y,h,bw,bd,depth=.136)
def cabinet(x,y,w,tag='STW',n=4,h=.84,top='porcelain',front=None,basin=None):
 with frame((x,y,0)):
  box((0,-.03,.07),(w-.13,.47,.14),'void',.01,.02)
  # Lower the carcass under a wet counter and carry the drawer fronts
  # on a thin rail, clear of the bowl.
  recess=.10 if basin else 0
  box((0,-.012,h*.5+.03-recess/2),(w-.012,.585,h-.17-recess),'black',.006,.01)
  if basin:box((0,.27,h-.098),(w-.03,.022,.132),'black',.003)
  for s in (-1,1):skin_side=fillet((s*(w/2-.011),-.005,h*.5+.045),.022,.63,h-.13,.006,'slate',.004,3)
  with facing((0,.283,0)):
   mat=front or {'linen':'linen','porcelain':'linen','wood':'joinery','rim':'wall2','wall2':'wall2','steel':'silt'}.get(top,'joinery')
   counter_front(w-.05,.135,h-.068,n,tag or '',mat,{5:'BPDAB',4:'DBAB',3:'DBP',7:'DBDBPBD'}.get(n))
   # Finger recess below the oversailing top.
   fillet((0,h-.052,-.004),w-.05,.024,.012,.004,'void',.002,2)
  worktop(w,.70,h,top,basin=basin)
  box((0,.262,.118),(w-.2,.008,.007),'coveL')
def lockers(x,y,n,w=.56,tag='LK',tall=2.214,color='wall',keys=False):
 with frame((x,y,0)):
  box((0,-.02,.05),(n*w-.09,.47,.1),'void',.008,.02)
  box((0,-.01,tall*.5+.03),(n*w-.004,.53,tall-.08),'black',.008,.02)
  spun((0,0,tall-.03),n*w+.012,.60,[(0,.008,.04),(.006,0,.042),(.05,0,.042),(.06,.006,.04),(.066,.02,.03)],'slate',5)
  for j in range(n):
   xx=(j-(n-1)/2)*w;m={'iron':'iron','wall':'linen' if tag!='MED' else 'wall'}.get(color,color)
   with facing((xx,.262,0)):
    a=w/2-.002;t2=tall-.045
    pull=slot(-w*.29,tall*.53,.034,.19)
    skin(cham(-a,a,.12,t2,.014,.006),flat,.024,-.01,m,.0035,[rounded([(-w*.33,tall*.45),(-w*.25,tall*.45),(-w*.25,tall*.60),(-w*.33,tall*.60)],.016),*[slot(0,.2+k*.02,w*.55,.008) for k in range(6)]],.5)
    fillet((-w*.29,tall*.525,.004),w*.076,tall*.146,.014,.012,'black',.004,4)
    fillet((-w*.275,tall*.525,.016),.009,tall*.12,.012,.004,'steel',.003,3)
    # Fine pressed swage across the upper leaf.
    skin(cham(-a+.05,a-.05,tall*.64,t2-.06,.03,.01),flat,.0262,.022,m,.002,(),.6)
    plate_tag(-w*.14,t2-.1,.0262,tag+'  0'+str(j+1),'ARMOURY' if tag=='ARM' else 'PERSONAL')
    plane((w*.26,t2-.1,.0265),X,Y,.03,.0035,'amberL' if keys else 'dim')
    if keys:lathe((-w*.29,tall*.655,.026),[(0,.017),(.005,.017),(.007,.013),(.0072,.004)],'titanium')
    for s in (-1,1):
     for z in (.16,t2-.03):cap((s*(a-.022),z,.0242),.004)
def bench(p,w,d,n=3,turn=0,mat='moss',high=False):
 """Fixed crash bench with fitted upholstery. +Y is the sitter's sight line."""
 mat={'moss':'aniline','cushion':'leather'}.get(mat,mat)
 with frame(p,turn=turn):
  box((0,-.02,.09),(w-.2,d-.2,.18),'void',.01,.04)
  spun((0,0,0),w,d,[(.17,.09,.06),(.19,.05,.07),(.25,.012,.08),(.27,.004,.08),(.29,0,.08),(.352,0,.08),(.362,.004,.078),(.366,.016,.07)],'slate',7)
  bar((-w/2+.16,d/2-.1,.165),(w/2-.16,d/2-.1,.165),.01,.008,'coveL')
  top=1.0 if high else .9;u=(w-.15)/n
  c=CubicSpline([0,.25,.5,.75,1],[(-d/2+.215,.44),(-d/2+.165,.56),(-d/2+.13,.72),(-d/2+.10,.87),(-d/2+.055,top)])
  L=.62*(top-.42)/.5;back=lambda a,b:np.stack([a,c(b/L)[...,0],c(b/L)[...,1]],-1)
  limb([((0,-d/2+.1,.34),w-.02,.16,.3),((0,-d/2+.07,.6),w-.02,.12,.3),((0,-d/2+.02,top-.02),w-.05,.05,.4)],'iron',X)
  for j in range(n):
   x=(j-(n-1)/2)*u;a,b=x-u/2+.003,x+u/2-.003
   import seatmap
   seatmap.register('bench','Banquette',(x,.058,1.228),(0,1,0))
   seat=lambda p,q:np.stack([p,q,.368+.02*ease((q+.1)/.4)],-1)
   cushion(rounded([(a,-d/2+.2),(b,-d/2+.2),(b,d/2-.02),(a,d/2-.02)],.03),seat,.078,mat,.032,.012,[[(a,-d/2+.2+k*(d-.24)/3),(b,-d/2+.2+k*(d-.24)/3)] for k in (1,2)],.009,.011,.024,welt='strapwelt')
   # Sitter faces +Y, so the sheet reads from the other side.
   cushion(rounded([(a,.03),(b,.03),(b-.01,L-.02),(a+.01,L-.02)],.032),back,.055,mat,.03,.01,[[(a,L*k),(b,L*k)] for k in (.34,.64)],.009,.011,.024,flip=True,welt='strapwelt')
  for s in (-1,1):
   limb([((s*(w/2-.035),-d/2+.14,.56),.052,.05,.4),((s*(w/2-.03),0,.575),.056,.04,.4),((s*(w/2-.035),d/2-.08,.56),.052,.05,.4),((s*(w/2-.035),d/2-.06,.40),.05,.05,.4)],'joinery',X)
def table(p,w,d,h=.752):
 with frame(p):
  # A single socket under the reading trays leaves room for feet. Only
  # the longer table in the captain's nook needs a pair of castings.
  for i in ((-1,1) if max(w,d)>.75 else (0,)):
   u,v=(w*.24*i,0) if w>d else (0,d*.24*i)
   lathe((u,v,0),[(0,.145),(.008,.145),(.014,.139),(.017,.12),(.024,.06),(.07,.046),(h*.6,.04),(h-.12,.052),(h-.063,.096),(h-.055,.117),(h-.039,.117)],'slate',n=28)
  spun((0,0,h),w,d,[(-.05,.12,.06),(-.046,.106,.07),(-.022,.03,.085),(-.014,.008,.09),(-.01,.002,.092),(-.005,0,.092),(.007,0,.092),(.0105,.003,.09),(.012,.016,.078),(.009,.021,.073),(.003,.024,.07)],'joinery',6)
  fillet((0,0,h+.007),w-.05,d-.05,.012,.07,'wood',.002,6)
def chair():
 """Dining chair: thin composite shell, separate fitted pads, cast cantilever."""
 A=np.array([(.244,.418),(.215,.452),(.13,.462),(-.09,.447),(-.17,.455),(-.207,.52),(-.217,.63),(-.262,.81),(-.325,1.03),(-.352,1.105)])
 t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(A,axis=0),axis=1))];C=CubicSpline(t,A,bc_type='natural');E=t[-1]
 W=PchipInterpolator([0,.06,.25,t[4],t[6],t[7],t[8],E],[.17,.222,.236,.23,.22,.2,.186,.16])
 def pos(u,v):
  c=C(v);d=C(v,1);l=np.hypot(d[...,0],d[...,1]);w=W(np.clip(v,0,E));q=np.abs(u)/w;r=.05*np.clip((q-.3)/.7,0,1.1)**2.1*np.clip(v/.12,.1,1)
  return np.stack([u,c[...,0]+d[...,1]/l*r,c[...,1]-d[...,0]/l*r],-1)
 # The sitter faces +Y here, and travel up the back runs towards -Y.
 rows=[]
 for v in np.r_[0,.003,.01,np.linspace(.025,E-.025,30),E-.01,E-.003,E]:
  e=min(v,E-v)/.025;k=1 if e>=1 else max(.08,1-(1-e)**2)**.5;w=float(W(v))*(1-.015*(1-k))
  u=np.linspace(-1,1,21)*w;f=drape(pos,u,np.full(21,v),np.full(21,.002*k),True);b=drape(pos,u[::-1],np.full(21,v),-.017*k*(1-.35*(np.abs(u[::-1])/w)**4),True)
  rows.append([V(a) for a in [*f,(f[-1]+b[0])/2,*b,(b[-1]+f[0])/2]])
 shell(rows,'linen')
 z=lambda h:float(np.interp(h,C(np.linspace(t[4],E,400))[:,1],np.linspace(t[4],E,400)))
 cushion(rounded([(-.172,.045),(.172,.045),(.196,.13),(.188,.40),(-.188,.40),(-.196,.13)],.034),pos,.03,'aniline',.024,.01,[[(-.2,k),(.2,k)] for k in (.165,.285)],.007,.01,.02,flip=True,welt='strapwelt')
 for a,b,w1,w2,s in [(.505,.775,.182,.168,(.595,.685)),(.785,1.065,.166,.135,(.88,.975))]:
  cushion(rounded([(-w1,z(a)),(w1,z(a)),(w2,z(b)),(-w2,z(b))],.03),pos,.026,'aniline',.022,.009,[[(-.2,z(k)),(.2,z(k))] for k in s],.007,.01,.02,flip=True,welt='strapwelt')
 for s in (-1,1):
  with frame((.145*s,0,0)):
   limb([((0,-.138,.055),.034,.022),((0,-.097,.052),.036,.024),((0,.091,.052),.036,.024),((0,.18,.052),.036,.025),((0,.223,.056),.036,.028),((0,.249,.10),.034,.034),((0,.173,.2),.03,.03),((0,-.05,.32),.028,.028),((0,-.075,.38),.028,.028),((0,-.02,.439),.034,.024),((0,.12,.452),.04,.016)],'steel',X,steps=4,ends=.5)
   # Seat centre is .923 m off axis. Register both feet with the .70
   # and 1.02 m rails, 3.5 mm proud of the mat in the chair frame.
   for t2 in (.923-1.02,.923-.70):
    spun((0,t2,0),.085,.085,[(.002,0,.016),(.011,0,.016),(.046,.005,.012),(.058,.008,.009),(.060,.011,.006)],'iron',3)
    for side in (-1,1):cap((side*.023,t2,.0605),.005)
  lathe((s*.212,-.2,.56),[(-.006,.026),(.006,.026),(.01,.022),(.0105,.01)],'steel',X*s,20)
 limb([((-.15,-.06,.40),.03,.03),((.15,-.06,.40),.03,.03)],'steel',Z)
 back=lambda u,v:drape(pos,-u,v,np.full(np.shape(u),-.0165),True)
 skin(rounded([(-.09,z(.87)),(.09,z(.87)),(.082,z(1.0)),(-.082,z(1.0))],.02),back,.0035,-.006,'slate',.0015,[slot(0,z(.955),.095,.018)],.05,flip=True)
def dining_table():
 """Expedition table: long thin blade, inlaid work surface and two splayed castings."""
 spun((0,0,.0),.50,2.25,[(.018,.018,.142),(.035,.018,.142),(.036,.0,.16),(.05,.0,.16),(.06,.005,.155),(.066,.02,.14),(.068,.08,.1)],'slate',8)
 for end in (-1,1):
  y=end*.8
  for s in (-1,1):
   limb([((s*.05,y,.06),.24,.10,.4),((s*.075,y,.16),.19,.075,.4),((s*.17,y,.42),.12,.05,.4),((s*.29,y,.63),.15,.055,.4),((s*.35,y,.738),.26,.055,.4)],'joinery',Y,steps=6,ends=.4)
  fillet((0,y,.10),.17,.3,.09,.04,'iron',.02,5)
  for s in (-1,1):cap((s*.055,y+.09,.1455),.008);cap((s*.055,y-.09,.1455),.008)
 limb([((0,-1.1,.695),.44,.05,.3),((0,1.1,.695),.44,.05,.3)],'slate',X,ends=.5)
 for s in (-1,1):bar((s*.185,-.95,.669),(s*.185,.95,.669),.008,.007,'coveL')
 light('Lounge table underlight',(0,0,.67),(0,0,.1),1.3,(1,.6,.33),.6,1.9)
 # A continuous return, not a full-width cap immediately below the
 # slate. The recessed bed is 22 mm below the load surface even after
 # GLB quantisation. The edge stripe gets its own channel as well.
 rim=[(.71,.27,.11),(.713,.24,.12),(.728,.09,.15),(.738,.03,.166),
      (.744,.008,.17),(.749,.001,.172),(.754,0,.172),(.757,0,.172),
      (.758,.006,.166),(.765,.006,.166),(.766,0,.172),(.771,0,.172),
      (.778,.002,.171),(.784,.007,.167),(.787,.016,.158),(.788,.028,.148)]
 rows=[[(x,y,z) for x,y in corners(1.16-2*s,2.906-2*s,r,11)] for z,s,r in rim]
 for w,d,z,r in [(.934,2.654,.788,.116),(.925,2.645,.787,.112),(.922,2.642,.785,.11),(.922,2.642,.767,.11)]:
  rows.append([(x,y,z) for x,y in corners(w,d,r,11)])
 shell(rows,'linen')
 aperture((0,0,.7615),1.16,2.906,[(-.0035,.006,.166),(-.0025,0,.172),(.0025,0,.172),(.0035,.006,.166)],'burnt',11)
 aperture((0,0,.789),.92,2.64,[(-.024,0,.109),(-.002,0,.109),(0,.002,.107),(0,.009,.100),(-.002,.011,.098),(-.024,.011,.098)],'titanium',11)
 fillet((0,0,.776),.896,2.616,.026,.097,'slate',.0025,11)
def pantry():
 """Aft wall of the mess: two lit stores in a single pressing."""
 with frame((-2.404,10.327,0)):
  box((0,-.06,1.24),(2.78,.30,2.44),'black',.01,.02)
  cabinet(0,.091,2.72,'MS',5,.796,'linen','joinery')
  with facing((0,.10,0)):
   holes=[rect(s*.66,1.40,1.05,.80,.085,7) for s in (-1,1)]
   vents=[slot(s*.66,2.03+k*.022,.62,.009) for s in (-1,1) for k in range(4)]
   skin(rounded([(-1.38,.80),(1.38,.80),(1.38,2.18),(1.2,2.36),(-1.2,2.36),(-1.38,2.18)],.05),flat,.16,-.05,'linen',.014,holes+vents,.7)
   for s in (-1,1):
    with frame((s*.66,1.40,.15)):
     aperture((0,0,0),1.05,.80,[(.0095,-.004,.09),(.0115,0,.086),(.007,.01,.08),(-.03,.03,.065),(-.2,.045,.055)],'slate',7)
     geom([(a,b,-.19) for a,b in corners(1.0,.76,.05,4)],[tuple(range(20))],'carbon')
     bar((-.36,.352,-.05),(.36,.352,-.05),.008,.006,'silkL')
     light('Lounge store',(0,.33,-.05),(0,-.3,-.09),1.6,(1,.74,.5),.75,.02)
     for k,z in enumerate((-.342,-.055)):
      box((0,z,-.105),(.955,.012,.18),'steel',.002)
      tube((-.46,z+.062,-.028),(.46,z+.062,-.028),.0035,'rim',10)
      for t in (-1,1):tube((t*.46,z,-.028),(t*.46,z+.062,-.028),.0035,'rim',8)
    for q in (-1,1):
     for t in (-1,1):cap((s*.66+q*.575,1.40+t*.44,.1602),.005)
    plate_tag(s*.66-.44,1.875,.16,'DRINKS' if s<0 else 'RATIONS','MESS  07')
   fillet((0,1.40,.161),.012,.72,.004,.004,'slate',.001,2)
  from living import mug,bottle
  for s in (-1,1):
   for k,z in enumerate((1.064,1.351)):
    for j in range(6):
     x=s*.66+(j-2.5)*.142;v=(j*7+k*3+(s>0))%5
     if s<0 and k==0:
      if j<5:mug(s*.66+(j-2.5)*.15,.175,z,['iron','chalk','chalk','iron','olive'][j])
     elif (k+(s>0))%2==0:
      h=.13+.018*v;lathe((x,.165,z),[(0,.043),(.004,.046),(h-.01,.046),(h,.043),(h,.047),(h+.018,.047),(h+.021,.043)],['creamTin','olive','creamTin','iron','olive'][v]);cyl((x,.165,z+h*.55),.0464,h*.36,'chalk',Z,24)
     else:bottle(x,.165,z,['iron','olive2','teal','metal','iron'][v],.2+.012*v,.038)
def door_leaf(w,h,mat,tag='',sub='',vents=True):
 """Tall door in a facing frame, origin at centre."""
 pull=rounded([(w/2-.10,-.16),(w/2-.055,-.16),(w/2-.055,.16),(w/2-.10,.16)],.018)
 skin(cham(-w/2,w/2,-h/2,h/2,.03,.012),flat,.034,-.02,mat,.005,[pull]+([slot(-.03,-h/2+.11+k*.022,w*.56,.009) for k in range(6)] if vents else []),.6)
 fillet((w/2-.0775,0,.006),.05,.326,.02,.018,'black',.005,4)
 fillet((w/2-.066,0,.024),.010,.27,.016,.005,'steel',.004,3)
 for s in (-1,1):
  for t in (-1,1):cap((s*(w/2-.03),t*(h/2-.045),.0342),.0045)
 if tag:plate_tag(-w/2+.09,h/2-.09,.034,tag,sub)
def dispenser():
 """Water point and dry store share one enclosure on the hull side."""
 from living import mug
 with frame((3.848,11.926,0),turn=90):
  box((0,-.035,.039),(1.61,.436,.078),'black',.006,.033)
  box((.43,-.02,1.14),(.84,.54,2.2),'black',.008,.01)
  box((-.43,-.15,1.14),(.84,.27,2.2),'black',.004,.01)
  for z,h in ((.41,.76),(1.93,.62)):box((-.43,.07,z),(.80,.34,h),'black',.004)
  for x in (-.83,-.03):box((x,.10,1.14),(.03,.30,2.2),'black',.004)
  spun((0,0,2.24),1.72,.62,[(0,.006,.05),(.006,0,.05),(.045,0,.05),(.055,.005,.05),(.06,.02,.04)],'slate',5)
  with facing((.432,.262,1.2)):door_leaf(.846,2.03,'linen','PROVISIONS  01','DRY / 90 DAY')
  with facing((-.432,.262,0)):
   hole=rect(0,1.17,.60,.66,.07,6);w=.846
   skin(cham(-w/2,w/2,.185,2.215,.03,.012),flat,.034,-.02,'joinery',.005,[hole,rect(0,1.79,.66,.385,.03,4)],.6)
   spun((0,1.79,0),.69,.415,[(-.038,0,.045),(.005,0,.045),(.01,.006,.039)],'black',3)
   with frame((0,1.79,.012)):screen(.60,.3375,8)
   aperture((0,1.17,.03),.60,.66,[(.0035,-.004,.074),(.0055,0,.07),(.001,.009,.064),(-.05,.03,.05),(-.26,.04,.045)],'slate',6)
   geom([(a,1.17+b,-.215) for a,b in corners(.55,.61,.045,4)],[tuple(range(20))],'steel')
   # Drip shelf, one swan-necked tap and a turned selector.
   fillet((0,.875,-.09),.52,.022,.23,.006,'nickel',.003,3)
   for k in range(9):box(((k-4)*.05,.887,-.09),(.03,.003,.17),'void')
   bar((-.2,1.482,.0),(.2,1.482,.0),.007,.005,'silkL')
   light('Lounge water point',(0,1.46,.0),(0,.9,-.1),1.3,(1,.8,.6),.42,.02)
   limb([((0,1.37,-.225),.05,.05,.49),((0,1.375,-.12),.04,.04,.49),((0,1.34,-.075),.032,.032,.49),((0,1.28,-.07),.026,.026,.49)],'nickel',X)
   knob((.17,1.36,-.216),.024,.036);knob((-.17,1.36,-.216),.024,.036,cap='ember')
   # Lower waste drawer.
   skin(rect(0,.51,.70,.40,.02,3),flat,.0365,.03,'joinery',.002,[slot(0,.665,.24,.02)],.6)
   plate_tag(-.27,.655,.0365,'WATER  02','POTABLE / RECOVERED')
  mug(-.594,.164,.8885,'iron');mug(-.432,.192,.8885,'chalk')
def galleywall():
 """Upper lockers with a continuous light valance, stone upstand and rail."""
 with frame((2.516,10.52,0)):
  with facing((0,-.285,1.20)):
   skin(rect(0,.04,2.66,.60,.01,2),flat,.012,-.02,'slate',.003,[slot(s*1.0,.23,.2,.012) for s in (-1,1)],1.)
   for x in (-.8,.62):
    fillet((x,-.07,.014),.15,.085,.008,.012,'black',.003,3)
    for s in (-1,1):lathe((x+s*.035,-.07,.017),[(0,.02),(.003,.02),(.004,.017),(.001,.016)],'steel',n=18)
  # Carcass is pitched forward at the brow so the wall no longer reads as stacked boxes.
  limb([((-1.36,-.14,1.92),.66,.36,.12),((1.36,-.14,1.92),.66,.36,.12)],'slate',Z,ends=.02)
  for j in range(4):
   with frame(((j-1.5)*.672,.045,1.925),pitch=3.5):
    with facing((0,0,0)):
     skin(cham(-.333,.333,-.31,.31,.022,.01),flat,.02,-.02,'joinery',.004,[slot(0,-.262,.24,.02)],.6)
     fillet((0,-.255,.002),.232,.008,.012,.003,'steel',.002,2)
     plate_tag(-.255,.255,.02,['DRY','SPICES','SUPPLY','RESERVE'][j]+'  0'+str(j+1),'GALLEY')
     for s in (-1,1):cap((s*.305,.28,.0202),.004);cap((s*.305,-.28,.0202),.004)
  limb([((-1.33,.0,1.575),.036,.09,.35),((1.33,.0,1.575),.036,.09,.35)],'iron',Z,ends=.3)
  bar((-1.26,.02,1.554),(1.26,.02,1.554),.012,.008,'silkL')
  tube((-1.2,-.215,1.45),(1.2,-.215,1.45),.007,'rim',14)
  for x in (-1.15,-.4,.4,1.15):limb([((x,-.29,1.45),.016,.02),((x,-.215,1.45),.014,.02)],'steel',X)
  for j in range(4):
   with frame((-.12+j*.1,-.205,1.45),turn=8*j-12):
    hose([(0,-.007,.004),(0,.006,.009),(0,.012,-.004),(0,.004,-.022)],.0022,'rim',7,4)
    limb([((0,.004,-.025),.018,.007),((0,.004,-.13),.014,.006)],'aniline',X)
    if j==0:orb((0,.004,-.225),(.028,.007,.043),'rim',18,10);tube((0,.004,-.13),(0,.004,-.19),.0032,'rim',8)
    elif j==1:limb([((0,.004,-.13),.016,.003),((0,.004,-.17),.052,.0025),((0,.004,-.26),.056,.002)],'rim',X)
    elif j==2:
     tube((0,.004,-.13),(0,.004,-.18),.0035,'rim',8)
     for k in range(4):
      with frame((0,.004,0),turn=45*k):hose([(0,0,-.175),(.024,0,-.23),(0,0,-.262),(-.024,0,-.23),(0,0,-.175)],.0012,'rim',6,4)
    else:limb([((0,.004,-.13),.022,.0035),((0,.004,-.2),.030,.002),((0,.004,-.3),.012,.0015)],'nickel',X)
def cold_store():
 """Tall fridge face in a facing frame around (0,0) = centre."""
 door_leaf(.86,1.30,'slate','COLD  04','4 C / CREW 07',False)
# ---------------------------------------------------------------- settee
def settee():
 R=1.027;A=1.946;ARC=R*(pi/2+.1875);B=A+ARC;END=B+1.13
 def path(u,v,z):
  u,v,z=np.broadcast_arrays(np.asarray(u,float),np.asarray(v,float),np.asarray(z,float))
  t=np.clip((u-A)/R,0,(B-A)/R);e=np.maximum(0,u-B);p=np.minimum(u,A)
  return np.stack([1.414+p+sin_(t)*(R-v)+cos_(t)*e,14.56+cos_(t)*(R-v)-sin_(t)*e,z+.0*u],-1)
 sin_,cos_=np.sin,np.cos
 def sweep(a,b,sec,mat,roll=.02):
  q=np.array([0,.08,.3,.6,1])*roll;U=np.unique(np.round(np.r_[a+q,np.linspace(a+roll,b-roll,max(3,round((b-a)*16))),b-q],6))
  s=np.array(sec);c=(s.max(0)+s.min(0))/2;rows=[]
  for u in U:
   m=min(1,min(u-a,b-u)/roll);k=max(0,1-(1-m)**2)**.5
   e=roll*(1-k)*.8;d=s.copy();ex=np.ptp(s,axis=0)/2
   d=c+(d-c)*np.maximum(.1,(ex-e)/ex)
   rows.append([V(p) for p in path(np.full(len(d),u),d[:,0],d[:,1])])
  shell(rows,mat)
 O=lambda pts,r:ccw(rounded(pts,r,4))
 # Split the sweeps through the corner so walkable space inside the curve stays open.
 spans=[.02,A,A+ARC/2,B,END-.02]
 for a,b in zip(spans,spans[1:]):
  sweep(a,b,O([(.10,.06),(.52,.06),(.56,.10),(.56,.17),(.10,.17)],.015)[::-1],'void',.001)
  sweep(a,b,O([(.02,.19),(.70,.19),(.795,.275),(.80,.335),(.765,.36),(.02,.36)],[.01,.05,.05,.02,.012,.01])[::-1],'slate',.004)
  sweep(a,b,O([(.263,.36),(.245,.42),(.205,.53),(.155,.70),(.115,.86),(.075,.975),(.044,1.045),(-.01,1.045),(-.01,.36)],[.01,0,0,0,0,.022,.019,.014,.01])[::-1],'joinery',.004)
  p=path(np.linspace(a,b,9),.688,.188);hose(list(p),.005,'coveL',6,2)
 for u in (.25,1.1,A+.1,A+.75,B+.05,END-.25):
  p=V(path(u,.33,.0));lathe(p,[(0,.07),(.03,.07),(.036,.062),(.04,.04),(.2,.034)],'iron',n=20)
 # v runs inward from the outer shell. On the seat the sheet normal
 # points down, while on the rising back it already faces the sitter.
 seat=lambda u,v:path(u,v,.356+.025*(v-.25))
 zz=CubicSpline([0,.12,.3,.46,.58],[(.245,.42),(.205,.53),(.155,.70),(.115,.86),(.075,.975)])
 back=lambda u,v:path(u,zz(v)[...,0],zz(v)[...,1])
 edges=[.115,A*.5+.06,A,A+ARC/2,B,END-.115]
 for i,(a,b) in enumerate(zip(edges,edges[1:])):
  import seatmap
  eye=path((a+b)/2,.447,1.227)
  seatmap.register('sofa','Lounge sofa',eye,path((a+b)/2,.625,1.227)-eye,pitch=-.04)
  a+=.0025;b-=.0025;n=max(2,round((b-a)/.155));m=(b-a)/n
  # Vertical channels, tighter through the corner; seat pads have one cross seam.
  cushion(rounded([(a,.254),(b,.254),(b,.775),(a,.775)],.028),seat,.085,'aniline',.034,.014,[[(a,.50),(b,.50)]]+[[(a+m*k,.50),(a+m*k,.25)] for k in range(1,n)],.010,.011,.026,flip=True,welt='strapwelt',base=-.012)
  cushion(rounded([(a,.012),(b,.012),(b,.565),(a,.565)],.028),back,.056,'aniline',.03,.010,[[(a,.40),(b,.40)]]+[[(a+m*k,0),(a+m*k,.40)] for k in range(1,n)],.011,.0105,.026,welt='strapwelt',base=-.009)
 for a,b in ((.0,.108),(END-.108,END)):
  sweep(a,b,O([(.03,.19),(.72,.19),(.80,.28),(.80,.50),(.70,.60),(.03,.66)],[.02,.05,.05,.08,.12,.02])[::-1],'joinery',.03)
  sweep(a+.008,b-.008,O([(.10,.648),(.70,.592),(.755,.55),(.765,.565),(.71,.612),(.10,.672)],[.008,.03,.008,.006,.03,.008])[::-1],'aniline',.02)
 from living import pad
 for x,y,z,turn,tilt,c in [(1.78,15.21,.643,-11,-14,'strapwelt'),(3.93,14.95,.643,-48,16,'cushion')]:
  with frame((x,y,z),turn=turn,pitch=-22,roll=tilt):
   pad((0,0,0),.40,.15,.38,c,.62,.008,40,24)
   loop=[(a,0,b) for a,b in corners(.392,.372,.09,8)];hose(loop+loop[:2],.0028,'stitch',6,3)
 for x,y,tx,ty in [(2.35,14.3,2.35,14.0),(3.35,14.9,3.55,14.7)]:
  with down((x,y,2.452)):
   lathe((0,0,0),[(0,.062),(.03,.062),(.036,.057),(.036,.046),(.024,.038)],'black',n=32,cap=False)
   cyl((0,0,.026),.038,.003,'silkL',Z,24)
  light('Lounge settee pool',(x,y,2.40),(tx,ty,.4),85,(1,.72,.47),.045,kind='SPOT',spot=66)
 light('Lounge settee underlight',(2.6,14.75,.17),(2.6,14.4,0),1.,(1,.6,.33),2.3,.04)
def low_table():
 with frame((2.417,13.767,.023)):
  spun((0,0,0),.46,.28,[(-.011,0,.15),(.012,0,.15),(.02,.006,.145),(.024,.05,.11),(.05,.09,.075),(.25,.075,.09),(.29,.02,.14),(.308,.0,.15)],'slate',8)
  spun((0,0,0),.98,.56,[(.302,.17,.09),(.306,.13,.11),(.330,.03,.145),(.338,.008,.155),(.344,0,.158),(.362,0,.158),(.369,.002,.157),(.373,.009,.15),(.373,.034,.122),(.371,.039,.116),(.35,.039,.116)],'joinery',9)
  fillet((0,0,.3605),.90,.48,.03,.115,'wood',.002,9)
  from living import tablet,mug
  tablet((-.20,-.03,.3755),.29,6,7)
  for s in (-1,1):aperture((s*.34,.12,.3755),.12,.12,[(-.001,0,.0598),(.001,.0008,.059),(.001,.005,.055),(-.001,.006,.054)],'steel',9)
  mug(.34,.12,.3757,'iron',True)
  with frame((.17,-.09,.3755),turn=14):
   for k,(w,m) in enumerate([(.24,'resin'),(.215,'aniline')]):
    with frame((.008*k,0,.019*k)):
     fillet((0,0,.002),w,w*.7,.004,.006,m,.001,3)
     fillet((.003,0,.010),w-.012,w*.7-.01,.012,.003,'cloth',.001,2)
     fillet((0,0,.0175),w,w*.7,.003,.006,m,.001,3)
   label('FIELD NOTES',(.0,.04,.039),.011,'tan',X,-Y,1,.16)
