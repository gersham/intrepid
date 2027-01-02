"""Removable P1/S1 surface equipment. Local +Y faces the centre aisle.

A machined sill couples each pair of vehicle stands to the four existing
container seats. The field kit leaves in one piece for a trade charter.
"""
from interior import *
from atelier import lathe
from fieldrig import vehicle, link, operator
from robots import _ram as ram, _optic as optic
import trailbike


def casting(rows,mat,bevel=.012):
 """Ruled, chamfered armour sections (height, x, y, width, depth, corner)."""
 rings=[[(x+u,y+v,z) for u,v in cut(w,d,c)] for z,x,y,w,d,c in rows]
 n=len(rings[0])
 faces=[tuple(i*n+j for j in face) for i in range(len(rings)-1) for face in sides(n)]
 faces.extend([tuple(reversed(range(n))),tuple(range(n*(len(rings)-1),n*len(rings)))])
 geom([p for ring in rings for p in ring],faces,mat,bevel)


def pivot(p,r,w,mat='steel'):
 # The output flange and its indexing ring face the outside of the limb.
 with frame(p):
  lathe((0,0,0),[(-w*.5,r*.83),(-w*.42,r),(w*.38,r),(w*.5,r*.89),
                (w*.5,r*.68),(w*.44,r*.63)],mat,X,18)
  cyl((w*.477,0,0),r*.63,w*.12,'black',X,20)
  cyl((w*.55,0,0),r*.39,.019,'metal',X,14,.004)
  cyl((w*.55+.01,0,0),r*.18,.01,'void',X,6)
  for j in range(5):
   t=tau*j/5
   cyl((w*.5+.002,r*.776*cos(t),r*.776*sin(t)),r*.059,.007,'nickel',X,6)


def leg(armour,side):
 # Bent ankle and tapering shin. Sole, ankle, knee and hip are on the same load path.
 paint='shell' if armour else 'safety'
 trim='teal' if armour else 'iron'
 with frame((.38,0,0)):
  link("foot",(0,-.092,.306),side)
  for y,d in [(-.21,.248),(.148,.354)]:
   box((0,y,.043),(.388,d,.086),'rubber',.012,.055)
   box((0,y,.099),(.408,d+.013,.056),'steel',.012,.047)
   for x in (-.126,0,.126):
    box((x,y+d/2,.051),(.081,.024,.054),'grip',.004)
  casting([(.115,0,0,.391,.661,.072),(.159,0,.008,.396,.664,.066),
           (.249,0,-.042,.345,.423,.076),(.28,0,-.089,.294,.31,.069)],paint)
  box((0,.297,.166),(.138,.058,.073),'metal',.008,.021)
  ankle=(0,-.092,.306)
  pivot(ankle,.126,.357)
  link("shin",(-.026,.114,.803),side)
  pivot((-.026,.114,.803),.144,.356,'metal')
  bar(ankle,(-.026,.114,.803),.178,.174,'black',.019)
  for x in (-.121,.121):
   ram((x,-.152,.277),(x,.035,.796),.043)
  casting([(.347,0,-.081,.265,.293,.061),(.421,0,-.075,.349,.346,.068),
           (.666,-.017,.05,.376,.361,.071),(.747,-.025,.087,.316,.283,.06)],paint)
  with frame((0,.142,.537),pitch=-23):
   fbox((0,0,0),.109,.252,.041,'iron',.008,.024)
   fbox((0,.021,.012),.059,.164,.013,'black',.002,.014)
   for i in range(4):box((0,.031,-.043+i*.036),(.046,.012,.012),'titanium')
  casting([(.664,-.024,.212,.236,.165,.041),(.784,-.024,.248,.327,.203,.056),
           (.954,-.035,.215,.343,.185,.064),(.982,-.037,.199,.259,.138,.04)],trim)
  for x in (-.097,.052):fastener((x,.323,.916),Y,.013)
  link("thigh",(-.103,-.079,1.36),side)
  bar((-.026,.097,.812),(-.102,-.071,1.342),.184,.216,'black',.019)
  ram((.095,.039,.843),(.045,-.174,1.327),.057,'titanium')
  casting([(.918,-.055,.059,.247,.234,.059),(1.026,-.063,.029,.345,.354,.057),
           (1.233,-.088,-.057,.364,.363,.072),(1.28,-.092,-.058,.307,.261,.065)],paint)
  with frame((-.071,.173,1.117),pitch=22):
   box((0,0,0),(.177,.035,.158),trim,.01,.031)
   box((0,.019,.033),(.128,.009,.019),'paint')
  pivot((-.103,-.079,1.36),.169,.283,trim)


def chassis(armour):
 link("body")
 for i in (-1,1):
  with frame(mirror=i):leg(armour,i)
 link("body")
 casting([(1.128,0,-.067,.303,.327,.07),(1.31,0,-.057,.579,.52,.135),
          (1.468,0,-.06,.581,.544,.121)],'iron')
 fbox((0,.195,1.347),.291,.19,.066,'shell' if armour else 'safety',.012,.043)
 for i in range(3):cyl((0,-.075,1.469+.048*i),.253-i*.012,.051,'black' if i!=1 else 'titanium',Z,20)
 for i in (-1,1):
  ram((i*.195,.013,1.381),(i*.261,.139,1.713),.042)
  hose([(i*.304,-.156,1.277),(i*.378,-.265,1.403),(i*.253,-.304,1.59),(i*.246,-.279,1.814)],.03,'rubber',10)


def fork():
 # Back-to-back hook jaws, parked with the tips down and inside the rack.
 pivot((0,0,0),.109,.209,'safety')
 for k in (-1,1):
  with frame(m=basis(Y,-Z,X*k)):
   prism([(-.036,.032),(.071,.029),(.141,.179),(.143,.367),(.124,.421),
          (.078,.403),(.066,.233),(-.017,.145)],.035,.086,'safety',.011)
   prism([(.065,.221),(.082,.247),(.093,.41),(.069,.409)],.034,.09,'metal',.005)
 bar((0,-.044,-.031),(0,-.168,-.335),.109,.075,'steel',.011)
 box((0,-.141,-.346),(.169,.121,.067),'metal',.01,.016)


def industrial():
 chassis(False)
 # Loader trunnions tie both lift arms to the spine behind the open pilot cage.
 casting([(1.481,0,-.074,.648,.625,.086),(1.621,0,-.034,.837,.734,.137),
          (1.692,0,-.075,.81,.659,.089)],'safety')
 box((0,-.391,2.001),(.819,.331,.884),'black',.026,.079)
 cyl((0,-.151,2.181),.151,1.381,'metal',X,16)
 # Reclined seat, harness, twin sticks and toe board are visible through the cage.
 with frame((0,-.051,1.722)):
  box((0,.035,0),(.482,.429,.105),'grip',.029,.07)
  with frame((0,-.133,.287),pitch=9):
   fbox((0,0,0),.436,.578,.117,'rubber',.023,.08)
   fbox((0,-.043,.342),.268,.186,.136,'grip',.019,.046)
   for i in (-1,1):
    bar((i*.131,.066,.255),(i*.048,.083,-.193),.059,.022,'strap',.004,Y)
    fbox((i*.071,.091,-.129),.066,.069,.018,'metal',.003,.008)
  for i in (-1,1):
   fbox((i*.249,.094,.126),.092,.167,.286,'steel',.017,.031)
   tube((i*.241,.149,.16),(i*.223,.229,.305),.022,'black',10)
   cyl((i*.223,.229,.303),.024,.019,'orange',Z,10)
   with frame((i*.135,.43,-.257),pitch=-20):
    box((0,0,0),(.189,.203,.05),'metal',.006,.024)
    for j in (-1,0,1):box((0,j*.047,.028),(.141,.018,.01),'rubber')
 for i in (-1,1):
  with frame(mirror=i):
   # Tubular roof arch with an unobstructed front entrance.
   path=[(.315,.271,1.593),(.342,.387,1.747),(.356,.401,2.229),
         (.307,.318,2.461),(.279,.159,2.571),(.291,-.245,2.559),(.353,-.442,2.28)]
   for a,b in zip(path,path[1:]):tube(a,b,.037,'safety',12)
   for p in path[1:-1]:orb(p,(.039,.039,.039),'safety',12,6)
   for z in (1.812,2.289):
    tube((.344,.38,z),(.351,-.316,z),.027,'safety',12)
   cyl((.355,.395,1.987),.044,.197,'grip',Z,12)
   cyl((.428,-.431,2.026),.132,.724,'brass',Z,16,.021)
   for z in (1.771,2.255):cyl((.428,-.431,z),.143,.057,'iron',Z,16)
   hose([(.424,-.431,2.319),(.424,-.381,2.499),(.623,-.315,2.503),(.672,-.081,2.329)],.038,'rubber',10)
   link("arm",(.571,-.129,2.19),i)
   pivot((.571,-.129,2.19),.241,.379,'safety')
   casting([(1.531,.659,.075,.183,.203,.053),(1.664,.658,.027,.292,.347,.057),
            (2.079,.633,-.107,.311,.349,.064),(2.18,.62,-.121,.274,.275,.053)],'safety')
   ram((.648,.119,1.579),(.637,.048,2.082),.048,'steel')
   pivot((.655,.091,1.549),.131,.305)
   bar((.655,.095,1.542),(.678,.468,1.136),.241,.216,'safety',.026)
   for k in (-1,1):
    bar((.655+k*.107,.15,1.603),(.67+k*.107,.522,1.196),.038,.079,'brass',.01)
   ram((.656,.176,1.596),(.675,.556,1.212),.042,'metal')
   hose([(.754,-.149,2.052),(.822,-.177,1.694),(.833,-.054,1.386),
         (.73,.166,1.222),(.707,.39,1.176)],.026,'rubber',9)
   with frame((.676,.485,1.121),pitch=-15):fork()
   link("body")
   sbox((.251,.209,2.593),.159,.108,.139,'iron',.032)
   fbox((.251,.283,2.593),.123,.067,.013,'silkL',.003,.015)
 for y,z in ((.407,2.221),(.157,2.567),(-.241,2.56)):
  cyl((0,y,z),.039,.631,'safety',X,14)
 fbox((0,.168,2.586),.317,.104,.11,'ink',.009,.029)
 label('MULE IV',(0,.226,2.592),.049,'paint',X,Z,1,.102,.235)
 cyl((0,-.139,2.61),.088,.064,'black',Z,14)
 cyl((0,-.139,2.671),.065,.057,'goldL',Z,14)


def gauntlet():
 casting([(1.112,.643,.272,.207,.199,.036),(1.29,.65,.202,.284,.322,.065),
          (1.554,.684,.052,.313,.305,.069),(1.665,.672,.014,.233,.26,.039)],'shell')
 with frame((.65,.327,1.341),pitch=-28):
  fbox((0,0,0),.221,.155,.049,'steel',.01,.024)
  for k in range(3):box((0,.029,.037-.039*k),(.145,.012,.015),'black')
 cyl((.643,.269,1.118),.126,.097,'metal',Z,16)
 fbox((.639,.298,1.017),.226,.168,.203,'iron',.012,.036)
 for k in range(4):
  x=.551+.056*k
  bar((x,.362,1.044),(x,.438,.947),.045,.061,'black',.009)
  bar((x,.438,.947),(x,.375,.884),.044,.057,'titanium',.009)
 bar((.553,.322,1.069),(.488,.407,.97),.069,.085,'black',.012)
 bar((.488,.407,.97),(.553,.431,.931),.065,.067,'metal',.009)


def shield():
 # Hinged shield with a rolled strike edge, replaceable face plates and a spine.
 with frame((.64,.455,1.49),turn=-20,pitch=6):
  with frame(m=basis(X,Z,Y)):
   rim=[(-.237,-.612),(.187,-.626),(.331,-.391),(.333,.417),
        (.184,.683),(-.141,.64),(-.30,.436),(-.311,-.439)]
   prism(rim,-.083,.014,'iron',.016)
   prism([(x*.94,y*.964) for x,y in rim],.012,.041,'shell',.012)
   prism([(-.274,-.427),(-.191,-.558),(.157,-.563),(.283,-.361),
          (.286,.157),(-.269,.337)],.04,.071,'teal',.009)
   prism([(-.288,.336),(.283,.149),(.285,.174),(-.286,.363)],.043,.071,'iron',.002)
   for i in (-1,1):
    for z in (-.39,.075,.414):fastener((i*.23,z,.071 if z<.3 else .043),Z,.014)
  fbox((0,-.102,.024),.116,1.033,.089,'black',.01,.033)
  label('07',(0,.074,-.11),.152,'paint',X,Z,1,.04)
  label('INTREPID',(0,.074,-.245),.039,'paint',X,Z,1,.16)


def boarding():
 chassis(True)
 casting([(1.48,0,-.062,.626,.557,.077),(1.687,0,-.08,.811,.735,.142),
          (2.144,0,-.129,.895,.604,.137),(2.526,0,-.18,.788,.557,.138)],'black')
 casting([(1.518,0,-.044,.486,.617,.099),(1.632,0,-.04,.663,.718,.141),
          (1.841,0,-.027,.78,.819,.177),(1.962,0,-.028,.758,.72,.109)],'teal')
 casting([(1.737,0,-.024,.623,.853,.156),(1.941,0,-.016,.935,.96,.167),
          (2.216,0,-.045,1.043,.859,.161),(2.447,0,-.072,.962,.701,.108),
          (2.541,0,-.079,.828,.641,.108)],'shell',.021)
 with frame((0,.399,1.972),pitch=13):
  fbox((0,0,0),.482,.318,.092,'iron',.015,.059)
  fbox((0,.043,.006),.429,.266,.04,'blueblk',.008,.059)
  for k in range(4):box((0,.073,.067-.039*k),(.29,.02,.016),'metal')
  label('INTREPID',(0,.065,-.079),.036,'paint',X,Z,1,.16)
 # Flush black pressure seal surrounds a single angled, smoked cockpit.
 for shrink,dy,mat in [(1,0,'metal'),(.925,.037,'rubber'),(.815,.056,'visor')]:
  with frame((0,.309+dy,2.472),pitch=22):
   fbox((0,0,0),.614*shrink,.629*shrink,.291*shrink,mat,.028,.123)
 with frame((0,.522,2.436),pitch=22):
  fbox((0,.01,0),.205,.082,.044,'black',.008,.014)
  fbox((0,.034,0),.15,.012,.01,'dim',.002,.004)
 casting([(2.675,0,-.022,.609,.772,.129),(2.807,0,-.093,.609,.552,.118),
          (2.854,0,-.117,.451,.477,.083)],'shell')
 for i in (-1,1):
  with frame(mirror=i):
   # Shrouded backpack, shoulder pods, service umbilical and arm actuators.
   box((.281,-.452,2.265),(.381,.359,.906),'steel',.034,.101)
   with frame((.413,-.24,2.711),pitch=-8):
    lathe((0,0,0),[(-.369,.109),(-.309,.171),(.088,.179),(.139,.164),(.17,.153)],'shell',Y,22)
    ring((0,.171,0),.151,.114,.042,'iron',Y,22,.006)
    cyl((0,.176,0),.113,.016,'void',Y,24)
    for k in range(6):
     with frame((0,.189,0),turn=0,roll=60*k):
      bar((0,0,.028),(0,0,.108),.011,.014,'metal',up=X)
   link("arm",(.549,-.081,2.209),i)
   pivot((.549,-.081,2.209),.216,.328)
   casting([(2.053,.652,-.014,.326,.418,.06),(2.238,.657,-.036,.43,.52,.106),
            (2.447,.622,-.078,.389,.422,.131),(2.50,.568,-.078,.233,.335,.078)],'shell')
   casting([(2.048,.672,.015,.317,.399,.062),(2.146,.665,.025,.403,.433,.067),
            (2.22,.695,.039,.303,.341,.062)],'teal')
   optic((.62,.222,2.328),.057,14,'iron')
   optic((.379,.322,2.208),.079,14,'steel',i<0)
   bar((.611,-.049,2.126),(.684,.004,1.679),.217,.236,'black',.027)
   box((.642,.005,1.882),(.272,.286,.283),'shell',.025,.061)
   ram((.767,.118,2.061),(.808,.127,1.664),.037,'iron')
   pivot((.685,0,1.683),.119,.299,'titanium')
   hose([(.321,.327,1.966),(.453,.36,1.84),(.56,.236,1.849),
         (.513,.076,2.033),(.493,-.013,2.188)],.041,'black',10)
   gauntlet()
   link("body")
 link("arm",side=1)
 shield()


def build(bay,x,y):
 # Four original ISO corners take the acceleration loads. Two crossmembers
 # sit under the feet, with outboard charging hardware and flush inboard lips.
 side=1 if bay=='S' else -1
 cfg=SPEC['vehicleBays']
 u,v=[d*.5 for d in SPEC['freight']['fittings']]
 dy=cfg['mech']['station']-y
 with frame((x,y,SPEC['bayElevation'])):
  for i in (-1,1):
   # The inboard sill is let into the pallet. A raised lip here would
   # catch both wheel skates and the heel of a dismounting walker.
   if i==side:
    box((u*i,0,.083),(.132,2*v,.045),'metal',.01,.021)
    box((u*i,0,.108),(.078,2*v-.28,.009),'rubber')
   else:
    box((u*i,0,.0015),(.132,2*v,.003),'metal')
   for j in (-1,1):
    fbox((u*i,j*v,.105),.163,.09,.175,'iron',.009,.019)
    box((u*i,j*v,.153),(.122,.116,.009),'safety',.003,.022)
    fastener((u*i,j*v,.159),Z,.018)
   box((0,i*v,.081),(u*2,.216,.043),'iron',.006,.013)
   # Stop the box spar at the high end of the wedge. The bike rollers
   # run on the deck either side of the shallower guide rail.
   box((.34*side,dy+i*.38,.074),(u*2-.68,.213,.049),'steel',.009,.017)
   box((0,cfg['bike']['station']-y+i*.731,.055),(u*2,.164,.044),'steel',.009,.017)
  # Yellow low approach wedges leave the path perpendicular to the old wall.
  with frame((side*cfg['mech']['x']-x,dy,0),turn=side*90),vehicle(bay,"mech"):
   for i in (-1,1):
    link()
    box((.38*i,0,.097),(.582,1.094,.077),'metal',.012,.067)
    box((.38*i,0,.137),(.499,.896,.017),'grip',.004,.04)
    link("dogs")
    for k in (-1,1):
     with frame((i*.38+k*.24,-.117,.14)):
      box((0,0,.012),(.092,.336,.054),'steel',.009,.014)
      bar((k*.019,-.066,.02),(-k*.043,.038,.096),.082,.071,'safety',.012)
   link()
   with frame(m=basis(Y,Z,X)):
    prism([(.48,.005),(1.243,.005),(1.243,.012),(.501,.144),(.48,.144)],-.709,.709,'steel',.003)
   box((0,-.844,.068),(.933,.196,.103),'steel',.008,.019)
   box((0,-.844,1.456),(.218,.191,2.799),'iron',.016,.027)
   fbox((0,-.857,2.489),1.254,.207,.177,'metal',.019,.038)
   for i in (-1,1):
    bar((0,-.842,1.678),(.48*i,-.842,.169),.064,.091,'metal',.009)
    link("yoke")
    box((i*.416,-.682,2.475),(.128,.381,.148),'grip',.014)
    box((i*.424,-.582,2.479),(.126,.044,.092),'safety',.01,.015)
    link()
   link("lead",(0,-.851,0))
   hose([(.082,-.851,.783),(.484,-.757,.51),(.648,-.573,.813),
         (.647,-.58,1.537),(.337,-.383,1.73)],.026,'black',10)
   with frame((0,0,.146)),in_service('truck'):
    (industrial if side<0 else boarding)()
    if side<0:operator(False)
  with frame((side*cfg['bike']['x']-x,cfg['bike']['station']-y,0)),vehicle(bay,'bike'):
   with in_service('truck'):
    trailbike.bike()
   # Two low roller guides carry the wheel shoes inboard for a side draw.
   for j in (-1,1):
    with frame((-side*.686,.731*j,0)):
     for k in (-1,1):
      box((0,k*.079,.079),(.948,.022,.018),'titanium',.003)
     for n in range(9):
      cyl(((n-4)*.104,0,.078),.011,.128,'steel',Y,8)
     box((-side*.472,0,.076),(.034,.192,.026),'safety',.003)
   # Power posts, load lamps and quick-release charging lead.
   with frame((side*.862,0,0),turn=side*90):
    box((0,0,.073),(1.542,.178,.084),'steel',.006,.024)
    fbox((0,0,1.066),.301,1.994,.17,'iron',.014,.033)
    fbox((0,.012,1.917),1.28,.249,.176,'black',.01,.031)
    label(bay+'1   /   TRAIL  0'+('1' if side<0 else '2'),(0,.105,1.932),.081,'paint',X,Z,1,.145)
    strip(0,.104,1.826,1.096,'silkL',False,.025)
    for k in (-1,1):
     bar((0,0,1.568),(k*.472,0,1.907),.062,.075,'steel',.004)
    fbox((0,.087,1.155),.266,.556,.059,'navy',.012,.033)
    label('DC',(0,.121,1.35),.049,'paint',X,Z,1,.1)
    for k in range(5):fbox((-.081+.041*k,.119,1.241),.026,.041,.012,'tealL' if k<4 else 'metal',.002,.005)
    cyl((0,.136,1.053),.074,.078,'black',Y,14)
    link("lead",(0,.179,0))
    hose([(0,.179,1.054),(.18,.191,.742),(.071,.263,.484),
          (-.08,.4,.415),(.011,.631,.704)],.021,'rubber',10)
