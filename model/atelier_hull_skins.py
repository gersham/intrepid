"""Intrepid's outer mould line: one set of lofts from the sensor prow to the torch cowls.

 mantle     broad shoulders and wing uppers, chine to dorsal deck
 deck       straight-run foredeck between the main longerons
 longeron   the continuous armoured spine rail on each side, station 1 to the stern
 bonnet     torch cowl
 trough     cheeks of the overhaul and mission decks
 flank      vertical side armour between the airlock, intakes and arrays
All numbers are metres. Stations increase aft.
"""
from atelier_hull import *
from hull import DOCK_FORE,DOCK_AFT
from atelier_hull_service import RESCUE_Y,rescue
TAIL=SPEC.get('tailShift',4.0)
from radome import FORE_EDGE
import atelier_hull_facets as facets

DECK_END=39.45
MANTLE=facets.mantle()
DECK=facets.deck(MANTLE,DECK_END)
LONGERON=facets.longeron()
BONNET=facets.bonnet()
TROUGH=facets.trough(TAIL)
FLANK=facets.flank()
STERN=facets.heat_shield()

WINGBAND=((47.94,49.17),(49.4,49.55))
BOWBAND=((9.6,10.28),(10.45,10.57))
def mantle(side):
 part('Airframe / Mantle')
 S=MANTLE
 # Forward shoulder. The crease at u=3 is an uninterrupted highlight from bow to wing.
 fore=Poly([(1,FORE_EDGE),(6,FORE_EDGE),(6,40.6),(1.55,40.6),(1.55,31),(1,29)])
 seams=[[(3,-3),(3,3.4)],[(3.42,9),(3.42,16.8),(3.0,18.2),(3.0,26.9),(3.36,28.3),(3.36,41)],
  step(1,3,3.4,.9,.6),step(3,6,5.6,-1.1,.45),step(1,3.42,9.0,1.3,.75),step(3.42,6,12.1,-1.2,.4),
  step(1,3.42,16.8,0),step(3.2,6,19.6,-1.3,.45),step(1,3.0,22.6,1.5,.7),step(3.0,6,26.6,1.7,.42),
  step(1,3.36,29.6,1.4,.75),step(3.36,6,33.1,-1.2,.4),step(1,3.36,35.7,1.3,.7),
  [(4.86,-3),(4.86,41)]]
 # Recess the thruster and inspection lids in the flat beside the chine.
 features=[
  ('rcs',3.98,3.99,.367,.918),
  ('door',4.13,15.0,.38,.9,{'mat':'silt'}),
  ('door',3.975,22.2,.55,1.2,{'mat':'silt'}),
  ('door',3.99,29.4,.5,1.0),('door',2.848,33.4,.62,2.3,{'mat':'shell'}),('door',4.14,38.2,.45,1.2,{'mat':'silt'}),
  ('door',5.42,24.0,.4,.9),('door',5.42,16.6,.4,.95),('door',5.42,36.6,.5,1.1)]
 def coat(u,v,i):
  if u>4.86:return 'tile' if v<34 else 'shell'
  if u<3.05:return 'shell' if int(v*.41)%4 else 'chalk'
  return 'shell' if (v<12 or v>20) else 'chalk'
 # Replace only the planar 58-degree return. The launch shutters and
 # their three pressure trays share that face, clear of the deck below.
 import probe_bays
 a,b=probe_bays.STRIP
 fore=fore.difference(rect(probe_bays.CREASE,a,6.001,b))
 A=Skin(S,fore,seams,coat,features,lambda u,v,i:.0 if u>3 else .03,name='shoulder',corner=.09)
 # The deck and shoulder have independent roll-offs. Lap their backing
 # sheets under the shut line, including the widening aft end of the deck.
 # Lap the end seals under the fixed cheeks of each probe rack. Both
 # short returns stay clear of the pressure trays and shutter guides.
 backing(S,.92,FORE_EDGE,5.98,a+.075,-.12)
 backing(S,.92,a,probe_bays.CREASE,b,-.12)
 backing(S,.92,b-.075,5.98,30.9,-.12)
 backing(S,1.57,30.9,5.98,40.58,-.12)
 # The longitudinal breaks bound the removable covers over the coolant lines.
 aft=Poly([(1.55,40.6),(6,40.6),(6,69.4),(1.55,69.4)])
 seams=[[(2.92,40),(2.92,50.6),(3.02,51.4),(3.02,70)],[(3.6,40),(3.6,47.3),(3.42,49)],[(3.13,51.4),(3.13,70)],[(3.02,51.4),(3.13,51.4)],
  [(4.86,40),(4.86,54.6),(5.04,55.56),(5.04,70)],step(1.5,2.92,46.2,1.2,.75),step(2.92,6,44.6,2.3,.42),step(3.13,6,51.4,1.4,.62),
  step(3.02,6,57.1,1.7,.62),step(3.02,6,62.7,1.2,.66),step(3.13,6,67.6,-.6,.5),step(1.5,3.02,53,1.3,.8),step(1.5,3.02,60.4,-1.1,.8),
  [(4.0,67),(4.0,70)]]
 features=[('door',4.42,43.4,.6,1.1,{'mat':'silt'}),
  ('door',4.3,49.3,.8,1.35),('door',4.62,54.3,.6,1.2,{'mat':'silt'}),
  ('door',5.42,49.8,.56,1.2,{'mat':'silt'}),
  ('door',5.41,55.24,.71,1.29,{'mat':'silt'})]
 import watchposts
 guard=watchposts.aperture(S,1)
 B=Skin(S,aft.difference(guard),seams,lambda u,v,i:'tile' if u>4.86 or (3.02<u<3.13 and v>51) else 'shell' if u>3.05 else 'silt',features,
  lambda u,v,i:.0 if u>3 else .03,name='wing',corner=.1)
 backing(S,1.57,40.6,5.98,51.4,-.12)
 backing(S,1.57,51.4,5.,S.v1,-.12,holes=(guard,))
 B.fitted.append(guard.buffer(.13))
 backing(S,5.0,51.4,5.98,S.v1,-.12)
 # Quiet service lettering and scribed inspection fields, concentrated around the access points.
 A.scribe([(2.45,17.4),(2.45,21.5),(2.62,22.3)]);A.scribe([(4.45,20.2),(4.45,25.2),(4.25,26.1)]);A.scribe([(3.75,12.9),(3.75,14.1)])
 A.scribe([(2.42,24.9),(2.8,25.3)]);A.scribe([(4.2,30.2),(4.6,30.7),(4.6,32.2)]);A.scribe([(3.55,34.4),(4.55,34.4),(4.7,35.0),(4.7,39.8)])
 B.scribe([(3.75,47.9),(4.7,48.5)]);B.scribe([(3.3,53.6),(3.3,56.6)]);B.scribe([(4.55,60),(4.55,66.5)]);B.scribe([(4.2,51.2),(4.75,51.7),(4.75,55.9)])
 A.tool(23,.85,side=side);B.tool(41,.85,side=side)
 for z in (A,B):z.studs(.62,.085,lambda p,i:p.face.area>.6 and i%2==0 and p.face.distance(guard)>.12)
 # Continue the recognition band across the uninterrupted outer wing.
 for a,b in WINGBAND:B.paint(sweep(S,.681,a,b,3.13,5.95),'mustard')
 for a,b in BOWBAND:A.paint(sweep(S,.791,a,b,1.0,4.84),'mustard')
 A.paint(Poly([(3.16,19.2),(3.225,19.7),(3.225,26.0),(3.16,26.0)]),'mustard')
 B.text(3.78,49.6,'NO STEP',.13,'stencil',side)
 watchposts.leaves(S,side,1)
def longeron(side):
 part('Airframe / Longerons')
 S=LONGERON;end=S.v1
 region=rect(0,1.0,5,end)
 seams=[[(1.0,0),(1.0,end+1)],[(3.55,8),(3.55,30.5),(3.35,32),(3.35,46),(3.6,47.5),(3.6,68)],
  step(1,5,5.4,1.6,.55),step(0,5,13.2,1.5,.5),step(1,5,21.8,1.9,.5),step(0,3.45,29.4,1.6,.6),step(3.4,5,27,-.9,.5),
  step(1,5,37.0,1.8,.55),step(0,5,45.2,1.9,.5),step(1,5,52.8,-1.7,.55),step(0,5,59.6,1.7,.5),step(1,5,67.2,1.5,.5),step(0,5,72.6,1.2,.5),step(3.45,5,41.2,-1.1,.5)]
 features=[('door',2.5,10.4,.3,1.05),
  ('door',2.5,26.4,.6,1.35,{'mat':'silt'}),('door',3.68,43.4,.55,1.2),('door',4.46,64.4,.6,2.7,{'mat':'tile'}),
  ('door',2.5,49.6,.8,1.5,{'mat':'silt'}),('door',4.37,70.9,.6,1.1)]
 def coat(u,v,i):
  if u<1:return 'iron'
  if u>3.4:return 'tile' if not 45<v<53 else 'shell'
  return 'chalk' if 21<v<30 or 58<v<68 else 'shell'
 A=Skin(S,region,seams,coat,features,lambda u,v,i:.0 if u<1 else (.0,.05,.0,.08)[i%4],name='longeron',corner=.12,th=.13,lip=.02,gap=.024)
 backing(S,0,1,5,end,-.14);close(S,end)
 A.paint(Poly([(2.7,14.3),(2.83,14.8),(2.83,36.6),(2.7,37.3)]),'mustard')
 for a,b in BOWBAND:A.paint(sweep(S,.791,a,b,0,5),'mustard')
 A.paint(Poly([(1.95,60.4),(3.0,61.6),(3.0,62.0),(1.95,60.8)]),'mustard')
 A.scribe([(2.5,15.0),(2.5,20.8),(2.8,21.6)]);A.scribe([(2.3,31.8),(2.3,36.8)]);A.scribe([(1.9,54),(2.8,54.6),(2.8,58.9)])
 A.scribe([(4.45,46.8),(3.8,47.5),(3.8,51.6)]);A.scribe([(2.4,39),(2.7,39.6),(2.7,44.4)])
 A.studs(.7,.1,lambda p,i:p.face.area>1.2 and i%2);A.tool(31,.85,side=side)
 A.text(4.292,48.9,'SC - 07',.56,'mustard',side)
def bonnet(side):
 part('Airframe / Torch bonnets')
 S=BONNET;region=rect(0,45.2,7,S.v1)
 seams=[[(1.0,44),(1,73)],[(6.0,44),(6,73)],[(2.55,49),(2.55,66)],[(4.55,47),(4.55,58.8),(4.85,60),(4.85,73)],
  step(1,6,49.6,.0),step(1,2.6,54.6,1.4,.5),step(2.55,4.55,53.4,0),step(4.5,6,55.6,-1.3,.5),step(0,2.6,61.0,1.2,.5),step(2.55,4.85,60,0),
  step(4.8,7,62.6,-1.2,.5)]
 features=[('door',3.55,57.2,1.2,1.9,{'mat':'silt'}),('door',5.5,58.9,.62,1.3),
  ('door',1.5,64.8,.6,1.4),('door',5.5,52.6,.44,1.9,{'mat':'shell'})]
 def coat(u,v,i):
  if u<1 or u>6:return 'iron'
  return 'tile' if 2.5<u<4.8 else 'shell'
 A=Skin(S,region,seams,coat,features,name='bonnet',corner=.13,th=.14,lip=.022,gap=.026)
 backing(S,0,45.2,7,S.v1,-.15)
 for a,b in WINGBAND:A.paint(sweep(S,.681,a,b,0,7),'mustard')
 for u,s,e in ((2.73,54.0,59.4),(4.4,54.0,58.4)):A.paint(rect(u-.03,s,u+.03,e),'mustard')
 A.scribe([(3.0,54.2),(4.1,54.2),(4.1,55.6)]);A.scribe([(1.7,50.6),(1.7,53.9)]);A.scribe([(5.3,56.3),(5.3,57.6)])
 A.studs(.7,.1,lambda p,i:p.face.area>1.1);A.tool(5,.85,side=side)
def trough(side):
 part('Airframe / Dorsal shoulders')
 S=TROUGH;end=71+TAIL
 features=[('door',1.5,36.0,.52,1.3,{'mat':'silt'})]
 region=rect(0,30.4,3,end).difference(rect(-.1,39.45,2,SPEC['stations'][-1]))
 A=Skin(S,region,[[(1,30),(1,end+1)]]+[step(0,3,v,d,.55) for v,d in ((34,.8),(40.4,-1.1),(47.6,1.1),(52.6,-.7),(58.4,1.),(65,-1.),(70.4,1.))],
  lambda u,v,i:'steel' if u<1 else 'tile',features,name='trough',th=.1)
 film(S,region,-.115,'black');close(S,end,depth=.1)
 # The level deck laps over the outer cheeks, so they carry no fasteners.
 A.studs(.62,.08,lambda p,i:p.face.area>.8 and p.face.centroid.x>1 and not (p.face.centroid.x>2 and 39<p.face.centroid.y<SPEC['stations'][-1]))

def disc_at(p,r):
 with frame(p):
  ring((0,0,0),r,r*.76,.03,'tungsten',n=24,bv=.004);cyl((0,0,-.005),r*.74,.02,'sensor',n=24)
def flank(side):
 part('Airframe / Flanks')
 S=FLANK
 # One small purge outlet per atmosphere processor, just aft of the inlet.
 features=[('door',2.5,24.6,.44,3.0,{'mat':'shell'}),('door',1.55,DOCK_FORE-1.5,.62,.9,{'mat':'silt'}),
  ('door',2.5,38.8,.6,1.15),('rcs',2.5,14.1,.5,1.1),
  ('door',2.5,51.0,.5,1.1),('vent',2.5,49.0,.31,1.12,{'n':5})]
 cutters=[[(1.12,12),(1.12,57)],[(3.1,12),(3.1,57)]]+[step(1.1,3.1,v,d,.5) for v,d in ((15.7,.9),(21.9,.9),(37.1,-.8),(49.6,.6),(52.5,.6))]+\
  [step(3.1,4,v,d,.5) for v,d in ((19.8,.3),(25.9,.3),(36,.3),(51.6,.2))]+[step(0,1.12,v,d,.5) for v,d in ((18.6,.3),(24.9,-.3),(35.6,.3),(50.9,.2))]
 lo=lambda u,v,i:.05 if 1.12<u<3.1 else 0.
 all_=[]
 for a,b in ((12.35,DOCK_FORE-.28),(DOCK_AFT+.28,40.75),(47.75,56.1)):
  fs=[f for f in features if a<f[2]<b]
  A=Skin(S,rect(0,a,4,b),[[(u,v) for u,v in s] for s in cutters],lambda u,v,i:'tile' if 1.12<u<3.1 else 'iron' if u>3.1 else 'shell',fs,lo,name='flank %d'%a,corner=.13,th=.16,lip=.022)
  backing(S,0,a,4,b,-.17)
  # Folded returns close the exposed ends of the armour.
  for v in (a,b):returns(S,v)
  A.tool(a and int(a),.9,side=side);A.studs(.66,.1,lambda p,i:p.face.area>.8 and 1.12<p.face.centroid.x<3.1,r=.024);all_.append(A)
 A,B,C=all_
 # The cheek below the recessed launch ports is continuous armour.
 # Match the chisel at station zero and carry its top seam to the registry.
 seams=[[(1.12,0),(1.12,12.31)],[(3.1,0),(3.1,12.31)],
        step(0,1.12,3.21,.61,.5),step(0,1.12,8.26,.66,.5),
        step(1.12,3.1,2.02,-.87,.6),step(1.12,3.1,7.23,.92,.4),
        step(3.1,4,4.67,-.43,.58),step(3.1,4,9.32,.35,.56)]
 R=Skin(S,rect(0,0,4,12.31),seams,lambda u,v,i:'tile' if 1.12<u<3.1 and v>1.6 else 'shell' if u<3.1 else 'iron',
        lift=lambda u,v,i:.024 if 1.12<u<3.1 else 0.,name='bow cheek',corner=.084,th=.097,gap=.017)
 backing(S,0,0,4,12.31,-.108);returns(S,12.31,depth=.17)
 R.scribe([(2.84,2.02),(2.84,4.01),(2.65,4.26),(2.65,6.59)])
 R.scribe([(1.49,8.82),(1.49,11.77)])
 R.paint(Poly([(3.16,.68),(3.27,.92),(3.27,7.07),(3.16,7.29)]),'mustard')
 R.paint(Poly([(1.29,.44),(1.29,.57),(2.86,.57),(2.86,.44)]),'mustard')
 R.studs(.76,.096,lambda p,i:p.face.area>1.35,r=.019)
 R.tool(8,.68,side=side)
 A.text(1.55,19.1,'INTREPID',.7,'sign',side,tracking=.2);A.text(2.25,19.1,'SC - 07     LONG RANGE SURVEY',.1,'stencil',side,bold=0)
 C.text(1.55,49.0,'GROUND PURGE',.084,'stencil',side)
 A.paint(Poly([(3.16,16.6),(3.3,16.6),(3.3,25.0),(3.16,25.0)]),'mustard')
 A.scribe([(1.4,16.9),(1.4,21.7)]);A.scribe([(2.92,23.3),(2.92,DOCK_FORE-.72)]);B.scribe([(1.4,36.6),(1.4,40.4)])
def deck():
 part('Airframe / Nose casing')
 S=DECK
 centre=(1.5,RESCUE_Y)
 hole=Poly(place(S,centre,np.array(polar(80))*.676))
 import mission
 quad=mission.atmosphere_hole(S)
 region=rect(0,FORE_EDGE,3,DECK_END).difference(hole).difference(quad)
 seams=[[(1.5,14.8),(1.5,19.2)],[(.62,2.5),(.62,8.7)],[(2.38,2.5),(2.38,8.7)],[(1.5,-3),(1.5,2.5)],
  step(0,3,2.5,0),step(0,3,8.7,0),[(-.1,13.9),(1.1,14.8),(1.9,14.8),(3.1,13.9)],step(0,3,19.2,0),
  [(-.1,24.4),(.7,23.6),(2.3,23.6),(3.1,24.4)],[(-.1,27.3),(.7,28.1),(2.3,28.1),(3.1,27.3)],
  step(0,3,31.2),step(0,3,36.4),[(.83,31.2),(.83,36.4)],[(2.17,31.2),(2.17,36.4)]]
 features=[('door',1.5,5.0,.9,1.9,{'mat':'tile'}),('array',1.5,7.45,.95,1.1),('door',.32,6.2,.2,.8),('door',2.68,6.2,.2,.8),
  ('door',.6,21.4,.7,1.4),('door',2.4,21.4,.7,1.4)]
 def coat(u,v,i):
  if 31.2<v<36.4:return 'navy' if .83<u<2.17 else 'tile'
  return 'chalk' if 8<v<14.5 else 'shell'
 A=Skin(S,region,seams,coat,features,lambda u,v,i:.03 if .62<u<2.38 and 2.5<v<8.7 else 0.,name='deck',corner=.12)
 backing(S,0,FORE_EDGE,3,DECK_END,-.13,holes=(hole,quad))
 A.fitted.append(quad.buffer(.115))
 A.scribe([(.7,9.4),(.7,13.2)]);A.scribe([(2.3,9.4),(2.3,13.2)]);A.scribe([(.5,19.9),(2.5,19.9)])
 A.fitted.append(window(S,*centre,2.96,2.51,.24))
 # A pair of painted rescue pointers sits on the deck, outside the screw ring.
 for side in (-1,1):
  d=[(side*x,y) for x,y in ((.839,0),(1.23,-.378),(1.23,-.15),(1.075,0),(1.23,.15),(1.23,.378))]
  A.paint(Poly(place(S,centre,d)),'mustard')
 A.studs(.6,.085,lambda p,i:p.face.area>.7 and p.face.distance(quad)>.14);A.tool(9,.9)
 # Tail number read from the port side and a single datum chevron ahead of it.
 A.text(1.5,11.9,'07',.95,'mustard',1,reading='port')
 for s in (0,1):
  A.paint(Poly([(1.5,9.35+.42*s),(1.8,9.83+.42*s),(1.8,9.83+.42*s+(.24 if not s else .1)),(1.5,9.35+.42*s+(.24 if not s else .1)),(1.2,9.83+.42*s+(.24 if not s else .1)),(1.2,9.83+.42*s)]),'mustard')
 rescue()
def stern():
 part('Airframe / Stern heat shields')
 S=STERN;end=77.88+TAIL;t=TAIL;start=SPEC['stations'][-1]
 features=[('rcs',3.5,76.86+t,.62,1.0)]
 seams=[[(1,start-1),(1,end+1)],[(6,start-1),(6,end+1)],step(0,7,73.2,0),step(0,7,77.24,0),step(0,7,76.2+t,0)]
 A=Skin(S,rect(0,start,7,end),seams,lambda u,v,i:'iron' if u<1 or u>6 else 'shell',features,name='stern',th=.13,lip=.02,corner=.12)
 backing(S,0,start,7,end,-.145);close(S,end)
 A.studs(.7,.1,lambda p,i:p.face.area>1.2)
 A.text(3.5,74.7,'INTREPID',.68,'sign',1,tracking=.18)
 for u in (2.12,4.88):A.paint(rect(u-.03,73.2,u+.03,79.6),'mustard')
 # Let each dorsal shoulder down onto the roof with one straight end facet.
 from hull import roof_height
 y=TROUGH.v1;p=TROUGH.p[-1];q=p.copy();e=y+1.3
 for j,(x,z) in enumerate(p):q[j,1]=roof_height(x,e)+(.04 if j in (1,2) else -.25)
 W=facets.Folded([(y,p),(e,q)],station=False,edge=.016)
 for side in (-1,1):
  with frame(mirror=side):
   part('Airframe / Dorsal shoulders');zone=rect(0,y,3,e)
   Skin(W,zone,[],'tile',name='run-out',th=.09,corner=0.);film(W,zone,-.10,'black')
def coolant_lines():
 """Three insulated lines under the wing-root covers, following each change of slope."""
 part('Airframe / Coolant trays')
 stations=[51.9,*[v for v in MANTLE.vlines if 51.9<v<69.],69.]
 for u,mat in ((3.045,'titanium'),(3.075,'cu'),(3.105,'tungsten')):
  run=MANTLE.lift([(u,v) for v in stations],-.272)
  for a,b in zip(run,run[1:]):
   tube(a,b,.049,mat,10)
def clear():
 """Remove the earlier blocky deck plates now covered by the lofts; structure stays in place."""
 from hull import section
 def top(x,y):
  s=section(min(y,72.4));x=abs(x)
  for a,b in zip(s,s[1:]):
   if x<=b.x+1e-6:return lerp(a.z,b.z,max(0,(x-a.x)/max(1e-6,b.x-a.x)))
  return s[-1].z
 def bounds(x,y,z):
  a=abs(x)
  if not -1<y<69:return False
  if z<2.2 or z<top(x,y)-.055:return False
  if y>57 and a<8:return False
  if y>38 and a<2.3:return False
  if y>56.3 and a>19.4:return False
  return True
 n=under({'Airframe / Pressure shell'},lambda k,c,h:False,None,bounds)
 # The rescue sleeve is a separate pressure return and survives this pass.
 n+=under({'Airframe / Sensor array'},lambda k,c,h:False,None,lambda x,y,z:y>9 and z>3 and abs(x)>2.2)
 # Side trim behind the new flank armour, leaving the pressure wall and hatch untouched.
 def flanked(x,y,z):
  if not (12.6<y<DOCK_FORE-.4 or DOCK_AFT+.4<y<40.6):return False
  return abs(x)>beam(y)+.03 and -.1<z<2.6
 return n+under({'Airframe / Pressure shell'},lambda k,c,h:False,None,flanked)
def paired(side):
 mantle(side);longeron(side);bonnet(side);trough(side);flank(side);coolant_lines();settle()
def central():deck();stern();settle()
