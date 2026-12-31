"""A walkable, five-metre-deep vehicle deck, flanked by two long freight holds."""
from bayfit import *
import rover

def warning(p,n=9,pitch=.139,w=.106,axis=0):
 with frame(p,turn=axis):
  box((0,0,0),(n*pitch+.041,w+.034,.012),'black',.003,.016)
  for j in range(n):
   x=pitch*(j-(n-1)/2)
   bar((x-.044,-w*.5,.009),(x+.044,w*.5,.009),pitch*.353,.007,'safety',.001)

def portal_end(i):
 # The edge guard, terminal and hinge jamb share the remaining shoulder.
 edge=SPEC['ramp'][0]*.5+.052
 w=W-edge
 x=(W+edge)/2
 with frame((i*x,A-.017,.0),turn=180):
  fbox((0,0,0),w+.041,5.066,.192,'iron',.027,.024)
  with frame((0,.092,0),m=basis(X,Z,Y)):
   aperture((0,0,0),w-.186,4.78,[(0,0,.293),(.084,.023,.265),(.093,.061,.222),(.042,.112,.203)],'metal')
   fillet((0,0,.046),w-.404,4.574,.06,.189,'navy')
  x0=(w*.5-.136)*i
  fillet((x0,.169,0),.192,.171,4.635,.023,'titanium',.015,4)
  for k in range(10):
   with frame((x0,.267,-1.984+k*.424),roll=24):box((0,0,0),(.144,.021,.111),'safety',.004)
  fbox((0,.195,-1.161),.814,1.158,.093,'black',.025,.117)
  monitor((0,.26,-1.093),.678,5)
  for j in [-1,1]:
   rocker((.304*j,.281,-1.527),'amberL' if j<0 else 'tealL')
   strip(.45*j,.251,-.394,1.546,'coveL',True,.028)
  label('07',(.019,.207,.888),.625,'silt',X,Z,1,.047)
  label('INTREPID',(.024,.208,.302),.112,'paint',X,Z,1,.303)
  warning((0,.356,Z0+.014),7,.159,.181)

def garage():
 part('Vehicle deck / Hold')
 deck()
 for i in [-1,1]:
  with frame(mirror=i):
   for a,b in [(F,ACCESS-1),(ACCESS+1,A)]:
    box((W,(a+b)/2,0),(.136,b-a,5.01),'steel',.008)
    for z in [-2.379,2.39]:box((W-.119,(a+b)/2,z),(.236,b-a,.211),'iron',.021,.042)
   box((W,ACCESS,1.057),(.136,2.015,2.921),'steel',.01)
   for j,(a,b) in enumerate([(57.195,60.17),(60.26,62.522),(62.63,65.57),(65.68,67.795)]):
    side_locker((a+b)*.5,b-a,j,i)
  tunnel(i)
  portal_end(i)
 transverse()
 overhead()
 rover.build()

def transverse():
 """Opposing flights in a common stairwell, below the observation glazing."""
 part('Vehicle deck / Cross stairs')
 s=SPEC['bayStairs'];a,y,b=s['fore'],s['station'],s['aft']
 top,foot,runs=s['top'],s['bottom'],s['risers']-1
 assert math.isclose(top-foot,s['going']*runs)
 assert math.isclose(s['landing'],foot*2)
 # The wheel-well return ends just aft of the station line. Keep the
 # pressure skin and its recessed seams inside the 110 mm fore reveal.
 skin=a+.012
 box((0,skin+.025,Z0*.5),(10.62,.05,-Z0),'iron',.007)
 for k in range(-6,7):
  x=k*.763
  fbox((x,a+.069,-1.171),.748,2.214,.018,'metal',.005,.079)
  fbox((x,a+.084,-1.17),.661,2.115,.016,'navy',.005,.061)
  if k%2:box((x,a+.095,-1.094),(.017,.008,1.797),'rim')
  for t in (-1,1):
   for z in (-.225,-2.114):fastener((x+t*.264,a+.096,z),Y,.012)
 with frame((0,a+.109,-.286)):
  # A single enamel builder's plate set into the workshop sill.
  fbox((0,-.002,0),2.146,.283,.049,'titanium',.007,.031)
  fbox((0,.023,0),2.106,.248,.013,'navy',.003,.024)
  label('INTREPID',(0,.033,0),.142,'paint',X,Z,1,.393,1.607)
  for j in (-1,1):
   box((j*.872,.031,0),(.059,.005,.057),'safety',.002)
   for z in (-.069,.069):fastener((j*.994,.031,z),Y,.009)
  strip(0,.014,.197,3.964,'warmL',False,.019)
  light('Observation sill',(0,.061,.224),(0,1.285,-1.66),33,WW,3.614,.077)
 # Continuous lower decking in the landing and both open spaces beyond it.
 flatdeck([(-5.3,skin),(5.3,skin),(5.3,b),(-5.3,b)],Z0,ceiling=None,mat='iron')
 floorfield(-foot,foot,skin,b,Z0,w=.655,l=.663,mat='nonslip')
 box((0,y,2.538),(10.62,b-a,.107),'iron',.005)
 warning((0,b+.033,Z0+.0055),8,.13,.081)
 for side in (-1,1):
  with frame(mirror=side):
   floorfield(foot,5.3,skin,b,Z0,w=.764,l=.672,mat='nonslip')
   stair_reveal(s)
   # The corridor makes a 90-degree turn onto the first tread.
   flatdeck([(top,a),(5.3,a),(5.3,b),(top,b)],0,ceiling=None,mat='carbon')
   floorfield(top,5.30,skin,b,0,w=.74,l=.75,mat='nonslip')
   box((5.31,(skin+b)/2,0),(.143,b-skin,5.03),'metal',.013)
   with frame((4.56,b-.059,0),turn=180):
    wallspan(-.754,.754,dark=True)
    # Painted stair arrows point inboard on both sides. The lock door
    # already identifies the deck, so no second panel at the landing.
    with frame(mirror=side):
     label('DOWN',(-side*.078,.113,1.394),.056,'paint',X,Z,1,.18)
    for j in (-1,1):
     for k in (0,1):
      bar((.121+.089*k,.113,1.394+j*.058),(.184+.089*k,.113,1.394),.017,.004,'safety',up=Y)
    grab(0,.142,.879,.882,'safety',False)
    strip(0,.12,2.033,1.078,'softL',False,.027)
   with frame((4.18,b-.057,-1.199)):
    fbox((0,0,0),.72,2.404,.143,'steel',.023,.085)
    fbox((0,.083,.01),.657,2.229,.049,'black',.014,.104)
    for j in [-1,1]:
     cyl((j*.133,.13,-.032),.105,1.398,'red',Z,20,.021)
     for h in [-.627,.496]:cyl((j*.133,.132,h),.117,.055,'iron',Z,20,.009)
     cyl((j*.133,.137,.718),.051,.131,'brass',Z,16)
    with frame(mirror=side):label('FIRE   /   CO2',(0,.145,.926),.051,'paint',X,Z,1,.116)
    strip(0,.108,1.064,.564,'softL',False,.02)
   box((4.926,b-.052,-1.246),(.781,.133,2.505),'iron',.012)
   for x in (.65,2.35,4.38):
    box((x,y,2.414),(1.624,1.206,.158),'resin',.018,.071)
    ceilinglight(x,y,2.307,.812,.096,'warmL' if x>4 else 'whiteL',21,WW if x>4 else DAY)
   stairs(s)
 part('Vehicle deck / Hold')

def stair_reveal(s):
 """Low wall fittings and flush drains remain visible through the flight."""
 a,b=s['fore'],s['aft'];top,foot=s['top'],s['bottom']
 with frame((0,a,Z0)):
  # Fixed bulkhead, well behind the inboard face of the flight.
  box((2.65,.069,.088),(5.3,.070,.176),'iron',.01)
  for j in (3,4,5):
   x=j*.763
   if j>3:
    fbox((x,.106,.614),.603,.442,.032,'iron',.008,.049)
    fbox((x,.124,.611),.534,.356,.018,'black',.005,.037)
    for k in range(5):
     with frame((x,.137,.49+.059*k),pitch=23):
      box((0,0,0),(.484,.036,.015),'titanium',.004)
    for i in (-1,1):fastener((x+i*.272,.124,.614),Y,.009)
   strip(x,.12,.215,.599,'coveL',False,.025)
   light('Stair skirting',(x,.186,.216),(x,.61,.012),3.2,WW,.556,.04)
  # Graze the plating from below the suspended landing.
  ceilinglight(top+.353,.702,2.349,.21,.576,'softL',0)
  light('Landing return',(top+.327,.702,2.236),(top-.453,.37,.372),22,CW,.203,.571)
 with frame(((foot+top)/2,b-.061,Z0)):
  span=top-foot-.24
  box((0,0,.001),(span,.088,.008),'metal',.003,.023)
  for j in range(16):
   box(((j-7.5)*span/16,0,.005),(.096,.039,.004),'black',.001,.008)
 # The landing edge is paint only. The clear width extends to both noses.
 for y in (a+.274,b-.216):
  box((foot-.098,y,Z0+.002),(.032,.226,.006),'safety',.001)
  box((foot-.159,y,Z0+.002),(.089,.023,.006),'safety',.001)

def stair_tread(d,r,w,end):
 """Shallow folded tray, replaceable grip insert and inset nosing light."""
 # The walking face starts exactly at the pitch line. A narrow shadow
 # joint at the heel stops at the top, where the tray laps the deck edge.
 length=d+(.006 if end=='head' else -.012)
 box(((length+.005)/2,0,-.03),(length-.005,w-.022,.044),'iron',.006,.017)
 box(((length+.019)/2,0,-.007),(length-.039,w-.202,.014),'nonslip',.004,.016)
 for j in range(3):
  box((.062+j*.048,0,-.001),(.011,w-.242,.006),'grip',.002)
 box((.015,0,-.013),(.03,w-.029,.026),'safety' if end else 'rim',.004,.009)
 box((.008,0,-.037),(.012,.417,.021),'black',.003)
 box((.0025,0,-.037),(.005,.373,.009),'goldL',.001)
 for sign in (-1,1):
  with frame((0,sign*(w/2-.123),0),m=basis(X,Z,Y*sign)):
   # A bolted cleat bears on the top flange. No vertical riser sheet.
   def bearing(x):return (x-d)*r/d-.118+.041*math.hypot(1,r/d)
   heel=d-.025
   prism([(.071,-.047),(heel,-.047),(heel,bearing(heel)),
          (.102,bearing(.102)),(.071,-.094)],-.016,.016,'metal',.005)
   box((length*.62,-.053,0),(length-.069,.017,.091),'steel',.004,.009)
   for side in (-1,1):fastener((.142,-.101,side*.021),Z*side,.017)
  edge=sign*(w/2-.0225)
  box((length/2,edge,-.027),(length-.011,.03,.047),'titanium',.005,.009)
  box((.018,sign*(w/2-.079),-.011),(.036,.108,.024),'safety',.004,.006)
  for x in (.041,length-.037):
   fastener((x,sign*(w/2-.0075),-.028),Y*sign,.011)

def stair_stringer(top,d,r):
 """A flanged beam trimmed horizontally into shoes on the two decks."""
 slope=r/d;stretch=math.hypot(1,slope)
 lo,hi=Z0+.026,-.145
 def centre(z):return top+(z+r+.118)/slope
 # Local X is transverse, Y vertical and Z faces out from the beam.
 def chord(a,b,w,mat,bv):
  dx=lambda h:h*stretch/slope
  pts=[(centre(z)-dx(h),z) for z,h in [(lo,a),(hi,a),(hi,b),(lo,b)]]
  prism(pts,-w/2,w/2,mat,bv)
 chord(-.033,.033,.044,'steel',.004)
 for h in (-.037,.037):chord(h-.006,h+.006,.076,'titanium',.003)
 for z,sign in [(lo,-1),(hi,1)]:
  x=centre(z)
  box((x,z+.015*sign,0),(.285,.037,.153),'iron',.006,.014)
  for dx in (-.111,.111):
   for dz in (-.049,.049):fastener((x+dx,z-.007*sign,dz),-Y*sign,.014)
  # The cast seat overlaps the web and meets the underside of the landing.
  box((x-sign*.031,z-sign*.032,0),(.164,.069,.093),'metal',.007,.017)
  fastener((x-sign*.04,z-sign*.033,.049),Z,.019)

def stair_guard(top,foot,d,r):
 """Five tread sockets, an intermediate rail and one bent handrail."""
 slope=r/d;angle=atan2(r,d);runs=(top-foot)/d
 inset=d*.25;radius=.062;h=.948
 def pitch(x):return (x-top)*slope
 x0,x1=foot+inset,top-inset
 # Two tangent, constant-radius elbows return into the terminal posts.
 # Profile normals rotate with the bend, including the steeper upper turn.
 rows=[];ends=[]
 for x,a,b in [(x0+radius,pi/2,angle),(x1-radius,angle,-pi/2)]:
  z=pitch(x)+h-radius/math.cos(angle)
  ends.append(z)
  for j in range(13):
   t=lerp(a,b,j/12)
   n=Z*cos(t)-X*sin(t);p=V((x,0,z))+n*radius
   rows.append([p+(Y*u+n*v)*.028 for u,v in polar(16)])
 shell(rows,'safety')
 for j,k in enumerate((.25,2.5,runs/2,runs-2.5,runs-.25)):
  x=top-k*d;deck=-math.ceil(k)*r
  head=ends[1] if j==0 else ends[0] if j==4 else pitch(x)+h
  tube((x,0,deck-.032),(x,0,head+.002),.022,'rim',16)
  cyl((x,0,deck+.043),.039,.148,'iron',Z,16,.006)
  cyl((x,0,deck+.092),.041,.026,'safety',Z,16,.003)
  cyl((x,0,deck+.126),.031,.032,'titanium',Z,16,.004)
  fastener((x,.039,deck+.039),Y,.014)
  cyl((x,0,pitch(x)+.442),.027,.071,'metal',Z,16,.005)
  cyl((x,0,head-.034),.031,.076,'black',Z,16,.006)
  cyl((x,0,head-.059),.032,.012,'nickel',Z,16,.002)
 tube((x0,0,pitch(x0)+.442),(x1,0,pitch(x1)+.442),.014,'titanium',12)
 for k in (1.42,runs-1.42):
  p=V((top-k*d,0,h-k*r));u=V((d,0,r)).normalized()
  tube(p-u*.052,p+u*.052,.0295,'black',16,bv=.002)

def stairs(s):
 """Open risers between the two fixed landings, in local ship metres."""
 n,d,w=s['risers'],s['going'],s['width'];r=-Z0/n
 top,foot,y=s['top'],s['bottom'],s['station']
 with frame((0,y,0)):
  warning((top+.096,0,.0055),8,.131,.121,90)
  box((top+.025,0,-.06),(.056,w,.11),'metal',.007,.014)
  box((top+.013,0,-.008),(.026,w-.04,.018),'safety',.003)
  for k in range(1,n):
   end='head' if k==1 else 'foot' if k==n-1 else ''
   with frame((top-k*d,0,-k*r)):
    shared('Stair tray '+(end or 'standard'),lambda:stair_tread(d,r,w,end))
    if k%2:light('Step marker',(-.013,0,-.048),(-.099,0,-r),.46,WW,.36,.024)
  for sign in (-1,1):
   with frame((0,sign*(w/2-.123),0),m=basis(X,Z,Y*sign)):
    stair_stringer(top,d,r)
   with frame((0,sign*(w/2-.065),0),m=basis(X,Y*sign,Z)):
    stair_guard(top,foot,d,r)

def cassette(side,j,y,count):
 # Single pallet skid with cargo strapped to it, rather than a wall of loose cubes.
 x=6.78*side;h=1.094
 with frame((x,y,.046)):
  fillet((0,0,.043),1.214,1.573,.083,.082,'metal',.012,3)
  for i in [-1,1]:
   box((.442*i,0,.105),(.138,1.476,.161),'titanium',.014,.028)
   box((.441*i,0,.112),(.067,1.512,.078),'black',.008)
  if j in [2,6]:
   for n in range(3):
    with frame((0,(n-1)*.476,.176)):
     cyl((0,0,1.381),.211,2.764,'steel',Z,32,.061)
     for z in [.38,1.945,2.568]:cyl((0,0,z),.219,.113,'iron',Z,28,.014)
     cyl((0,0,2.756),.165,.127,'titanium',Z,28,.017)
     cyl((0,0,2.851),.063,.081,'brass',Z,16,.013)
     torus((0,0,2.916),.139,.014,'burnt',Z,24,6)
   for a in [.315,1.784,2.616]:
    fillet((0,0,a),.819,1.581,.081,.204,'iron',.014,4)
    box((-.419*side,0,a),(.044,1.162,.074),'safety',.007)
   return
  for n in range(count):
   m=['olive','iron','silt','navy','burnt','slate','steel'][(n+3*j+(side+1))%7]
   with frame((0,0,.17+n*h)):
    spun((0,0,0),1.081,1.415,[(.006,.081,.102),(.03,.03,.081),(.087,.028,.081),(.12,0,.066),(.94,0,.06),(.962,.018,.052),(.998,.018,.043)],m,4)
    fillet((0,0,1.023),1.096,1.427,.077,.062,'metal',.012,4)
    for y1 in [-.631,.631]:
     for x1 in [-.48,.48]:
      box((x1,y1,.543),(.137,.157,1.066),'iron',.014,.022)
      for z1 in [.094,.941]:box((x1,y1,z1),(.161,.184,.12),'titanium',.013,.028)
    with frame((-.543*side,0,.503),turn=side*90):
     fbox((0,.005,0),1.047,.69,.03,'black',.005,.059)
     fbox((0,.036,0),.991,.633,.039,m,.007,.049)
     for i in [-1,1]:
      fbox((.388*i,.062,0),.107,.504,.056,'metal',.011,.026)
      box((.388*i,.095,.09),(.069,.051,.131),'black',.006)
     if (n+j)%3==1:label('SUPPLY',(0,.064,.032),.089,'shell',X,Z,1,.12)
     else:
      fbox((.032,.062,.067),.542,.244,.007,'linen',.002,.018)
      label('0'+('P' if side<0 else 'S')+' / '+str(j+1)+str(n+1),(.032,.068,.11),.076,'ink',X,Z,1)
      for t in range(23):box((-.17+t*.0183,.068,.008),(.004+.003*((t*t+3*j)%4),.003,.052),'black')
     fbox((0,.084,-.166),.212,.053,.052,'black',.007,.015)
  for sign in [-1,1]:
   y0=sign*.517
   with frame((0,y0,0)):
    top=.193+h*count
    for t in [-1,1]:
     box((.596*t,0,top/2),(.024,.068,top),'strap',.008)
    box((0,0,top),(1.204,.068,.023),'strap',.01)
    box((-.628*side,0,.816),(.071,.121,.179),'brass',.011,.016)
    box((-.657*side,0,.809),(.055,.069,.121),'steel',.006)
def load_panel():
 # The rub rail and lash points stay inside the cheek of the opening.
 fbox((0,.01,1.68),1.864,3.305,.038,'blueblk',.012,.083)
 for z,h in ((.638,.844),(2.219,2.024)):
  fbox((0,.036,z),1.74,h,.031,'metal',.009,.071)
  fbox((0,.057,z),1.632,h-.111,.023,'iron',.008,.056)
  for x in (-.753,.753):
   for t in (-1,1):fastener((x,.071,z+t*(h*.5-.125)),Y,.012)
 # Cargo restraint track with keyed sockets and two captive fittings.
 for z in (.301,1.114,1.923):
  box((0,.074,z),(1.831,.034,.105),'rim',.006)
  box((0,.093,z),(1.798,.013,.051),'black',.002)
  for j in range(-8,9):cyl((j*.103,.093,z),.036,.014,'black',Y,12)
  for x in (-.56,.56):
   sbox((x,.106,z),.141,.089,.024,'titanium',.018,.006)
   cyl((x,.13,z-.016),.018,.116,'rim',X,16,.003)
   torus((x,.128,z-.054),.046,.009,'steel',Y,18,6)
 # Raised guides deflect skids clear of the pin tracks.
 for x in (-.872,.872):
  fbox((x,.103,1.709),.069,3.082,.065,'black',.012,.026)
  for z in (.504,1.605,2.711):box((x,.137,z),(.049,.008,.251),'safety',.002)
 sbox((0,.093,.132),1.862,.16,.097,'carbon',.029,.011)
 strip(0,.071,3.061,1.36,'softL',False,.023)
 light('Load track',(0,.137,3.018),(.05,.535,.485),23,(.686,.838,1),1.34,.049)

def threshold(i):
 # Local Y faces the loading path. Both units sit clear of the 2.4 m lane.
 for j in range(2):
  with frame((i*(OUT-.067),69.481+j*1.903,0),turn=i*90):
   shared('Freight restraint track',load_panel)
   mark=('P' if i<0 else 'S')+'   /   0'+str(7+j)
   label(mark,(0,.071,2.626),.148,'paint',X,Z,1,.083,.94)
   label('ALIGN PALLET    /    LOCK RAILS',(0,.071,2.315),.041,'safety',X,Z,1,.109)
   for s in (-1,1):
    for k in (-1,1):
     bar((s*.59,.073,2.62+k*.084),(s*.694,.073,2.62),.038,.007,'safety',.001,Y)
 with frame((i*(W+.073),END-1.137,0),turn=-90*i):
  fbox((0,.009,1.674),1.922,3.239,.03,'blueblk',.009,.105)
  fbox((0,.036,1.543),1.732,2.742,.031,'iron',.007,.116)
  for x in (-.741,.741):
   box((x,.016,2.602),(.128,.114,4.635),'iron',.012,.015)
   fbox((x,.071,1.487),.12,2.577,.081,'metal',.012,.027)
   strip(x,.112,1.836,1.105,'amberL',True,.027)
   for z in (.411,.877,2.652):fastener((x,.112,z),Y,.021)
  sbox((0,.073,1.452),.516,.862,.079,'black',.059,.014)
  monitor((0,.122,1.602),.404,5,small=True)
  label('FREIGHT    /    '+('P' if i<0 else 'S'),(0,.116,1.81),.044,'paint',X,Z,1,.1)
  for k in (-1,1):
   cyl((k*.122,.125,1.231),.065,.033,'rim',Y,26,.005)
   cyl((k*.122,.146,1.231),.046,.021,'safety' if k<0 else 'tealL',Y,26,.006)
  for s in (-1,1):grab(.431*s,.052,1.42,.651,'safety')
  label('EXTERIOR   /   2.5 M DROP',(0,.054,2.511),.066,'paint',X,Z,1,.122,1.89)
  for k in range(8):sbox((0,.052,.51+.043*k),.832,.026,.021,'black',.01,.004)
  strip(0,.056,2.86,1.273,'silkL',False,.032)
  light('Loader panel',(0,.144,2.827),(.093,.371,1.336),19,WW,1.29,.08)

def cargo(i):
 part('Vehicle deck / '+('Port' if i<0 else 'Starboard')+' freight')
 x0,x1=sorted([i*W,i*OUT])
 flatdeck([(x0,F),(x1,F),(x1,END),(x0,END)],Z0,mat='steel')
 floorfield(x0,x1,F,END,Z0,w=1.33,l=1.797,mat='walk')
 with frame((0,0,Z0)):
  wall((x0,F),(x1,F),dark=True,utility=True,h=5)
  with frame(((x0+x1)*.5,F+.13,0)):
   fbox((0,.031,1.682),1.471,.777,.156,'navy',.023,.067)
   label('P   /   01' if i<0 else 'S   /   02',(0,.112,1.773),.192,'paint',X,Z,1,.115)
   label('FREIGHT',(0,.112,1.521),.079,'safety',X,Z,1,.265)
   strip(0,.116,2.023,1.256,'silkL',False,.041)
   light('Forward marker',(0,.31,2.023),(0,.61,.01),13,WW,1.403,.05)
  # Uninterrupted structural inner skin, including the tail pocket.
  box((i*OUT,(F+END)*.5,2.5),(.134,END-F,5.03),'iron',.021)
  box((i*W,(A+END)*.5,2.498),(.146,END-A,5.018),'steel',.011)
  # Leave the last 4.7 m clear for the loading dolly to turn. The
  # pressure door, outside return and seals are a single hull fitting.
  hatch=SPEC['cargoHatches']
  for s,t in ((W,hatch['inner']),(hatch['outer'],OUT)):
   box((i*(s+t)/2,END-.031,2.48),(t-s,.082,5.024),'iron',.012)
  x=i*(hatch['inner']+hatch['outer'])/2
  h=hatch['height']
  box((x,END-.031,(h+5)/2),(hatch['outer']-hatch['inner'],.082,5-h),'iron',.014)
  with frame((x,END-.108,h),turn=180):
   fbox((0,.014,.622),2.339,.758,.101,'black',.01,.094)
   label('EXTERIOR   /   '+('PORT' if i<0 else 'STBD'),(0,.077,.638),.121,'paint',X,Z,1,.138,2.15)
   label('CAUTION     /     SWING CLEAR',(0,.076,.395),.05,'safety',X,Z,1,.209)
   strip(0,.049,1.056,1.987,'silkL',False,.047)
   light('Sill marker',(0,.113,1.054),(0,.944,-2.459),21,WW,1.903,.065)
  threshold(i)
  # Six load positions per side. A flush return rail at each vacant position.
  for j in range(6):
   y=58.096+1.906*j
   cassette(i,j,y,[2,3,1,2,1,3][j])
   # Open lading rail. Keep both full-height boundaries of the freight
   # hold intact, with no cross-panels or stanchions between pallets.
   for dx in (-.53,.53):
    box(((6.78+dx)*i,y-.875,.014),(.133,.083,.026),'titanium',.005,.019)
    box(((6.78+dx)*i,y-.876,.03),(.082,.033,.008),'safety',.002)
   if j%2==0:
    baylight((5.411*i,y+.145,4.66),(5.492*i,y+.377,2.343 if j<2 else .059),155,c=WW if j==0 else DAY,angle=46)
   else:box((i*5.512,y,4.864),(.664,1.326,.223),'navy',.036,.103)
  with frame(((W+.115)*i,ACCESS,0),turn=-90*i):
   for j in [-1,1]:
    box((j*1.138,0,2.5),(.131,.188,4.957),'iron',.017,.024)
    strip(j*1.111,.098,1.289,1.113,'softL',True,.03)
    # Sit the pull in the jamb and keep its full bend inside the cargo
    # lane's 4.83 m inboard limit. The door frame carries the only sign.
    grab(j*1.128,.019,1.064,.42,'safety')
   warning((0,.132,.015),11,.158,.166)
  for x in [4.843,5.983,7.351]:
   box((x*i,(F+END)/2,4.796),(.118,END-F-.17,.227),'metal',.019)
   box((x*i,(F+END)/2,4.671),(.139,END-F-.19,.054),'brass',.008)
  for y in [58.84,61.225,62.754,65.484,67.635]:
   box(((W+.09)*i,y,2.517),(.154,.263,4.932),'iron',.021,.052)
   box(((W+.18)*i,y,2.144),(.037,.207,.101),'safety',.012)
  for x in (4.867,5.94):
   box((i*x,(F+END)/2,.008),(.027,END-F-.337,.009),'safety',.002)
  for y in (69.38,71.324):
   baylight((6.03*i,y,4.611),(6.03*i,y+.462,.361),142,c=DAY if y<70 else WW,angle=54)
  for x in (5.04,5.529,6.533,7.02):
   # Recessed rollers and break lines, flush with the threshold.
   box((x*i,70.793,.004),(.157,4.613,.008),'black',.002)
   for j in range(25):
    yp=68.602+.182*j
    cyl((x*i,yp,-.018),.036,.117,'titanium',X,12)
    for t in [-1,1]:box(((x+t*.069)*i,yp,.009),(.013,.106,.009),'rim',.001)
  for k in range(2):
   yp=69.481+k*1.903
   for dx in [-1,1]:
    for dy in [-1,1]:
     x=(6.032+.894*dx)*i
     with frame((x,yp+.732*dy,.009)):
      box((0,-dy*.098,.002),(.046,.241,.008),'paint')
      box((-.124*dx*i,0,.002),(.275,.046,.008),'paint')
   label('LOAD   0'+str(7+k),(6.031*i,yp,.013),.118,'paint',X,Y,1,.12)
  for x in [5.241,6.82]:warning((x*i,END-.326,.017),5,.141,.129)
def build():
 garage()
 work_lights()
 for i in [-1,1]:cargo(i)
