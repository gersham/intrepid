"""Serviceable fittings on the survey vehicle. All dimensions are in vehicle space."""
from kit import *
from press import aperture,fillet,spun

def optical_glass(pts):
 # Two different overlapping scales at the windscreen. A laminated edge and
 # its gasket are visible through the parked sweep of a pantograph wiper.
 c=sum(pts,V((0,0,0)))/4
 up=V((0,.538,.844)).normalized()
 for scale,off,depth,m in ((1.126,.054,.096,'olive'),(1.084,.083,.054,'iron'),
                            (1.032,.102,.026,'titanium'),(1.,.115,.018,'rubber'),(.94,.121,.013,'panelglass')):
  plate([c+(p-c)*scale+up*off for p in pts],m,depth,.008,up)
 def uv(x,y):
  return lerp(lerp(pts[0],pts[1],x),lerp(pts[3],pts[2],x),y)
 for j in (0,1):
  for h in (.13,.46,.85):
   fastener(uv(j*1.047-.023,h)+up*.107,up,.009)
 root=uv(.855,-.021)+up*.178
 cyl(root,.037,.089,'black',up,14,.005)
 cyl(root+up*.051,.022,.017,'metal',up,10,.004)
 p=uv(.073,.113)+up*.142
 q=uv(.883,.195)+up*.142
 centre=lerp(p,q,.458)
 bar(p,q,.019,.021,'rubber',.004,up)
 bar(lerp(p,q,.083)+up*.011,lerp(p,q,.89)+up*.011,.012,.011,'rim',.003,up)
 for k in (0,1):bar(root+up*.034-X*k*.061,centre+up*.022-X*k*.061,.016,.017,'steel',.004,up)
 cyl(centre+up*.028,.025,.025,'iron',up,12,.003)
 # Both pantograph arms pivot on the same foot. The washer pipe enters
 # a ferrule at the sill rather than stopping above the glass.
 bar(root-up*.080,root-X*.137-up*.080,.066,.104,'iron',.005,up)
 cyl(root-X*.061+up*.003,.021,.079,'metal',up,12,.003)
 cyl(centre-X*.061+up*.020,.015,.037,'iron',up,10,.003)
 jet=root-X*.128
 cyl(jet-up*.025,.013,.056,'metal',up,10,.002)
 hose([root-X*.022,root-X*.047+up*.016,root-X*.095+up*.022,jet],.006,'rubber',6)
def headlight(j):
 # Split projector, fluted retaining ring and offset bar running light.
 with frame((j*.119,.196,.024),pitch=-90):
  spun((0,0,0),.221,.211,[(-.041,.013,.072),(.014,0,.069),(.043,.006,.073)],'iron',4)
  ring((0,0,.044),.094,.069,.029,'titanium',n=24,bv=.004)
  cyl((0,0,.050),.066,.021,'sensor',Z,24,.004)
  ring((0,0,.063),.066,.055,.008,'whiteL' if j<0 else 'nickel',n=24)
  for k in range(3):
   fillet((0,.031*(k-1),.066),.075 if k!=1 else .094,.018,.009,.006,'whiteL' if j<0 else 'visor',.002,2)
  for x in (-.079,.079):
   for y in (-.073,.073):fastener((x,y,.044),Z,.009)
def airfoil():
 # A continuous shallow plenum follows the actual angle of the glacis.
 n=V((0,.523,.852)).normalized()
 with frame((0,3.623,1.684),m=basis(X,n.cross(X),n)):
  fillet((0,0,.004),1.958,.435,.049,.065,'olive',.013,3)
  fillet((0,0,.028),1.795,.303,.021,.047,'black',.005,3)
  for j in (-1,1):
   with frame((j*.542,0,.044)):
    fillet((0,0,0),.652,.269,.024,.035,'iron',.004,3)
    fillet((0,0,.014),.6,.233,.017,.024,'void',.004,2)
    for i in range(12):
     with frame((.0474*(i-5.5),0,.034),roll=25*j):
      box((0,0,0),(.029,.214,.021),'steel',.004)
    for i in (-1,1):
     fastener((i*.312,0,.015),Z,.01)
   for k in (-1,1):fastener((j*.93,k*.136,.034),Z,.016)
  fillet((0,0,.049),.374,.249,.069,.049,'black',.012,4)
  fillet((0,0,.088),.344,.219,.019,.049,'titanium',.007,4)
  fillet((0,0,.099),.296,.173,.015,.037,'sensor',.006,3)
  for j in (-1,1):
   cyl((.069*j,0,.119),.052,.037,'iron',Z,16,.004)
   ring((.069*j,0,.139),.041,.034,.009,'rim',n=16)
   orb((.069*j,0,.134),(.036,.036,.015),'visor',14,6)
 # Lower grille with a pair of recoil-absorbing end returns.
 with frame((0,3.882,1.487),pitch=-90):
  fillet((0,0,0),1.776,.142,.084,.047,'black',.011,4)
  for k in range(5):box((0,(k-2)*.023,.045),(1.681,.012,.022),'metal',.003)
  for k in range(-3,4):box((k*.243,0,.057),(.019,.118,.018),'iron',.003)
 for s in (-1,1):
  with frame(mirror=s):
   # A recovery strop can be passed through the tubular guard.
   hose([(.896,3.704,1.181),(.967,3.846,1.202),(.962,3.875,1.45),
         (1.068,3.868,1.613),(1.303,3.72,1.623),(1.396,3.571,1.532),(1.389,3.455,1.319)],.027,'steel',10)
   for z in (1.134,1.213):fastener((.526,3.978,z),Y,.014)
   # Tie-in seam between the two cast cheeks and replaceable bumper skin.
   for x in (.674,.791):
    box((x,3.953,1.137),(.018,.035,.189),'steel',.004)
   for z in (1.027,1.254):bar((.18,3.941,z),(.64,3.941,z),.008,.01,'rim',.002,Z)
def shoulder(k):
 # Called in the plane of each side window with the outward normal +X.
 with frame(m=basis(Y,Z,X)):
  if k in [2,4]:
   aperture((0,.155,.14),.83,.209,[(0,0,.033),(.036,.009,.031),(.038,.015,.03),
           (.038,.051,.027),(.016,.061,.021),(0,.061,.019)],'olive',3)
   for j in (-1,1):
    with frame((j*.259,-.117,.134)):
     fillet((0,0,0),.199,.123,.021,.034,'olive',.006,3)
     fillet((0,0,.011),.165,.073,.018,.021,'black',.004,2)
     cyl((0,0,.033),.014,.129,'titanium',X,10,.002)
     for t in (-1,1):box((.064*t,0,.032),(.022,.027,.041),'iron',.005)
  elif k==3:
   for j in (-1,1):
    fastener((j*.409,.039,.143),Z,.014)
   fillet((-.18,-.167,.107),.459,.089,.013,.015,'iron',.002,2)
   for j in range(6):box((-.344+.052*j,-.166,.119),(.031,.046,.014),'black',.002)
  # Captive hinge flanges recessed in the stepped plate joint.
  for u in (-.37,.37):
   with frame((u,-.287,.102)):
    box((0,0,0),(.148,.074,.027),'iron',.005)
    cyl((0,.002,.021),.021,.104,'metal',X,10,.004)
    for j in (-1,1):fastener((.061*j,.009,.017),Z,.01)

def roof():
 for side in (-1,1):
  with frame(mirror=side):
   # Driver and mission operator hatches, with cover, hinge and periscope.
   with frame((.493,1.462,2.46)):
    ring((0,0,.13),.345,.321,.037,'iron',n=32,bv=.005)
    for j in range(9):
     a=radians(-27+30*j)
     fastener((.366*cos(a),.366*sin(a),.109),Z,.015)
    with frame((0,-.135,.154)):
     fillet((0,0,0),.314,.137,.034,.042,'rubber',.006,3)
     for x in (-.122,.122):cyl((x,0,.045),.018,.081,'iron',Z,10,.003)
     cyl((0,0,.082),.023,.277,'steel',X,12,.004)
    for x in (-.122,.122):cyl((x,-.361,.122),.05,.155,'olive2',X,14,.006)
    cyl((0,-.361,.122),.032,.425,'nickel',X,14,.006)
   # Slotted handrail, tied back into the roof seam in three places.
   for x,y0,y1 in ((1.061,-2.568,-1.062),(.975,.61,1.961)):
    hose([(x,y0,2.443),(x,y0+.063,2.594),(x,y0+.21,2.602),(x,y1-.206,2.602),
          (x,y1-.073,2.587),(x,y1,2.426)],.023,'iron',10)
    tube((x,(y0+y1)/2,2.458),(x,(y0+y1)/2,2.592),.021,'olive2',10)
   for k in range(3):
    z=2.472
    with frame((.353,-3.166+.663*k,z)):
     fillet((0,0,0),.678,.632,.069,.074,'iron',.012,4)
     fillet((0,0,.034),.627,.587,.044,.052,'olive2',.008,3)
     fillet((0,0,.06),.49,.45,.021,.034,'grip',.004,3)
     for j in (-1,1):
      for t in (-1,1):fastener((.269*t,.246*j,.058),Z,.014)
    with frame((.966,-3.341+.081*k,2.467)):box((0,0,0),(.318,.039,.044),'olive2',.007)
   # Camera guard folds against the upper edge, clear of the restraints.
   hose([(.819,2.017,2.439),(.771,2.039,2.539),(.602,2.066,2.561),
         (.29,2.068,2.559),(.214,2.046,2.462)],.019,'steel',8)
   with frame((.617,2.222,2.448)):
    fillet((0,0,0),.78,.225,.027,.033,'iron',.006,3)
    for j in range(9):box((.077*(j-4),0,.022),(.052,.179,.031),'olive',.004)
def gimbal():
 # Cooling fins on the turret crown and a protected fibre run to each trunnion.
 for side in (-1,1):
  with frame(mirror=side):
   for k in range(6):
    box((.491,.141+k*.056-.143,.757),(.111,.029,.031),'iron',.005)
   hose([(.267,-.243,.48),(.318,-.29,.634),(.436,-.249,.758),(.51,-.17,.706),(.508,-.123,.649)],.02,'black',9)
   for y in (-.17,.0,.171):fastener((.58,y,.382),X,.013)
   for y in (-.272,-.136):box((.326,y,.541),(.15,.04,.029),'metal',.005)
   with frame((.529,-.047,.688)):
    cyl((.033,.18,-.011),.093,.035,'steel',X,16,.005)
    cyl((.055,.18,-.011),.069,.017,'olive2',X,12,.004)
    fastener((.066,.18,-.011),X,.026)

def station():
 # Double wishbone, spring strut and steering link behind each wheel. The
 # working face is +X, so all of this sits inboard of the tyre.
 for z in (-.115,.150):
  for y in (-.215,.215):
   bar((-.62,y,z*.7+.06),(-.300,y*.24,z),.052,.040,'iron',.008)
  cyl((-.300,0,z),.048,.070,'steel',Z,14,.006)
 for y in (-.150,.150):
  a,b=V((-.545,y,.505)),V((-.350,y*.55,-.020))
  tube(a,lerp(a,b,.52),.062,'olive2',16,bv=.006)
  tube(lerp(a,b,.46),b,.034,'nickel',14)
  d=(b-a).normalized();u=Y.cross(d).normalized();w=d.cross(u)
  for t in (.10,.90):cyl(lerp(a,b,t),.091,.022,'steel',d,12,.003)
  hose([lerp(a,b,.10+.80*j/42)+(u*cos(j*tau/7)+w*sin(j*tau/7))*.079 for j in range(43)],.0115,'black',6,1)
 bar((-.62,.285,-.02),(-.310,.180,-.02),.036,.030,'nickel',.006)

def stowage():
 """External kit along the roof edge and beltline, strapped inside the hull envelope."""
 for side in (-1,1):
  with frame(mirror=side):
   # Tow rope: laid along the gutter with swaged eyes at either end.
   path=[(1.105,1.905,2.488),(1.118,1.30,2.482),(1.126,.35,2.482),(1.132,-.65,2.482),(1.140,-1.45,2.486),(1.145,-2.45,2.484)]
   hose(path,.021,'steel',10,3)
   for (x,y,z),d in ((path[0],1),(path[-1],-1)):
    tube((x,y-.09*d,z),(x,y+.05*d,z),.029,'iron',12,bv=.004)
    torus((x,y+.112*d,z),.062,.017,'metal',Z,22,8)
   for y in (1.52,.05,-1.02,-2.05):
    fillet((1.127,y,2.480),.094,.050,.066,.010,'black',.006,3);fastener((1.127,y,2.514),Z,.012)
   # Folding mirror and side camera on a tubular bracket.
   hose([(1.235,2.560,2.020),(1.330,2.610,2.060),(1.432,2.640,2.085),(1.462,2.650,2.040),(1.462,2.650,1.985)],.0135,'iron',8,5)
   with frame((1.462,2.655,1.905),turn=9):
    fillet((0,0,0),.150,.072,.226,.026,'black',.014,4)
    with frame((0,-.0365,0),pitch=90):fillet((0,0,0),.122,.196,.006,.016,'mirror',.002,3)
    fillet((0,.040,.050),.050,.030,.040,.008,'iron',.005,3);cyl((0,.056,.050),.013,.010,'visor',Y,14,.002)
    box((0,.038,-.060),(.090,.008,.012),'amberL')
   # Pioneer tools clamped across the forward cheek, below the cooling louvres.
   a,b,c=V((1.419,2.944,1.541)),V((1.029,3.856,1.541)),V((1.227,1.821,2.339))
   d=(b-a).normalized();n=d.cross(c-a).normalized();n=n if n.z>0 else -n
   up=n.cross(d)
   with frame(a+d*.47,m=basis(d,up,n)):
    for v in (.115,.255):
     tube((-.34,v,.040),(.24,v,.040),.0165,'wood',12)
     for x in (-.20,.12):
      fillet((x,v,.020),.052,.062,.040,.008,'iron',.005,3);fillet((x,v,.052),.034,.066,.016,.006,'safety',.004,2)
    # Shovel: pressed blade, socket and D grip. Axe: forged head on a short haft.
    plate([(.23,.060,.040),(.23,.170,.040),(.40,.175,.034),(.445,.115,.030),(.40,.055,.034)],'metal',.010,.003,Z)
    bar((.20,.115,.040),(.33,.115,.044),.034,.022,'steel',.006)
    hose([(-.33,.115,.040),(-.36,.075,.040),(-.405,.075,.040),(-.405,.155,.040),(-.36,.155,.040),(-.33,.115,.040)],.010,'black',8,3)
    plate([(.18,.235,.040),(.24,.235,.040),(.275,.345,.040),(.155,.345,.040)],'steel',.026,.005,Z)
    box((.21,.240,.040),(.060,.070,.044),'iron',.006)
   # Lifting eyes at the four corners of the upper hull.
   for y in (2.10,-3.42):
    fillet((1.045,y,2.462),.130,.110,.026,.018,'olive',.006,3)
    torus((1.045,y,2.505),.036,.013,'steel',X,18,8)
    for j in (-1,1):fastener((1.045+.044*j,y+.034,2.478),Z,.010)
   # Weld beads and drain slots break up the lower armour between the axles.
   for y in (-1.79,0,1.79):
    for z in (.690,1.230):fastener((1.452,y+.070,z),X,.014)

def _roll(x,y,z,l,r,mat):
 tube((x-l/2,y,z),(x+l/2,y,z),r,mat,20,bv=.012)
 for k in (-1,1):
  ring((x+k*l*.28,y,z),r+.006,r-.004,.036,'strap',X,20,.002);box((x+k*l*.28,y+.004,z+r+.008),(.030,.044,.012),'steel',.003)
  torus((x+k*(l/2+.002),y,z),r*.55,.008,mat,X,18,6)

def bustle():
 # Rear basket and flare dischargers move with the sensor head.
 y0,y1=-.835,-.520
 for z in (.300,.480):
  end=min(z,.405)
  hose([(-.49,-.376,end),(-.52,y1,z),(-.55,y0+.05,z),(-.50,y0,z),
        (.50,y0,z),(.55,y0+.05,z),(.52,y1,z),(.49,-.376,end)],.014,'iron',8,3)
 for x in (-.42,-.14,.14,.42):tube((x,y0,.300),(x,y0,.480),.010,'iron',8)
 # Slats bear on two outriggers pinned through the turret's rear plate.
 for s in (-1,1):
  box((s*.508,-.611,.269),(.056,.464,.052),'steel',.005)
  bar((s*.517,y0,.299),(s*.52,y1,.480),.028,.026,'iron',.004)
 for k in range(6):box((0,y0+.035+k*.050,.297),(1.08,.018,.014),'iron')
 _roll(-.17,-.690,.391,.62,.082,'strap')
 fillet((.335,-.690,.391),.290,.215,.176,.024,'olive',.012,4)
 for j in (-1,1):box((.335+j*.082,-.690,.482),(.030,.226,.010),'black',.003)
 box((.335,-.804,.423),(.060,.014,.034),'steel',.004)
 for side in (-1,1):
  with frame((side*.690,.250,.330),mirror=side):
   bar((-.080,-.02,-.020),(.060,-.02,.030),.150,.040,'steel',.008)
   for j in range(4):
    with frame((.040+.0*j,-.150+.088*j,.060),turn=-34-9*j,pitch=33):
     tube((0,-.030,0),(0,.128,0),.036,'olive2',16,bv=.004);ring((0,.126,0),.040,.030,.016,'iron',Y,18,.002)
     cyl((0,.122,0),.030,.010,'ember' if j%2 else 'black',Y,16,.002)
 # Sun hood and flank panels for the search optics.
 with frame((0,.207,.693),pitch=9):
  fillet((0,.060,.205),.690,.420,.024,.030,'olive',.008,4)
  for s in (-1,1):
   box((s*.318,.215,.070),(.016,.090,.300),'olive',.005)
   for j in range(4):box((s*.329,-.080+.034*j,.040),(.014,.014,.250),'iron',.003)
  with frame((0,-.190,.010),turn=180):
   with frame(pitch=-90):fillet((0,0,0),.420,.280,.030,.020,'iron',.008,3)
   for j in (-1,0,1):cyl((j*.110,.026,-.040),.026,.040,'brass' if j else 'black',Y,14,.003)

def stern():
 """Rear face: door gear, hitch, steps and the electrical coupling."""
 for s in (-1,1):
  with frame(mirror=s):
   for z in (.965,1.42,1.875):
    cyl((.930,-3.990,z),.026,.150,'steel',Z,14,.004)
    bar((.915,-3.972,z),(.720,-3.972,z),.060,.022,'iron',.006,Y)
    for x in (.750,.820):fastener((x,-3.985,z),-Y,.010)
   # Three grab rungs lead to the roof beside the marker lamps.
   for k in range(3):
    z=1.880+.165*k;x=1.035-.012*k;y=-3.835+.060*k
    hose([(x-.110,y+.030,z),(x-.108,y-.062,z),(x+.108,y-.062,z),(x+.110,y+.030,z)],.013,'safety',8,3)
   # Convoy lamp and jerrycan clamped above each marker cluster.
   fillet((1.170,-3.880,1.790),.110,.080,.070,.014,'black',.008,3);cyl((1.170,-3.924,1.790),.024,.012,'redL',Y,14,.002)
 # Dogged cross bar with a central lever on the port leaf.
 cyl((-.105,-3.986,1.330),.056,.022,'iron',Y,20,.004)
 bar((-.105,-3.990,1.330),(-.270,-3.990,1.290),.034,.016,'safety',.005,Y)
 for z0,z1 in ((1.385,2.080),(.780,1.275)):tube((-.105,-3.982,z0),(-.105,-3.982,z1),.012,'nickel',10)
 # Pintle hitch and trailer socket under the tail. They clear the ramp crest on departure
 # and stay within the length of the hull.
 fillet((0,-3.860,.640),.420,.180,.130,.022,'steel',.012,4)
 torus((0,-3.950,.645),.056,.019,'iron',X,22,10)
 bar((0,-3.930,.706),(0,-4.006,.690),.060,.026,'safety',.007,X)
 for x in (-.160,.160):
  for z in (.603,.665):fastener((x,-3.953,z),-Y,.014)
 fillet((.420,-3.870,.636),.140,.170,.110,.016,'iron',.008,3);cyl((.420,-3.962,.632),.042,.018,'black',Y,20,.003)
 cyl((.420,-3.973,.632),.030,.010,'brass',Y,14,.002)

def prow():
 """Recovery winch, tow points and nose cameras under the bumper."""
 fillet((0,3.669,.800),.760,.220,.190,.030,'black',.014,4)
 cyl((0,3.767,.800),.066,.566,'steel',X,22,.005)
 # One continuous winding exits between the fairlead rollers.
 path=[(-.249,3.781,.835)]
 for j in range(161):
  a=.45+j*tau/16
  path.append((-.245+.030*j/16,3.767+.077*sin(a),.800+.077*cos(a)))
 path.extend([(.056,3.843,.848),(.056,3.882,.828),(.050,3.913,.811),(.034,3.930,.800)])
 hose(path,.0145,'metal',6,1)
 for s in (-1,1):
  cyl((s*.290,3.767,.800),.098,.034,'iron',X,24,.005)
  cyl((s*.150,3.885,.800),.020,.150,'nickel',Z,12,.003)
  fillet((s*.292,3.835,.800),.056,.140,.196,.010,'iron',.006,3)
 for z in (.715,.885):cyl((0,3.885,z),.020,.551,'nickel',X,12,.003)
 cyl((.022,3.930,.800),.019,.058,'steel',X,10)
 torus((-.043,3.930,.800),.042,.013,'iron',Y,18,6)
 bar((-.283,3.895,.800),(-.055,3.914,.800),.022,.033,'iron',.003)
 tube((-.055,3.907,.800),(-.055,3.955,.800),.017,'steel',10)
 for s in (-1,1):
  # Camera pods look past the bumper ends. Corner markers sit above them.
  fillet((s*.985,3.700,1.055),.120,.110,.075,.016,'black',.010,4)
  cyl((s*.985,3.762,1.055),.026,.026,'iron',Y,18,.003);cyl((s*.985,3.778,1.055),.018,.006,'visor',Y,16,.001)

def _patch(x,z,w,h,mat,turn=0):
 """Doubler plate on the +Z face with a hand-laid weld around it."""
 with frame((x,z,0),turn=turn):
  fillet((0,0,.008),w,h,.016,.022,mat,.004,3)
  r=random.Random(round(1000*(x+7*z)));a,b=w/2,h/2
  for (x0,y0),(x1,y1) in (((-a,-b),(a,-b)),((a,-b),(a,b)),((a,b),(-a,b)),((-a,b),(-a,-b))):
   n=max(4,round((abs(x1-x0)+abs(y1-y0))/.016))
   for j in range(n):
    t=(j+.5)/n;orb((lerp(x0,x1,t)+r.uniform(-.0015,.0015),lerp(y0,y1,t)+r.uniform(-.0015,.0015),.004),(.011,.011,.0075+r.uniform(0,.002)),'metal',6,4)

def repairs():
 """Twelve years of surveys. Mismatched doors, doublers, tallies and a taped number plate."""
 for s,door,mat in ((1,4,'tile'),(-1,0,'ember')):
  # A replacement skin still in depot primer over one side door.
  with frame(mirror=s),frame((1.339,-.491,1.958),roll=-13.27),frame((.107,(door-2)*1.177,0),m=basis(Y,Z,X)):
   if door==4:
    fillet((0,-.195,0),1.060,.205,.010,.030,mat,.003,3)
    _patch(.33,.262,.30,.080,'steel',2)
   else:
    fillet((0,-.262,0),1.060,.080,.010,.018,mat,.003,3)
    fillet((.482,0,0),.095,.590,.010,.018,mat,.003,3)
 with frame((1.339,-.491,1.958),roll=-13.27):
  with frame((.107,-1.177,0),m=basis(Y,Z,X)):_patch(-.33,-.205,.26,.150,'metal',-4)
 with frame(mirror=-1),frame((1.339,-.491,1.958),roll=-13.27):
  with frame((.107,0,0),m=basis(Y,Z,X)):_patch(.335,.075,.18,.130,'steel',7)
 # Landfall tallies by the driver's door, five to a gate.
 for s in (-1,1):
  with frame(mirror=s),frame((1.339,-.491,1.958),roll=-13.27):
   for j in range(17 if s>0 else 12):
    g,k=divmod(j,5);y=1.177+.30-.115*g-(.016*k if k<4 else .024)
    a=.052 if k==4 else .004*(-1)**j
    bar((.1085,y-a*.7,-.028-(.050 if k<4 else .040)),(.1085,y+a*.7,.028-.050+(.0 if k<4 else -.006)),.007,.0014,'paint',0,X)
 # The number plate cracked at one end. It is held on with tape.
 for k in (-1,0,1):box((.545+k*.034,3.9830,1.150+.006*k),(.022,.003,.150),'strap')
