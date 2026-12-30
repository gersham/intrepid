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

