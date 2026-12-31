"""Bridge and access fittings. All components are sized in metres."""
from interior import *
import numpy as np
def overhead():
 part('Crew deck / Command / Overhead')
 # The removable service spine: alternating formed hatches and air returns on a shared grid.
 from atelier import skin,rounded,slot,rect,limb,cap
 from press import fillet
 down=lambda u,v:np.stack([u,v,np.full_like(u,2.29)],-1)
 box((0,30.76,2.40),(1.24,7.03,.19),'black',.01,.03)
 for j in range(7):
  y=27.355+j*1.04
  if not j:
   # Short closing plate behind the screen head.
   skin(rounded([(-.56,27.27),(.56,27.27),(.56,27.87),(-.56,27.87)],.05),down,.016,-.02,'slate',.005,(),.6,flip=True);continue
  if j%3==0:h=[slot(0,y+(k-8)*.041,.74,.017) for k in range(17)]
  else:h=[rect(-.33,y,.11,.5,.03,4),slot(.12,y-.33,.2,.02),slot(.12,y+.33,.2,.02)]
  skin(rounded([(-.56,y-.515),(.56,y-.515),(.56,y+.515),(-.56,y+.515)],.05),down,.016,-.02,'iron' if j%2 else 'slate',.005,h,.6,flip=True)
  if j%3:
   fillet((-.33,y,2.292),.1,.49,.02,.026,'steel',.004,4)
   for k in range(5):fillet((-.33,y-.17+k*.085,2.279),.05,.04,.01,.006,'black',.002,3)
  for i in [-1,1]:
   for t in [-1,1]:cap((i*.505,y+t*.45,2.274),.0065,-Z)
  if j:
   limb([((-.6,y-.525,2.30),.05,.045),((0,y-.525,2.29),.034,.04),((.6,y-.525,2.30),.05,.045)],'metal',Y,steps=4,ends=.3)
def runner_details(x,y1,y2,width,industrial=False):
 n=max(1,round((y2-y1)/1.348))
 length=(y2-y1)/n
 for k in range(n):
  with frame((x,y1+length*(k+.5),.013)):
   w=width-.187
   box((0,0,0),(w,length-.036,.01),'steel',.002,.052)
   box((0,0,.004),(w-.024,length-.054,.009),'nonslip',.002,.051)
   for i in [-1,1]:
    a=i*(w*.5-.066)
    for j in [-1,1]:
     b=j*(length*.5-.121)
     cyl((a,b,.009),.024,.012,'black',Z,10)
     fastener((a,b,.016),Z,.012)
    box((a,0,.014),(.041,.261,.012),'metal',.002,.009)
    box((a,0,.021),(.018,.217,.006),'black',.001)
   if k%4==0:
    for i in [-1,1]:
     bar((.032*i,-.31,.012),(.172*i,-.204,.012),.037,.007,'silt',.001)
     bar((.032*i,-.22,.012),(.172*i,-.114,.012),.037,.007,'silt',.001)
def bridge_deck():
 part('Crew deck / Command / Service deck')
 runner_details(0,27.30,module_station(SHIP['escapePod']['station'])-.697,1.32)
 for s in [-1,1]:
  with frame(mirror=s):
   # Flush cable trench outboard of the seats, broken for the exits.
   for a,b in [(31.14,34.0)]:
    n=round((b-a)/1.0);l=(b-a)/n
    for j in range(n):
     y=a+l*(j+.5)
     box((3.3,y,.008),(.2,l-.03,.016),'carbon',.003,.02)
     for k in range(round(l/.052)-2):
      box((3.3,y-l*.5+.078+.052*k,.018),(.14,.022,.008),'steel',.002)


def webbing(points,width,thickness,seed=1):
 # Carry an unbroken cross section round a spline. The two sewn edges follow the belt twist.
 a=[V(i) for i in points];centres=[]
 for i in range(len(a)-1):
  x,y,z,w=a[max(0,i-1)],a[i],a[i+1],a[min(len(a)-1,i+2)]
  for j in range(8):
   t=j/8
   centres.append(y+.5*t*((z-x)+t*((2*x-5*y+4*z-w)+t*(3*(y-z)+w-x))))
 centres.append(a[-1])
 rows=[];stitch=[[],[]];vs=[];fs=[]
 pattern=[(-.488,-.48),(.485,-.48),(.502,-.216),(.491,.265),(.446,.49),(.33,.456),(0,.655),(-.33,.456),(-.454,.49),(-.494,.265),(-.502,-.216)]
 n=len(pattern)
 for k,v in enumerate(centres):
  d=(centres[min(k+1,len(centres)-1)]-centres[max(k-1,0)]).normalized()
  x=(X-d*X.dot(d)).normalized()
  x=Quaternion(d,.147*sin((k+7.126*seed)*.122)+.075*sin(k*.261))@x
  z=d.cross(x)
  bell=sin(pi*k/len(centres))**2
  p=v+z*.0023*sin(k*.781)*bell
  vs.extend(p+x*(u*width)+z*(w*thickness-.006*bell*u*u) for u,w in pattern)
  if k:fs.extend([tuple(i+n*(k-1) for i in b) for b in sides(n)])
  for m in [0,1]:stitch[m].append(p+x*(width*.386*(m*2-1))+z*(.526*thickness-.001*bell))
 geom(vs,fs,'strap',smooth=True)
 for row in stitch:
  hose(row,.001822,'strapwelt',6,1)
  for k in range(2,len(row),2):
   bar(row[k-1],lerp(row[k-1],row[k],.68),.0036,.0021,'stitch')
def bridge_access():
 part('Crew deck / Transit / Command threshold')
 # Secondary crash rail and manually dogged sill at frame 27.
 with frame((0,27,0),turn=180):
  for i in [-1,1]:
   with frame(mirror=i):
    fbox((.937,.182,1.025),.151,1.227,.092,'black',.018,.056)
    fbox((.951,.222,1.118),.116,.936,.067,'metal',.016,.028)
    fbox((.948,.259,1.106),.087,.677,.026,'iron',.004,.017)
    for z in [.631,1.502]:
     box((.961,.292,z),(.149,.116,.164),'steel',.019,.031)
     screw(.961,.351,z,.027)
     for j in [-1,1]:screw(.961+.041*j,.357,z+.041,.008)
    for j in range(6):
     box((.932,.28,.978+j*.078),(.064,.031,.044),'blueblk',.006,.007)
    for z in [1.71,.185]:
     fbox((.906,.22,z),.141,.271,.092,'black',.016,.021)
     fbox((.904,.254,z),.127,.24,.044,'metal',.008,.024)
     box((.91,.282,z),(.074,.022,.092),'ember',.006)
     for s in [-1,1]:screw(.903,.282,z+.081*s,.017)
     for j in range(3):
      box((.911,.296,z+.025*(j-1)),(.054,.012,.009),'safety' if j==1 else 'orange',.003)
    tube((1.029,.241,.292),(1.029,.241,1.968),.019,'titanium',12)
    for z in [.429,.884,1.428,1.817]:cyl((1.03,.241,z),.029,.069,'black',Z,12,.006)
    with frame((.764,.182,1.963),roll=-37.36):
     fbox((0,0,0),.157,.349,.069,'steel',.009,.027)
     box((0,.043,0),(.101,.013,.221),'black',.003)
     for j in range(5):box((.0,.055,(j-2)*.041),(.071,.022,.021),'titanium',.004)
     for j in [-1,1]:screw(0,.043,.141*j,.013)
    # Profiled manual bypass pull, inset into the frame.
    fbox((1.129,.214,1.363),.124,.497,.094,'iron',.023,.059)
    fbox((1.129,.256,1.363),.109,.416,.082,'black',.012,.036)
    grab(1.129,.238,1.363,.239,'safety' if i==1 else 'metal')
    for z in [1.291,1.439]:cyl((1.129,.358,z),.025,.017,'ink',n=10)
    for k in range(3):
     x=.432+.084*k
     with frame((x,.237,.036),turn=27):
      box((0,0,0),(.047,.162,.015),'safety',.002)
    box((.876,.239,.188),(.23,.271,.279),'steel',.028,.064)
    fbox((.876,.392,.198),.157,.136,.058,'metal',.011,.032)
    for k in [-1,1]:screw(.876+k*.05,.424,.204,.019)
  fbox((0,.175,2.105),1.117,.077,.079,'metal',.009,.028)
  for j in range(16):box((-.46+j*.061,.215,2.106),(.027,.016,.041),'black',.003)
  for x in [-.846,.846]:
   for k in [-1,1]:screw(x+.046*k,.188,2.164,.012)
  fbox((-.934,.276,1.264),.159,.319,.1,'black',.014,.024)
  fbox((-.934,.331,1.319),.131,.138,.019,'sensor',.008,.015)
  label('OPEN',(-.934,.344,1.331),.024,'tealL',X,Z,1)
  box((-.934,.346,1.29),(.091,.01,.006),'tealL')
  cyl((-.934,.344,1.179),.041,.052,'metal',Y,12,.006)
  cyl((-.934,.377,1.18),.031,.021,'tealL',Y,16,.003)
  for s in [-1,1]:
   for j in [-1,1]:
    with frame((s*2.32+j*.593,.291,1.26)):
     wallGrille(0,.014,.526,.884,.148,4)
     for x in [-.423,.423]:
      fbox((x,.03,-.031),.097,.818,.062,'metal',.008,.026)
      for k in [-1,1]:
       box((x,.072,k*.245),(.084,.046,.232),'black',.006,.012)
       box((x,.098,k*.245),(.047,.026,.163),'titanium',.005,.006)
       screw(x,.067,k*.371,.013)
     fbox((0,.048,-.514),.638,.13,.063,'carbon',.008,.024)
     label('O2    /    MASK' if j==1 else 'FIRE   /   KIT',(0,.085,-.519),.047,'paint',X,Z,1,.123,.484)
     for t in [-1,1]:
      box((.269*t,.093,-.521),(.019,.014,.073),'orange',.002)
     for t in range(3):
      v=-.221+t*.056
      box((s*.117,.024,v),(.254-.042*t,.017,.023),'silt' if t else 'ember',.004)
  box((0,.247,.019),(1.409,.262,.044),'metal',.008,.043)
  box((0,.247,.042),(1.292,.22,.02),'nonslip',.005,.022)
  label('CAUTION     /     SEAL',(0,.247,.055),.036,'paint',X,-Y,1,.069,.665)
 for y in [25.338,26.427]:
  for x in [-3.716,-1.733,-.728,.728,1.733,3.716]:
   box((x,y,2.323),(.104,.387,.176),'steel',.018,.033)
   for i in [-1,1]:fastener((x,y+.116*i,2.233),-Z,.018)
 # Solid hoods break up the lens and shield the shallow crossing above the opening.
 for y in [25.826,26.177]:
  bar((-.311,y,2.263),(.316,y,2.263),.022,.046,'steel',.006)
 for i in [-1,1]:
  for t in [-1,1]:
   box((.32*i,26+.134*t,2.263),(.057,.048,.057),'titanium',.01)
  x=.369*i
  bar((x,25.793,2.262),(x,26.209,2.262),.053,.093,'metal',.013)
 runner_details(0,25.181,26.552,1.316)
def trunk(w,a,b,industrial):
 # Power and optical trunk in the void beside the strip light.
 length=b-a
 for i in [-1,1]:
  with frame(mirror=i):
   xx=w*.5-.38
   box((xx+.041,(a+b)/2,2.263),(.219,length-.057,.093),'carbon',.014)
   for k in range(3):
    x=xx-.023+k*.051;z=2.224-.021*k
    tube((x,a+.097,z),(x,b-.094,z),.023,['metal','black','cu'][k],12)
    for j in range(round(length/1.19)):
     y=a+.48+1.19*j
     cyl((x,y,z),.032,.051,'steel',Y,12,.004)
     if k==2 and j%3==2:cyl((x,y+.073,z),.027,.035,'safety',Y,12,.002)
   for k in range(round(length/1.19)):
    y=a+.418+1.19*k
    with frame((xx+.044,y,2.208),roll=24):
     box((0,0,0),(.239,.083,.172),'steel',.014,.023)
     box((0,0,-.078),(.211,.059,.057),'metal',.009)
     for u in [-1,1]:fastener((u*.071,0,-.109),-Z,.014)
   for y in [a+.4,b-.4]:
    with frame((w*.5-.168,y,1.061)):
     box((0,-.065,-.053),(.106,.066,1.127),'metal',.012,.018)
     box((0,-.096,-.056),(.07,.024,.714),'iron',.006,.012)
     for z in [-.472,.399]:
      box((0,-.104,z),(.117,.046,.137),'steel',.009,.014)
      fastener((0,-.132,z),-Y,.021)
     for k in range(4):
      box((0,-.111,.186-.071*k),(.044,.016,.034),'black',.004)
     bar((-.013,-.087,.741),(-.286,-.087,1.092),.119,.046,'iron',.012,X)
     bar((-.057,-.086,.729),(-.331,-.086,1.092),.068,.031,'metal',.006,X)
     for k in [.126,.831]:
      box((-.053-.287*k,-.096,.784+.368*k),(.097,.125,.091),'steel',.011,.016)
 if not industrial:
  runner_details(0,a+.151,b-.15,w-.605)

