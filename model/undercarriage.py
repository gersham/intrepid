"""Rigid quarter-turn gear, stepped ventral plating and bottom ramp."""
from kit import *
import landing_pads as pads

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
 box((-.143,0,top-flange/2-.029),(1.942,3.82,flange-.058),'silt',.026,.126)
 # The aircraft side of the trunnion. Patterned landing lands, a dry
 # centre recess and the captive bolt heads stay inside the return.
 top-=.058
 box((-.143,0,top+.006),(1.605,3.37,.024),'iron',.011,.126)
 for j in (-1,1):
  for i in (-1,1):
   x=-.143+i*.737
   box((x,j*.914,top+.016),(.267,1.596,.042),'tungsten',.008,.061)
   for q in (.337,.907,1.476):
    cyl((x,j*q,top+.039),.09,.016,'black',Z,16,.003)
    cyl((x,j*q,top+.048),.063,.019,'metal',Z,6,.004)
  box((-.143,j*1.479,top+.019),(1.224,.259,.049),'steel',.009,.034)
  box((-.143,j*.657,top+.018),(.78,1.169,.019),'black',.003,.132)
  for x in (-.38,.094):
   box((x,j*.657,top+.022),(.123,1.161,.026),'tungsten',.006,.023)
 top+=.058
 for j in [-1,1]:
  with frame((0,j*1.458,0),pitch=90):
   prism([(-1.059,top-.077),(.79,top-.077),(.79,top-.266),(.44,z-.295),
          (-.44,z-.295),(-1.059,top-.324)],-.113,.113,'metal',.038)
  for i in [-1,1]:
   x=.65 if i>0 else -.951
   bar((x,j*1.628,top-.125),(i*.305,j*1.628,z-.147),.185,.169,'silt',.017)
   box((x,j*1.548,top-.142),(.255,.587,.154),'iron',.023,.046)
   fastener((x,j*1.737,top-.22),-Z,.051)
  bearing(j,z,.591 if nose else .605)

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
    for u in [-.778,.778-length]:fastener((i*(r+.030),j*(.694+k*.134),u),X*i,.032)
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

def tread_shape(cell):
 # Consistent bevel order on the outside corners of a clipped rectangular foot.
 x,y=cell.width/2,cell.length/2
 a,b,c,d=cell.trim
 return sh.Polygon([(-x+a,-y),(x-b,-y),(x,-y+b),(x,y-c),
                    (x-c,y),(-x+d,y),(-x,y-d),(-x,-y+a)])

def contour(poly,inset=0):
 return list(poly.buffer(-inset,join_style='mitre').exterior.coords)[:-1]

def tread_lugs(cell,side):
 # Three open chevrons per casting. The valleys go all the way across
 # the block so a stone is not wedged into a closed tread pocket.
 poly=tread_shape(cell)
 w,l=cell.width/2,cell.length/2
 direction=(-1 if cell.index%2 else 1)
 def edge(y):
  return [(-w-.1,y), (0,y+.107*direction), (w+.1,y)]
 for row in range(3):
  a=-l-.22 if row==0 else (2*row-3)*l/3+.012
  b=l+.22 if row==2 else (2*row-1)*l/3-.012
  block=poly.intersection(sh.Polygon(edge(a)+edge(b)[::-1]))
  if side>0 and cell.index>3:
   # A swept toe rides over a lip in the ground and clears the chine
   # on the way into the well. Retain the full-width bearing plate.
   upper=list(sh.orient_polygons(block).exterior.coords)[:-1]
   line=[(x,y,.091) for x,y in upper]
   # Compress just the two outer vertices. Preserve the chamfer when
   # a valley intersects it, without changing the number of edges.
   tread=[(x-.15*max(0.,(x-w+.61)/.61),y,0.) for x,y in upper]
   yield tread,line,.008
  else:
   edge_pts=list(sh.orient_polygons(block).exterior.coords)[:-1]
   yield [(x,y,0.) for x,y in edge_pts],[(x,y,.091) for x,y in edge_pts],.009

def sole(cell,side):
 poly=tread_shape(cell)
 w,l=cell.width/2,cell.length/2
 for base,top,bevel in tread_lugs(cell,side):
  loft(base,top,'rubber',bevel)
 # Undertray and chamfered cleats. The circular socket sits on top.
 prism(contour(poly,.026),.083,.116,'rubber',.01)
 prism(contour(poly,.012),.109,.16,'steel',.012)
 prism(contour(poly,.048),.158,.177,'steel',.006)
 for i in (-1,1):
  for axis in (0,1):
   with frame(turn=i*90 if axis else 90*(1-i)):
    u=l if axis else w
    box((u-.04,0,.12),(.08,.464,.072),'steel',.006,.025)
    box((u-.003,0,.126),(.01,.289,.052),'mustard',.003)
 cyl((0,0,.172),.321,.043,'tungsten',Z,20,.008)
 ring((0,0,.191),.276,.216,.019,'metal',n=24,bv=.004)

def mount_pack():
 # A protected spherical seat and a bonded stack between its upper cup
 # and the beam. The joint and the crush height are separate movements.
 a=pads.JOINT
 b=pads.BEAM
 # Convex trunnion over the dished seat. A folded dust boot protects
 # the compression stack. A ring of keeper blocks captures its flange.
 cyl((0,0,a+.029),.205,.073,'titanium',Z,20,.016)
 cyl((0,0,(a+b)/2+.022),.283,b-a-.044,'rubber',Z,20,.009)
 for z,r in [(a+.053,.298),(a+.079,.308),(a+.105,.318)]:
  cyl((0,0,z),r,.016,'rubber',Z,20,.006)
 for z,r in [(a+.04,.286),(b-.019,.342)]:
  cyl((0,0,z),r,.016,'metal',Z,24,.004)
 cyl((0,0,b-.007),.362,.022,'steel',Z,24,.004)
 for ang in (45,135,225,315):
  with frame(turn=ang):
   box((.335,0,b-.013),(.065,.131,.043),'tungsten',.006,.014)

def carriers(d,side=0):
 import kit
 parent=kit.PART
 for cell in pads.cells(d,side):
  with frame((cell.x,cell.y,0)):
   part(cell.part(parent))
   sole(cell,side)
   part(cell.part(parent,True))
   mount_pack()
   part(parent)
   # Pressure cap spreads the reaction into the junction of the two spars.
   cyl((0,0,.302),.371,.031,'tungsten',Z,20,.005)

def girder(x0,x1,y,width=.22,height=.126):
 # Web, lower flange and bright upper edge of a welded box section.
 x=(x0+x1)*.5
 l=x1-x0
 box((x,y,.291+height*.5),(l,width*.72,height),'silt',.011,.028)
 for z in [.302,.291+height-.011]:
  box((x,y,z),(l,width,.027),'steel',.006,.026)

def rail(x,y,length,z=.372):
 # Recess the rail behind its two end keepers. The screw heads finish
 # at x, the original limit of the shoe even when the leaves are folded.
 # Fold the upper edge back out to the full clipped footprint.
 rows=[(x-(.152+inset)/2+u,y+v,z+h)
       for h,inset in ((-.0815,.018),(.053,.018),(.0815,0))
       for u,v in cut(.152-inset,length,.049)]
 geom(rows,sides(8)+[tuple(8+i for i in q) for q in sides(8)]+
      [tuple(reversed(range(8))),tuple(range(16,24))],'iron',.008)
 for j in (-1,1):
  v=y+j*(length*.5-.158)
  box((x-.066,v,z-.009),(.112,.193,.131),'tungsten',.012,.034)
  fastener((x-.0075,v,z),X,.039)
 # A single short flash is legible above the separate tread markers.
 plate([(x-.004,y+t,z+q) for t,q in cut(.526,.106,.017)],'mustard',.019,.003,X)
 for k in (-1,0,1):
  v=y+k*.146
  plate([(x-.001,v+t,z+q) for t,q in [(-.067,-.036),(.008,-.036),(.067,.036),(-.008,.036)]],
        'iron',.004,0,X)

def crossdeck(d,side):
 # Longitudinal stringers sit over the load sockets. Recess both
 # parking channels so the stays can nest below the well roof.
 l=d['halfLength']
 cells=list(pads.cells(d,side))
 xx=sorted({c.x for c in cells})
 yy=sorted({c.y for c in cells})
 a=.162 if side else -d['halfPad']+.239
 b=(d['halfPad']-d['hingeOffset'] if side else d['halfPad'])-.239
 for x in xx:
  with frame((x,0,0),turn=90):
   girder(-l+.216 if not side else -1.166,l-.216 if not side else 1.166,0,.401,.122)
   if side:
    box((0,0,.298),(2*l-.274,.246,.026),'metal',.007,.043)
 for y in yy:
  if side and abs(y)>=1.2:
   box(((a+b)*.5,y,.297),(b-a,.318,.027),'steel',.006)
  else:
   # Extend the two inner nose spars into the back of the guard.
   reach=.117 if not side and abs(y)<1.2 else 0.
   girder(a-reach,b+reach,y,.368,.119)
 if side:
  # Open central bay with triangular ribs running from hinge to spar.
  for j in (-1,1):
   girder(.159,b-.335,j*1.039,.332,.15)
   girder(1.136,b-.382,j*1.968,.206,.164)
   for x0,x1 in zip([.397,*xx],[*xx,b+.075]):
    bar((x0,j*.052,.36),(x1,j*1.047,.36),.184,.119,'metal',.009)
   with frame(((.176+b-.331)/2,j*l,0),turn=j*90):
    rail(0,0,b-.507)
  with frame((b-.082,0,0),turn=90):
   girder(-1.176,1.176,0,.34,.132)
  rail(b+.239,0,2.426)
  for j in (-1,1):
   # The deep side cheeks carry the outer guard into the last two
   # crossmembers. Only the bridge under the return rollers is thin.
   bar((b-.365,j*1.947,.303),(b+.123,j*1.102,.303),.239,.031,'silt',.006)
   bar((b-.272,j*1.175,.379),(b+.062,j*1.039,.379),.17,.146,'metal',.013)
   box((b-.148,j*1.084,.371),(.489,.217,.158),'silt',.012,.052)
   box((b-.407,j*1.955,.388),(.413,.187,.184),'metal',.016,.057)
   bar((b-.163,j*1.045,.393),(b-.333,j*.677,.393),.20,.135,'steel',.012)
   box((.781,j*1.997,.352),(1.122,.152,.126),'metal',.014,.031)
   box((.864,j*1.162,.303),(.148,1.662,.03),'metal',.012,.027)
   # Seat each head on its own step: guard, girder flange, corner block.
   for x,z in ((.323,.4535),(1.272,.4575),(b-.48,.480)):
    fastener((x,j*2.001,z-.001),Z,.031)
   for x in xx:
    fastener((x,j*1.08,.441),Z,.046)
 else:
  for j in (-1,1):
   with frame((j*d['halfPad'],0,0),mirror=j):
    rail(0,0,2*l-1.221)
   with frame((0,j*l,0),turn=j*90):
    rail(0,0,2*d['halfPad']-1.221)
   for i in (-1,1):
    bar((i*(b-.52),j*2.438,.359),(i*(b+.123),j*1.906,.359),.204,.123,'silt',.014)
    bar((i*.45,j*1.512,.353),(i*2.35,j*.13,.353),.173,.121,'steel',.014)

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

def locks():
 # Capture the upper stay in a pair of bushed forged cheeks, boxed
 # back to the axle. The relief between the cheeks is the sweep of
 # the journal. The two opposing dogs only engage at full extension.
 x,z=pads.SEAT
 for j in [-1,1]:
  for offset in (-.233,.233):
   y=j*(pads.ROW+offset)
   with frame((0,y,0),pitch=90):
    prism([(.308,.771),(.402,.724),(.716,z-.117),(.537,z-.086),
           (.529,z+.088),(.59,z+.21),(.342,1.518),(.335,1.158)],-.064,.064,'silt',.021)
   ring((x,y,z),.161,.079,.121,'steel',Y,28,.01)
   ring((x,y+j*math.copysign(.064,offset),z),.128,.079,.035,'titanium',Y,28,.006)
   if offset>0:
    ring((x,y+j*.088,z),.111,.078,.038,'orange',Y,16,.005)
  box((.351,j*pads.ROW,.856),(.202,.477,.189),'metal',.016,.042)

def lock_pins(fixed,t):
 # Each rigid carrier holds the pins that retract in the same direction.
 # In the parked position the pins clear the central eye by 13 mm.
 x,z=pads.SEAT
 for k,label in pads.DOGS:
  part(fixed.removesuffix(' strut')+label)
  for i in (-1,1):
   for j in (-1,1):
    p=(i*x,j*pads.ROW+k*pads.dog(t),z)
    cyl(p,.069,.15,'rim',Y,20,.004)
 part(fixed)

def stay_track():
 # Parallel rails support a captive slide on each side of the frame.
 # Each slide lands against two positive stops at the loading end.
 lo=pads.DEPLOYED-pads.HINGE-.25
 hi=pads.stay(0)[0]-pads.HINGE+.217
 for j in (-1,1):
  for side in (-1,1):
   y=j*(pads.ROW+side*.336)
   girder(1.169,hi,y,.125,.197)
   box(((lo+hi)/2,y,.494),(hi-lo,.115,.058),'titanium',.008,.024)
   for x in [lo+.075,hi-.065]:fastener((x,y,.524),Z,.037)
  box(((lo+hi)*.5,j*pads.ROW,.302),(hi-lo,.642,.024),'black',.005,.058)
  for offset in (-.22,.22):
   box((lo+.039,j*(pads.ROW+offset),.432),(.088,.094,.239),'silt',.01,.018)
   box((hi-.023,j*(pads.ROW+offset),.438),(.052,.094,.241),'steel',.009,.011)

def runners():
 for j in (-1,1):
  for offset in (-.213,.213):
   y=j*(pads.ROW+offset)
   cyl((0,y,0),.145,.102,'metal',Y,28,.011)
   box((0,y,-.047),(.328,.097,.184),'silt',.016,.019)
  cyl((0,j*pads.ROW,0),.074,.512,'titanium',Y,24,.006)
  ring((0,j*(pads.ROW+.251),0),.103,.072,.029,'orange',Y,20,.005)

def stays():
 # The double-flanged box has enlarged forged ends. Upper and lower
 # bores pass through the entire head instead of terminating in a cap.
 length=pads.LENGTH
 for j in (-1,1):
  y=j*pads.ROW
  for x,r in [(0,.149),(-length,.132)]:
   ring((x,y,0),r,.083,.287,'titanium',Y,24,.008)
   for i in (-1,1):ring((x,y+i*.142,0),r-.009,.082,.02,'iron',Y,24,.005)
  mid=-length*.5
  box((mid,y,0),(length-.19,.24,.205),'tungsten',.015,.034)
  for i in (-1,1):
   box((mid,y,i*.125),(length-.189,.297,.058),'metal',.012,.025)
   box((mid,y+i*.117,0),(length-.23,.056,.209),'silt',.01,.015)
   box((mid,y+i*.145,0),(.56,.017,.126),'mustard',.005,.01)
   for dx in (-.17,0,.17):
    plate([(mid+dx+t,y+i*.155,q) for t,q in
           [(-.09,-.064),(-.005,-.064),(.09,.064),(.005,.064)]],
          'iron',.004,0,i*Y)
  for x in [-length+.293,-.293]:
   box((x,y,0),(.296,.314,.307),'steel',.022,.024)
   for dx in (-.075,.075):
    for dz in (-.054,.054):
     cyl((x+dx,y+j*.156,dz),.039,.02,'rim',Y,8,.005)

def flap(d,side):
 h=d['hingeHeight']
 with frame((0,0,-h),mirror=side):
  knuckles(d,True)
  carriers(d,side)
  crossdeck(d,side)
  stay_track()

def brace(d,side,t,label):
 x,a=pads.stay(t)
 with frame((0,0,-d['hingeHeight']),mirror=side):
  with frame((x-d['hingeOffset'],0,pads.LOW)):
   part(label+' slide')
   runners()
   part(label+' stay')
   with frame(roll=math.degrees(a)):stays()

def nose_support(l,p):
 # A chamfered casting tapers from behind the trunnion flange down into
 # the crossmember. Keep the face of the journal and both foot bolts clear.
 y=l-.289
 box((1.257,y,.486),(1.97,.462,.291),'tungsten',.02,.07)
 for x in (.513,2.082):fastener((x,y,.633),Z,.052)
 def section(x,centre,bottom,top,width):
  return [(x,centre+v,(bottom+top)/2+h) for v,h in cut(width,top-bottom,.044)]
 loft(section(.375,1.538,p-.117,p+.235,.302),
      section(1.918,y,.509,.659,.336),'metal',.016)
 bar((.31,1.553,p-.329),(.875,y,.531),.197,.169,'titanium',.016)

def shoe(d,t=1):
 import kit
 # Fabricate relative to the ankle. The nose counter-rotates as a
 # unit. Only the narrow central saddle turns with a main strut.
 nose='hingeOffset' not in d
 l,p=d['halfLength'],d['padDrop']
 with frame((0,0,-p)):
  carriers(d)
  if nose:
   w=d['halfPad']
   crossdeck(d,0)
   for i in (-1,1):
    for j in (-1,1):
     with frame(m=basis(i*X,j*Y,Z)):nose_support(l,p)
   for y in [-.896,0,.896]:
    box((-1.46,y,.447),(1.891,.252,.184),'tungsten',.024,.075)
    for x in [-2.181,-.719]:fastener((x,y,.541),Z,.044)
  else:
   w=d['hingeOffset']
   lock_pins(kit.PART,t)
   for y in (-1.3867,0,1.3867):girder(.159-w,w-.159,y,.303,.156)
   for i in [-1,1]:
    with frame((i*w,0,0),mirror=i):knuckles(d,False)
    with frame(mirror=i):locks()
    box((i*.343,0,.419),(.272,2*l-.125,.242),'steel',.018,.042)
    for y in [-.954,-.31,.31,.954]:fastener((i*.366,y,.544),Z,.048)
   box((0,0,.382),(.276,2*l-.109,.178),'iron',.021,.049)
   for j in (-1,1):
    with frame((0,l*j,0),turn=j*90):rail(0,0,1.074,.401)
  for j in [-1,1]:
   a,b=(-w+.305,1.735) if nose else (-.519,.519)
   with frame((0,j*1.462,0),pitch=90):
    prism([(a,.354),(b,.354),(b,.467),(.389,p+.138),(.24,p+.312),
           (-.24,p+.312),(-.389,p+.138),(a,.66)],-.111,.111,'silt',.028)
   if nose:
    # Follow the two different cheek slopes. Both ends of the rib land
    # on the web, inboard of the heel and behind the bearing cap.
    for x,h in ((a,.66),(b,.467)):
     s=math.copysign(1,x)
     edge=[(.398*s,p+.103),(x-.148*s,h-.007),(x-.258*s,h-.079),(.398*s,p-.037)]
     plate([(u,j*1.651,v) for u,v in edge],'rim',.116,.012,Y*j)
   else:
    for i in [-1,1]:
     # Paired longitudinal load rails and tapered gussets seat the
     # transverse axle on all nine knuckles on each side.
     with frame((i*.405,0,0),turn=90,pitch=90):
      prism([(j*.384,.529),(j*1.923,.529),(j*1.923,.689),(j*1.524,p-.061),
             (j*1.305,p-.061),(j*1.276,.684),(j*.684,.627)],-.099,.099,'metal',.021)
     bar((i*.35,j*.509,.556),(i*.35,j*1.269,.621),.173,.12,'titanium',.019)
   bearing(j,p,.539 if nose else .49)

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
   shoe(d,t)
   if not nose:
    for i,label in [(-1,' inboard'),(1,' outboard')]:
     part(fixed+label)
     with frame((i*d['hingeOffset'],0,d['hingeHeight']-d['padDrop']),roll=-tilt):
      flap(d,i)
      brace(d,i,t,fixed+label)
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
  if k==0:
   # Part of the folded nose shoe now reaches over the accommodation
   # extension. Unmap its rigid fabrication points before the hull loft
   # so the ankle, tread and shoe always rotate as a single assembly.
   for (label,*_),(verts,_,_) in data.items():
    if label.startswith(pads.PREFIX+'Nose'):
     for i,(u,v,h) in enumerate(verts):
      verts[i]=(u,-module_station(-v+SHIFT),h)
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
  # The first plates give way to the rounded heel over the hinge.
  import ramp_crest
  ramp_crest.leaf()
  T=ramp_crest.RUN;pitch=(L-.18-T)/11
  box((0,(L-.24+T)*.5,-.14),(W,L-.24-T,.278),'steel',.035)
  for k in range(11):
   y=T+(k+.5)*pitch
   # The folding toe plate replaces the tread of the last bay.
   tread=k<10
   if tread:box((0,y,.009),(W-.21,pitch-.025,.035),'walk' if k%3 else 'deck',.009,.055)
   for i in [-1,1]:
    for j in range(3 if tread else 0):box((1.26*i,y+(j-1)*.12,.033),(.78,.036,.032),'grip',.007)
    # Matched tyre tracks for the carrier and an unobstructed, ribbed
    # outboard lane to either side for wider loads and accompanying crew.
    for j in (-1,0,1) if tread else ():
     box((i*2.324,y+j*.112,.032),(.852,.032,.026),'grip',.006,.014)
    if tread:box((i*(EDGE-.117),y,.032),(.066,.381,.013),'safety',.004)
    box((i*(EDGE+.076),y,.009),(.126,.399,.04),'iron',.005,.037)
    if k%3==0:
     box((i*(EDGE+.076),y,.032),(.061,.204,.017),'amberL',.004,.018)
    else:
     for j in [-1,1]:fastener((i*(EDGE+.076),y+j*.103,.027),Z,.023)
  for i in [-1,1]:
   # The longitudinal side sill joins the clevis below the driving plane.
   a,b=T,L*.9765
   box((i*(EDGE+.035),(a+b)/2,-.187),(.278,b-a,.331),'steel',.023,.056)
   box((i*(EDGE+.087),T/2+.02,-.187),(.174,T,.331),'steel',.012)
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
  import ramp_toe
  ramp_toe.leaf()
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
 from ramp_motion import toe
 (y,z),pitch=toe(0. if flight else 1.)
 with frame((0,67+y,-2.5+z),pitch=math.degrees(pitch)):ramp_toe.flap()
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
