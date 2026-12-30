"""Rigid quarter-turn gear, stepped ventral plating and bottom ramp."""
from kit import *

def wells():
 # Local stations. The after wall of the main recess is the stair sill.
 n,m=SPEC['noseGear'],SPEC['mainGear']
 return [(n['wellFore'],n['wellAft'],n['wellEdge'],n['wellEdge']+.11),
         (m['wellFore'],SPEC['bayStairs']['fore'],m['wellEdge'],m['wellEdge']+.15)]

def bearing(j,z,r):
 # Paired trunnion bearings on each cheek. The journal runs between
 # the cheek seals and is part of the rigid leg.
 cyl((0,j*1.504,z),r,.314,'tungsten',Y,32,.024)
 ring((0,j*1.296,z),r*.94,r*.60,.105,'titanium',Y,32,.006)
 cyl((0,j*1.688,z),r*.92,.112,'iron',Y,32,.014)
 ring((0,j*1.748,z),r*.838,r*.537,.064,'rim',Y,32,.009)
 cyl((0,j*1.759,z),r*.477,.142,'orange',Y,24,.018)
 cyl((0,j*1.841,z),r*.352,.061,'steel',Y,12,.009)
 ring((0,j*1.875,z),r*.286,r*.155,.026,'titanium',Y,24,.005)
 for k in range(10):
  with frame((0,j*1.78,z),roll=k*36):fastener((r*.69,0,0),Y*j,.04)

def mount(d,nose):
 z=-d['depth']
 # One deep, forked load frame across both girders. Keep the full
 # throat clear of the rotating crosshead at the stowed stop.
 top=-.298 if nose else -.12
 flange=.089 if nose else .144
 box((-.143,0,top-flange/2),(1.942,3.82,flange),'steel',.026,.126)
 for j in [-1,1]:
  with frame((0,j*1.458,0),pitch=90):
   prism([(-1.059,top-.077),(.79,top-.077),(.79,top-.266),(.44,z-.295),
          (-.44,z-.295),(-1.059,top-.324)],-.113,.113,'metal',.038)
  for i in [-1,1]:
   x=.65 if i>0 else -.951
   bar((x,j*1.628,top-.125),(i*.305,j*1.628,z-.147),.185,.169,'silt',.017)
   box((x,j*1.548,top-.142),(.255,.587,.154),'iron',.023,.046)
   fastener((x,j*1.737,top-.22),-Z,.051)
  bearing(j,z,.591 if nose else .625)

def beam_leg(length,nose=False):
 # The upper crosshead and landing axle connect two full-height box
 # girders. Each outboard tie runs diagonally between the end flanges.
 mid=-length/2;r=.584 if nose else .632
 for z,radius in [(0,r),(-length,.53)]:
  cyl((0,0,z),radius,2.304,'steel',Y,32,.036)
  cyl((0,0,z),radius*.547,2.666,'tungsten',Y,24,.011)
  for j in [-1,1]:
   for u in [.29,1.057]:
    ring((0,j*u,z),radius+.015,radius-.054,.134,'titanium',Y,32,.009)
    ring((0,j*(u-.095),z),radius+.006,radius-.038,.029,'black',Y,32,.005)
   ring((0,j*1.183,z),radius*.843,radius*.45,.097,'iron',Y,24,.012)
 for u,h,m in [(.405,.24,'metal'),(.592,.109,'orange'),(length-.487,.22,'silt'),(length-.333,.077,'titanium')]:
  box((0,0,-u),(r*2.034,2.282,h),m,.023,.096)
 # Recessed centre web, protected feed lines and clamps.
 box((0,0,mid),(.632,.837,length-.445),'iron',.049)
 for i in [-1,1]:
  for y in [-.161,.161]:
   tube((i*.413,y,-.393),(i*.413,y,.402-length),.077,'cu' if y<0 else 'nickel',12)
  for k in [-1,1]:
   box((i*.404,0,mid+k*.314),(.232,.556,.087),'tungsten',.018,.031)
  hose([(i*.422,0,-.467),(i*.518,0,-.77),(i*.516,0,mid),(i*.423,0,.473-length)],.052,'rubber')
  # Carry the existing leg marker between the armoured face panels.
  box((i*.543,0,mid),(.098,.341,.594),'steel',.016,.034)
  box((i*.595,0,mid),(.019,.237,.49),'black',.007)
  box((i*.607,0,mid),(.021,.16,.41),'warmL',.008)
 for j in [-1,1]:
  # Armoured face cassettes and replaceable wear rails, one pair per girder.
  box((0,j*.688,mid),(2*r-.153,.782,length-.291),'metal',.062,.141)
  for i in [-1,1]:
   box((i*(r-.066),j*.708,mid),(.129,.732,length-1.003),'tungsten',.026,.053)
   box((i*r,j*.69,mid),(.039,.497,length-1.268),'black',.009,.015)
   for k in [-1,1]:
    box((i*r,j*(.708+k*.313),mid),(.055,.095,length-1.038),'rim',.015,.017)
   box((i*(r+.017),j*.694,mid),(.027,.361,length-1.428),'silt',.009)
   for k in [-1,1]:
    for u in [-.767,.755-length]:fastener((i*(r+.025),j*(.695+k*.164),u),X*i,.032)
   # Mustard wear band and high-contrast registration stripes.
   box((i*(r+.027),j*.694,mid+.075),(.023,.345,.369),'mustard',.007)
   for k in [-1,0,1]:
    a=j*.694+k*.097
    plate([(i*(r+.041),a+q,mid+.075+h) for q,h in
           [(-.073,-.121),(-.016,-.121),(.073,.121),(.016,.121)]],'iron',.005,0,X*i)
  # Staggered diagonals and their four pinned eyes transfer torque
  # into the crossheads. The inboard brace sits behind the outer one.
  box((0,j*1.036,mid),(.982,.069,length-.937),'iron',.014)
  for i in [-1,1]:
   y=j*(1.151+i*.043)
   a=(i*.383,y,-.534);b=(-i*.383,y,.495-length)
   bar(a,b,.084,.207,'titanium' if i>0 else 'silt',.014)
   for x,_,z in [a,b]:
    cyl((x,y,z),.164,.085,'tungsten',Y,16,.011)
    cyl((x,j*1.177,z),.109,.121,'orange',Y,12,.009)
    fastener((x,j*1.236,z),Y*j,.055)

def outline(a,b,l,left=0,right=0):
 # Crop the exposed ends of the tread pans, leaving square edges
 # at the folding joints for the continuous hinge pins.
 points=[]
 for x,y,i,j,c in [(a,-l,1,1,left),(b,-l,-1,1,right),(b,l,-1,-1,right),(a,l,1,-1,left)]:
  p=[(x+i*c,y),(x,y+j*c)] if c else [(x,y)]
  points.extend(p[::-1] if i==j else p)
 return sh.Polygon(points)

def contour(poly,inset=0):
 return list(poly.buffer(-inset,join_style='mitre').exterior.coords)[:-1]

def sole(poly,l,columns):
 # Continuous backing with independent chevron tread blocks. Every
 # block is clipped to the armoured contour before the edge break.
 a,_,b,_=poly.bounds
 n=round(2*l/.52);pitch=2*l/n
 mat=poly.buffer(-.026,join_style='mitre')
 for k in range(columns):
  x=lerp(a,b,k/columns)+.017;u=lerp(a,b,(k+1)/columns)-.017
  rise=.078*(-1)**k
  for j in range(n):
   y=-l+j*pitch
   low=y+.018-(.146 if j==0 else 0)
   high=y+pitch-.018+(.146 if j==n-1 else 0)
   block=mat.intersection(sh.Polygon([(x,low+rise),(u,low-rise),(u,high-rise),(x,high+rise)]))
   prism(contour(block),0,.178,'rubber',.015)
 prism(contour(poly,.029),.168,.225,'black',.011)

def pan(poly,top=.38):
 # The ochre lower rail is the replaceable striking edge. Its exposed
 # corners wrap below the tapered cast armour and a dark isolation seam.
 prism(contour(poly,.003),.21,.309,'safety',.017)
 prism(contour(poly,.03),.302,.329,'iron',.006)
 # Keep the point order identical across the two loft contours.
 lower=contour(poly,.008);upper=contour(poly,.071)
 loft([(x,y,.322) for x,y in lower[::-1]],[(x,y,top) for x,y in upper[::-1]],'metal',.016)

def scuff_rail(span):
 # +X is the exposed edge, the origin is on its face. Bonded end shoes,
 # diagonal wear bars and two recessed bolts per tie-down.
 for j in [-1,1]:
  y=j*(span-.26)
  box((-.079,y,.295),(.14,.291,.155),'tungsten',.017,.038)
  for v in [-.075,.075]:fastener((-.01,y+v,.279),X,.031)
 for k in range(-2,3):
  y=k*.16
  plate([(0,y+q,z) for q,z in [(-.068,.218),(.018,.218),(.068,.299),(-.018,.299)]],
        'black',.005,0,X)

def wear_mark(x,y,z):
 # Enamel chevrons on the upper rub rails stay visible from above.
 for j in [-1,1]:
  plate([(x+u,y+j*v,z) for u,v in [(-.098,.128),(.098,.012),(.098,.112),(-.098,.228)]],
        'mustard',.006,0,Z)

def knuckles(d,leaf):
 # Alternating journal and leaf knuckles. The fixed shaft passes through
 # a real bore in each moving eye. Local +X points away from the saddle.
 l=d['halfLength'];h=d['hingeHeight'];pitch=(2*l-.136)/9
 if not leaf:
  cyl((0,0,h),.066,2*l-.058,'steel',Y,20,.005)
  for j in [-1,1]:
   cyl((0,j*(l-.049),h),.13,.055,'orange',Y,16,.005)
   ring((0,j*(l-.022),h),.116,.074,.021,'rim',Y,20,.004)
   fastener((0,j*(l-.019),h),Y*j,.059)
 for k in range(int(leaf),9,2):
  y=(k-4)*pitch
  if leaf:
   ring((0,y,h),.128,.079,pitch-.022,'titanium',Y,20,.008)
   for j in [-1,1]:
    ring((0,y+j*(pitch/2-.047),h),.133,.11,.048,'iron',Y,20,.005)
  else:cyl((0,y,h),.128,pitch-.022,'tungsten',Y,20,.008)
  box((.219 if leaf else -.219,y,h),(.258,pitch-.044,.155),'silt',.014)

def flap(d,side):
 # Under the inboard leaf the tread stops short of the pin. That relief
 # accepts the central spine when the leaf turns down through 90 degrees.
 h=d['hingeHeight'];w=d['halfPad']-d['hingeOffset'];l=d['halfLength']
 with frame((0,0,-h),mirror=side):
  knuckles(d,True)
  foot=outline(h+.024 if side<0 else .037,w,l,right=.521)
  sole(foot,l,2)
  pan(outline(.151,w,l,right=.521),.386)
  # Shallow load ribs transfer the hinge reaction to a transverse
  # end beam. Four independently bolted wear plates sit between them.
  box((w-.28,0,.396),(.257,2*l-1.15,.097),'tungsten',.014,.055)
  for j in [-1,1]:
   for k in [0,1]:
    v=j*(k+.5)*(l-.275)/2
    box((w*.465,v,.392),(w-.849,(l-.275)/2-.089,.051),'silt',.012,.108)
    for x in [.456,w-.796]:fastener((x,v,.419),Z,.047)
   for v in [.346,1.315]:
    fastener((w-.28,j*v,.448),Z,.041)
   wear_mark(w-.28,j*.624,.448)
   with frame(((w+.151-.521)/2,j*l,0),turn=j*90):scuff_rail((w-.151-.521)/2)
  for y in [-l+.231,-.893,0,.893,l-.231]:
   end=w-.275 if abs(y)<1.5 else w-.601
   bar((.19,y,.393),(end,y,.393),.126,.106,'titanium',.016)
  with frame((w,0,0)):scuff_rail(l-.521)

def shoe(d):
 # Fabricate relative to the ankle. The nose pan counter-rotates as
 # one piece. Only the narrow central saddle turns with a main strut.
 nose='hingeOffset' not in d
 l,p=d['halfLength'],d['padDrop']
 with frame((0,0,-p)):
  if nose:
   w=d['halfPad']
   shape=outline(-w,w,l,.577,.577)
   sole(shape,l,4);pan(shape)
   # The central channel receives the stowed beam. Low aft ribs pass
   # beneath the root, with deeper outriggers outside its cheeks.
   for i in [-1,1]:
    with frame((i*w,0,0),mirror=i):scuff_rail(l-.577)
    with frame((0,i*l,0),turn=i*90):scuff_rail(w-.577)
    for j in [-1,1]:
     box((i*1.257,j*(l-.289),.436),(1.85,.307,.154),'tungsten',.02,.07)
     for u in [-.723,.723]:fastener((i*1.257+u,j*(l-.289),.518),Z,.052)
     box((i*(w-.312),j*.907,.383),(.268,1.689,.051),'silt',.011,.063)
     for v in [.26,1.572]:fastener((i*(w-.312),j*v,.413),Z,.043)
     with frame(mirror=i):wear_mark(w-.312,j*.907,.412)
     bar((i*.29,j*1.662,p+.088),(i*1.985,j*2.392,.483),.226,.221,'metal',.022)
     bar((i*.302,j*1.664,p-.129),(i*.537,j*2.399,.469),.209,.195,'titanium',.018)
   # The forward toe is free of the folded beam.
   for y in [-.896,0,.896]:
    box((-1.46,y,.447),(1.891,.252,.184),'tungsten',.024,.075)
    for x in [-2.181,-.719]:fastener((x,y,.541),Z,.044)
  else:
   w=d['hingeOffset']
   sole(outline(.152-w,w-.038,l),l,1)
   pan(outline(.152-w,w-.152,l),.446)
   for i in [-1,1]:
    with frame((i*w,0,0),mirror=i):knuckles(d,False)
    box((i*.458,0,.479),(.288,2*l-.176,.167),'steel',.022,.048)
    for y in [-.954,-.31,.31,.954]:fastener((i*.458,y,.566),Z,.049)
   box((0,0,.468),(.595,2*l-.112,.099),'iron',.018,.057)
  for j in [-1,1]:
   a,b=(-w+.305,1.735) if nose else (-.591,.591)
   with frame((0,j*1.462,0),pitch=90):
    prism([(a,.354),(b,.354),(b,.467),(.389,p+.138),(.24,p+.312),
           (-.24,p+.312),(-.389,p+.138),(a,.566)],-.111,.111,'silt',.028)
   if nose:
    for x in [a,b]:
     bar((math.copysign(.374,x),j*1.627,p+.121),(x,j*1.627,.452),.185,.125,'rim',.017)
   else:
    for i in [-1,1]:
     # Paired longitudinal load rails and tapered gussets seat the
     # transverse axle on all nine knuckles on each side.
     with frame((i*.463,0,0),turn=90,pitch=90):
      prism([(j*.384,.529),(j*1.923,.529),(j*1.923,.689),(j*1.524,p-.061),
             (j*1.305,p-.061),(j*1.276,.684),(j*.684,.627)],-.099,.099,'metal',.021)
     bar((i*.443,j*.509,.556),(i*.443,j*1.269,.621),.173,.12,'titanium',.019)
   bearing(j,p,.539)

def gear_angles(t,nose):
 a=90*(1-t)
 # The mains turn their saddles level before the final descent. Both
 # panels stay level. Ease into and out of the ankle rotation so the
 # saddle has the same angular velocity as the beam at release.
 q=max(0,min(1,(.8-t)/.3))
 return a,0 if nose else a*q*q*(3-2*q)

def leg(nose=False,t=1):
 import kit
 d=SPEC['noseGear' if nose else 'mainGear']
 length=-SPEC['groundElevation']-d['depth']-d['padDrop']
 # In this frame -X points toward the stowage end of the well.
 mount(d,nose)
 a,tilt=gear_angles(t,nose)
 fixed=kit.PART
 part(fixed+' strut')
 with frame((0,0,-d['depth']),roll=a):
  beam_leg(length,nose)
  if nose:part(fixed+' shoe')
  with frame((0,0,-length),roll=tilt-a):
   shoe(d)
   if not nose:
    for i,label in [(-1,' inboard'),(1,' outboard')]:
     part(fixed+label)
     with frame((i*d['hingeOffset'],0,d['hingeHeight']-d['padDrop']),roll=-tilt):flap(d,i)
 part(fixed)

def keel(x,y):
 from hull import section
 return sample([(q.x,q.z) for q in section(y,-1)],abs(x))

def returns(a,b,w,ext,ceiling,s):
 # Carry the well lining to the sloping keel, keeping the rim inside the
 # outer mould line and the aft face flush with the stair sill.
 y=b if s>0 else a
 from hull import section
 edges=sorted({-ext,-w,0,w,ext}|{s*q.x for s in [-1,1] for q in section(y,-1) if q.x<w})
 for l,r in zip(edges,edges[1:]):
  zl,zr=keel(l,y)+.194,keel(r,y)+.194
  plate([(l,y,-ceiling),(r,y,-ceiling),(r,y,zr),(l,y,zl)],'steel',.143,.018,Y*s)
  if l>=-w and r<=w:
   bar((l,y-s*.08,zl),(r,y-s*.08,zr),.159,.105,'metal',.014)
 x=s*(w+.0835)
 for u,v in [(a,(a+b)/2),((a+b)/2,b)]:
  plate([(x,u,-ceiling),(x,v,-ceiling),(x,v,keel(x,v)+.235),(x,u,keel(x,u)+.235)],'iron',.167,.022,X*s)
  rail=s*(w+ext)/2
  bar((rail,u,keel(ext,u)+.47),(rail,v,keel(ext,v)+.47),ext-w+.18,.33,'metal',.023)

def legs(flight=False):
 for k,(x,y) in enumerate(SPEC['landingGear']):
  part('Airframe / Landing gear / '+('Nose','Port','Starboard')[k])
  with frame((x,y,0),turn=90 if not k else 0,mirror=-1 if x<0 else 1):
   leg(k==0,int(not flight))
 part('Airframe / Landing gear / Recesses')
 for a,b,w,ext in wells():
  y=(a+b)/2;length=b-a
  # Clear the bridge's dropped footwells above the nose skid.
  ceiling=.298 if w<3 else .12
  skin=.095 if w<3 else .074
  box((0,y,-ceiling-skin/2),(2*ext,length,skin),'black',.016)
  for s in [-1,1]:
   returns(a,b,w,ext,ceiling,s)
   for j in range(4):
    yy=y+(j-1.5)*length/4;dep=-keel(w,yy)-.176
    box((s*(w-.083),yy,-(dep*.843+ceiling)/2),(.174,.135,dep*.843-ceiling),'silt',.023)
    box((s*(w-.039),yy,-dep*.893),(.244,.631,.116),'black',.019)
    if not flight:box((s*w,yy,-dep*.921),(.109,.423,.044),'warmL',.011)
   dep=min(-keel(w,a),-keel(w,b))
   for k in [-1,1]:
    cyl((s*(w-.095),y,-dep*(.58+.142*k)),.069,length-.317,'cu' if k<0 else 'steel',Y,12)
   if not flight:
    # Split skid doors turn up into the wheel wells.
    box((s*(w-.052),y,-dep*.621),(.17,length-.41,dep*.659),'steel',.034,.051)
    box((s*(w-.139),y,-dep*.628),(.036,length-.879,dep*.491),'iron',.009)
    box((s*(w-.166),y,-dep*.846),(.026,length-1.234,.061),'orange',.008)
def ramp(flight):
 with frame((0,SPEC['stations'][-1]-67,0)):_ramp(flight)
def _ramp(flight):
 part('Airframe / Cargo door')
 L=SPEC['ramp'][1];W=SPEC['ramp'][0]
 from ramp_motion import STOW,DOWN,EDGE,WEB,PIN
 angle=math.degrees(STOW if flight else DOWN)
 part('Airframe / Swing ramp')
 with frame((0,67,-2.5),pitch=angle):
  box((0,L*.5-.12,-.14),(W,L-.24,.278),'steel',.035,.13)
  for k in range(12):
   y=(k+.5)*(L-.18)/12
   box((0,y,.009),(W-.21,(L-.18)/12-.025,.035),'walk' if k%3 else 'deck',.009,.055)
   for i in [-1,1]:
    for j in range(3):box((1.26*i,y+(j-1)*.12,.033),(.78,.036,.032),'grip',.007)
    # Matched tyre tracks for the carrier and an unobstructed, ribbed
    # outboard lane to either side for wider loads and accompanying crew.
    for j in (-1,0,1):
     box((i*2.324,y+j*.112,.032),(.852,.032,.026),'grip',.006,.014)
    box((i*(EDGE-.117),y,.032),(.066,.381,.013),'safety',.004)
    box((i*(EDGE+.076),y,.009),(.126,.399,.04),'iron',.005,.037)
    if k%3==0:
     box((i*(EDGE+.076),y,.032),(.061,.204,.017),'amberL',.004,.018)
    else:
     for j in [-1,1]:fastener((i*(EDGE+.076),y+j*.103,.027),Z,.023)
  for i in [-1,1]:
   # The longitudinal side sill joins the clevis below the driving plane.
   box((i*(EDGE+.035),L*.491,-.187),(.278,L*.971,.331),'steel',.023,.056)
   box((i*(EDGE-.304),L*.486,-.288),(.438,L*.947,.144),'silt',.023,.049)
   for k in range(6):
    y=.52+k*.82
    box((i*(EDGE-.304),y,-.368),(.354,.65,.054),'tungsten',.013,.055)
    for s in (-1,1):fastener((i*(EDGE-.304),y+s*.236,-.395),-Z,.027)
   for k in range(4):
    y=.785+k*1.262
    box((i*2.115,y,-.308),(.701,1.193,.099),'iron',.026,.093)
    box((i*2.115,y,-.354),(.613,1.071,.031),'navy',.011,.079)
    if k==0:box((i*2.115,y,-.373),(.422,.098,.01),'mustard',.003,.012)
   box((i*1.24,L*.47,-.293),(.98,L*.92,.13),'iron',.032,.094)
   for k in range(6):
    y=.52+k*.82
    box((i*1.25,y,-.373),(.69,.64,.05),'black',.01,.092)
    for j in range(4):box((i*1.25,y+.114*(j-1.5),-.412),(.55,.047,.05),'silt',.009)
  import ramp_seal
  ramp_seal.returns()
  box((0,L*.48,-.31),(1.14,L*.87,.099),'metal',.02,.13)
  for i in [-1,1]:box((i*.42,L*.48,-.367),(.06,3.6,.026),'orange',.005)
  label('07',(0,2.32,-.37),.79,'paint',X,Y,1)
  # Taper the underside of the toe inside the inclined contact plane. In
  # particular, the ends of both longitudinal rub rails must clear the ground.
  import kit
  local=kit.MAT.inverted()@MIRROR
  world=MIRROR@kit.MAT
  for key,(vs,_,_) in data.items():
   if key[0]!='Airframe / Swing ramp':continue
   for j,p in enumerate(vs):
    v=local@V(p)
    if v.y>L-1.0 and v.z<0:
     v.z=max(v.z,-.42*max(L-v.y,0))
     vs[j]=tuple(world@v)
 with frame((0,67,-2.5)):ramp_seal.surround()
 part('Airframe / Cargo door')
 for i in [-1,1]:
  with frame(mirror=i):
   plate([(WEB,67,-2.5),(WEB,71.5,1),(WEB,67,2.5)],'iron',.222,.032,-X)
   from atelier_hull_tail import rams
   rams(flight)
   if not flight:
    box((WEB-.012,67,.11),(.219,.38,4.81),'black',.036)
    for j in range(17):
     with frame((WEB-.012,67.19,-2.1+j*.264),roll=26):
      box((0,0,0),(.21,.04,.086),'safety',.01)
 for x in [-2.73,-1.365,0,1.365,2.73]:
  box((x,67.48,2.24),(.71,.44,.19),'steel',.027)
  box((x,67.49,2.135),(.59,.31,.043),'carbon' if flight else 'softL',.012)
 if not flight:
  from flood import ramp_lamps
  ramp_lamps()
def belly(flight):
 import atelier_hull_belly
 atelier_hull_belly.systems(flight)
 import drop
 drop.underside(flight)
 if flight:atelier_hull_belly.landing_covers()
def gear(flight):
 belly(flight);legs(flight);ramp(flight)
