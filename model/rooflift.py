"""Dorsal personnel lift. Heights are above the main deck, in metres.

The lower columns hand the platen to drive shoes in the lock. Withdraw
them and close the lower gate before unseating the weather doors.
"""
from interior import *
from atelier import skin,flat,rect
from atelier_hull_service import RESCUE_Y,RESCUE_LID

D=SPEC['roofLift']
R=D['radius']
RIG={}
def moving(role,side=0):
 name='Roof lift / '+role+(' P' if side<0 else ' S' if side>0 else '')
 RIG[name]=dict(role=role,side=side)
 part(name)

def circle(r):
 return [(x*r,y*r) for x,y in polar(80)]
def half(r,gap=.0015):
 a=math.acos(gap/r)
 return [(cos(t)*r,sin(t)*r) for t in [-a+j*(2*a/40) for j in range(41)]]

def platform():
 # A flush inset landing pad. The non-slip filler takes over after the
 # columns retract so the junction remains usable from either lock.
 y=RESCUE_Y
 for i in (-1,1):
  a,b=sorted([i*.775,i*5.3])
  flatdeck([(a,y-.775),(b,y-.775),(b,y+.775),(a,y+.775)],ceiling=None,mat='carbon')
  floorfield(a,b,y-.775,y+.775,mat='deck',busy=True)
 flatdeck([(-.775,y-.775),(.775,y-.775),(.775,y+.775),(-.775,y+.775)],ceiling=None,grated=True)
 with frame((0,y,0)):
  skin(rect(0,0,1.544,1.544,.035),flat,-.001,-.118,'deck',.006,[circle(.615)],.16)
  ring((0,0,-.057),.614,.576,.112,'steel',Z,80,.004)
  ring((0,0,-.004),.605,.592,.01,'safety',Z,80)
  for j in range(8):
   with frame(turn=j*45+22.5):
    box((0,.595,.001),(.159,.029,.004),'iron',.001,.005)
    for s in [-1,1]:box((s*.041,.595,.003),(.047,.009,.003),'amberL')
    fastener((0,.639,-.001),Z,.013)
  posts=[(i*.344,j*.244) for i in [-1,1] for j in [-1,1]]
  moving('filler')
  skin(circle(.565),flat,-.12,-.154,'grip',.003,[rect(x,y,.117,.108,.016) for x,y in posts],.15)
  for x,y in posts:
   box((x,y,-.129),(.116,.107,.017),'black',.001,.016)
   box((x,y,-.121),(.087,.068,.003),'metal')
  # Rigid chain columns are represented by the continuously paid-out
  # straight section above each cassette. The scale origin is the shoe.
  moving('columns')
  for x,y in posts:
   box((x,y,-.112),(.075,.086,.016),'iron',.002,.011)
   for j in [-1,1]:
    box((x+j*.034,y,-.112),(.012,.06,.016),'titanium')
    box((x,y+j*.043,-.112),(.036,.004,.016),'rim')
  moving('platen')
  cyl((0,0,-.052),R-.012,.102,'iron',Z,80,.008)
  ring((0,0,-.04),R,R-.016,.065,'titanium',Z,80,.004)
  ring((0,0,-.002),R-.014,R-.05,.007,'metal',Z,80,.001)
  ring((0,0,.001),R-.058,R-.065,.005,'safety',Z,80)
  cyl((0,0,-.001),R-.074,.006,'grip',Z,64,.002)
  for s in [-1,1]:
   with frame(turn=180 if s<0 else 0):
    for j in [-1,1]:
     bar((0,.381,.004),(j*.084,.313,.004),.016,.003,'safety')
     for i in range(5):
      x=.235+i*.039
      box((x*j,0,.003),(.013,sqrt(.451**2-x**2)*1.83,.004),'rubber',.001,.006)
     fastener((.476*j,.225,.002),Z,.013)
    label('ROOF LIFT',(0,.163,.005),.069,'paint',X,-Y,1,.075,.428)
    label('01    /    AIRLOCK',(0,.096,.005),.025,'safety',X,-Y,1,.13,.39)
  # Shoe faces engage paired induction rails once inside the lock.
  for side in (-1,1):
   box((side*.553,0,-.05),(.035,.109,.059),'brass',.005,.005)
   for u in (-.289,.289):cyl((side*.311,u,-.099),.051,.013,'metal',Z,16,.002)

def lock():
 # Sliding leaves sit within the depth of the junction overhead, inside
 # continuous seals that run across the two receiving pockets as well.
 part('Crew deck / Dorsal well')
 with frame((0,RESCUE_Y,0)):
  z=D['inner']
  skin(rect(0,0,10.6,1.55,.004),flat,2.470,2.451,'iron',.003,[circle(.603)],.28)
  skin(rect(0,0,10.6,1.55,.004),flat,2.609,2.552,'metal',.003,[circle(.603)],.28)
  for side in (-1,1):
   moving('inner',side)
   with frame(mirror=side):
    prism(half(.618),z-.028,z+.028,'steel',.002)
    prism(half(.574,.015),z-.031,z-.028,'navy',.001)
    for k in range(-3,4):
     box((.3,k*.073,z-.0325),(.363-abs(k)*.052,.011,.004),'iron',.001)
    box((.043,0,z-.032),(.021,.825,.005),'safety',.001)
    for t in (-1,1):
     fastener((.253,t*.398,z-.031),-Z,.022)
  part('Crew deck / Dorsal well')
  for h,r,t,l,mat in [(2.429,.681,.594,.046,'iron'),(2.390,.651,.588,.036,'titanium'),
                      (2.372,.631,.615,.006,'safety'),(2.4,.587,.581,.046,'rubber')]:
   ring((0,0,h),r,t,l,mat,Z,80,.003)
  for j in range(16):
   with frame(turn=j*22.5):
    if j%2==1:fastener((.6,0,2.368),-Z,.012)
    else:box((.62,0,2.368),(.024,.098,.009),'softL',.001,.007)
  for side in (-1,1):
   with frame(turn=180 if side<0 else 0):
    fillet((.797,0,2.420),.243,1.006,.055,.034,'black',.004)
    label('ROOF LIFT',(.754,0,2.389),.076,'paint',-Y,X,1,.15)
    label('DORSAL   /   01',(.849,0,2.389),.037,'safety',-Y,X,1,.15)
    for j in (-1,1):
     fillet((.797,.431*j,2.39),.151,.023,.009,.01,'amberL',.002)
    light('Lift landing',(.604,0,2.329),(.115,0,.047),6.7,WW,.27,.13)
  # 2.29 m headroom above the transfer landing. Small drive shoes,
  # vertical strip lights, service clamps and the manual release.
  a=2.57;b=RESCUE_LID-.402
  ring((0,0,(a+b)/2),.647,.612,b-a,'metal',Z,80,.004)
  for h in (2.613,2.741,3.08,4.307,4.57):
   ring((0,0,h),.616,.599,.044,'iron',Z,80,.003)
   ring((0,0,h+.029),.612,.608,.008,'rim',Z,80,.001)
  for j in range(8):
   with frame(turn=j*45):
    if j%4==0:
     box((.597,0,3.802),(.034,.147,2.444),'iron',.003,.006)
     for t in [-1,1]:
      box((.58,.048*t,3.802),(.008,.013,2.444),'titanium',.001)
     for k in range(28):box((.581,0,2.65+.086*k),(.006,.063,.021),'brass',.001)
    if j%2:
     box((.607,0,3.634),(.038,.076,1.631),'carbon',.006,.009)
     box((.588,0,3.634),(.016,.026,1.501),'softL',.004)
     for k in range(8):box((.583,0,2.99+k*.18),(.012,.046,.01),'iron')
    if j%4==2:
     with frame((.618,0,3.898),turn=90):
      sbox((0,0,0),.221,.448,.032,'iron',.021,.004)
      sbox((0,.016,0),.188,.418,.019,'black',.018,.003)
      label('AIRLOCK',(0,.027,.147),.03,'paint',X,Z,1,.1,.166)
      for i in (-1,1):
       cyl((0,.028,.077*i-.037),.055,.013,'metal',Y,24,.002)
       cyl((0,.036,.077*i-.037),.044,.009,'amberL' if i>0 else 'tealL',Y,24,.002)
       for s in (-1,1):bar((s*.023,.042,i*.064-.037),(0,.042,i*.089-.037),.006,.003,'black',up=Y)
  # Small caged luminaires in the head ring wash the pressure face.
  # Aim above the rider's eyes and leave the platen and shoes clear.
  for j in range(8):
   with frame(turn=22.5+j*45):
    box((.592,0,4.711),(.026,.148,.065),'iron',.004,.008)
    box((.577,0,4.711),(.005,.118,.036),'black',.002)
    box((.573,0,4.712),(.004,.097,.018),'silkL' if j%2 else 'amberL',.001)
    for k in (-1,1):box((.571,k*.032,4.712),(.004,.005,.034),'iron',.001)
    if j%2:
     light('Lock head ring',(.529,0,4.709),(.117,0,5.022),3.6,DAY,.138,.039)
  light('Dorsal lock',(-.391,-.107,4.418),(0,.19,3.237),6.8,CW,.27,.11)


# The native timeline shares the two-stage transfer with the walkable ship.
ACTUATORS={}
def attach():
 for key,rule in RIG.items():
  if key not in groups:continue
  group=groups[key]
  items=list(group.objects)
  obj=bpy.data.objects.new('DR-01 / '+key.split(' / ')[-1],None)
  obj['roofLift']=rule['role'];obj['side']=rule['side']
  obj.empty_display_type='PLAIN_AXES';obj.empty_display_size=.057
  obj.location=(0,-SHIP['crossroads']['rescue'],-.12 if rule['role']=='columns' else 0)
  group.objects.link(obj)
  for item in items:
   item.parent=obj;item.matrix_parent_inverse=tr(-obj.location)
  ACTUATORS[key]=obj

def cycle(t):
 def ease(a,b):
  q=max(0,min(1,(t-a)/(b-a)))
  return q*q*(3-2*q)
 first=ease(.08,.35)
 return dict(platen=D['lock']*first+(D['roof']-D['lock'])*ease(.76,1),
             columns=1+(first-ease(.35,.44))*D['lock']/.016,
             filler=.12*ease(.44,.51),inner=D['stroke']*(ease(0,.07)-ease(.445,.51)),
             outer=D['stroke']*ease(.65,.74),release=D['unseat']*ease(.60,.65))
def pose(t,frame=None):
 state=cycle(t)
 for key,obj in ACTUATORS.items():
  role=obj['roofLift'];setting=state[role]
  if role=='columns':
   obj.scale.z=setting
   obj.location.z=-.12 if setting>1 else -.158
  elif role in ('inner','outer'):
   obj.location.x=obj['side']*setting
   if role=='outer':obj.location.z=state['release']
  else:obj.location.z=setting
  if frame is not None:
   obj.keyframe_insert('location',frame=frame)
   if role=='columns':obj.keyframe_insert('scale',index=2,frame=frame)
