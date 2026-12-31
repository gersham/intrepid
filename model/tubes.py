"""Open grating above and below the machinery deck, with a bow trunk and two rising stern runs."""
from interior import *
from grating import cassette

T=SPEC['tubes']
W=T['width'];H=T['height'];R=W/2;X0=T['x'];C=T['cross']
A,B=T['lower'],T['upper']

def grid(span,width=W):
 # Continuous open mesh over the chase. No hidden deck polygons.
 n=max(1,round(span/1.34))
 for j in range(n):
  with frame((0,span*((j+.5)/n-.5),0)):cassette(span/n,width,j)
def lamp(v,warm,side=1):
 x=side*.289
 with frame((x,v,H-.02)):
  box((0,0,0),(.135,.566,.063),'iron',.012,.034)
  box((0,0,-.032),(.115,.533,.023),'black',.004,.024)
  box((0,0,-.047),(.071,.441,.012),'warmL' if warm else 'softL',.004,.023)
  for j in (-1,1):box((0,.165*j,-.056),(.123,.012,.009),'steel',.001)
  light('Service well',(0,0,-.074),(-x*1.47,.16,-.957),11.8 if warm else 8.6,WW if warm else CW,.081,.462)
def trunk(span,sign,warm,index,shallow=False):
 # Inboard valves carry the thermal circuit. Outboard conduits are
 # mechanically isolated from the hull on rubber-lined clips.
 length=span-.007
 n=max(1,round(length/1.39));p=length/n
 for side in (-1,1):
  u=side*(R-.018)
  box((u,0,H/2),(.036,length,H+.004),'blueblk')
  box((u-side*.023,0,.086),(.024,length,.089),'iron',.003)
  box((u-side*.051,0,.126),(.054,length,.012),'steel',.001)
  for j in range(n):
   y=p*(j+.5-n/2)
   with frame((u-side*.022,y,0),turn=side*90):
    fbox((0,0,.613),p-.02,.94,.025,'iron',.004,.076)
    if side==sign:
     fbox((0,.013,.604),p-.104,.581,.024,'carbon',.004,.043)
     for i in (-1,1):
      box(((p/2-.107)*i,.047,.643),(.059,.07,.818),'steel',.007)
      for z in (.293,.994):box(((p/2-.107)*i,.081,z),(.061,.008,.066),'black')
    elif p>.853:
     fbox((0,.024,.587),p-.128,.67,.037,'metal',.007,.062)
     # A circular pump inspection boss with an indexed isolation lever.
     if (j+index)%3==0:
      for r,y,mat in [(.27,.045,'iron'),(.223,.062,'rim'),(.193,.073,'carbon'),(.121,.089,'steel')]:
       cyl((0,y,.604),r,.022,mat,Y,24,.003)
      for k in range(8):
       t=k*tau/8
       cyl((.244*cos(t),.063,.604+.244*sin(t)),.015,.018,'steel',Y,6)
      bar((-.164,.107,.547),(.165,.107,.661),.033,.025,'safety',.005,Y)
      cyl((0,.124,.604),.043,.022,'iron',Y,8,.003)
     else:
      fbox((0,.047,.6),p-.221,.561,.022,'navy',.005,.051)
      for j2 in [-1,1]:
       x=j2*(p/2-.198)
       box((x,.068,.583),(.038,.031,.23),'carbon',.003)
       box((x,.088,.578),(.025,.014,.172),'titanium',.002)
      if (j+index)%3==1:
       label(('HT' if warm else 'LV')+'   /   '+str(index*10+j).zfill(2),(0,.060,.67),.048,'paint',X,Z,1,.115,p-.52)
       box((0,.06,.567),(.25,.005,.009),'safety')
     for t in (-1,1):
      for z in [.31,.855]:cyl(((p/2-.135)*t,.05,z),.015,.026,'titanium',Y,6)
  pipes=[(.304,.039,'cu'),(.463,.057,'rubber'),(.664,.043,'steel'),(.813,.029,'cu')] if side==sign else [(.972,.031,'cu')]
  for k,(z,r,mat) in enumerate(pipes):
   x=side*(R-(.135 if side==sign else .091))
   cyl((x,0,z),r,length,mat,Y,12)
   for j in range(n):
    if p<.42:continue
    # Land the bands on the upright, even on partial-length bays.
    v=(j-n*.5)*p+.107
    if side!=sign:box((side*(R-.067),v,z),(.083,.054,.094),'steel',.003)
    cyl((x,v,z),r+.012,.066,'iron',Y,10,.003)
    cyl((x,v+.028,z),r+.013,.011,'safety' if k==1 else 'rim',Y,10)
   for t in (-1,1):
    cyl((x,t*(length*.5-.04),z),r+.013,.074,'steel',Y,10)
  # The pipes enter a common manifold at each end of the chase. It fits
  # behind the collars, out of the way of the ladder and crossing.
  for t in (-1,1):
   depth=.206 if side==sign else .144
   box((side*(R-depth/2),t*(length*.5-.011),(pipes[0][0]+pipes[-1][0])/2),
       (depth,.024,pipes[-1][0]-pipes[0][0]+.148),'iron',.004,.009)
 # Junction boxes on the roof, a paired run of data lines, and chamfered ribs.
 for x in (-.149,-.062,.046,.142):
  cyl((x,0,H-.074),.031,length,'rubber' if x<0 else 'metal',Y,10)
 for j in range(n+1):
  y=(j/n-.5)*(length-.078)
  box((0,y,H-.115),(.615,.047,.045),'steel',.005)
  if j in (0,n):box((0,y,H-.052),(.417,.079,.109),'iron',.005,.012)
  for s in (-1,1):
   bar((s*.46,y,H-.271),(s*.275,y,H-.101),.049,.045,'steel',.004,Y)
   box((s*.469,y,H-.266),(.131,.075,.075),'black',.006)
   box((s*.407,y,H-.266),(.012,.068,.018),'safety')
 for j in range(max(1,round(length/3.3))):
  lamp(length*((j+.5)/max(1,round(length/3.3))-.5),warm,sign*(-1)**j)
 for side in (-1,1):
  # Visible below the grate, with a metal catch pan under the lines.
  if shallow:
   # Flat copper feeders in the 115 mm sill over the aft ramp framing.
   box((side*.24,0,-.087),(.257,length,.025),'cu' if side<0 else 'metal')
   box((side*.24,0,-.055),(.026,length,.016),'tealL')
   continue
  x=side*.235
  cyl((x,0,-.218),.046,length,'cu' if side<0 else 'steel',Y,12)
  for j in range(n):
   y=p*(j+.5-n/2)
   cyl((x,y,-.218),.061,.102,'iron',Y,12)
   if j%2==0:
    box((side*.382,y,-.113),(.036,p*.62,.02),'amberL' if warm else 'tealL')
 if shallow:box((0,0,-.124),(W,span,.018),'blueblk')
 else:box((0,0,-.277),(W,span,.032),'blueblk')
def run(a,b,sign,level,index,end=None,scale=1.,shallow=False):
 # Shear the continuous flight so both ends mate with horizontal landings.
 dz=(end-level) if end is not None else 0
 with frame((0,(a+b)/2,level+dz*.5),m=basis(X,Y+Z*(dz/(b-a)),Z*scale)):
  length=b-a
  grid(length)
  box((0,0,H+.027),(W,length,.054),'carbon')
  trunk(length,sign,level<0,index,shallow)

def endplate(name,warm):
 fbox((0,-.017,H/2),W,H,.041,'iron',.005,.029)
 fbox((0,.018,H/2),W-.154,H-.123,.052,'steel',.011,.093)
 fbox((0,.054,H/2),W-.189,H-.151,.026,'navy',.008,.091)
 label(name,(0,.069,.691),.053,'paint',X,Z,1,.118,.674)
 label('BILGE' if warm else 'OVERHEAD',(0,.069,.546),.039,'paint',X,Z,1,.14)
 box((0,.071,.852),(.285,.009,.021),'amberL' if warm else 'tealL',.003)
 for i in (-1,1):
  for j in (-1,1):screw(i*.351,.071,.635+j*.367)
def turnbay(sign,level):
 # Two open faces meet at the elbow. The outboard panel is visible
 # from the transfer run, the forward one from the side trunk.
 with frame((X0*sign,C,level)):
  grid(W)
  box((0,0,H+.027),(W,W,.054),'iron')
  box((0,0,-.277),(W,W,.032),'iron')
  with frame((0,-R,0)):endplate('AVIONICS',level<0)
  with frame((sign*R,0,0),turn=90*sign):endplate('PORT' if sign<0 else 'STBD',level<0)
  lamp(-.071,level<0,sign)
def ladder(side,y,j):
 mark=('P' if side<0 else 'S')+str(j+1)
 x=side*X0
 with frame((x,y,0)):
  # Narrow steel landing at the door. A central opening continues down
  # to the lower run, and an identical opening connects to the attic.
  flatdeck([(-side*(R+.023),-R),(side*R,-R),(side*R,R),(-side*(R+.023),R)],ceiling=None,grated=True)
  with frame((0,0,A)):grid(W)
  box((0,0,A-.303),(W,W,.058),'iron')
  box((0,0,B+H+.025),(W,W,.05),'iron')
  for h in [0,B]:
   with frame((-side*(R-.153),0,h)):grid(W,.306)
   for q in (-1,1):
    box((0,q*(R-.044),h-.037),(W,.088,.074),'steel',.005)
    box((0,q*(R-.065),h+.002),(W-.142,.019,.004),'safety')
  for sign in (-1,1):
   # Bulkheads end at the service runs. No slab crosses either ladder path.
   with frame((0,sign*(R-.019),0),turn=180 if sign>0 else 0):
    if sign==(1 if not j else -1):
     # This face opens into the stores. Box the sill below the grate and
     # the two narrow jambs so there is no second doorway to the corridor.
     for z0,z1 in [(A+H,-.006),(2.112,B)]:
      fbox((0,0,(z0+z1)/2),W,z1-z0,.043,'iron',.004,.01)
     for k in (-1,1):box((k*(W+T['entry'])/4,0,1.055),((W-T['entry'])/2,.047,2.116),'steel',.004)
     continue
    fbox((0,0,(A+H+B)/2),W,B-A-H,.043,'iron',.003,.012)
    fbox((0,.025,1.004),W-.19,2.648,.028,'metal',.006,.059)
    for u in (-.418,.418):
     box((u,.053,1.217),(.056,.057,3.204),'steel',.005)
     box((u,.088,1.17),(.034,.012,1.003),'safety')
    fbox((0,.049,1.57),.47,.35,.038,'navy',.006,.035)
    label(mark,(0,.072,1.649),.068,'paint',X,Z,1)
    label('UP     /   TOP',(0,.072,1.54),.032,'paint',X,Z,1,.11)
    label('DN    /   BILGE',(0,.072,1.462),.032,'safety',X,Z,1,.11)
    for z in (.353,2.413):
     box((0,.044,z),(.424,.066,.084),'iron',.009)
     box((0,.079,z),(.343,.011,.028),'warmL' if z<1 else 'softL')
  # Outboard wall. Hot-finished rails, rung sleeves, anchor plates and
  # fold-flat fall arrest track are inside the pressure trunk.
  with frame((side*R,0,0),turn=side*90):
   fbox((0,-.008,(A+B+H)/2),W,B+H-A,.053,'blueblk',.004,.014)
   for d in (-1,1):
    box((d*.277,.108,(A+B+H)/2),(.058,.057,B+H-A-.124),'iron',.005)
    box((d*.277,.139,(A+B+H)/2),(.033,.013,B+H-A-.236),'safety',.003)
    for k in range(6):
     z=A+.24+k*1.041
     box((d*.273,.047,z),(.124,.078,.198),'steel',.005,.012)
     cyl((d*.277,.15,z),.026,.019,'rim',Y,8,.003)
   for k in range(19):
    z=A+.219+k*.295
    cyl((0,.123,z),.021,.533,'titanium',X,12)
    cyl((0,.123,z),.025,.398,'rubber',X,12)
    for s in (-1,1):cyl((.18*s,.123,z),.026,.021,'safety',X,12)
   for z in [A+.717,B+.551,1.581]:
    fbox((-.409,.036,z),.169,.326,.03,'iron',.004,.021)
    label(mark,(-.409,.052,z+.044),.046,'paint',X,Z,1)
    box((-.409,.057,z-.062),(.084,.01,.016),'amberL' if z<0 else 'tealL')
  with frame((-side*R,0,0),turn=-side*90):
   for z0,z1 in [(A,B+H)]:
    fbox((0,.002,(z0+z1)/2),W,z1-z0,.041,'iron',.005,.01)
   for lvl in (A,B):
    label('DECK   01',(0,.028,lvl+.6),.066,'sign',X,Z,1)
    label('LADDER   /   '+mark,(0,.028,lvl+.478),.038,'safety',X,Z,1)
  for v in (A+.926,2.452,B+1.041):
   light('Ladder well',(-side*.283,.347,v),(side*.429,.021,v-.556),12.4 if v<0 else 10.6,WW if v<0 else CW,.122,.348)
  for base in [A,B]:
   light('Rung marker',(-side*.415,.133,base+.833),(side*.217,-.87,base+.43),4.8 if base<0 else 3.5,WW if base<0 else CW,.215,.097)
  lamp_z=B+H-.043
  box((0,.326,lamp_z),(.536,.104,.057),'iron',.011)
  box((0,.326,lamp_z-.032),(.468,.057,.014),'softL',.003)

def junction(x,y,z,plates):
 with frame((x,y,z)):
  grid(W)
  box((0,0,H+.027),(W,W,.054),'iron')
  box((0,0,-.277),(W,W,.032),'iron')
  for angle,title in plates:
   with frame(turn=angle):
    with frame((0,-R,0)):endplate(title,False)
  lamp(0,False)

def bow():
 # This part has a single rigid datum. The run ahead of the junction is
 # already in assembled metres, independent of the lofted cabin extension.
 x=T['bowX'];y=T['bowBend']-SHIFT;start=T['bow']-SHIFT
 with frame((0,C,0),turn=-90):
  run(-X0+R,x-R,1,B,0)
  run(x+R,X0-R,1,B,0)
 junction(x,C,B,[(180,'STERN')])
 with frame((x,0,0)):run(y+R,C-R,1,B,3,scale=.937)
 with frame((0,0,B),m=basis(X,Y,Z*.937)):junction(x,y,0,[(0,'PROW'),(90,'STBD')])
 with frame((0,y,0),turn=-90):run(R,x-R,1,B,4,scale=.937)
 with frame((0,0,B),m=basis(X,Y,Z*.937)):junction(0,y,0,[(180,'PLANTS'),(-90,'PORT')])
 run(start,y-R,1,B,5,scale=.937)
 box((x,C-R,B+1.222),(W,.04,.107),'iron')
 with frame((0,start,B)):endplate('SENSOR BUS',False)

def stern(side):
 # Walk over the workshop shoulder and the deep hoist beams, leaving
 # both launch trays, stabilizer feet and the rail extension cassettes clear.
 x=T['tailX'];y=T['tailBend'];z=T['elbowHeight'];h=T['tailHeight']
 with frame((side*X0,0,0)):run(T['end'],y-R,side,B,6,z)
 junction(side*X0,y,z,[(180,'AFT'),(side*90,'WING')])
 with frame((0,y,0),turn=-90*side):run(x+R,X0-R,side,z,7)
 junction(side*x,y,z,[(0,'FWD'),(-side*90,'INBOARD')])
 with frame((side*x,0,0)):
  run(y+R,T['tailRise'],side,z,8,h,T['tailScale'],True)
  run(T['tailRise'],T['tail'],side,h,9,None,T['tailScale'],True)
  with frame((0,T['tail'],h),m=basis(-X,-Y,Z*T['tailScale'])):endplate('TAIL FRAME',False)
  box((0,y+R,z+H*.936),(W,.042,.203),'iron')
def build():
 part('Crew deck / Jeffries tubes')
 bow()
 with frame((0,C,0),turn=-90):run(-X0+R,X0-R,1,A,0)
 for level in (A,B):
  for side in (-1,1):
   turnbay(side,level)
   u=C+R
   with frame((X0*side,0,0)):
    for j,y in enumerate(T['ladders']):
     run(u,y-R,side,level,j+1)
     u=y+R
    run(u,T['end'],side,level,2)
    if level==A:
     with frame((0,T['end'],level),turn=180):endplate('GEAR  /  '+('P' if side<0 else 'S'),True)
 for side in (-1,1):
  stern(side)
  for j,y in enumerate(T['ladders']):ladder(side,y,j)
