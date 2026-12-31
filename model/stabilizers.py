"""Canted stabilizers. Root fairings sit on the aft longerons, inboard of
the torch cowls. Each side has a swept leading spar, a tapered main panel
and a narrower rudder behind the rear spar. Station coordinates are physical.
"""
from kit import *
from atelier_hull import Loft,Skin,rect,step,film,settle,Poly
import numpy as np

spec=SHIP['stabilizers']
root,deck=spec['root']
cant=radians(spec['cant'])
rows=spec['sections']
span=rows[-1][0]
axis=V((sin(cant),0,cos(cant)))
normal=Y.cross(axis)
def saddle():
 # A long shallow shoe spreads the fin load across the raised inner spar.
 rings=[]
 for y,w,lo,hi,dx in ((61.4,.31,6,6.52,0),(63.22,1.03,5.74,6.81,.09),
                       (65.86,1.274,5.52,7.06,.19),(72.6,1.215,5.41,6.85,.19),
                       (77.74,.919,4.84,6.13,-.036),(78.67,.47,4.91,5.45,-.23)):
  ring=[(root+dx+x*w,y,lo+(hi-lo)*h) for x,h in
        ((-1,0),(-.975,.45),(-.61,.96),(.41,1),(.87,.72),(1,.25),(1,0))]
  rings.append(ring)
 for j,(a,b) in enumerate(zip(rings,rings[1:])):
  loft(a,b,'silt' if j in (0,4) else 'iron',.043)
  for k in (1,4):
   corners=[a[k],a[k+1],b[k+1],b[k]]
   plate(corners,'steel',.076,.012,Z)
 # Flush-bolted fairing, with the receiving slots for the removable fin.
 for x in (-.8,.86):
  for y,h in ((65.7,6.52),(67.45,6.55),(71.9,6.41),(75.75,6.05)):
   cyl((root+x,y,h),.074,.064,'tungsten',Z,24,.006)
   fastener((root+x,y,h+.035),Z,.039)

def foil(side):
 # Loft coordinates are chord, span and thickness. Taper both faces to a
 # sharp, straight spar with a shallow flat along the leading edge.
 def face(sign):
  section=[(0,.10),(.052,.455),(.215,.938),(.51,1),(.744,.661),(.946,.281),(1,.095)]
  return Loft([(s,[(a+(b-a)*t,sign*r*w) for t,w in section]) for s,a,b,r in rows],
               roll=.043,pitch=1.08,out=(0,0,sign))
 body=rect(0,rows[0][0],6,span)
 for f in (-1,1):
  S=face(f)
  seams=[[(.964,-2),(.964,9)],[(4,-2),(4,9)],
         step(.964,4,1.29,.29,.58),step(.964,4,5.96,.32,.62),
         [(0,7.73),(6,7.73)],[(4,3.02),(6,3.29)],[(4,6.11),(6,6.38)],
         [(1.96,-2),(1.96,1.53)],[(0,3.48),(.964,3.61)]]
  def skin(u,v,i):
   if u<.965:return 'metal'
   if v>7.73:return 'tungsten'
   if v<1.35:return 'iron'
   if u>4:return 'silt' if v>3 else 'iron'
   return 'tile' if v>5.99 else 'shell'
  A=Skin(S,body,seams,skin,th=.046,lip=.011,gap=.024,corner=.036,name='rudder')
  film(S,body,-.049,'blueblk')
  # Leading-edge erosion strip, unit marking and two restrained tip bands.
  A.paint(rect(.19,.01,.38,8.32),'tungsten')
  for a,b in ((6.816,7.343),(7.472,7.578)):
   A.paint(Poly([(.02,a-.29),(5.98,a+.27),(5.98,b+.27),(.02,b-.29)]),'mustard')
  A.paint(Poly([(1.58,1.91),(1.69,1.91),(1.52,4.14),(1.41,4.14)]),'silt')
  A.scribe([(1.29,4.75),(2.6,4.95),(2.72,5.21),(3.9,5.33)])
  A.scribe([(4.31,3.6),(4.82,3.7),(4.82,5.78)])
  A.studs(.74,.089,lambda p,i:p.face.area>.62,.019)
  # The airframe number faces outboard. Mirror the baseline on the port fin.
  if f>0:
   from atelier_hull import text
   text(S,2.813,3.78,'07',1.125,'paint',.007,side,reading='foil',tracking=.085)
   text(S,2.813,2.741,'INTREPID',.153,'stencil',.006,side,reading='foil',tracking=.19)
  for t in (1.99,4.43,6.771):
   # Hinge access plates on the trailing spar.
   with S.pose(4,t):
    box((0,0,.004),(.216,.475,.061),'tungsten',.018,.058)
    box((0,0,.032),(.142,.356,.054),'metal',.018,.036)
    for v in (-.129,.129):fastener((0,v,.061),Z,.017)
 # Close the leading and trailing spars and the clipped tip.
 for j,u in enumerate((0,6)):
  a,b=face(-1),face(1)
  ts=np.linspace(rows[0][0],span,37)
  q=[(u,t) for t in ts]
  left,right=a.at(q),b.at(q)
  for i in range(len(q)-1):
   plate([left[i],right[i],right[i+1],left[i+1]],'tungsten' if j else 'metal',.03,.005,X if j else -X)
 for d in (span,rows[0][0]):
  q=[(u,d) for u in np.linspace(0,6,31)]
  left,right=a.at(q),b.at(q)
  for i in range(len(q)-1):
   plate([left[i],right[i],right[i+1],left[i+1]],'iron',.027,.004,Y if d==span else -Y)

def build():
 for side in (-1,1):
  part('Airframe / Stabilizer / '+('Port' if side<0 else 'Starboard'))
  with frame(mirror=side):
   with frame((0,0,SHIP['freight']['crownRise'])):saddle()
   with frame((root,0,deck),m=basis(Y,axis,normal)):foil(side)

