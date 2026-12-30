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
 # An external washer jet with a braided run back to the sill.
 hose([root-X*.022,root-X*.047+up*.016,root-X*.077+up*.022,root-X*.128],.006,'rubber',6)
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
  if k in [1,2,4]:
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

