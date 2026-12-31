"""Flush ventral fuelling points. The paired leaves plug inward, then
travel fore and aft into shallow sleeves behind the adjacent skin."""
from kit import *
import kit

CONFIG=SHIP['fuelPorts']
MOTION={}
WELL=(1.65,3.72,.148)
FIXED='Airframe / Ventral fuel ports'
MOVING='Airframe / Fuel covers'

def displacement(axis,amount):
 # The cutter lies entirely aft of the stretch datum, on the central body.
 d=kit.MAT.to_3x3()@(axis*amount)
 return [d.x,d.z,d.y]

def edge_seal(sign,half_span):
 # Two offset lips make a labyrinth joint behind the 10 mm parting line.
 # Each travels with its own leaf, with a 1.2 mm gap between the lips.
 depth=-.0046 if sign<0 else -.0102
 box((.0007,0,depth),(.0094,2*half_span-.002,.0044),'black',.0003)

def carrier(side):
 # Local X reads left to right from the keel. Z points out into the
 # airstream. The mould line is at zero, including above both pockets.
 name='Port' if side<0 else 'Starboard'
 part(FIXED+' / '+name)
 x=CONFIG['length']/2;y=CONFIG['width']/2
 for sign in (-1,1):
  with frame(mirror=sign):
   # Fore and aft skins carry the side guides. Their chamfered mouths
   # and the parting edges of the leaves have the same rake.
   prism([(x,-y+.144),(x-.144,-y),(1.786,-y),(1.831,-.615),
          (1.831,.615),(1.786,y),(x-.144,y),(x,y-.144)],-.017,0,'shell',.003)
   # Recessed return just inside the mouth, behind the outside skin.
   prism([(x+.004,-.552),(x+.004,.552),(x+.055,.602),(x+.086,.602),
          (x+.086,-.602),(x+.055,-.602)],-.022,-.016,'iron',.001)
   # Visible only when open. A dark well surrounds the recessed casting.
   box((1.307,0,-.142),(.995,1.416,.035),'blueblk',.006,.061)
   for j in (-1,1):
    with frame((0,j*.752,0)):
     prism([(.003,-.055*j),(1.786,-.055*j),(1.68,.051*j),(.003,.051*j)],
           -.16,0,'shell',.003)
     box((.872,-.062*j,-.092),(1.738,.019,.055),'iron',.003)
     box((1.325,-.037*j,.001),(.709,.01,.004),'steel',.001)
     for xx in (.176,1.614):
      cyl((xx,0,-.001),.02,.004,'iron',Z,16)
      cyl((xx,0,.001),.012,.002,'titanium',Z,6)
   # Keep the shut line dark and the moving track clear of all clamps.
   box((1.747,0,-.085),(.043,1.312,.109),'iron',.006,.041)
   for j in (-1,1):box((1.656,j*.61,.0005),(.092,.037,.003),'metal',.001)
 for sign in (-1,1):
  key=MOVING+' / '+name+' fuel '+('aft' if side*sign>0 else 'fore')
  MOTION[key]=dict(gate='fuel'+name[0],drop=displacement(-Z,CONFIG['setback']),
                   slide=displacement(X,CONFIG['slide']*sign))
  part(key)
  with frame(mirror=sign):
   a=x-.012;b=y-.012
   outline=[(.005,-b),(a-.14,-b),(a,-b+.14),(a,b-.14),(a-.14,b),(.005,b)]
   prism(outline,-.013,0,'shell',.003)
   edge_seal(sign,b)
   # Aft-leaning registration flash and witness bands are paint only.
   for j in (-1,1):
    prism([(.026,j*.481),(.138,j*.481),(.20,j*.557),(.085,j*.557)],.0004,.0018,'mustard')
    box((.443,.598*j,.0008),(.394,.009,.002),'tile')
    box((.776,.304*j,.0008),(.03,.118,.002),'iron',.0005,.012)
    for dx in (.312,.576):
     cyl((dx,j*.598,.001),.014,.0019,'metal',Z,8)
   box((.41,0,.0007),(.658,.368,.002),'navy',.0005,.06)
   box((.409,-.073,.002),(.462,.008,.0019),'mustard')
  # Separate stencils never cross a moving seam.
  label('FUEL' if sign<0 else ('P 01' if side<0 else 'S 02'),(sign*.408,-.002,.0042),
        .109,'stencil',X,-Y,1,.155,.531)
  label('GROUND' if sign<0 else 'SERVICE',(sign*.408,.111,.0042),
        .034,'mustard',X,-Y,1,.21,.479)
 part(FIXED+' / '+name)

REACT=SHIP['reactantPorts']
ROD_WELL=(1.014,1.968,.127)
DIAMOND_DENSITY=3520. # kg/m³ at nominal specific gravity 3.52 (gia.edu/diamond)
ROD_PORT='Airframe / Ventral canister ports'

def diamond():
 # A 12-sided crystal slides inside a sprung sleeve. Its exposed end is a
 # truncated pyramid. Include that volume when cutting the stock to mass.
 radius,tip,bevel=.046,.028,.014
 volume=SHIP['systems']['power']['rodKgEach']/DIAMOND_DENSITY
 crown=bevel*(radius**2+radius*tip+tip**2)
 length=(volume-crown)/(3*radius**2)
 shoulder=-.071
 back=shoulder-length
 assert -.316 < back < -.17
 # Backstop, split collet and registration ring inside the 146 mm bore.
 cyl((0,0,back-.002),.074,.004,'titanium',Z,36,.001)
 ring((0,0,(back-.066)/2),.071,.048,-.066-back,'steel',Z,48,.001)
 ring((0,0,-.067),.079,.063,.011,'brass',Z,48,.001)
 ring((0,0,-.062),.062,.049,.006,'iron',Z,36,.001)
 for k in range(6):
  with frame(turn=15+60*k):
   box((.0475,0,-.084),(.0062,.016,.036),'rubber',.0005)
   box((.071,0,-.061),(.009,.004,.002),'stencil')
 # Keep the polished nose faceted in both the native and real-time mesh.
 section=lambda r,z:[(r*x,r*y,z) for x,y in polar(12)]
 barrel=section(radius,shoulder)
 table=section(tip,shoulder+bevel)
 stock=section(radius,back)
 loft(stock,barrel,'ice',cap=False)
 geom(stock,[tuple(reversed(range(12)))],'ice')
 loft(barrel,table,'glass',cap=False)
 geom(table,[tuple(range(12))],'ice')

def canister(side):
 # A separate small, indexed cartridge coupling under each plant. The
 # two skins retract into short fore/aft pockets in the same armour plate.
 name='Port' if side<0 else 'Starboard'
 tag='P 01' if side<0 else 'S 02'
 part(ROD_PORT+' / '+name)
 x=REACT['length']/2;y=REACT['width']/2
 for sign in (-1,1):
  with frame(mirror=sign):
   prism([(x,-y+.071),(x-.071,-y),(.896,-y),(.959,-.359),(.959,.359),
          (.896,y),(x-.071,y),(x,y-.071)],-.015,0,'iron',.0024)
   box((.942,0,-.061),(.035,.722,.111),'blueblk',.003,.01)
   box((.69,0,-.106),(.489,.851,.046),'iron',.004,.043)
   for t in (-1,1):
    box((.45,t*.46,-.052),(.897,.058,.103),'shell',.003,.016)
    box((.473,t*.457,.0003),(.779,.014,.0018),'steel')
    for u in (.093,.794):cyl((u,t*.46,.0006),.015,.002,'titanium',Z,8)
   for t in (-1,1):
    box((.733,t*.303,.0006),(.271,.008,.002),'tile')
    box((.89,t*.303,.0008),(.021,.064,.002),'mustard',.0004,.004)
   box((.637,0,.0004),(.245,.483,.0013),'navy',.0002,.022)
  label('ROD' if sign<0 else tag,(sign*.632,.039,.0027),.068,'stencil',X,-Y,1,.08,.202)
  label('DIAMOND' if sign<0 else 'PLANT',(sign*.632,-.058,.0027),.028,'mustard',X,-Y,1,.092,.211)
 # A short transfer socket goes up through the belly to the plant cradle.
 ring((0,0,-.219),.194,.145,.2,'iron',Z,32,.005)
 ring((0,0,-.268),.22,.147,.052,'steel',Z,32,.005)
 # Tapered socket, a captive plug face and two indexed locking dogs.
 ring((0,0,-.107),.404,.073,.043,'steel',Z,48,.004)
 for r,inner,h,th,mat in [(.385,.367,-.083,.014,'titanium'),(.359,.334,-.084,.014,'navy'),
                          (.326,.279,-.073,.035,'iron'),(.293,.271,-.062,.009,'steel'),
                          (.268,.244,-.074,.018,'brass'),(.239,.221,-.076,.013,'black')]:
  ring((0,0,h),r,inner,th,mat,Z,56,.002)
 for k in range(12):
  with frame(turn=30*k):
   fastener((0,.347,-.076),Z,.011)
   if k%3==0:
    box((0,.295,-.059),(.094,.062,.016),'tungsten',.003,.009)
    box((0,.295,-.05),(.052,.011,.002),'amberL')
   elif k%3==1:box((0,.297,-.055),(.061,.013,.002),'mustard')
 ring((0,0,-.087),.22,.073,.019,'black',Z,48,.003)
 ring((0,0,-.076),.19,.075,.009,'navy',Z,36,.0015)
 ring((0,0,-.069),.172,.165,.007,'mustard',Z,48)
 for sign in (-1,1):
  box((0,sign*.116,-.066),(.115,.037,.012),'iron',.003,.008)
  box((0,sign*.116,-.059),(.081,.017,.003),'brass',.001,.005)
 label(tag,(-.119,0,-.070),.021,'stencil',X,-Y,1,.06,.068)
 label('ROD',(.119,.013,-.070),.019,'stencil',X,-Y,1,.07,.064)
 label(f"{SHIP['systems']['power']['rodKgEach']:.1f} KG",(.119,-.014,-.070),.012,'mustard',X,-Y,1,.06,.064)
 part(ROD_PORT+' / '+name+' / Diamond cartridge')
 diamond()
 for sign in (-1,1):
  key=MOVING+' / '+name+' canister '+('aft' if sign*side>0 else 'fore')
  MOTION[key]=dict(gate='react'+name[0],drop=displacement(-Z,REACT['setback']),
                   slide=displacement(X,REACT['slide']*sign))
  part(key)
  with frame(mirror=sign):
   a=x-.009;b=y-.009
   prism([(.005,-b),(a-.066,-b),(a,-b+.066),(a,b-.066),(a-.066,b),(.005,b)],-.013,0,'shell',.002)
   edge_seal(sign,b)
   for j in (-1,1):
    box((.215,.361*j,.0005),(.318,.011,.002),'mustard')
    for m in range(3):
     c=.235+.047*m
     prism([(c,.253*j),(c+.027,.253*j),(c+.051,.312*j),(c+.024,.312*j)],0,.002,'mustard')
   box((.214,0,.001),(.349,.345,.002),'navy',.0003,.039)
  label('ROD' if sign<0 else tag,(sign*.215,.032,.0034),.082,'stencil',X,-Y,1,.093,.286)
  label('DIAMOND' if sign<0 else 'LOCKED',(sign*.215,-.064,.0034),.026,'mustard',X,-Y,1,.15,.273)
 part(ROD_PORT+' / '+name)

def travel(track,progress):
 def smooth(t):
  t=min(1,max(0,t))
  return t*t*(3-2*t)
 release=CONFIG['release']
 a=smooth(progress/release);b=smooth((progress-release)/(1-release))
 return V(track['drop'])*a+V(track['slide'])*b

def attach():
 for key,m in MOTION.items():
  if key not in groups:continue
  collection=groups[key];items=list(collection.objects)
  obj=bpy.data.objects.new(key.split(' / ')[-1],None)
  obj.empty_display_type='PLAIN_AXES';obj.empty_display_size=.05
  obj['fuelCover']=m['gate'];obj['slide']=m['slide'];obj['drop']=m['drop']
  collection.objects.link(obj)
  for item in items:item.parent=obj

def pose(progress,frame=None):
 for key,m in MOTION.items():
  obj=bpy.data.objects.get(key.split(' / ')[-1])
  if obj is None:continue
  x,z,y=travel(m,progress)
  obj.location=V((x,-y,z))
  if frame is not None:obj.keyframe_insert('location',frame=frame)

