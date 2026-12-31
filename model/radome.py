"""Faceted sensor prow. The forward maintenance bezel is the overall length datum."""
from kit import *

BOW=SPEC['bow']
FACE=-BOW['projection']
W=BOW['faceWidth']*.5
FORE_EDGE=FACE+.06

def deck_height(y):
 return BOW['deckAtZero']+y*BOW['deckSlope']

def brow():
 h=deck_height(FORE_EDGE)
 return [(0,h-.045),(.462,h-.065),(.59,h-.088),(.716,h-.172),(.811,h-.309),(.879,h-.447),(W,h-.576)]

def keel_at(x):
 # The centre is kept low to fair the flush lift base into the chin.
 t=max(0.,min(1.,(abs(x)-.875)/.875))
 return lerp(BOW['keel'],-.336,t)

def bezel(x,z,w,h,c,d,t,mat,bv=.008):
 # Distances measured aft from the flat face. The bevel never comes forward of it.
 with frame((x,FACE+d+t*.5,z),m=basis(X,Z,-Y)):
  box((0,0,0),(w,h,t),mat,bv,c)

def optics(x,z,r,coating='visor'):
 # A sunken optical bench with an iris, concentric anti-glare baffles and
 # off-axis reflections in a shallow convex objective.
 def at(d):return V((x,FACE+d,z))
 cyl(at(.181),r*1.04,.083,'carbon',-Y,48,.007)
 for a,b,h,d,mat in ((1,.86,.112,.108,'titanium'),(.871,.809,.08,.127,'black'),
                     (.823,.69,.058,.123,'tungsten'),(.706,.64,.04,.125,'iron')):
  ring(at(d),r*a,r*b,h,mat,-Y,48,.004)
 for j in range(3):torus(at(.079+j*.022),r*.846,.006,'black',-Y,48,6)
 for i in range(8):
  a=tau*(i+.5)/8
  fastener(at(.051)+V((r*.931*cos(a),0,r*.931*sin(a))),-Y,min(r*.035,.011))
 orb(at(.154),(r*.65,.046,r*.65),coating,48,16)
 torus(at(.125),r*.542,.006,'cu',-Y,48,6)
 # A discreet alignment fiducial on the fixed ring.
 bezel(x,z+r*.919,r*.109,r*.093,.003,.046,.007,'mustard',.001)

def face():
 # A continuous armoured frame, with separate removable instrument cassettes.
 h=deck_height(FACE);low=BOW['chin']
 bezel(0,(h+low)*.5,W*2,h-low,.336,.245,.118,'iron',.019)
 # Recess the centre of the frame behind the optical stack.
 for i in (-1,1):
  # Rebate the guard behind the face datum for the wear strip and ticks.
  bezel(i*(W-.116),1.382,.232,4.732,.092,.007,.177,'shell',.017)
  bezel(i*(W-.174),1.346,.041,4.174,.015,.001,.028,'titanium',.004)
  for z in (-.671,-.12,.86,1.883,2.646,3.447):fastener((i*(W-.084),FACE+.0085,z),-Y,.023)
  for z,l in ((-.502,.112),(2.873,.214),(3.064,.064)):
   bezel(i*(W-.085),z,.124,l,.011,.001,.016,'mustard',.003)
 # Chamfered top and chin guards keep the length datum vertical.
 for z,k in ((h,1),(low,-1)):
  lip=[(-.894,z-k*.361),(-.545,z),(.545,z),(.894,z-k*.361),(.683,z-k*.545),(-.683,z-k*.545)]
  plate([(x,FACE,y) for x,y in lip],'shell' if k==1 else 'silt',.174,.019,-Y)
  for x in (-.5,.5):fastener((x,FACE+.006,z-k*.337),-Y,.027)
 # Two planar RF tiles above the main aperture. Their microgrid has no emissive surface.
 bezel(0,3.073,1.391,.836,.104,.045,.105,'black')
 for i in (-1,1):
  bezel(i*.33,3.071,.639,.724,.07,.032,.089,'radome')
  for j in range(8):
   for k in range(4):
    bezel(i*(.102+k*.151),2.786+.08*j,.141,.07,.012,.03,.006,'navy' if (j+k)%4==0 else 'sensor',.001)
 bezel(0,2.571,1.349,.127,.034,.021,.072,'steel')
 label('OPTICS    /    07',(0,FACE+.019,2.571),.067,'stencil',-X,Z,1,.228)
 # Uninterrupted sunshade around the three independently sealed sensors.
 bezel(0,1.446,1.388,2.093,.079,.215,.075,'black')
 for i in [-1,1]:
  bezel(i*.661,1.453,.053,2.023,.017,.05,.199,'blueblk')
  for j in range(10):bezel(i*.604,.577+j*.193,.042,.127,.006,.169,.066,'iron')
 optics(-.091,1.899,.493)
 optics(.256,.94,.293,'panelglass')
 optics(-.287,.937,.18,'sensor')
 for j in range(4):
  bezel(-.322+j*.116,1.249,.089,.038,.005,.19,.055,'brass' if j==0 else 'steel')
 # Multispectral line scanner and an impact-resistant lower rangefinder.
 bezel(0,.301,1.372,.168,.041,.025,.12,'steel')
 bezel(0,.305,1.207,.084,.024,.019,.061,'black')
 for j in range(12):
  bezel(-.527+j*.096,.309,.081,.044,.006,.015,.013,'panelglass' if j!=8 else 'brass',.002)
 bezel(0,-.259,1.391,.909,.127,.04,.167,'navy',.02)
 bezel(0,-.207,1.067,.436,.088,.031,.103,'carbon')
 for j in (-1,1):
  bezel(.248*j,-.219,.443,.311,.052,.024,.049,'sensor')
  for k in range(3):bezel(.248*j,-.318+k*.103,.381,.014,.002,.018,.019,'iron',.002)
 bezel(0,-.596,.583,.035,.012,.033,.026,'mustard')

def cap():
 part('Airframe / Sensor array')
 a=brow()
 # Each half-section is traced clockwise from centre deck to keel.
 # The sealing bulkhead behind the face stays aft of all optical elements.
 front=a+[(W,.153),(.886,-.962),(.557,BOW['chin']),(0,BOW['chin'])]
 rear=[(0,4.012),(.74,3.983),(1.24,3.86),(1.654,3.63),(1.94,3.235),(2.141,2.89),
       (2.35,2.598),(2.35,.09),(1.75,keel_at(1.75)),(.875,keel_at(.875)),(0,keel_at(0))]
 def point(k,t):
  x,z=front[k];u,h=rear[k]
  return V((lerp(x,u,t),lerp(FORE_EDGE,0,t),lerp(z,h,t)))
 def ring_at(t):
  half=[point(k,t) for k in range(len(front))]
  return half+[V((-x,y,z)) for x,y,z in half[-2:0:-1]]
 for i in (-1,1):
  with frame(mirror=i):
   # A continuous black liner below the separated cheek plates.
   for k in range(len(front)-1):
    p,q,r,s=[point(k,0),point(k+1,0),point(k+1,1),point(k,1)]
    direction=(q-p).cross(s-p).normalized()
    geom([p,q,r,s],[(0,1,2),(0,2,3)],'blueblk')
    if k<6:continue
    def panel(u,v,b,c,mat,d=.032,bv=.008):
     def pos(j,l):return p.lerp(q,j).lerp(s.lerp(r,j),l)+direction*d
     plate([pos(u,v),pos(b,v),pos(b,c),pos(u,c)],mat,.057,bv,direction)
    if k==6:
     for l,m,shade in ((.024,.169,'shell'),(.181,.765,'tile'),(.779,.978,'shell')):
      panel(l,.017,m,.957,shade)
     panel(.208,.068,.733,.898,'navy',.052)
     panel(.224,.091,.72,.141,'mustard',.056,.003)
     panel(.224,.153,.72,.165,'mustard',.056,.002)
     panel(.839,.232,.863,.832,'titanium',.037,.003)
     for j in range(8):panel(.648,.465+j*.048,.704,.491+j*.048,'iron',.055,.003)
     for v in (.26,.644,.85):
      for u in (.086,.926):
       fastener(p.lerp(q,u).lerp(s.lerp(r,u),v)+direction*.039,direction,.025)
    else:
     panel(.028,.02,.978,.975,'iron' if k==8 else 'shell')
     if k==7:
      panel(.283,.282,.349,.851,'black',.04,.003)
      for j in range(6):panel(.294,.293+j*.087,.343,.364+j*.087,'steel',.043,.002)
   # The forward sector of drop.keel() meets the final two facets at
   # station zero. End the flange at the chine so it cannot cross the
   # annulus swept by the retracting cabin sleeves.
   for k in range(8):
    p=point(k,1);q=point(k+1,1)
    plate([p,q,q+V((-.094,.445,-.01)),p+V((-.094,.445,-.01))],'iron',.094,.007,X if k>4 else Z)
 # Seal the shell behind the instrument wells, keeping the face flat.
 rim=ring_at(.094)
 geom(rim,[tuple(reversed(range(len(rim))))],'black')
 face()
