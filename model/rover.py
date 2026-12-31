"""The carried 8 x 8 survey APC. Local +Y is down the ramp. Envelope 3.2 x 8 m."""
from interior import *
import rover_fit as fittings
from share import shared

AXLES=tuple(-2.69+1.79*k for k in range(4))
TRACK_HALF=1.309
RIDE_OFFSET=.034

def wheel():
 cyl((-.379,0,0),.159,.755,'steel',X,16,.021)
 tube((-.594,.421,.311),(-.304,0,0),.099,'metal',12)
 # Rounded, stepped sidewalls and two alternating rows of deep tread.
 cyl((0,0,0),.516,.371,'rubber',X,44,.038)
 torus((.125,0,0),.423,.093,'rubber',X,44,10)
 torus((.176,0,0),.378,.032,'grip',X,44,8)
 ring((.214,0,0),.342,.288,.048,'black',X,32,.009)
 cyl((.168,0,0),.301,.11,'iron',X,24,.019)
 ring((.217,0,0),.277,.238,.042,'metal',X,24,.007)
 cyl((.22,0,0),.225,.051,'steel',X,12,.01)
 cyl((.237,0,0),.161,.037,'olive2',X,12,.007)
 cyl((.256,0,0),.097,.021,'metal',X,12,.004)
 cyl((.272,0,0),.056,.021,'void',X,10)
 # Planetary hub cap, central inflation line and yellow wheel-nut witness tags.
 ring((.262,0,0),.128,.110,.012,'rim',X,28,.003)
 for j in range(6):
  with frame(pitch=j*60+30):cyl((.262,0,.080),.010,.010,'void',X,6)
 hose([(.250,.078,.078),(.266,.110,.110),(.262,.160,.160),(.226,.196,.196)],.010,'black',8,4)
 cyl((.232,.197,.197),.020,.026,'brass',X,10)
 for r,t in ((.352,.010),(.500,.012)):torus((.186 if r<.4 else .160,0,0),r,t,'rubber',X,44,6)
 for j in range(0,12,2):
  with frame(pitch=j*30):bar((.262,0,.193),(.262,.026,.214),.012,.003,'safety',0,X)
 for j in range(12):
  with frame(pitch=j*30):
   fastener((.254,0,.193),X,.017)
   box((.224,0,.289),(.048,.063,.045),'rubber',.005)
   if j%3==0:box((.223,0,.396),(.014,.105,.021),'strap',.003)
 for j in range(30):
  with frame(pitch=12*j):
   for i in [-1,1]:
    with frame((i*.104,0,.53),turn=i*22):
     box((0,0,0),(.225,.081,.071),'grip' if j%4==1 else 'rubber',.009,.009)
    box((i*.194,.049,.495),(.074,.072,.088),'rubber',.009,.015)
def axle(x,y,k):
 # Independent arm, damper and wheel. Working face is +X.
 with frame((x,y,.566)):
  shared('Rover wheel',wheel)
  fittings.station()
  # Independent brow over each axle, with an exposed polyurethane bumper
  ax=[(-.727,.141),(-.692,.321),(-.412,.664),(.414,.664),(.693,.321),(.727,.141)]
  for j,((y1,z1),(y2,z2)) in enumerate(zip(ax,ax[1:])):
   bar((-.046,y1,z1),(-.046,y2,z2),.568,.117,'olive2' if k!=2 else 'olive',.019)
   bar((.237,y1,z1),(.237,y2,z2),.055,.122,'rubber',.014)
   if j==2:
    bar((.261,y1+.106,z1),(.261,y2-.106,z2),.027,.047,'orange' if k==3 else 'metal',.006)
   for t in [.174,.831]:fastener((.267,lerp(y1,y2,t),lerp(z1,z2,t)),X,.019)
def outline(z,w,rear,front,nose,cutoff=.18):
 return [(x,y,z) for x,y in [(-w+cutoff,rear),(w-cutoff,rear),(w,rear+cutoff),(w,front-nose),(w-.39,front),(-w+.39,front),(-w,front-nose),(-w,rear+cutoff)]]
def body():
 for (a,b,m) in [
  ((.374,.842,-3.560,3.360,.646),(.773,1.156,-3.811,3.848,.651),'steel'),
  ((.746,1.089,-3.835,3.837,.651),(1.421,1.351,-3.862,3.927,.964),'olive'),
  ((1.262,1.418,-3.803,3.871,.879),(1.578,1.461,-3.897,3.851,.901),'iron'),
  ((1.541,1.419,-3.872,3.856,.912),(2.339,1.227,-3.66,2.556,.735),'olive2'),
  ((2.297,1.239,-3.669,2.609,.841),(2.453,1.166,-3.626,2.393,.812),'olive')]:
  loft(outline(*a),outline(*b),m,.036)
 box((0,0,.489),(1.63,6.697,.373),'black',.072,.215)
 for s in [-1,1]:
  with frame(mirror=s):
   for k,y in enumerate(AXLES):axle(TRACK_HALF,y,k)
   box((1.038,-.04,1.164),(.39,6.884,.232),'black',.043,.075)
   for y in [-1.804,-.015,1.773]:
    box((1.228,y,.924),(.41,.253,.678),'steel',.029,.037)
    box((1.441,y,1.013),(.043,.171,.357),'metal',.011)
    stripLight=(1.465,y,1.128)
    box(stripLight,(.02,.121,.038),'amberL',.005)
   for j in range(4):
    y=-2.875+j*1.663
    box((1.467,y,1.431),(.184,1.593,.227),'olive',.034,.051)
    box((1.557,y,1.394),(.046,1.348,.071),'rubber',.009)
    for t in [-1,1]:
     fastener((1.561,y+t*.632,1.479),X,.023)
     bar((1.472,y+.269*t,1.538),(1.539,y+.269*t,1.628),.048,.051,'metal',.009)
    bar((1.539,y-.269,1.628),(1.539,y+.269,1.628),.041,.048,'rim',.007)
   with frame((1.339,-.491,1.958),roll=-13.27):
    for k in range(5):
     y=(k-2)*1.177
     box((.021,y,0),(.072,1.141,.685),'black',.019,.046)
     box((.067,y,0),(.077,1.103,.631),'olive2' if k%3 else 'olive',.032,.031)
     for j in [-1,1]:
      for t in [-1,1]:fastener((.109,y+.471*j,.243*t),X,.019)
     with frame((0,y,0)):fittings.shoulder(k)
     if k==3:
      box((.114,y,.04),(.052,.851,.14),'chalk',.012)
      box((.143,y,.04),(.01,.272,.14),'orange',.003)
     elif k==1:
      # Registration door. The numerals keep the whole face to themselves.
      label('07',(.1075,y+s*.275,.045),.262,'paint',Y*-s,Z,1,.05)
      label('SURVEY',(.1075,y-s*.170,.112),.064,'paint',Y*-s,Z,1,.12)
      label('INTREPID  SC-07',(.1075,y-s*.170,.018),.034,'paint',Y*-s,Z,1,.12)
      box((.108,y-s*.170,-.045),(.006,.330,.016),'safety')
     elif k in (2,4):
      box((.106,y,.146),(.036,.816,.189),'iron',.009)
      box((.127,y,.153),(.014,.724,.128),'panelglass',.004)
      for j in [-1,1]:
       box((.126,y+.259*j,-.121),(.047,.137,.059),'steel',.008)
      if k==4:box((.126,y,-.121),(.057,.391,.071),'safety',.006)
     else:
      for j in range(6):bar((.121,y-.391,-.174+.067*j),(.121,y+.391,-.174+.067*j),.031,.043,'iron',.006)
   # Splash guard, wing lamp, integrated recovery eye
   box((1.213,3.27,1.232),(.492,.467,.39),'iron',.054,.094)
   with frame((1.134,3.565,1.403),turn=-19):
    fbox((0,0,0),.578,.337,.352,'olive2',.024,.077)
    fbox((0,.182,0),.507,.286,.045,'black',.009,.061)
    for j in [-1,1]:fittings.headlight(j)
    strip(0,.196,-.102,.329,'amberL',False,.019)
   ring((.751,3.817,.802),.104,.061,.103,'orange',X,16,bv=.011)
   bar((.732,3.511,.821),(.732,3.807,.821),.127,.152,'steel',.017)
   # Armoured front optic and wiper at the top of the glacis.
   pts=[V((.071,3.494,1.849)),V((1.033,3.399,1.869)),V((.936,2.677,2.331)),V((.071,2.677,2.331))]
   fittings.optical_glass(pts)
   for k in range(4):
    x=1.069+.081*k
    bar((x,2.761,2.057),(x,3.16,1.778),.047,.055,'black',.008,V((0,.538,.844)))
   box((1.172,-3.726,1.435),(.341,.381,.57),'steel',.029,.074)
   for k in range(3):box((1.17,-3.916,1.273+.148*k),(.203,.061,.078),'redL' if k==2 else 'ember',.01)
   tube((1.077,-2.901,2.379),(1.077,-2.901,2.868),.031,'rubber',10,.012)
   tube((1.077,-2.901,2.868),(1.077,-3.207,3.41),.011,'metal',8,.006)
   for j in range(3):
    box((.898,-2.817+.544*j,2.453),(.49,.528,.108),'black',.023,.042)
    for k in range(5):box((.902,-2.817+.544*j+(k-2)*.09,2.518),(.411,.038,.068),'metal',.007)
 fbox((0,3.797,1.119),1.822,.386,.271,'iron',.031,.116)
 fbox((0,3.941,1.143),1.294,.213,.066,'black',.013,.034)
 label('R  /  0 7',(0,3.982,1.154),.118,'paint',X,Z,1)
 for i in [-1,1]:
  box((.724*i,3.947,1.136),(.121,.04,.191),'safety',.011)
 with frame((0,-3.822,0),turn=180):
  fbox((0,0,1.437),1.861,1.742,.162,'black',.033,.125)
  fbox((0,.086,1.417),1.71,1.63,.064,'olive',.021,.087)
  for i in [-1,1]:
   fbox((.428*i,.132,1.417),.796,1.512,.05,'olive2',.015,.07)
   # Recessed pulls clear the locking rod and stay inside the hinge line.
   fbox((.315*i,.157,1.414),.103,.343,.012,'black',.002,.022)
   for z in (1.276,1.552):box((.315*i,.170,z),(.051,.023,.031),'steel',.004)
   cyl((.315*i,.178,1.414),.014,.283,'metal',Z,10)
   wallGrille(.437*i,.166,1.784,.505,.244)
   for z in [1.021,1.741]:box((.804*i,.139,z),(.156,.065,.119),'steel',.009)
  # Recess the folded rear step above the departure envelope at the ramp toe.
  box((0,.014,.736),(1.985,.272,.094),'steel',.019,.041)
  for j in range(13):
   box((.137*(j-6),.118,.787),(.102,.051,.012),'grip',.003)
def turret():
 with frame((0,-.092,2.46)):
  cyl((0,0,.008),.92,.097,'black',Z,24,.019)
  cyl((0,0,.128),.804,.219,'metal',Z,24,.021)
  ring((0,0,.07),.86,.783,.076,'orange',n=24,bv=.009)
  for k in range(16):
   with frame(turn=k*22.5):
    box((0,.794,.136),(.146,.107,.166),'iron',.013,.026)
    fastener((0,.847,.143),Y,.029)
  with frame(turn=23):
   fittings.gimbal()
   fittings.bustle()
   box((0,0,.328),(1.236,.988,.267),'olive2',.061,.189)
   box((0,.071,.493),(.964,.751,.105),'iron',.024,.111)
   for i in [-1,1]:
    box((i*.433,.133,.623),(.236,.566,.257),'olive',.036,.059)
    cyl((i*.509,.167,.669),.141,.139,'iron',X,16,.011)
    for j in range(3):box((i*.557,.14+(j-1)*.11,.674),(.041,.061,.091),'metal',.006)
   with frame((0,.207,.693),pitch=9):
    fbox((0,0,0),.642,.364,.441,'black',.026,.068)
    for x,r in [(-.149,.118),(.099,.084),(.228,.046)]:
     cyl((x,.231,.018),r,.097,'metal',Y,24,.007)
     cyl((x,.286,.018),r*.768,.017,'visor',Y,24,.004)
     ring((x,.296,.018),r*.744,r*.637,.013,'tealL' if x<0 else 'redL',Y,20)
    strip(.145,.243,-.109,.208,'whiteL',False,.018)
  for i in [-1,1]:
   cyl((i*.493,1.462,.045),.398,.116,'steel',Z,12,.018)
   cyl((i*.493,1.462,.109),.337,.058,'olive',Z,12,.013)
   box((i*.492,1.631,.151),(.276,.163,.116),'black',.012,.039)
   box((i*.492,1.707,.176),(.22,.031,.056),'visor',.006)
def build():
 part('Vehicle deck / Survey APC')
 with frame((0,SPEC["apcStation"],SPEC['bayElevation']+RIDE_OFFSET)):
  with in_service('truck'):
   body();turret();fittings.roof();fittings.airfoil();fittings.stowage();fittings.stern();fittings.prow();fittings.repairs()
 import secure
 secure.build()
 # Removable load-spreading shoes travel with the restraint kit. Keep the
 # 34 mm running datum and stop short of the chocks on the two end axles.
 part(secure.TIES)
 for side in (-1,1):
  for y in AXLES:
   with frame((TRACK_HALF*side,SPEC['apcStation']+y,SPEC['bayElevation'])):
    loft([(x,t,0) for x,t in cut(.468,.314,.032)],
         [(x,t,RIDE_OFFSET-.010) for x,t in cut(.446,.282,.028)],'steel',.003)
    box((0,0,RIDE_OFFSET-.005),(.436,.268,.012),'black',.002,.024)
