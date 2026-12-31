"""Interchangeable vehicle and ISO freight layouts.

The same station register drives the walking surface, latch pockets, box
corner castings, spreaders and moving sections. Dimensions in this module
are in fabrication space. Only the exported rig uses assembled coordinates.
"""
import os
import share
from bayfit import *
from mission import contour, sheet

CFG=SPEC['freight']
SIDE,BRIDGE=CFG['side'],CFG['centre']
H=SPEC['bayHeight']
ROOF=Z0+H
START=SPEC['cargoFore']
MID=(W+OUT)/2
BW,BL,BH=CFG['box']
HX,HY=[s/2 for s in CFG['fittings']]
SEAT=CFG['seat']
CORNERS=tuple((s*HX,t*HY) for s in (-1,1) for t in (-1,1))
APC='Vehicle deck / Survey APC'
RIG={}
RECESS=.127
DOOR_Y=HY-.096


def loadout():
 value=os.environ.get('INTREPID_CARGO','apc')
 if value not in ('apc','empty','freight'):
  raise ValueError('INTREPID_CARGO must be apc, empty or freight')
 return value


def slots(bay):
 for j,y in enumerate((BRIDGE if bay=='C' else SIDE)['stations']):
  lanes=BRIDGE['lanes'] if bay=='C' else [MID if bay=='S' else -MID]
  for k,x in enumerate(lanes):
   name=bay+str(j+1)+('LMR'[k] if bay=='C' else '')
   yield name,x,y


def section(bay,role,p,**attrs):
 """Give each movable piece its own origin and keep it in the default pose."""
 x,y,z=p
 key='Load / '+attrs.get('slot',bay)+' / '+role+attrs.get('tag','')
 RIG[key]=dict(bay=bay,role=role,pivot=[x,z,physical(y)],**attrs)
 part(key)


def socket():
 # Well runs through the wear surface and into a sealed pan beneath it.
 # A dark sprung shutter hides the spindle when the deck is clear.
 sheet(cut(.295,.308,.044),[cut(.194,.199,.036)],.0,-.019,'titanium')
 sheet(cut(.19,.195,.033),[cut(.165,.173,.028)],-.002,-.109,'iron')
 box((0,0,-.201),(.223,.23,.021),'black',.003,.03)
 for s in (-1,1):
  box((s*.071,0,-.038),(.016,.128,.073),'steel',.003)
  for t in (-1,1):
   cyl((s*.112,t*.107,-.003),.014,.005,'iron',Z,8)
   cyl((s*.112,t*.107,-.001),.007,.002,'rim',Z,6)
  box((s*.122,0,-.0009),(.014,.118,.001),'safety')


def spindle():
 # Lift the shoulder to the seating plane. The neck clears the long hole,
 # then a cam rotates crosswise inside the hollow bottom corner casting.
 cyl((0,0,-.012),.069,.098,'metal',Z,20,.004)
 box((0,0,.046),(.145,.161,.028),'safety',.003,.021)
 box((0,0,SEAT+.013),(.048,.055,.035),'steel',.003,.008)


def head():
 box((0,0,SEAT+.039),(.054,.109,.022),'titanium',.005,.013)
 loft([(x,y,SEAT+.049) for x,y in cut(.051,.105,.012)],
      [(x,y,SEAT+.065) for x,y in cut(.025,.076,.01)],'nickel',.002)


def deck(bay,x0,x1,a,b):
 """Sealed deck pan, cut sole plates and recessed locks at the ISO datums."""
 cells=list(slots(bay))
 holes=[contour(x+u,y+v,.3,.313,.042) for _,x,y in cells for u,v in CORNERS]
 outline=[(x0,a),(x1,a),(x1,b),(x0,b)]
 flatdeck(outline,Z0,None,grated=True)
 # Lap the thin centre skin over the stair bulkhead. A butt joint here
 # opens to the underside of the forward cartridge after the edges bevel.
 front=a-.045 if bay=='C' else a
 prism([(x0,front),(x1,front),(x1,b),(x0,b)],ROOF,ROOF+(.034 if bay=='C' else .117),'iron',.006)
 # The vehicle lane falls away over the ramp hinge. See ramp_crest.
 lane=None
 if bay=='C':
  import ramp_crest
  edge=ramp_crest.EDGE;y=b-ramp_crest.RUN
  lane=sh.box(-edge,y,edge,b+.1)
  sheet([(x0,a),(x1,a),(x1,b),(edge,b),(edge,y),(-edge,y),(-edge,b),(x0,b)],holes,Z0-.022,Z0-.116,'iron')
  with frame((0,b,Z0)):ramp_crest.sill()
 else:sheet(outline,holes,Z0-.022,Z0-.116,'iron')
 nx,ny=(6,8) if bay=='C' else (2,12)
 w,d=(x1-x0)/nx,(b-a)/ny
 # Clip the replaceable plates round the sockets, even across a plate join.
 cuts=sh.union_all([sh.Polygon(r) for r in holes])
 for j in range(ny):
  for k in range(nx):
   x,y=x0+k*w,a+j*d
   panel=sh.Polygon(contour(x+w/2,y+d/2,w-.012,d-.012,.032))
   panel=panel.difference(cuts)
   if lane:panel=panel.difference(lane.buffer(.006,join_style='mitre'))
   sheet(list(panel.exterior.coords)[:-1],[list(r.coords)[:-1] for r in panel.interiors],
         Z0,Z0-.023,'nonslip' if bay=='C' else 'walk')
 for slot,x,y in cells:
  with frame((x,y,Z0)):
   for u,v in CORNERS:
    with frame((u,v,0)):shared('ISO socket',socket)
    sx,sy=math.copysign(1,u),math.copysign(1,v)
    # Open fiducials on the inner sides are visible from a downward camera.
    for dx,dy,w,d in ((-.246,-.409,.034,.368),(-.408,-.242,.356,.034)):
     box((u+sx*dx,v+sy*dy,.0017),(w,d,.003),'safety')
   for t in (-1,1):
    label(slot,(0,t*(HY-.5),.004),.154,'paint',X,-Y,1,.14)
    for s in (-1,1):
     box((s*.418,t*(HY-.5),.002),(.235,.021,.003),'paint')
   for s in (-1,1):
    box((s*(BW/2+.102),0,.0018),(.028,BL-.081,.003),'paint')
    for j in range(7):
     box((s*(BW/2+.102),.773*(j-3),.0038),(.055,.158,.002),'safety')
 if bay=='C':
  # Low powered sled tracks sit within the central corner posts. The
  # ramp remains a single leaf. There is no raised rail in the tyre path.
  for s in (-1,1):
   x=s*.786
   end=b-ramp_crest.RUN-.06
   span=end-(BRIDGE['stations'][-1]-BL/2)
   mid=end-span/2
   box((x,mid,Z0+.003),(.164,span,.006),'black',.002,.015)
   for j in range(33):
    yy=end-(j+.5)*span/33
    cyl((x,yy,Z0-.018),.032,.114,'titanium',X,12)
   for t in (-1,1):box((x+.072*t,mid,Z0+.009),(.012,span,.008),'metal',.002)
  for x in (-4.629,4.629):
   for j in range(8):
    y=a+.896+j*1.73
    box((x,y,Z0+.002),(.151,1.47,.007),'metal',.002,.018)
    for k in range(10):box((x,y+(k-4.5)*.14,Z0+.007),(.099,.063,.006),'void',.002,.009)
   box((x+math.copysign(.169,x),a+5.45,Z0+.004),(.032,10.46,.007),'safety')
 else:
  for s in (-1,1):
   x=(x0+x1)/2+s*.858
   for j in range(13):
    y=a+(j+.5)*(b-a)/13
    box((x,y,Z0+.003),(.098,1.433,.008),'iron',.002,.028)
    for k in range(5):box((x,y+(k-2)*.286,Z0+.008),(.061,.169,.006),'metal',.001,.012)


def casting(t):
 # Hollow ISO castings. Top and bottom openings accept a head lengthwise.
 sheet(contour(0,t*.0135,.176,.178,.009),[cut(.074,.131,.023)],.015,.0,'titanium')
 for s in (-1,1):
  box((s*.081,t*.0135,.061),(.014,.174,.096),'steel',.003)
  for k in (-1,1):
   box((s*.059,k*.081+t*.0135,.061),(.037,.014,.094),'titanium',.003)
  box((0,s*.081+t*.0135,.097),(.148,.014,.019),'steel',.003)
 box((0,t*.0135,.108),(.168,.165,.013),'iron',.002,.009)


def container():
 """One 1CC load, including both ends and the eight pierced castings."""
 # Inner liner and folded steel sheeting stay inside the ISO envelope.
 box((0,0,BH/2),(BW-.19,BL-.527,BH-.18),'iron',.019,.081)
 # A single pressed roof is captured by all four rails. The flat centre
 # carries the slot code where a loadmaster can read it from above.
 edge=BL/2-.112
 roof=[(-edge,.046)]
 for j in (-3,-2,-1,1,2,3):
  roof.extend((.80*j+d,r) for d,r in ((-.121,.046),(-.083,.013),(.083,.013),(.121,.046)))
 roof.append((edge,.046))
 n=len(roof)
 geom([(s*(BW/2-.11),y,BH-r) for s in (-1,1) for y,r in roof],
      [(i,i+n,i+n+1,i+1) for i in range(n-1)],'metal')
 box((0,0,BH-.028),(1.728,.885,.041),'navy',.006,.065)
 for side in (-1,1):
  with frame(mirror=side):
   for t in (-1,1):
    with frame((HX,t*HY,0)):
     casting(t)
     with frame((0,0,BH),m=basis(X,Y,-Z)):casting(t)
     box((0,0,BH/2),(.143,.158,BH-.212),'titanium',.013,.012)
     box((.073,0,BH/2),(.016,.129,BH-.28),'navy',.003)
     for z in (.26,BH-.26):box((.08,0,z),(.011,.128,.093),'hull.ochre',.003)
    if side==1:
     for z in (.054,BH-.054):
      box((0,t*(BL*.5-.065),z),(BW-.341,.123,.105),'steel',.01,.011)
   for z in (.068,BH-.071):
    box((BW/2-.072,0,z),(.119,BL-.354,.126),'steel',.009,.018)
    box((BW/2-.011,0,z),(.015,BL-.44,.025),'rim',.002)
   # Folded wall ridges in one indexed strip, avoiding intersecting sticks.
   span=BL-.38
   edge=[(BW/2-.066,-span*.5)]
   for j in range(20):
    for u,r in ((.18,.066),(.34,.018),(.66,.018),(.82,.066)):
     edge.append((BW/2-r,span*((j+u)/20-.5)))
   edge.append((BW/2-.066,span*.5))
   n=len(edge)
   geom([(x,y,z) for z in (.117,BH-.117) for x,y in edge],
        [(i,i+1,i+1+n,i+n) for i in range(n-1)],'navy')
   for y in (-1.832,1.832):
    box((BW/2-.011,y,1.727),(.019,1.028,.588),'silt',.006)
    box((BW/2-.003,y,1.944),(.004,.957,.046),'safety')
    for k in range(4):box((BW/2-.003,y-.34+k*.116,1.628),(.006,.076,.234),'tile',.001)
   # Twin gasketed doors, rods, cam ends, catches and inspection plate.
   x=.525
   box((x,DOOR_Y+.011,BH/2),(1.042,.084,BH-.232),'rubber',.014,.024)
   fbox((x,DOOR_Y+.058,BH/2),.974,BH-.325,.039,'tile',.009,.04)
   for z in (.466,1.09,1.727,2.22):fbox((x,DOOR_Y+.074,z),.894,.289,.023,'navy',.006,.024)
   for u in (.145,.886):
    cyl((u,DOOR_Y+.13,BH/2),.022,BH-.165,'titanium',Z,12,.003)
    for z in (.076,BH-.076):box((u,DOOR_Y+.13,z),(.108,.088,.086),'iron',.005)
    for z in (.199,.75,1.69,2.392):
     box((u,DOOR_Y+.108,z),(.095,.073,.067),'steel',.009,.012)
     cyl((u,DOOR_Y+.128,z),.035,.051,'rim',Z,8,.003)
    bar((u,DOOR_Y+.146,.862),(lerp(u,x,.68),DOOR_Y+.169,.837),.041,.034,'titanium',.004)
   box((x,DOOR_Y+.09,.602),(.276,.017,.169),'hull.ochre',.002)
   for j in range(3):box((x,DOOR_Y+.101,.576+j*.031),(.198,.004,.012),'iron')
   for z in (.378,1.315,2.235):
    cyl((1.032,DOOR_Y+.148,z),.024,.148,'steel',Z,12)
    box((1.008,DOOR_Y+.106,z),(.161,.082,.082),'titanium',.007)
 # Front end is blind. Its skin has the same reinforced returns as the doors.
 box((0,-HY-.029,BH/2),(2.09,.092,BH-.253),'navy',.012,.032)
 for j in range(7):box(((j-3)*.287,-HY-.081,BH/2),(.176,.029,BH-.363),'tile',.008,.013)


def stack_lock():
 # Double-ended cone is captive on the upper box. The lower head lands
 # in the roof casting of the first tier, leaving 60 mm between the shells.
 box((0,0,-SEAT/2),(.156,.167,SEAT),'safety',.006,.015)
 for s in (-1,1):
  with frame((0,0,-SEAT*(s<0)),m=basis(X,Y,s*Z)):
   cyl((0,0,.021),.022,.046,'metal',Z,12,.002)
   if s>0:
    with frame((0,0,-SEAT),turn=90):head()


def lower_cone():
 # Enters the first unit lengthwise, then turns inside the roof casting.
 with frame(m=basis(X,Y,-Z)):head()


def payload(bay):
 # The web rig exports every unit, parked in the same pose as the native
 # patrol fit. Both stacks forward of each cross-door ride with the APC.
 layout='apc' if share.WEB else loadout()
 for slot,x,y in slots(bay):
  loaded=layout=='freight' or (layout=='apc' and bay!='C' and y+BL/2<ACCESS)
  # Fabrication Z becomes viewer Y with the two other axes exchanged.
  # A negative quarter turn here gives the rig its positive locked angle.
  angle=-90 if loaded else 0
  z=Z0 if loaded else Z0-RECESS
  section(bay,'seat',(x,y,z),slot=slot,rise=RECESS,locked=loaded)
  with frame((x,y,z)):
   for u,v in CORNERS:
    with frame((u,v,0)):
     spindle()
     with frame(turn=angle):shared('ISO turn',head)
  if not (share.WEB or loaded):continue
  for tier in range(CFG['tiers']):
   z=Z0+SEAT+tier*(BH+SEAT)
   section(bay,'upper' if tier else 'lower',(x,y,z),slot=slot,locked=loaded)
   with frame((x,y,z)):
    shared('20 ft unit',container)
    if tier:
     for u,v in CORNERS:
      with frame((u,v,0)):
       shared('Tier lock',stack_lock)
       with frame(turn=angle):shared('Tier turn',lower_cone)
    # The top stencil matches the slot shown on the cargo plan.
    label(slot,(0,0,BH-.005),.462,'paint',X,-Y,1,.115,1.44)
    for s in (-1,1):
     box((s*.537,DOOR_Y+.087,1.816),(.553,.008,.092),'hull.ochre' if tier else 'teal',.002)
    label('ITP  '+slot+'  '+str(tier+1),(.516,DOOR_Y+.088,1.682),.082,'paint',X,Z,1,.094,.61)
    for s in (-1,1):
     label('ITP  '+slot+'  '+str(tier+1),(s*(BW/2-.001),1.862,1.736),.087,'paint',-s*Y,Z,1,.094,.768)


def girder(a,b,w,h,flange='metal'):
 """Welded I beam with an unpainted running face."""
 a,b=V(a),V(b)
 bar(a,b,w*.32,h*.84,'iron',.007)
 for s in (-1,1):
  d=Z*h*.425*s
  bar(a+d,b+d,w,h*.15,flange,.005)


def track(bay,x,y0,y1,gauge):
 # Rails are fixed to the upper stringers. The side sections telescope
 # aft inside a shallow open-bottom channel at the freight doors.
 for hand in (-1,1):
  u=x+hand*gauge/2
  span=y1-y0
  y=(y1+y0)/2
  for j in range(9):
   v=y0+(j+.5)*span/9
   box((u,v,ROOF-.041),(.397,.212,.086),'iron',.008,.046)
   for s in (-1,1):cyl((u+s*.16,v,ROOF-.084),.022,.017,'rim',Z,6)
  box((u,y,ROOF-.093),(.238,span,.054),'navy',.006)
  for s in (-1,1):
   box((u+s*.105,y,ROOF-.17),(.035,span,.159),'steel',.007)
   box((u+s*.102,y,ROOF-.251),(.068,span,.022),'titanium',.004)
  for v in (y0+.079,y1-.079):
   box((u,v,ROOF-.116),(.332,.149,.176),'metal',.012,.029)
   for s in (-1,1):box((u+.151*s,v,ROOF-.116),(.038,.086,.132),'safety',.005)


def extension(bay,x):
 # Triangulated knee braces unfold outside the 2.438 m box. The outer
 # rail pin and the free-end hinge share the travel of the telescoping rail.
 begin=END-.812
 parked=END-.312
 end=SIDE['end']
 throw=end-parked
 length=(end-begin)*.524
 theta=math.acos((parked-begin)/(2*length))
 z=ROOF-.413
 attrs=dict(run=throw,span=parked-begin,link=length)
 section(bay,'extension',(x,parked,z),**attrs)
 for s in (-1,1):
  u=x+s*SIDE['gauge']/2
  girder((u,parked-throw-1.21,ROOF-.172),(u,parked,ROOF-.172),.157,.139,'rim')
  box((u,parked-.055,ROOF-.222),(.194,.144,.281),'steel',.012,.022)
  bar((u,parked,ROOF-.234),(x+s*1.317,parked,z),.13,.116,'safety',.009)
  for k in (-1,1):
   for j in range(7):box((u,s*.004+parked-.29-j*.811,ROOF-.233+k*.038),(.132,.089,.019),'hull.ochre',.002)
 for end_link,y in enumerate((begin,parked)):
  section(bay,'jack' if end_link else 'stay',(x,y,z),**attrs)
  # Both end pivots are fixed to their rail. Opposing knuckles meet at
  # the same axis in every position without a sliding pin in the elbow.
  hand=1-2*end_link
  with frame((x,y,z),pitch=-hand*math.degrees(theta)):
   for s in (-1,1):
    u=s*(1.32-hand*.03)
    v=hand*length
    box((u,v/2,0),(.054,length,.122),'steel',.009,.019)
    box((u,v/2,.058),(.054,length-.312,.023),'titanium',.003)
    for k in (-1,1):
     box((u+k*.026,v/2,0),(.007,length-.456,.064),'iron',.002)
     box((u+k*.031,v*.761,0),(.006,.4,.045),'safety',.001)
    for h in (0,v):
     cyl((u,h,0),.091,.054,'metal',X,18,.006)
     cyl((u,h,0),.056,.062,'nickel',X,16,.003)
    if not end_link:cyl((s*1.32,v,0),.033,.137,'titanium',X,12)


def lift_pin():
 box((0,0,-.041),(.053,.107,.028),'rim',.005,.013)


def grapple():
 # Four lifting cones, one at each ISO corner. Central ropes lift a
 # torsion frame rather than a single hook through the middle of a roof.
 for s in (-1,1):
  girder((s*.692,-HY,.126),(s*.692,HY,.126),.164,.179,'hull.ochre')
  for t in (-1,1):
   x=s*HX;y=t*HY
   box((x,y,.066),(.162,.169,.132),'metal',.01,.018)
   cyl((x,y,-.008),.023,.044,'titanium',Z,12)
   with frame((x,y,0)):shared('Hoist turn',lift_pin)
   box((x,y,.153),(.144,.147,.05),'safety',.007,.013)
   cyl((x,y,.187),.055,.023,'black',Z,16,.003)
   box((x,y,.201),(.064,.022,.008),'safety',.002)
   bar((s*.69,t*2.451,.134),(s*1.063,t*HY,.134),.083,.102,'steel',.006)
   box((s*.69,t*.773,.162),(.223,.249,.146),'iron',.012,.021)
   cyl((s*.69,t*.773,.197),.083,.154,'titanium',X,16,.006)
  for y in (s*HY,s*.773):
   span=HX if abs(y)>1 else .729
   girder((-span,y,.103),(span,y,.103),.116,.148,'safety' if span==HX else 'steel')
 box((0,0,.104),(1.247,1.448,.145),'navy',.023,.112)
 for j in (-1,1):
  box((j*.476,0,.027),(.062,1.226,.013),'safety',.002)
  for y in (-.529,.529):cyl((j*.397,y,.026),.042,.022,'silkL',Z,16,.003)
 label('ISO  /  20 FT',(0,0,.022),.106,'paint',X,-Y,1,.13)


def crane(bay):
 centre=bay=='C'
 cfg=BRIDGE if centre else SIDE
 x=0 if centre else MID*(1 if bay=='S' else -1)
 y=cfg['stations'][0] if centre else cfg['stations'][1]
 gauge=cfg['gauge']
 rail_z=ROOF-.32
 # Datum at the top of the box. Even the downward-pointing pins fit
 # inside the specified 0.90 or 1.00 m machinery allowance when parked.
 contact=ROOF-cfg['hoist']+.06
 upper=rail_z-(.196 if centre else .104)
 part('Vehicle deck / Hold' if centre else 'Vehicle deck / '+('Port' if bay=='P' else 'Starboard')+' freight')
 track(bay,x,(F if centre else START)+.125,(A-.247 if centre else END-.378),gauge)
 if not centre:
  for s in (-1,1):
   box((x+s*1.394,END-.812,ROOF-.413),(.16,.236,.391),'metal',.013,.036)
   cyl((x+s*1.338,END-.812,ROOF-.413),.097,.137,'titanium',X,20,.007)
  extension(bay,x)
 section(bay,'bridge' if centre else 'trolley',(x,y,rail_z))
 with frame((x,y,rail_z)):
  for s in (-1,1):
   u=s*gauge/2
   box((u,0,-.018),(.275,2.154,.108),'navy',.014,.037)
   for t in (-1,1):
    v=t*.867
    box((u,v,-.028),(.336,.509,.148),'metal',.012,.061)
    for k in (-1,1):
     cyl((u,v+k*.136,.004),.073,.34,'titanium',X,16,.004)
     cyl((u,v+k*.136,.004),.042,.359,'iron',X,12)
    cyl((u,v,-.049),.087,.436,'hull.ochre',X,20,.005)
    for j in (-1,1):cyl((u+.221*j,v,-.049),.056,.012,'black',X,14)
   girder((-gauge/2,s*.773,-.048),(gauge/2,s*.773,-.048),.183,.154,'safety')
   if centre:
    for j in range(11):
     box(((j-5)*.823,s*.773,-.132),(.182,.167,.021),'titanium',.003)
    box((0,s*.773,-.137),(.722,.12,.026),'iron',.003)
 if centre:
  section(bay,'trolley',(x,y,upper))
 with frame((x,y,upper)):
  box((0,0,-.013),(1.602,1.481,.104),'iron',.013,.128)
  for s in (-1,1):
   box((s*.696,0,-.004),(.244,1.918,.153),'metal',.014,.057)
   for t in (-1,1):
    cyl((s*.69,t*.773,-.063),.082,.312,'hull.tungsten',X,18,.003)
    for j in range(4):ring((s*.69+(j-1.5)*.043,t*.773,-.063),.087,.079,.013,'titanium',X,16)
   box((s*.36,0,-.066),(.276,1.332,.035),'silt',.006,.036)
   for t in (-1,1):box((s*.36,t*.561,-.087),(.192,.056,.013),'amberL',.002)
 anchor=upper-.072
 drop=anchor-contact-.20
 assert drop>.035
 section(bay,'ropes',(x,y,anchor),length=drop)
 for u in (-.69,.69):
  for v in (-.773,.773):
   for k in (-1,1):cyl((x+u+k*.046,y+v,anchor-drop/2),.013,drop,'nickel',Z,10)
 section(bay,'spreader',(x,y,contact))
 with frame((x,y,contact)):
  grapple()
  label(bay+'    /    20',(0,-.411,.025),.076,'safety',X,-Y,1,.16)
 payload(bay)
 if centre and share.WEB:carrier()


def carrier():
 """Two self-levelling porters. Each wheel pair follows the ramp.
 The short side forks leave the four bottom castings clear for locking.
 They withdraw sideways even between the two outboard stacks."""
 cfg=CFG['carrier']
 y=SIDE['pickup']
 h=Z0+cfg['jacking']
 r=cfg['wheel']
 for s in (-1,1):
  x=cfg['offset']*s
  hand='P' if s<0 else 'S'
  section('C','loader',(x,y,h),tag=hand,side=s)
  with frame((x,y,h)):
   box((0,0,.143),(.219,5.475,.276),'navy',.019,.055)
   for k in (-1,1):
    box((s*.107,0,.143),(.013,5.09,.16),'hull.ochre',.004)
    box((s*.116,k*1.551,.143),(.009,.871,.108),'metal',.003)
    for j in range(7):box((s*.123,k*(1.248+j*.102),.143),(.006,.066,.073),'iron',.002)
    bar((0,k*2.554,.298),(0,k*2.554,.418),.113,.112,'iron',.008)
    box((0,k*2.554,.429),(.108,.121,.055),'amberL',.006,.01)
    for v in (.684,1.871):
     # Top face meets the lower side rails only. 22 mm free below
     # the forks when handing the final container to the deck pins.
     box((-s*.144,k*v,-.019),(.453,.214,.038),'titanium',.003,.012)
     box((0,k*v,.019),(.145,.247,.112),'steel',.009,.013)
     box((-s*.107,k*v,.047),(.052,.239,.092),'safety',.006,.009)
   for v in cfg['axles']:
    box((0,v,.694),(.228,.319,.881),'iron',.011,.034)
    box((0,v,1.119),(.256,.33,.083),'metal',.006,.034)
    for k in (-1,1):
     box((s*.117,v+k*.109,.72),(.017,.046,.756),'rim',.003)
    box((s*.119,v,.79),(.018,.115,.501),'navy',.002)
    for j in range(4):box((s*.13,v,.598+j*.062),(.011,.084,.034),'safety',.003)
  for j,v in enumerate(cfg['axles']):
   for stage in range(1,cfg['stages']):
    end=stage==cfg['stages']-1
    section('C','bogie' if end else 'rod',(x,y+v,h),side=s,tag=hand+str(j)+str(stage),stage=stage,axle=v)
    with frame((x,y+v,h)):
     # Three moving sleeves inside the fixed guide. Stops overlap at
     # full extension with the load still at the level of the sill.
     w=.202-.037*stage
     box((0,0,.483),(w,w*1.18,.985),'nickel' if end else 'steel',.005,.015)
     box((0,0,.045),(w+.018,w*1.18+.018,.081),'rim',.004,.013)
     if end:
      k=r-cfg['jacking']
      box((0,0,k+.079),(.177,.396,.071),'iron',.005,.023)
      for t in (-1,1):
       cyl((0,t*.133,k),r,.174,'rubber',X,24,.008)
       cyl((0,t*.133,k),r*.726,.183,'titanium',X,20,.005)
       cyl((0,t*.133,k),r*.584,.197,'metal',X,16,.005)
       cyl((0,t*.133,k),r*.337,.206,'safety',X,10,.003)
