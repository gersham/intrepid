"""Cargo ramp kinematics. The fixed upper structure carries both head pins.
The shoe follows the lower leaf. Each inner sleeve takes half of the stroke.
"""
from kit import SHIP as SPEC,math,cos,sin,atan2,bpy,groups,V,tr,MIRROR
RAMP='Airframe / Swing ramp'
STAGES={f'Airframe / Ramp actuator / {name}':k*.5 for k,name in enumerate(('Barrel','Sleeve','Rod'))}
STATION=SPEC['stations'][-1]
DECK=SPEC['bayElevation']
WIDTH,LENGTH=SPEC['ramp']
EDGE=WIDTH/2
# Pins and both ram knuckles lie outside the vehicle lane. The longitudinal
# web and the freight cheek return sit behind the actuator in separate planes.
PIN=EDGE+SPEC['rampPinOffset']
WEB=PIN+.453
CHEEK=WEB+.207
# The 6.40 m tread sits inside a wider pressure leaf. Its edge meets a
# continuous rubber seal inboard of the fixed web, beyond both cylinders.
PAN=SPEC['rampSkinWidth']/2
assert PIN+.265<PAN<WEB-.126
LAND='Airframe / Cargo door / Coaming'
GASKET='Airframe / Cargo door / Compression seal'
STOW=math.asin((1.-DECK)/LENGTH)
DOWN=math.asin((SPEC['groundElevation']-DECK)/LENGTH)
HINGE=(0,STATION,DECK)
# The hinge line is relieved to a true radius, tangent to the bay deck and to the
# leaf. Slope, length and toe are those of the plain ramp. Only the corner is gone.
CREST=SPEC['rampCrest']
CREST_RUN=CREST*math.tan(-DOWN/2)
def heel(u):
 """Running surface below either tangent plane, at distance u from the hinge."""
 return math.sqrt(CREST**2-max(0.,CREST_RUN-abs(u))**2)-CREST
def profile(s):
 """Height of the lowered ramp from the bay deck, s metres aft of the hinge."""
 t=s+CREST_RUN
 if t<=0:return 0.
 if t<CREST*sin(-DOWN):return math.sqrt(CREST**2-t*t)-CREST
 return max(SPEC['groundElevation']-DECK,s*math.tan(DOWN))
HEAD=(0,STATION+.42,1.60)
SHOE=(4.05,.24)
def solve(a):
 t,h=SHOE
 dy=STATION-HEAD[1]+cos(a)*t-sin(a)*h
 dz=DECK-HEAD[2]+sin(a)*t+cos(a)*h
 return atan2(dz,dy),math.hypot(dy,dz)
A0,MINIMUM=solve(STOW)
A1,MAXIMUM=solve(DOWN)
def rig():
 # Viewer axes are starboard, up, aft. Three.js uses positive X to rotate
 # the deck towards the ground, so positive design pitch maps to negative X.
 def xyz(p):return [p[0],p[2],p[1]]
 return {RAMP:dict(pivot=xyz(HINGE),axis='x',angle=STOW-DOWN,leaf=True,
                   shoe=list(SHOE),stow=STOW,head=xyz(HEAD)),
    **{name:dict(pivot=xyz(HEAD),axis='x',angle=A0-A1,stroke=ratio,
                 delta=[0.,sin(A1)*(MAXIMUM-MINIMUM)*ratio,cos(A1)*(MAXIMUM-MINIMUM)*ratio])
       for name,ratio in STAGES.items()}}
def label(name):
 return 'Ramp • '+('Lower leaf' if name==RAMP else name.split(' / ')[-1])
def attach():
 # Authored in the deployed position in the landed file.
 for key in (RAMP,*STAGES):
  if key not in groups:continue
  items=list(groups[key].objects)
  origin=MIRROR@V(HINGE if key==RAMP else HEAD)
  obj=bpy.data.objects.new(label(key),None)
  groups[key].objects.link(obj)
  obj.location=origin;obj.empty_display_type='ARROWS';obj.empty_display_size=.24
  for item in items:
   item.parent=obj;item.matrix_parent_inverse=tr(-origin)
def pose(down,frame=None):
 angle=STOW+(DOWN-STOW)*down
 ram,total=solve(angle)
 for key in (RAMP,*STAGES):
  pivot=bpy.data.objects.get(label(key))
  if pivot is None:continue
  leaf=key==RAMP
  pos=V(HINGE if leaf else HEAD)
  if not leaf:
   pos+=V((0,cos(ram),sin(ram)))*((total-MAXIMUM)*STAGES[key])
  pivot.location=MIRROR@pos
  pivot.rotation_euler.x=DOWN-angle if leaf else A1-ram
  if frame is not None:
   pivot.keyframe_insert('location',frame=frame)
   pivot.keyframe_insert('rotation_euler',index=0,frame=frame)
