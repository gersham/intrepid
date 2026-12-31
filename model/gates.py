"""Sliding pressure bulkheads, compartment doors and docking shutters.
All apertures use the physical coordinates exported by the plan. Blending the
two stops along the track is the only motion shared by the two renderers.
"""
from interior import *
from atelier import skin, flat, facing, rect, rounded
INVENTORY=json.loads((ROOT/'model/plan.json').read_text())['gates']
GATES={d['id']:d for d in INVENTORY if d['kind']!='lift'}
MOTION={}

def frame_name(g):
 if g['kind']=='external':return 'Airframe / Docking collars'
 return 'Vehicle deck / Hold' if g['y']<0 else 'Crew deck / Pressure frames'

def tag(g):
 return ('P' if g['kind']=='pressure' else 'D')+str(INVENTORY.index(g)+1).zfill(2)

def track(g,side,delta,suffix=None):
 # Mesh coordinates represent the open state, apart from the circular
 # outer plugs. Bake sight lines through every traversable opening.
 full=V(delta)
 key=('Airframe' if g['kind']=='external' else 'Crew deck' if g['y']==0 else 'Vehicle deck')+' / Doors / '+g['id']+(suffix or (' R' if side>0 else ' L'))
 default=0 if g['kind']=='external' else 1
 MOTION[key]=dict(gate=g['id'],delta=[full.x,full.z,full.y],rest=default)
 part(key)

def seal(g):
 # A raised return on both sides of the opening, with a recessed compression
 # strip and a small local actuator. The frame is left visible with doors open.
 w=g['width']*.5
 pressure=g['kind']=='pressure'
 wash=g['id'].endswith('-wc')
 narrow=g['width']<.92
 # Only the moving leaves carry names. The lamp and call pad stay on the jamb.
 if wash:return
 cross=g['axis']=='x' and (g['z'] in SHIP['isolation'] or g['id'].startswith('baylock'))
 if g['id'].startswith('stair'):
  # Graze the painted door from the cabin side. Keep the chamber walls
  # and the adjoining passage dark, even with the door open.
  light('Lock threshold',(0,-.208,2.115),(0,-.041,1.423),1.46,WW,.493,.024)
 if cross:
  # Fill the entire pipe chase above the clear opening.
  for s in (-1,1):
   box((s*(w+.75)/2,0,1.059),(.75-w,.166,2.125),'iron',.012)
  box((0,0,2.303),(1.5,.171,.434),'iron',.015)
  box((0,0,.021),(1.5,.231,.042),'metal',.007)
  for s in (-1,1):
   box((0,s*.063,.045),(1.14,.028,.008),'safety',.002)
   with frame(m=basis(s*X,s*Y,Z)):
    fbox((0,.098,2.178),1.154,.158,.056,'black',.006,.03)
    box((0,.107,2.315),(.41,.024,.014),'warmL',.004)
    light('Pressure sill',(0,.18,2.146),(0,.49,1.1),2.8,WW,.54,.047)
 for s in (-1,1):
  with frame(mirror=s):
   if pressure:
    box((w+.007,0,1.042),(.021,.147,2.092),'rubber',.003)
    for j in (-1,1):
     box((w+.029,j*.071,1.041),(.039,.032,2.082),'metal',.005)
     for h in (.21,1.703):
      box((w+.023,j*.088,h),(.046,.024,.144),'brass',.004)
      box((w+.017,j*.101,h),(.024,.004,.089),'safety',.001)
    box((w/2,0,2.085),(w+.021,.122,.04),'steel',.006)
   if cross:
    for j in (-1,1):
     fbox((w+.078,.091*j,1.054),.133,2.086,.048,'steel',.008,.049)
     strip(w+.036,.119*j,.799,.872,'amberL',True,.012)
  # The call pad always faces the traffic on the right of the opening.
  if narrow:
   with frame(m=basis(s*X,s*Y,Z)):
    # Flush narrow reader, accessible from either side of the shaft.
    x=w+.066
    sbox((x,.173,1.241),.088,.206,.032,'iron',.013,.004)
    sbox((x,.191,1.241),.07,.185,.01,'black',.011,.002)
    for k in (-1,1):
     for dz in (-1,1):bar((x+k*.006,.198,1.249+dz*.016),(x+k*.023,.198,1.249),.005,.003,'sign',up=Y)
    box((x,.197,1.31),(.051,.003,.006),'amberL')
    label(tag(g),(x,.199,1.19),.021,'paint',X,Z,1,.09,.06)
  else:
   with frame(m=basis(s*X,s*Y,Z)):
    x=w+.09
    y=.14 if cross else .198
    sbox((x,y,1.225),.12,.242,.047,'metal',.02,.005)
    sbox((x,y+.025,1.225),.103,.228,.017,'black',.016,.004)
    sbox((x,y+.036,1.231),.081,.129,.008,'ink',.01,.002)
    for k in (-1,1):
     for z in (-1,1):bar((x+k*.009,y+.042,1.234+z*.02),(x+k*.029,y+.042,1.234),.006,.005,'sign',up=Y)
    box((x,y+.041,1.316),(.061,.005,.007),'amberL' if pressure else 'tealL')
    label(tag(g),(x,y+.035,1.15),.025,'paint',X,Z,1,.16,.082)

# Sleeping cabins, heads and the two torch rooms have solid doors.
OPAQUE={'capt','crew','crew2','guest','wc','storeP4','storeS4'}
def private(g):
 return g['id'] in OPAQUE or g['id'].endswith('-wc')

def glazing(x,z,w,h,depth,seal,thin=False):
 # Both mouldings are cut around a single laminated pane on the leaf
 # centre plane. The rebate, rubber seal and metal surround remain inside
 # the travel pocket, including on the five-track shutters.
 radius=min(.058,min(w,h)*.32)
 def shape(offset):
  return rect(x,z,w+offset*2,h+offset*2,radius+offset,4)
 aperture=shape(.011)
 with facing((0,0,0)):
  prism(shape(.002),-min(depth,.003),min(depth,.003),'glass')
  for sign in (-1,1):
   with frame(m=basis(X,Y,sign*Z)):
    skin(shape(.019),flat,depth,0,'rubber',min(.002,depth*.23),[shape(0)],.14)
    skin(shape(.029),flat,seal,depth*.72,'steel' if thin else 'titanium',min(.002,depth*.22),[shape(.015)],.14)
    for i in (-1,1):
     box((x+i*(w*.5-.049),z-h*.5-.008,depth+.00025),(.029,.006,.0005),'safety')
 return aperture

def skinpanel(hole,x,y,z,w,h,d,mat,r=.026):
 if hole is None:
  fbox((x,y,z),w,h,d,mat,min(.003,d*.22),r)
  return
 with facing((0,0,0)):
  skin(rect(x,z,w,h,r,3),flat,y+d*.5,y-d*.5,mat,min(.002,d*.24),[hole],.18,lean=True)

def leaf(g,s):
 half=g['width']/2
 privacy=g['id'].endswith('-wc')
 pressure=g['kind']=='pressure'
 skinmat='linen' if privacy else 'silt' if pressure else 'wall2'
 h=2.102 if privacy else 2.098
 # Symmetric stiffeners and a rubber bead along the mating edge.
 with frame(mirror=s):
  hole=None if private(g) else glazing(half*.5,1.628,min(.389,half-.226),.333,.029,.032)
  nameZ=1.575 if not hole else 1.343
  box((.004,0,h*.5),(.009,.047,h-.03),'rubber',.002)
  for j in (-1,1):
   with frame(m=basis(X,j*Y,Z)):
    skinpanel(hole,half*.5,.00875,h*.5+.003,half+.008,h-.006,.0175,'metal' if pressure else 'steel',.017)
    skinpanel(hole,half*.5,.019,1.045,half-.048,1.994,.007,'iron',.043)
    if not privacy:
     fbox((half*.5,.024,.343),half-.067,.513,.007,skinmat,.002,.051)
     skinpanel(hole,half*.5,.024,1.322,half-.067,1.379,.007,skinmat,.069)
     fbox((half*.5,.029,.299),half-.123,.265,.004,'iron' if pressure else 'wall',.001,.034)
     for k in range(3):box((half*.5,.032,.249+.043*k),(half-.158,.003,.009),'black')
    else:
     fbox((half*.5,.024,1.05),half-.063,1.946,.009,skinmat,.002,.049)
    fbox((.095,.03,1.067),.081,.409,.009,'black',.002,.026)
    # Flush inset finger wells stay inside the clear track at either end.
    sbox((.095,.035,1.061),.053,.274,.003,'void',.012,.001)
    box((.112,.037,1.062),(.009,.0015,.219),'rim')
    box((.095,.035,1.247),(.048,.003,.007),'amberL' if pressure else 'tealL')
    if pressure:
     box((.047,.032,1.663),(.015,.004,.507),'safety')
     box((.047,.032,.738),(.015,.004,.162),'safety')
     fbox((half*.5,.029,nameZ),half-.146,.139,.009,'iron',.002,.019)
     for k in (-1,1):
      for l in (-1,1):fastener((half*.5+k*(half-.186)*.5,.035,nameZ+l*.045),Y,.008)
     for z in (.2,1.875):
      fbox((half-.097,.032,z),.114,.112,.011,'metal',.003,.014)
      cyl((half-.097,.041,z),.033,.007,'black',Y,12,.002)
      cyl((half-.097,.043,z),.014,.004,'rim',Y,6)
    if j*s>0:
     if pressure:label(g['faces'][0 if s>0 else 1],(.5*half,.0375,nameZ),.037,'paint',X,Z,1,.093,half-.185)
     else:label(g['faces'][0 if s>0 else 1],(.56*half,.033,nameZ),.038,'ink',X,Z,1,.105,half-.151)
    elif pressure:
     label(tag(g),(.5*half,.0375,nameZ),.041,'safety',-X,Z,1,.167,half-.22)

def stack(g):
 # A shallow five-track cassette under a service trunk. Stepped tongue
 # edges overlap when down. The stack stays below the pipe pan when up.
 w=g['width']
 for n in range(5):
  track(g,1,Z*(2.127-.417*n),f' slat {n+1}')
  with frame((0,.021*(n-2),2.129+.215)):
   hole=glazing(0,0,w-.361,.208,.0056,.0068,True) if n==3 and not private(g) else None
   for j,name in zip((1,-1),g['faces']):
    with frame(m=basis(j*X,j*Y,Z)):
     skinpanel(hole,0,.002,0,w+.009,.43,.004,'iron',.01)
     skinpanel(hole,0,.0048,0,w-.066,.394,.0015,'navy' if n else 'metal',.035)
     box((0,.0058,-.169),(w-.166,.0014,.015),'steel')
     for k in (-1,1):
      box((k*(w*.5-.084),.0058,0),(.019,.001,.204),'safety' if n in (0,4) else 'iron')
     if n==2:
      label(name,(0,.0068,.032),.048,'paint',X,Z,1,.112,w-.232)
      label('OPEN   /   UP',(0,.0068,-.081),.026,'safety',X,Z,1,.16,w-.29)
     if n==1 or n==3 and not hole:
      fbox((0,.0058,0),w-.304,.086,.001,'carbon',.0004,.03)
      box((0,.0064,.016),(w-.381,.001,.012),'steel')

def overhead(g,s):
 # A two-stage guillotine. The lower apron slides behind the lintel panel.
 # Both retract into a one-metre pocket. Everything is inside the jamb heels.
 w=g['width'];top=s>0
 h=1.059
 # A 3.5 mm reveal keeps stencil and backing in separate depth samples
 # after quantisation, including on the two-metre-wide freight doors.
 with frame((0,.027 if top else -.027,2.129+h/2)):
  hole=glazing(0,.061,min(.791,w-.358),.342,.0174,.0196) if top else None
  for j,name in zip((1,-1),g['faces']):
   with frame(m=basis(j*X,j*Y,Z)):
    skinpanel(hole,0,.00525,0,w+.016,h,.0105,'iron',.009)
    skinpanel(hole,0,.011,0,w-.024,h-.031,.005,'rubber',.018)
    skinpanel(hole,0,.015,.003,w-.061,h-.076,.004,'navy' if top else 'metal',.058)
    for k in (-1,1):
     x=k*(w*.5-.09)
     box((x,.018,0),(.026,.002,.767),'titanium')
     for t in (-1,1):
      cyl((x,.019,t*.391),.019,.003,'iron',Y,10)
      cyl((x,.021,t*.391),.010,.002,'steel',Y,6)
    if top:
     fbox((0,.018,-.242),min(w-.252,1.115),.149,.004,'carbon',.001,.021)
     label(name,(0,.0235,-.242),.056,'paint',X,Z,1,.122,min(w-.327,1.039))
     label('LIFT   CLEAR    /    '+tag(g),(0,.0215,-.378),.022,'paint',X,Z,1,.16,w-.29)
     for z in (.284,.364):
      for k in (-1,1):
       bar((-.124*k,.021,z),(.0,.021,z+.057),.016,.003,'safety',up=Y)
     box((0,.019,-.466),(w-.152,.003,.016),'steel')
    else:
     for z in (.157,.276,.395):
      fbox((0,.018,z),w-.286,.064,.004,'iron',.001,.026)
      box((0,.0205,z+.022),(w-.365,.001,.004),'steel')
     fbox((0,.017,-.138),w-.312,.323,.006,'silt',.001,.053)
     box((0,.019,-.379),(w-.133,.003,.104),'black')
     n=max(2,int((w-.231)/.119))
     for k in range(n):
      x=(k-(n-1)/2)*.119
      bar((x-.029,.021,-.421),(x+.029,.021,-.337),.051,.002,'safety',up=Y)
     box((0,.011,-.503),(w-.008,.015,.044),'rubber',.003)

def plug(g,s):
 # Mirrored semicircular plug leaves run in the space between the
 # pressure sleeve and the outer locking ring. Both faces have grips.
 with frame((0,.087,1.25),m=basis(s*X,Z,Y)):
  def disc(r):return [(max(0,r*cos(t*pi/56)),r*sin(t*pi/56)) for t in range(-28,29)]
  # The glazed leaves pass each other inside the depth of the flank.
  hole=rect(.258,.214,.264,.304,.054)
  prism(rect(.258,.214,.251,.285,.046),-.006,.006,'glass',.002)
  for k in (-1,1):
   with frame(m=basis(X,Y,k*Z)):
    skin(disc(.803),flat,.047,0,'iron',.003,[hole],.23)
    skin(disc(.744),flat,.058,.047,'wall2' if k>0 else 'metal',.004,[hole],.23)
    box((.008,0,.059),(.016,1.456,.009),'rubber',.002)
    o=rounded([(.055,-.52),(.30,-.52),(.50,-.33),(.50,.33),(.30,.52),(.055,.52)],.05,4)
    skin(o,flat,.068,.055,'navy' if k>0 else 'iron',.004,[hole],.15)
    skin(rect(.258,.214,.292,.329,.067),flat,.072,0,'rubber',.002,[rect(.258,.214,.233,.272,.044)],.124)
    skin(rect(.258,.214,.324,.364,.078),flat,.075,.067,'titanium',.002,[rect(.258,.214,.278,.317,.063)],.127)
    fillet((.265,-.228,.071),.152,.304,.013,.04,'black',.002,4)
    fillet((.265,-.228,.078),.104,.251,.003,.022,'void',.001,4)
    fillet((.308,-.228,.080),.014,.205,.002,.005,'ember',.0008,4)
    fillet((.265,-.015,.071),.28,.081,.008,.009,'carbon',.001,3)
    label(('EXTERIOR' if k>0 else 'AIRLOCK') if s>0 else ('PORT' if g['x']<0 else 'STBD'),(.265,-.015,.077),.035,'paint',X*s*k,Y,1,.077,.251)
    for u,v in ((.10,-.43),(.10,.43),(.45,-.29),(.45,.29)):fastener((u,v,.069),Z,.011)

def build(outer_only=False):
 MOTION.clear()
 for g in GATES.values():
  outer=g['kind']=='external'
  if outer_only and not outer:continue
  width=g['width']
  angle=g['angle']
  axis=V((cos(radians(angle)),sin(radians(angle)),0))
  with frame((g['x'],g['z'],g['y']),turn=angle):
   part(frame_name(g))
   if not outer:seal(g)
   if g['id'].startswith(('shaft','storeP4','storeS4')):
    stack(g)
    continue
   for s in (-1,1):
    upward=g['travel']=='up'
    step=width/2+.035
    delta=Z*(1.088 if s>0 else 2.127) if upward else axis*(s*step)
    track(g,s,delta)
    if outer:
     with frame(m=basis(X,(1 if g['x']>0 else -1)*Y,Z)):plug(g,s)
    elif upward:overhead(g,s)
    else:
     with frame((s*step,0,0)):leaf(g,s)
 part('Crew deck / Pressure frames')

def attach():
 for key,m in MOTION.items():
  if key not in groups:continue
  items=list(groups[key].objects)
  obj=bpy.data.objects.new('Door • '+key.split(' / ')[-1],None)
  groups[key].objects.link(obj)
  obj.empty_display_type='PLAIN_AXES';obj.empty_display_size=.069
  obj['door']=m['gate']
  for item in items:item.parent=obj

def pose(closed=(),opened=(),frame=None):
 for key,m in MOTION.items():
  d=m['gate']
  obj=bpy.data.objects.get('Door • '+key.split(' / ')[-1])
  if obj is None:continue
  x,h,z=m['delta']
  mate=GATES[d].get('mate')
  if d in opened and mate in opened:raise ValueError(f'Both doors requested on {d} / {mate}')
  value=0 if d in closed or mate in opened else 1 if d in opened else int(not GATES[d]['closed'])
  obj.location=V((x,-z,h))*(value-m['rest'])
  if frame is not None:obj.keyframe_insert('location',frame=frame)


def timeline(start):
 # Fully seat both inner hatches before the outer plug starts to move.
 seals={key for key,g in GATES.items() if g['kind']=='pressure'}
 plugs={key for key,g in GATES.items() if g['kind']=='external'}
 scene['Internal pressure doors']=len(seals)
 scene['Door sequence']=f'{start+36} isolated / {start+104} collars open / {start+174} sealed / {start+224} passage restored'
 for t,closed,opened in [(0,(),()),(36,seals,()),(68,seals,()),(104,seals,plugs),
                         (138,seals,plugs),(174,seals,()),(185,seals,()),(224,(),()),(240,(),())]:
  pose(closed,opened,frame=start+t)
 for t,label in [(37,'Compartment isolation'),(105,'Docking collars open'),(175,'Docking collars sealed'),(225,'Restore passage')]:
  scene.timeline_markers.new(label,frame=start+t)

