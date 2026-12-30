"""Outboard airfoil and the swept split trailing edges of Intrepid.

Dimensions are taken on the assembled wing. The same outer mould line is
applied to the pressure liner, skins, tank jackets, trim and camera bounds.
"""
from stations import SHIP,local

PROFILE=SHIP['outboardWing']
ROOT=PROFILE['root']
Z0=PROFILE['datum']
(ya,xa),(yb,xb),(yc,xc),(yd,xd)=SHIP['hullHalfWidths'][3:7]
NOSE=(xb-xa)/(yb-ya)
SWEEP=(yd-yc)/(xc-xd)

def clamp(t):return min(1.,max(0.,t))
def eased(x):
 t=clamp(x)
 return t*t*(3.-2.*t)

def profile(x,y,z):
 """Convert a skin ordinate to the assembled wing section at (span, station)."""
 x=abs(x)
 if x<=ROOT or y<=SHIP['fuel']['scoopEnd']+.55:return z
 # Leave the blade tracks and the forward optical bench rigid. Fade the
 # reduced leading-edge radius into the shoulder of the tip instrument.
 mix=eased((x-ROOT)/PROFILE['blend'])
 front=(y-ya)*NOSE+xa+.47-x
 lead=eased((y-SHIP['fuel']['scoopEnd']-.55)/2.82)*(1-eased((y-58.7)/1.58))
 lead*=1-eased(front/2.56)
 # Distance ahead of the swept hinge line. A nearly linear taper through
 # the aft third, with zero slope at the junction to the tank crown.
 d=yc+(xc-x)*SWEEP-y
 t=clamp(d/PROFILE['run'])
 tail=1-t*(.97+t*(1.06-1.03*t))
 scale=1-mix*((1-PROFILE['leadingScale'])*lead+(1-PROFILE['trailingScale'])*tail)
 return Z0+(z-Z0)*scale

def elevons():
 """Split the replaceable aft edge at the paired hinges, with a narrow
 metal wear strip at the low point. Local +Y points aft along the normal."""
 from kit import V,X,Y,Z,along,frame,basis,part,loft,plate,box,fastener
 part('Airframe / Aft thermal bridge')
 with along((xc,local(yc),Z0),(xd,local(yd),Z0)) as span:
  with frame(m=basis(X,-Y,Z)):
   # Sweep away from the outboard corner and shorten at the nozzle root.
   def width(s):
    return PROFILE['flapChord']*min(1.,.21+s*.86,.22+(span-s)*.82)
   def section(s,v,side):
    y=-.224+v*(width(s)+.224)
    return V((s,y,side*(.731-.553*v)))
   # A full-length spar behind the four independently skinned panels.
   box((span*.5,-.079,0),(span-.21,.268,1.173),'tungsten',.037,.06)
   for j in range(4):
    a=.075+j*(span-.15)/4+.015
    b=.075+(j+1)*(span-.15)/4-.015
    stations=[a]+[t for t in (.919,span-.907) if a<t<b]+[b]
    for s,t in zip(stations,stations[1:]):
     def end(u):
      return [section(u,v,k) for v,k in [(0,-1),(1,-1),(1,1),(0,1)]]
     loft(end(s),end(t),'iron',.009)
     for k in (-1,1):
      def panel(l,r,first,last,mat,h=.032):
       pts=[section(x,v,k)+Z*k*h for x,v in ((l,first),(r,first),(r,last),(l,last))]
       plate(pts,mat,h+.014,.006,Z*k)
      panel(s+.012,t-.012,.175,.878,'shell' if k>0 else 'silt')
      panel(s+.004,t-.004,.892,1.,'titanium',.018)
      panel(s+.014,t-.014,.066,.136,'carbon',.019)
      if j in (0,3):
       panel(s+.164,s+.223,.208,.817,'mustard',.048)
    for u in (a+.39,b-.39):
     for k in (-1,1):
      box((u,-.059,.677*k),(.318,.272,.12),'steel',.024,.048)
      fastener((u,-.021,k*.739),Z*k,.032)

