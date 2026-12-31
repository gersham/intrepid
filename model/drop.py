"""Ventral boarding lock at station 2. The socket, landing gate and cheek guides
stay with the hull. A complete sealed cabin and its doors travel on side runners.
The exporter and Cycles both use these pivot positions and motion intervals.
"""
from interior import *
LOCK=SPEC['lift']
S=LOCK['station'];R=LOCK['radius'];H=LOCK['cabinHeight'];TRAVEL=LOCK['travel']
ROOT_NAME='Crew deck / Fore lift'
CARRIER=ROOT_NAME+' / Pressure car'
RUNNER=ROOT_NAME+' / Travelling guides'
COLLAR='Airframe / Boarding socket'
SOLE=COLLAR+' / Hull shoe'
STEP=COLLAR+' / Landing step'
OUTER=COLLAR+' / Upper sleeve'
INNER=COLLAR+' / Lower sleeve'
# The stroke only drives the guard once the cabin roof reaches the socket.
GUARD_PICKUP=LOCK['keelDepth']+LOCK['collarSeat']
PANEL=ROOT_NAME+' / Car call button'
# The car first descends inside the sealed well. At the keel it engages
# the captive sole and both travel together for the rest of the stroke.
KEEL=LOCK['keelDepth']
PICKUP=KEEL+SPEC['groundElevation']+TRAVEL+LOCK['baseClearance']
ROOF=2.269
TURN=29.4
# Coordinates and angles in design space. Pivot is given as (starboard, aft, up).
def motion():
 entries={CARRIER:dict(travel=TRAVEL),RUNNER:dict(travel=TRAVEL/2)}
 for k,name in [(-1,'Port'),(1,'Starboard')]:
  for door,action in [('Entrance','close'),('Exit','open')]:
   entries[ROOT_NAME+' / '+name+' '+door]=dict(travel=TRAVEL,action=action,
        angle=-k*radians(TURN),pivot=[0,S,0],axis='Z')
  entries[ROOT_NAME+' / '+name+' Gate']=dict(action='close',shift=-k*.773)
 entries[SOLE]=dict(travel=TRAVEL,pickup=PICKUP)
 entries[STEP]=dict(action='step',travel=TRAVEL,pickup=PICKUP,forward=.513)
 entries[PANEL]=dict(travel=TRAVEL,button=True)
 entries[INNER]=dict(travel=TRAVEL,pickup=GUARD_PICKUP)
 entries[OUTER]=dict(travel=TRAVEL/2,pickup=GUARD_PICKUP/2)
 return entries
MOTION=motion()
def ease(a,b,t):
 u=max(0,min(1,(t-a)/(b-a)));return u*u*(3-2*u)
TRACKS={'close':(0,.134),'travel':(.152,.812),'step':(.819,.949),'open':(.855,1)}
def transform(e,t,factor=1.):
 loc=V(e.get('pivot',(0,0,0)))
 loc.z-=max(0,factor*e.get('travel',0)*ease(*TRACKS['travel'],t)-e.get('pickup',0))
 amount=ease(*TRACKS[e['action']],t) if 'action' in e else 0
 loc.x+=e.get('shift',0)*amount
 loc.y-=e.get('forward',0)*amount
 return (MIRROR@loc,e.get('angle',0)*amount)
def name_for(key):return 'Boarding • '+key.split(' / ')[-1]
def attach():
 for key,e in MOTION.items():
  if key not in groups:continue
  items=list(groups[key].objects)
  pivot=bpy.data.objects.new(name_for(key),None)
  groups[key].objects.link(pivot)
  origin=MIRROR@V(e.get('pivot',(0,0,0)))
  pivot.location=origin;pivot.empty_display_size=.18;pivot.empty_display_type='ARROWS'
  for obj in items:
   obj.parent=pivot;obj.matrix_parent_inverse=tr(-origin)
def pose(value,frame=None):
 from finish import EMIT
 for key,on in (('carDeck',value==1),('carSurface',value==0),('carTravel',0<value<1),('carReady',value in (0,1))):
  mat=bpy.data.materials.get(key)
  if mat is None:continue
  output=next(node for node in mat.node_tree.nodes if node.type=='EMISSION')
  power=output.inputs[1]
  power.default_value=EMIT[key][1]*(1. if on else .026)
  if frame is not None:power.keyframe_insert('default_value',frame=frame)
 for key,e in MOTION.items():
  pivot=bpy.data.objects.get(name_for(key))
  if pivot is None:continue
  pivot.location,angle=transform(e,value,scene.get('Lift stroke factor',1.))
  i=1 if e.get('axis')=='Y' else 2
  pivot.rotation_euler[i]=angle
  if frame is not None:
   pivot.keyframe_insert('location',frame=frame)
   if 'angle' in e:pivot.keyframe_insert('rotation_euler',index=i,frame=frame)
def arc(inside,outside,a,b,bottom,top,mat,bv=.004,c=.0):
 """Sweep a chamfered plate round the lock. Vary the angle at the corners."""
 n=max(3,math.ceil((b-a)/3.75))
 c=min(c,(top-bottom)*.46,radians(b-a)*inside*.41)
 v=[];f=[];m=n+1
 coords=[(bottom,c),(bottom+c,0),(top-c,0),(top,c)] if c>0 else [(bottom,0),(top,0)]
 for k,(z,margin) in enumerate(coords):
  for rad in (inside,outside):
   for j in range(m):
    t=lerp(radians(a)+margin/rad,radians(b)-margin/rad,j/n)
    v.append((cos(t)*rad,sin(t)*rad,z))
  if k:
   d=(k-1)*2*m
   for j in range(n):
    i=d+j
    f.append((i+1,i,i+2*m,i+1+2*m))
    i+=m;f.append((i,i+1,i+1+2*m,i+2*m))
   f.extend([(d,d+m,d+3*m,d+2*m),(d+2*m-1,d+m-1,d+3*m-1,d+4*m-1)])
 d=2*m*(len(coords)-1)
 for i in range(n):
  f.extend([(i,i+1,i+1+m,i+m),(d+i,d+i+m,d+i+m+1,d+i+1)])
 geom(v,f,mat,bv)
def surround():
 """Pressure room outside the shaft. Use an annulus, never a slab under the lift."""
 part(ROOT_NAME)
 pts=[(-1.969,.12),(1.969,.12),(2.648,4),(-2.648,4)]
 prism(pts,2.503,2.607,'black',.005)
 boundary=sh.Polygon(pts).difference(sh.Point(0,S).buffer(1.786,quad_segs=28))
 for side in [-1,1]:
  p=boundary.intersection(sh.box(min(0,side*3),0,max(0,side*3),4))
  xy=list(p.exterior.coords)[:-1]
  flatdeck(xy,ceiling=None,mat='carbon')
  prism(xy,-.025,.001,'deck',.004)
 for a,b in [(0,1),(1,2),(3,0)]:wall(pts[a],pts[b],dark=True,utility=True)
 # The sealed outer bulkhead physically closes behind the descending car.
 for k,name in [(-1,'Port'),(1,'Starboard')]:
  with frame((0,S,0),mirror=k):
   box((1.677,1.966,1.247),(1.955,.102,2.508),'iron',.012)
   fbox((.779,1.921,1.096),.187,2.2,.155,'black',.016,.055)
   fbox((.792,2.046,1.109),.157,2.211,.133,'metal',.014,.03)
   strip(.761,2.114,1.114,1.379,'softL',True,.017)
   # Sockets above and below the independent pressure gate.
   box((.379,1.845,2.353),(.76,.356,.286),'iron',.014,.032)
   box((.361,1.878,-.034),(.726,.239,.065),'metal',.006)
   arc(1.534,1.846,62,90,-.051,.005,'steel')
   for j in range(3):arc(1.553+.062*j,1.569+.062*j,64,90,.004,.011,'grip',.002)
   arc(1.806,1.86,-68,60,.014,2.49,'carbon',.012)
   arc(1.747,1.823,54,68,.0,2.41,'steel',.007)
   part(ROOT_NAME+' / '+name+' Gate')
   fbox((1.16,1.766,1.107),.772,2.196,.069,'blueblk',.012,.022)
   fbox((1.159,1.807,1.153),.669,1.968,.038,'steel',.008,.089)
   fbox((.822,1.816,1.079),.036,2.109,.021,'safety',.003,.01)
   part(ROOT_NAME)
 label('LIFT  /  AIRLOCK',(0,4.074,2.327),.092,'sign',X,Z,1,.109,1.412)
 label('SCIENCE PASSAGE',(0,3.661,2.342),.084,'sign',-X,Z,1,.111,1.378)
 box((0,4.009,2.345),(1.622,.115,.254),'black',.009,.034)
 box((0,4.07,2.235),(.776,.016,.018),'amberL',.002)
def cheeks():
 """Insulated pressure leaves and two sliding shutters in each side pocket."""
 for k in [-1,1]:
  with frame(mirror=k):
   arc(1.294,1.312,-62.0,62.0,.032,2.336,'black')
   arc(1.418,1.443,-62.0,62.0,.025,2.368,'rubber')
   arc(1.285,1.307,-57.6,57.6,.161,2.143,'deck',.006,.113)
   arc(1.448,1.487,-61,61,.122,2.267,'blueblk',.009,.074)
   for sign in [-1,1]:
    with frame(m=basis(X,Y*sign,Z)):
     arc(1.436,1.501,12,59.9,.214,2.181,'silt',.011,.121)
     arc(1.493,1.509,14.2,58.3,.241,1.926,'navy',.006,.121)
     arc(1.497,1.511,15.0,57.1,1.954,2.127,'safety',.005,.053)
     arc(1.502,1.514,53.8,57.1,.397,1.862,'steel',.004,.026)
     for a in (16.7,51.7,56.75):
      with frame(turn=a):
       for z in (.424,1.765,2.036):fastener((1.510,0,z),X,.019)
     # Interior thermal blanket, kick plate and a pair of recessed handle wells.
     arc(1.259,1.293,11,52,.265,2.11,'wall2',.009,.113)
     arc(1.247,1.284,13.2,49.8,.297,.73,'steel',.007,.09)
     arc(1.251,1.268,12.4,50.5,.771,.799,'black',.002)
     arc(1.231,1.274,44,54,.251,1.932,'iron',.007,.062)
     arc(1.221,1.253,45,52.2,.577,1.632,'void',.008,.05)
     arc(1.233,1.282,55.7,59.7,.073,2.236,'metal',.009,.028)
     for r1,r2,z1,z2,mat in [(1.254,1.295,.075,.213,'iron'),(1.23,1.286,2.096,2.229,'iron'),(1.24,1.311,.175,.219,'metal')]:
      arc(r1,r2,.0,61.68,z1,z2,mat,.006)
     with frame(turn=48.7):
      for z in [.636,1.565]:
       cyl((1.185,0,z),.048,.125,'steel',X,14,.006)
       cyl((1.129,0,z),.033,.062,'black',X,18,.005)
      cyl((1.125,0,1.105),.024,.942,'safety',Z,24,.005)
      for z in (.689,1.513):cyl((1.125,0,z),.027,.027,'rubber',Z,16,.003)
     arc(1.238,1.262,54.7,55.6,.518,1.808,'softL',.003)
     arc(1.243,1.26,14.3,42.3,1.835,1.99,'black',.005,.045)
     arc(1.229,1.25,15.1,41.5,1.867,1.888,'metal',.003)
     for j in range(15):arc(1.231,1.252,16+j*1.66,16.53+j*1.66,1.903,1.958,'metal',.002)
   arc(1.213,1.258,-12,12,.334,1.974,'black',.008,.08)
  # Controls are mounted tangentially, with their own light hoods.
  with frame((k*1.217,0,0),turn=90*k):
   fbox((0,0,1.135),.419,1.555,.073,'iron',.012,.051)
   if k==1:
    monitor((0,.068,1.398),.348,2,h=.212,small=True)
    label('PRESSURE    /    BAR',(0,.045,1.14),.036,'paint',X,Z,1)
    for j in (-1,1):
     cyl((j*.089,.048,1.029),.054,.048,'void',Y,24,.005)
     cyl((j*.089,.077,1.029),.041,.017,'safety' if j<0 else 'rim',Y,20,.005)
     cyl((j*.089,.087,1.029),.011,.008,'amberL' if j<0 else 'tealL',Y,14)
    wallGrille(0,.049,.585,.318,.214,7)
   else:
    label('01',(0,.043,1.494),.204,'paint',X,Z,1)
    label('FORWARD LOCK',(0,.043,1.28),.037,'paint',X,Z,1)
    rocker((0,.048,.903),'amberL')
    for z in (.486,1.787):strip(0,.049,z,.238,'softL',False,.016)
   for x in (-.166,.166):
    for z in (.435,1.838):screw(x,.045,z)

def doors():
 # Two slim curved leaves per hatch. Conceal them in the double walls of the
 # pressure car. Open clearance is limited by the metal jambs, not by the doors.
 for k,name in [(-1,'Port'),(1,'Starboard')]:
  for direction,leaf in [(-1,'Exit'),(1,'Entrance')]:
   part(ROOT_NAME+' / '+name+' '+leaf)
   with frame(m=basis(k*X,direction*Y,Z)):
    with frame(turn=-TURN if direction==1 else 0):
     arc(1.348,1.388,61.58,89.956,.052,2.254,'iron',.006)
     for a,b,z0,z1,c,mat in [(62.18,89.16,.131,2.189,.071,'metal'),(63,88.5,.269,2.096,.103,'deck'),
              (64,87.7,.36,.823,.054,'steel'),(64,87.7,.866,1.847,.08,'wall2'),(64,87.7,1.889,2.024,.035,'blueblk')]:
      i={'iron':0,'metal':1,'deck':2}.get(mat,3)
      arc(1.35-.0058*i,1.351,a,b,z0,z1,mat,.002,c)
      arc(1.387,1.389+.0055*i,a,b,z0,z1,'navy' if mat=='wall2' else mat,.002,c)
     arc(1.335,1.407,88.97,89.983,.056,2.219,'rubber',.004)
     for a,b in [(65,65.66),(85.6,86.3)]:
      arc(1.329,1.341,a,b,1.031,1.71,'iron',.002)
      arc(1.397,1.41,a,b,.519,1.647,'steel',.002)
     arc(1.329,1.34,76.8,85,1.932,1.962,'amberL',.002)
     arc(1.396,1.412,62.2,86.9,1.913,2.012,'safety',.003,.034)
     for z in [.437,.736,.919,1.789]:
      for a in [65.4,86.29]:
       with frame(turn=a):fastener((1.333,0,z),-X,.012)
     for j in range(7):
      arc(1.327,1.339,67+j*2.77,68.2+j*2.77,.445,.678,'carbon',.002,.011)
   with frame(turn=(180-k*TURN) if direction==1 else 0):
    # The stencil is split across leaves so no ink hangs in the doorway.
    for j,letter in enumerate('EXTERIOR' if direction<0 else 'PASSAGE '):
     q=(j-3.5)*4.06
     if q*k*direction<0 and letter!=' ':
      with frame(turn=q):label(letter,(0,-1.326,1.455),.103,'ink',X,Z,1)
def capsule():
 if any(k[0]==CARRIER for k in data):return
 part(CARRIER)
 with frame((0,S,0)):
  cyl((0,0,-.014),R,.083,'metal',Z,96,.011)
  cyl((0,0,.022),1.277,.031,'rubber',Z,96,.004)
  ring((0,0,.021),1.503,1.26,.034,'titanium',Z,96,.006)
  ring((0,0,.039),1.236,1.199,.006,'safety',Z,96,.0018)
  ring((0,0,.038),1.45,1.401,.009,'black',Z,96,.002)
  for j in [-1,0,1]:
   outline=sh.Point(0,0).buffer(1.17,quad_segs=24)
   p=outline.intersection(sh.box(j*.78-.385,-1.18,j*.78+.385,1.18))
   prism(list(p.exterior.coords)[:-1],.028,.041,'grip',.003)
  for k in [-1,1]:
   for j in range(3):
    box((k*.317,(j-1)*.844,.041),(.046,.233,.008),'carbon',.002,.021)
    for i in [-1,1]:fastener((k*.317,(j-1)*.844+i*.081,.044),Z,.013)
   for j in range(7):
    with frame(turn=16*(j-3)):
     box((k*.987,0,.041),(.092,.024,.004),'metal',.001)
     fastener((k*1.31,0,.04),Z,.018)
  for a in (0,180):
   with frame(turn=a):
    arc(1.26,1.324,66,114,.038,.043,'black',.001)
    for k in range(14):arc(1.268,1.317,67+k*3.29,68.72+k*3.29,.041,.045,'safety',.001)
    for k in [-1,1]:bar((0,.91,.043),(.131*k,.853,.043),.023,.003,'paint')
  label('01',(0,.054,.042),.328,'paint',X,-Y,1)
  label('INTREPID',(0,-.187,.042),.055,'paint',X,-Y,1,.19)
  # A ribbed cap with independent overhead service fixtures and a recessed fan.
  cyl((0,0,2.371),R,.196,'iron',Z,96,.016)
  cyl((0,0,2.294),1.299,.118,'metal',Z,80,.012)
  for r,z,h,t,m in [(1.475,2.434,.058,.207,'metal'),(1.413,2.273,.022,.055,'black'),
                     (1.205,2.249,.072,.063,'iron'),(.644,2.22,.064,.069,'black')]:
   ring((0,0,z),r,r-t,h,m,Z,80,.008)
  cyl((0,0,2.212),.538,.031,'void',Z,48,.007)
  for j in range(-8,9):box((j*.059,0,2.193),(.018,2*sqrt(.262-(j*.059)**2),.04),'steel',.003)
  for j in range(12):
   with frame(turn=30*j):
    arc(.658,1.147,-14.39,14.39,2.211,2.249,'deck',.008,.046)
    fastener((1.071,0,2.205),-Z,.014)
    if j in (2,4,8,10):
     arc(.932,1.019,-11.2,11.2,2.193,2.223,'black',.006,.028)
     arc(.943,1.008,-10.2,10.2,2.19,2.198,'warmL',.003,.019)
     light('Reading wash',(.971,0,2.158),(.454,0,.061),9.6,WW,.139,.315)
    if j in (0,6):
     arc(.847,1.021,-10.9,10.9,2.172,2.238,'black',.007,.036)
     cyl((.937,0,2.166),.052,.018,'whiteL',Z,24,.005)
     light('Pressure lock pin',(.937,0,2.137),(.334,0,.011),33,DAY,.046,kind='SPOT',spot=46)
  with frame((0,0,-PICKUP)):sole()
  call_button()
  part(CARRIER)
  cheeks()
  for k in (-1,1):
   with frame(mirror=k):
    # Captive inner runner and bearings. Lower foot keys into the baseplate.
    box((1.584,0,1.204),(.163,.286,2.402),'black',.017,.031)
    for j in [-1,1]:
     box((1.631,j*.148,1.23),(.072,.035,2.424),'titanium',.006)
     box((1.678,j*.11,1.24),(.026,.022,2.103),'rim',.004)
    box((1.549,0,.125),(.285,.302,.246),'iron',.022,.057)
    for z in (.263,2.158):
     box((1.60,0,z),(.153,.242,.261),'metal',.014,.048)
     cyl((1.676,0,z),.066,.028,'steel',X,20,.008)
     cyl((1.687,0,z),.029,.017,'titanium',X,8,.004)
  doors()
  part(RUNNER)
  for k in [-1,1]:
   for j in [-1,1]:
    box((k*1.593,j*.238,.865),(.149,.121,3.104),'iron',.016,.019)
    # Nest both keepers and their bolt heads within the 1.708 m
    # sealing lobes when the shoe is seated.
    box((k*1.638,j*.248,.876),(.057,.061,2.984),'titanium',.009)
    for z in (-.539,.137,1.487,2.258):
     box((k*1.591,j*.232,z),(.146,.125,.221),'steel',.014,.033)
     fastener((k*1.664,j*.232,z),k*X,.027)
def build():
 surround()
 capsule()

def call_button():
 """One recessed control facing the rider, beside the forward handhold."""
 part(PANEL)
 with frame(turn=-31):
  # X runs along the panel, positive Y faces the passenger.
  with frame((1.206,0,1.318),turn=90):
   fbox((0,0,0),.353,.659,.057,'iron',.012,.047)
   fbox((0,.026,0),.315,.62,.024,'metal',.006,.034)
   fbox((0,.04,.127),.288,.274,.022,'void',.006,.027)
   for x in (-.136,.136):
    for z in (-.273,.278):fastener((x,.042,z),Y,.012)
   label('LIFT   /   01',(0,.055,.218),.027,'sign',X,Z,1,.116)
   for s,key,title in ((1,'carDeck','DECK 01'),(-1,'carSurface','SURFACE')):
    z=.119+s*.043
    label(title,(.018,.055,z),.029,key,X,Z,1,.124,.186)
    for side in (-1,1):
     bar((-.105,.056,z+s*.011),(-.105+side*.016,.056,z-s*.009),.006,.004,key,.001,Y)
   cyl((0,.052,-.129),.132,.052,'black',Y,40,.009)
   ring((0,.081,-.129),.117,.101,.021,'titanium',Y,40,.003)
   ring((0,.088,-.129),.096,.083,.014,'carReady',Y,40,.002)
   cyl((0,.085,-.129),.078,.036,'navy',Y,40,.005)
   label('PUSH',(0,.105,-.13),.026,'sign',X,Z,1,.069,.109)
   for j in (-1,0,1):box((j*.067,.055,.012),(.06,.004,.009),'carTravel',.001)
   for s in (-1,1):bar((s*.122,.044,-.245),(s*.122,.044,-.222),.006,.008,'safety')

def sole():
 """The same armoured shoe closes the keel and carries the sliding tread.
 Local Z = -.140 is the external datum, including the visible protection rings."""
 part(SOLE)
 cyl((0,0,-.072),1.502,.026,'steel',Z,112,.004)
 # The outer lobes seal the narrow breaks reserved for the side bearings.
 for start in (0,180):
  arc(1.506,1.708,start-15.45,start+15.45,-.138,-.089,'tile',.004,.012)
  arc(1.551,1.69,start-12,start+12,-.139,-.085,'iron',.005,.012)
  with frame(turn=start):
   for i in (-1,1):box((1.624,i*.184,-.136),(.106,.053,.008),'ochre',.003,.009)
 # Recessed pocket. Bottom armour runs underneath the step to the side tracks.
 cyl((0,0,-.129),1.520,.014,'basalt',Z,112,.005)
 profile=sh.Point(0,0).buffer(1.506,quad_segs=28).difference(sh.box(-.614,-1.61,.614,-.48))
 prism(list(profile.exterior.coords)[:-1],-.124,-.084,'iron',.004)
 for a in range(0,360,45):
  arc(1.348,1.509,a+.38,a+44.62,-.139,-.124,'iron',.003,.007)
  with frame(turn=a+22.5):
   for i in (-1,1):
    with frame(turn=i*16):
     cyl((1.423,0,-.135),.028,.009,'steel',Z,12)
     cyl((1.423,0,-.139),.015,.002,'black',Z,6)
   if a in (0,135,180,315):box((1.428,0,-.137),(.072,.27,.006),'mustard',.002,.015)
 # Hard seams and markings are recessed into the armour face.
 ring((0,0,-.134),1.328,1.295,.012,'tungsten',Z,112,.002)
 for j in (-1,1):
  for x in (.68,1.07):
   box((j*x,0,-.136),(.02,2*sqrt(1.29**2-x*x),.008),'black',.002)
  for i in (-1,1):
   box((j*.864,i*.482,-.137),(.225,.044,.006),'metal',.001,.01)
 label('01',(0,-.114,-.14),.431,'stencil',-X,-Y,1)
 label('BOARDING',(0,.263,-.14),.086,'mustard',-X,-Y,1,.21)
 part(STEP)
 with frame((0,-.962,0)):
  lip=[(-.578,.417),(.578,.417),(.578,-.29),(.49,-.361),(.36,-.395),(-.36,-.395),(-.49,-.361),(-.578,-.29)]
  prism(lip,-.12,-.104,'metal',.004)
  for k in [-1,1]:
   box((k*.42,.103,-.099),(.09,.617,.01),'iron',.003)
   box((k*.525,-.131,-.099),(.071,.312,.013),'safety',.003,.017)
  prism([(-.483,.043),(.483,.043),(.483,-.312),(.359,-.36),(-.359,-.36),(-.483,-.312)],-.108,-.098,'grip',.003)
  for i in range(7):box((0,-.318+i*.051,-.096),(.89,.018,.006),'titanium',.002,.004)
  box((0,-.383,-.109),(.742,.031,.019),'safety',.004,.014)
 part(CARRIER)

def keel():
 """A continuous flared return from the lower nose to the boarding collar.
 Split the surface into replaceable sectors. Every sector stops at the aperture.
 The forward edge mates to the chisel’s lower bevel above the lift shoe."""
 from radome import keel_at
 from hull import section
 part(COLLAR)
 rim=1.775
 fr=section(0,-1)[3];mid=section(2.3,-1)[3];aft=section(6.1,-1)
 edge=[]
 for j in range(17):
  x=fr.x*j/16
  edge.append(V((x,0,keel_at(x))))
 for a,b,n in [(fr,mid,13),(mid,aft[3],20),*[(aft[i],aft[i-1],5) for i in range(3,0,-1)]]:
  for j in range(1,n+1):edge.append(a.lerp(b,j/n))
 def at(p,r,s):
  radial=V((p.x,p.y-S,0)).normalized()
  bottom=V((0,S,-1.374-.075*abs(radial.y)))+radial*rim
  return bottom.lerp(p,r)-Z*(.067*sin(pi*r)+s)
 for side in [-1,1]:
  with frame(mirror=side):
   for first,last,mat in [(0,16,'navy'),(16,22,'silt'),(22,36,'navy'),(36,46,'iron'),(46,54,'silt'),(54,len(edge)-1,'navy')]:
    for off,start,end,skin in [(0,0,1,'black'),(.038,.034,.978,mat)]:
     vs=[];fs=[];n=7
     for i in range(first,last+1):
      p=edge[i]
      if off and i in (first,last):p=p.lerp(edge[i+(1 if i==first else -1)],.036)
      for j in range(n+1):
       vs.append(at(p,lerp(start,end,j/n),off))
       if i>first and j:
        d=len(vs)-1
        fs.append((d-1,d,d-n-1,d-n-2))
     geom(vs,fs,skin,smooth=True)
   # Half-lap behind the pressure-skin joint. The first belly plates
   # have rolled edges. The socket closes onto their recessed backing,
   # continuously across the three chines and the centre seam.
   for a,b in zip(aft[:3],aft[1:4]):
    c=a-X*.012;d=b+X*.012
    plate([p+Y*t+Z*.041 for p,t in ((c,-.081),(d,-.081),(d,.081),(c,.081))],
          'carbon',.021,0,-Z)
   # Sacrificial rub strip follows the aft edge of the flared fairing.
   for j in range(16,45):
    r=.79
    bar(at(edge[j],r,.044),at(edge[j+1],r,.044),.071,.058,'tungsten',.007)
   for j in [19,21,25,32,36,40,44]:
    fastener(at(edge[j],.565,.048),-Z,.021)
def sleeves():
 """Two nested cans in the keel annulus. Both wrap through 360 degrees.
 The inner wiper follows the roof, the upper can moves at half speed.
 All details lie inside their own sliding envelopes, including when stowed."""
 bottom=-KEEL
 for key,inside,r,skin,offset in [(OUTER,1.737,1.748,'iron',0),(INNER,1.712,1.723,'tungsten',15)]:
  part(key)
  length=LOCK['sleeveLength']
  ring((0,0,bottom+length/2),r,inside,length,'black',Z,128,.002)
  # Wiper seal, stainless lip and restrained stripes on inset armour webs.
  for z,h,mat in [(.017,.034,'steel'),(.044,.019,'rubber'),(.059,.009,'rim'),(.356,.022,'black')]:
   ring((0,0,bottom+z),r+.005,r-.003,h,mat,Z,128,.0015)
  for j in range(12):
   a=j*30+offset
   arc(r-.003,r+.003,a-14.84,a+14.84,bottom+.067,bottom+.339,skin,.0018,.019)
   arc(r+.001,r+.004,a+13.45,a+14.2,bottom+.102,bottom+.309,'metal',.001,.005)
   if j%3==0:
    arc(r+.001,r+.005,a-9.2,a+9.2,bottom+.084,bottom+.103,'ochre',.001,.006)
    for i in (-1,1):
     arc(r+.001,r+.005,a+i*11-.47,a+i*11+.47,bottom+.15,bottom+.281,'rim',.001,.008)
   if key==INNER and j%3==2:
    for i in range(-2,3):
     arc(r+.001,r+.005,a+2.15*i-.59,a+2.15*i+.59,bottom+.123,bottom+.174,'mustard',.001,.007)
 # The lower can terminates in a machined flange. Shallow notches leave a
 # path for the captive guide shoes. The pressure car overlaps it by 127 mm.
 for a in (0,180):
  # A shallow return sits a little above the bearing lobes. It leaves a
  # radial running clearance for the car while hiding the guide slot.
  arc(1.701,1.716,a-16.15,a+16.15,bottom+.069,bottom+.086,'black',.001)
  arc(1.54,1.717,a+16,a+164,bottom+.002,bottom+.063,'iron',.004)
  arc(1.542,1.566,a+16.5,a+163.5,bottom,bottom+.073,'tungsten',.003)
  for i in range(8):
   with frame(turn=a+25+i*18):
    cyl((1.644,0,bottom+.004),.027,.007,'black',Z,12)
    cyl((1.644,0,bottom+.001),.014,.002,'rim',Z,6)

SHOULDER=(1.464,-1.538,-1.315)
def lamp_frame():
 return frame(SHOULDER,pitch=-22)
def apron_emitters():
 """Only the lit faces belong to the landed environment in the viewer.
 The optical covers stay on the airframe, including in flight."""
 part('Airframe / Boarding floodlights')
 for k in (-1,1):
  with frame((0,S,0),mirror=k),lamp_frame():
   for i in (-1,1):
    cyl((i*.082,0,-.165),.046,.003,'whiteL',Z,24,.0007)

def underside(flight):
 keel()
 with frame((0,S,0)):
  # Centre bore is open down to the ground. Only the bottom of the car seals it.
  ring((0,0,-.707),1.808,1.771,1.419,'black',Z,112,.012)
  sleeves()
  part(COLLAR)
  for z,r,t,h,m in [(-.34,1.813,.047,.093,'steel'),(-1.338,1.805,.04,.21,'iron'),(-KEEL+.028,1.829,.065,.056,'tungsten')]:
   ring((0,0,z),r,r-t,h,m,Z,96,.008)
  for k in [-1,1]:
   with frame(mirror=k):
    # The bearings pass within the two narrow breaks in the seat.
    for side in [-1,1]:
     with frame(m=basis(X,Y*side,Z)):
      arc(1.531,1.79,16,90,-.154,.007,'steel',.008)
      arc(1.54,1.634,16,90,-.174,-.145,'black',.004)
      for j in range(4):
       a=18+17.7*j
       arc(1.762,1.784,a,a+16.9,-1.386,-.201,'iron' if j%2 else 'navy',.006,.047)
       arc(1.76,1.77,a+.6,a+16.1,-1.33,-1.14,'black',.003,.016)
       with frame(turn=a+8):
        fastener((1.68,0,-.159),-Z,.027)
        box((1.77,0,-.922),(.019,.205,.064),'tungsten',.006,.012)
    for j in (-1,1):
     box((1.563,j*.377,.53),(.151,.124,3.748),'steel',.018,.039)
     box((1.613,j*.367,.427),(.049,.088,3.459),'titanium',.007)
    # Lamps sit flush in the leading shoulders and illuminate the approach.
    with lamp_frame():
     box((0,0,0),(.467,.421,.227),'navy',.023,.071)
     box((0,0,-.099),(.347,.254,.073),'tungsten',.014,.053)
     for i in (-1,1):
      cyl((i*.082,0,-.138),.068,.041,'black',Z,24,.005)
      cyl((i*.082,0,-.161),.047,.006,'sensor' if flight else 'whiteL',Z,24,.002)
    if not flight:
     light('Forecourt',(1.468,-1.650,-1.588),(.742,-2.915,-5.05),508,(.815,.909,1),.113,kind='SPOT',spot=64)
     light('Rim bounce',(1.734,-1.667,-1.494),(.907,-.944,-3.56),34,(.57,.753,1),.59,.168)
 capsule()
