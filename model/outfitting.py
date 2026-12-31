"""Intrepid's recessed optical tips and interchangeable dorsal mission cartridges."""
from kit import *
from hull import grill
from press import fillet,spun,aperture
from interior import fbox
from share import shared
from hardware import slab,barrel,sections
from hatches import outline
from mathutils import Matrix
M=SPEC['magazine']
TIP=SPEC['tip']
HINGES={}
N=math.isqrt(M['perDoor'])
assert N*N==M['perDoor']
CELL=[(i-(N-1)*.5) for i in range(N)]

def emitters():
 for side in [-1,1]:
  part('Airframe / Tip emitters / '+('Port' if side<0 else 'Starboard'))
  with frame((side*TIP['offset'],TIP['front'],1.25),mirror=side):
   # Continuation of the chine with a shallow, square aperture sunk into its leading face.
   base=[tuple(p) for p in TIP['outline']]
   prism(base,-.633,.633,'black',.037)
   for up in [-1,1]:
    with frame(m=basis(X,Y,Z*up)):
     edge=[(-.823,.137),(.674,.137),(.939,.561),(1.119,3.231),(1.119,9.074),(.758,10.094),
           (-1.069,10.094),(-1.069,1.552)]
     loft([(x,y,.51) for x,y in edge],[(x*.865,y+.118,.76+min(y/4,1)*.392) for x,y in edge],'iron',.034)
     for start,end,mat in [(.216,1.229,'tungsten'),(1.269,4.017,'tile'),(4.054,7.827,'shell'),(7.891,9.979,'silt')]:
      h=lambda t:.811+.098*min(t,4.19)
      w=lambda t:min(.958,.632+.122*t)
      a=w(start);b=w(end)
      metal=[(-a*.72,start),(.66*a,start),(a,start+.215),(b,end-.193),(b*.78,end),(-b,end),(-a,start+.13)]
      points=[(x,y,h(y)) for x,y in metal]
      plate(points,mat,.092,.024,Z)
     with frame((0,.834,.903),pitch=5.59):
      box((0,0,.012),(.859,.288,.055),'steel',.016,.034)
      for j in range(3):
       box((.184*(j-1),-.017,.047),(.141,.111,.018),'ochre' if j==0 else 'tungsten',.006)
     with frame((0,2.774,1.102),pitch=5.6):
      grill((0,0,.011),1.028,1.751,8)
      for i in [-1,1]:box((.589*i,0,.041),(.077,1.593,.074),'metal',.01)
     bar((-.56,4.714,1.238),(.781,5.206,1.238),.184,.025,'oxide',.005)
     bar((-.56,5.033,1.238),(.781,5.526,1.238),.071,.027,'primer',.005)
     for j in range(6):
      box((.586,6.141+j*.228,1.233),(.313,.127,.057),'metal',.011,.025)
    with frame((0,.134,.53*up)):
     fbox((0,0,0),1.731,.199,.537,'iron',.027,.066)
     fbox((0,-.268,0),1.482,.109,.087,'tungsten',.012,.031)
     for i in [-1,1]:fastener((.68*i,-.31,0),-Y,.037)
   # The optics remain behind the perimeter guard. Nothing projects from the centre.
   for w,h,y,d,m,b in [(1.58,1.035,.067,.193,'steel',.126),(1.531,.788,-.022,.116,'tungsten',.142),
       (1.379,.662,-.077,.064,'void',.143),(1.235,.482,-.102,.061,'patinated',.097),
       (1.118,.405,-.135,.027,'black',.09),(1.043,.293,-.15,.021,'sensor',.079),(.898,.171,-.164,.012,'void',.052)]:
    fbox((0,y,0),w,h,d,m,min(.018,d*.31),b)
   # Dark optical baffle and linked trim with a deep cobalt collector.
   for j in [-1,1]:
    with frame(mirror=j):
     fbox((.286,-.179,0),.219,.072,.026,'visor',.005,.021)
     fbox((.292,-.197,0),.142,.022,.016,'dim',.003,.007)
     for k in range(3):
      box((.394+.027*k,-.193,0),(.016,.021,.092),'tungsten',.002)
     for z in [-.112,.112]:
      bar((.144,-.172,z),(.388,-.172,z),.028,.013,'brass',.002)
   for r,t,depth,m in [(.192,.164,-.174,'iron'),(.162,.147,-.188,'tungsten'),(.146,.121,-.196,'black'),(.121,.108,-.206,'brass'),(.099,.087,-.206,'dim')]:
    ring((0,depth,0),r,t,.026,m,Y,24,.003)
   cyl((0,-.19,0),.114,.019,'visor',Y,24)
   orb((.0,-.201,0),(.084,.023,.084),'sensor',28,18)
   cyl((0,-.225,0),.038,.013,'cyanL',Y,24,.001)
   for k in range(10):
    with frame(roll=k*36):
     box((0,-.219,.156),(.031,.029,.023),'patinated',.003,.003)
   for z in [-.248,.248]:
    for k in range(8):
     box((-.323+k*.092,-.131,z),(.061,.046,.025),'tungsten',.003)
   for i in [-1,1]:
    with frame(mirror=i):
     fbox((.813,-.056,0),.166,1.018,.404,'metal',.024,.063)
     fbox((.813,-.263,0),.085,.535,.047,'carbon',.009,.024)
     for z in [-.38,.38]:fastener((.811,-.263,z),-Y,.034)
     for z in [-.303,.303]:
      box((.51,-.128,z),(.184,.088,.038),'tungsten',.009)
     bar((.846,.174,.323),(1.066,2.895,.416),.161,.233,'steel',.022)
     bar((.83,.19,-.333),(1.066,2.873,-.479),.172,.217,'metal',.024)
   for j in range(5):
    y=3.336+j*1.217
    box((1.053,y,0),(.218,1.174,1.573),'iron',.039,.067)
    box((1.151,y,0),(.093,1.036,.929),'carbon',.021,.047)
    for k in range(4):
     with frame((1.193,y-.324+k*.229,0),roll=-17):
      box((0,0,0),(.071,.104,.796),'tungsten',.008)
    for up in [-1,1]:box((1.168,y,.64*up),(.117,.961,.116),'silt',.013)
   for y in [2.998,8.427]:
    box((1.162,y,.565),(.182,.541,.116),'navR' if side<0 else 'navG',.022)
   with frame((1.064,1.706,0),turn=-94.12):
    fbox((0,0,0),1.604,.571,.123,'tile',.016,.074)
    label('BEAM   /   0'+('1' if side<0 else '2'),(0,.065,0),.111,'primer',X*side,Z,1,.157)

def round_model(n):
 # Inert exterior envelopes share the ship's nominal length.
 part(f'Machinery / Magazine / Round {n:02d}')
 shared('Round',round_body)
def round_body():
 h=M['missileLength']
 tube((0,0,0),(0,0,h-.347),.168,'shell',32,.168,.008)
 for z,m in [(.042,'steel'),(.193,'metal'),(.337,'oxide'),(1.309,'iron'),(1.386,'ochre'),(1.556,'metal')]:
  cyl((0,0,z),.17,.043,m,Z,32,.004)
 profile=[(.347,.168),(.281,.164),(.181,.145),(.089,.112),(.031,.071),(.006,.035),(0,.002)]
 for (a,r),(b,t) in zip(profile,profile[1:]):tube((0,0,h-a),(0,0,h-b),r,'tungsten' if a<.082 else 'primer' if a<.185 else 'oxide' if a<.31 else 'iron',32,t)
 cyl((0,0,h-.031),.074,.009,'tungsten',Z,24)
 for k in range(4):
  with frame(turn=90*k):
   box((0,.164,.833),(.019,.015,.761),'silt',.003)
   box((0,.172,1.145),(.055,.013,.056),'carbon',.003)
def cover(side,row,i,station):
 # Each of the four lids moves as a parented assembly about its actual outboard knuckle.
 w,d=M['doorSpan'];pivot=(side*w,station+d*row*.5,5.763)
 group='Airframe / Magazine / Lid '+str(i).zfill(2)
 bay=BAYS[(i-1)//4]
 pin=.034
 HINGES[group]=(side,((w+.096)*side,pivot[1],pivot[2]+pin+bay['rise']))
 part(group)
 with frame(pivot,mirror=side):
  with frame((-w*.5,0,0)):
   fillet((0,0,-.062),w-.031,d-.043,.137,.081,'black',.012)
   # Faceted armour pressing: one broad bevel round a flat, quiet field.
   slab(w-.043,d-.046,.13,-.042,.09,'tile',.004,.038)
   geom([(x,y,.0906) for x,y in cut(w-.34,d-.34,.11)],[tuple(range(8))],'shell')
   with frame((0,0,.0)):outline(w-.322,d-.322,.116,.0909,.011,'black')
   fillet((0,0,-.125),w-.112,d-.124,.039,.064,'iron',.009)
   for a in CELL:
    for j in CELL:
     x=a*M['pitch'][0];y=j*M['pitch'][1]
     cyl((x,y,-.16),.262,.066,'black',Z,20,.011)
     ring((x,y,-.206),.219,.178,.043,'tungsten',n=24,bv=.004)
     cyl((x,y,-.186),.143,.03,'ceramic2',Z,24,.006)
   with frame((-w*.5+.36,d*.5-.31,0)):
    label(str(i).zfill(2),(0,0,.092),.15,'stencil',X*side,-Y,1,.03,.3)
   box((-w*.5+.36,d*.5-.42,.0916),(.2,.014,.002),'mustard')
   # A single recessed latch on the free edge.
   for q,l,z,m in ((.07,.36,.0912,'black'),(.044,.31,.0922,'tungsten')):
    geom([(x-w*.5+.105,y,z) for x,y in cut(q,l,.014)],[tuple(range(8))],m)
  for s in [-1,1]:
   box((-.012,d*.341*s,.044),(.238,.158,.085),'navy',.012,.03)
   cyl((.096,d*.341*s,pin),.056,.197,'steel',Y,24,.005)
   cyl((.096,d*.341*s,pin),.03,.205,'black',Y,16)
def attach_lids():
 for name,(side,pivot) in HINGES.items():
  pivot=(pivot[0],aft_station(pivot[1]),pivot[2])
  c=col(name)
  root=bpy.data.objects.new('Launch door '+name[-2:],None)
  for obj in list(c.objects):
   obj.parent=root;obj.matrix_parent_inverse=Matrix.Translation(-(MIRROR@V(pivot)))
  c.objects.link(root)
  root.empty_display_size=.133;root.location=MIRROR@V(pivot)
  root['side']=side
  root['motion']='Local Y axis • mirrored outer hinges'
def doors(value):
 for name,(side,pivot) in HINGES.items():
  root=bpy.data.objects['Launch door '+name[-2:]]
  root.rotation_euler.y=radians(value*side*102)
def launch_cell():
 ring((0,0,4.208),.244,.215,2.339,'iron',n=28,bv=.006)
 for z in [3.157,3.483,4.21,4.986,5.298]:
  ring((0,0,z),.273,.211,.082,'steel' if z<5 else 'tungsten',n=28,bv=.008)
 for z in [3.412,4.243,4.932,5.363]:
  ring((0,0,z),.257,.222,.03,'metal' if z<5 else 'steel',n=28,bv=.003)
 ring((0,0,5.397),.266,.214,.041,'rim',n=28,bv=.004)
 # Four plain cleats hold a sealed fly-through cap on every cell.
 for m in range(4):
  with frame(turn=90*m+45):
   box((.262,0,5.385),(.06,.07,.08),'steel',.006,.014)
 barrel([(5.36,.2135),(5.402,.2135),(5.413,.196),(5.4135,.03),(5.4135,.004)],'shell',32,Z)
 for a in (0,90):
  with frame(turn=a+45):box((0,0,5.4142),(.37,.0065,.0016),'black')
 with frame(turn=20):box((0,-.172,5.4142),(.045,.012,.002),'mustard')
 cyl((0,0,3.061),.206,.066,'void',n=24)
BAYS=SHIP['missionBays']
COMPACT=M['perDoor']==4
SURVEY=1. if COMPACT else 1.27

def loadout():
 if COMPACT:return ['missiles']+['blank']*(len(BAYS)-1)
 variants=os.environ.get('INTREPID_LOADOUT',','.join(slot['default'] for slot in BAYS)).lower().split(',')
 if len(variants)!=len(BAYS) or any(key not in ('missiles','survey') for key in variants):
  raise ValueError('INTREPID_LOADOUT takes one missiles or survey entry per bay (A, B, C), separated by commas')
 return variants

def magazine(*,exchange=False):
 # The viewer and its camera map need both fits. Prints use just the
 # installed cartridge, regardless of how duplicate parts are stored.
 for index,(bay,choice) in enumerate(zip(BAYS,loadout())):
  slot=bay['id']
  y=module_station(bay['station'])
  if COMPACT and index==0:y=M['station']
  with frame((0,0,bay.get('rise',0))):
   if choice=='blank':
    part('Airframe / Blank insert')
    box((0,y,5.531),(4.557,5.428,.24),'tile',.032,.126)
    continue
   coaming(slot,y)
   if choice=='missiles' or exchange:missiles(slot,index,y)
   if choice=='survey' or exchange:
    from survey_payload import survey
    part('Airframe / Survey '+slot)
    with frame((0,y,0)):
     # Retract the optical head on the flush deck, leaving the
     # electronics on the same mounting points as the standard cartridge.
     inset=.054
     # The instrument fills the same opening as four launch covers.
     grow=Matrix.Diagonal((SURVEY,SURVEY,1,1))
     def fitted():
      with frame(m=grow):survey(inset)
     shared('Survey instrument',fitted)
     with frame(m=grow):label(slot,(.412,1.475,5.817-inset),.141,'mustard',X,-Y,1,.128,.145)

def missiles(slot,index,y):
 w,d=M['width'],M['length'];h=M['roof']-M['base']
 sw,sl=M['doorSpan'];dx,dy=M['pitch']
 with frame((0,y,0)):
  part('Machinery / Magazine / Containment '+slot)
  box((0,0,M['base']+.067),(w,d,.134),'iron',.022,.046)
  for s in [-1,1]:
   box((s*(w/2-.048),0,4.239),(.092,d,2.501),'steel',.019,.034)
   box((0,s*(d/2-.046),4.239),(w-.093,.092,2.501),'iron',.019,.034)
   # A gasket ledge closes the seam below the outer edge of the covers.
   box((0,s*(d/2-.115),5.508),(w-.2,.12,.03),'black',.004)
   for t in [-1,1]:
    box((s*(w/2-.125),t*(d/2-.138),4.246),(.117,.139,2.462),'tungsten',.017,.015)
  box((0,0,(M['roof']+M['base'])/2),(.086,d-.202,h),'iron',.009)
  box((0,0,(M['roof']+M['base'])/2),(w-.202,.094,h),'metal',.009)
  for j in [-1,1]:
   for i in [-1,1]:
    bay=index*4+1+(1 if j==1 else 0)*2+(1 if i==1 else 0)
    with frame((i*sw/2,j*sl/2,0)):
     for row,ky in enumerate(CELL):
      for col,kx in enumerate(CELL):
       n=M['perDoor']*(bay-1)+1+col+row*N
       with frame((kx*dx,ky*dy,0)):
        part(f'Machinery / Magazine / Cells {bay:02d}')
        shared('Launch cell',launch_cell)
        with frame((0,0,3.198)):round_model(n)
 part('Machinery / Magazine / Frame '+slot)
 with frame((0,y,5.475)):
  box((0,0,.03),(.112,d,.216),'metal',.006)
  box((0,0,.03),(w,.112,.216),'metal',.006)
  # Perimeter seals underlap the lid edges, closing the sightline to the
  # cartridge floor while leaving the surrounding sockets interchangeable.
  for s in (-1,1):
   box(((sw+.009)*s,0,.057),(.158,d-.01,.162),'black',.005)
   box((0,(sl+.009)*s,.057),(2*sw-.14,.158,.162),'black',.005)
   # A narrow crown fills the last gap up to the rubber shoe, clear
   # of the deeper stiffening plate on the underside of each leaf.
   box((sw*s,0,.144),(.092,2*sl+.092,.014),'black',.002)
   box((0,sl*s,.144),(2*sw-.092,.092,.014),'black',.002)
   # The cut corners of the pressed leaves land on clipped corner webs.
   for t in (-1,1):
    web=[(t*(sw-u),s*(sl-v)) for u,v in ((.058,.058),(.203,.058),(.058,.203))]
    prism(web if t==s else web[::-1],-.024,.118,'black',.003)
 for j in [-1,1]:
  for i in [-1,1]:cover(i,j,1+index*4+(2 if j==1 else 0)+(1 if i==1 else 0),y)

def coaming(slot,y):
 w,d=M['width'],M['length']
 sw,sl=M['doorSpan']
 part('Airframe / Magazine / Coaming '+slot)
 with frame((0,y,5.475)):
  for s in [-1,1]:
   box((s*(w/2+.095),0,.026),(.379,d+.663,.25),'iron',.032,.093)
   box((0,s*(d/2+.033),.023),(w+.096,.292,.207),'steel',.031,.061)
   box((0,s*(d/2+.061),.146),(w-.287,.136,.125),'tungsten',.017,.03)
   box((0,s*(d/2+.061),.2095),(w-.62,.018,.003),'mustard')
   for k in range(6):
    yy=(k-2.5)*(d+.188)/6
    box(((w/2+.171)*s,yy,.174),(.133,d/6-.032,.161),'silt',.021,.058)
    box(((w/2+.171)*s,yy,.252),(.089,.387,.014),'metal',.003)
   for k in [-1,1]:
    for m in [-1,1]:
     # Knuckles occupy free portions of the pin line beside the moving barrels.
     for off in [-.16,.16]:
      yy=k*sl*.5+m*(sl*.341+off)
      box(((sw+.107)*s,yy,.227),(.098,.097,.24),'iron',.013,.016)
      cyl(((sw+.096)*s,yy,.322),.054,.107,'tungsten',Y,24,.005)
