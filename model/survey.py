"""Rough landing site and non-contact limit for the boarding lock.
Terrain heights use metres relative to the nominal tripod contact plane."""
from kit import *
import numpy as np
from scipy.ndimage import map_coordinates

def touchdown(x,y):
 # Keep bearing flats at the three gear pads. Preserve the ramp contact line.
 def clearance(i,xp,yp):
  g=SHIP['mainGear' if i else 'noseGear']
  a,b=g['halfPad'],g['halfLength']
  if i==0:a,b=b,a
  return np.hypot(np.maximum(abs(x-xp)-a,0.),np.maximum(abs(y-yp)-b,0.))
 q=np.minimum.reduce([clearance(i,*p) for i,p in enumerate(SHIP['landingGear'])])
 toe=SHIP['stations'][-1]+sqrt(SHIP['ramp'][1]**2-(SHIP['bayElevation']-SHIP['groundElevation'])**2)
 # Include one interval of the coarse triangulation beyond every bearing edge.
 contact=np.minimum(q,abs(y-toe))
 return np.clip((contact-1.53)/4.3,0,1)
def surface():
 from outpost import escarpment
 escarpment()
 part('Outpost / Basalt shelf')
 # Dense measurements by the lock. Open the spacing gradually with distance.
 x=np.r_[-np.geomspace(4.55,185,168)[::-1],np.linspace(-4.5,4.5,218),np.geomspace(4.55,185,168)]
 y=np.r_[-np.geomspace(5.05,188,165)[::-1],np.linspace(-5,5,224),np.geomspace(5.05,238,202)]
 x,y=np.meshgrid(x,y);nx=x.shape[1]
 rng=np.random.default_rng(448)
 r=np.hypot(x,y-2)
 def rough(scale):return map_coordinates(rng.random((143,143))-.5,[x/scale,y/scale],mode='grid-wrap',order=3)
 detail=.029*rough(.14)+.017*rough(.069)+.008*rough(.031)
 liftMask=np.clip((r-2)/5,0,1)
 # On the test slope and small ridge, one side of the cabin lies over
 # noticeably higher ground. The entry step itself is clear of that ridge.
 rise=.069*x+.032*y+.118*np.exp(-((x-.71)**2+(y-2.68)**2)*3.08)
 distant=(1.43*rough(34)+.78*rough(7.1)+.56*rough(3.7))*np.clip((r-5.)/25.,.065,1)
 field=detail+.089*rough(.52)+.115*rough(1.66)+rise*(1-liftMask)+distant
 # Keep the apron under the fuselage well below the interior ground line.
 z=SPEC['groundElevation']+field*touchdown(x,y)
 vert=np.stack([x,y,z],-1).reshape(-1,3)
 indices=np.arange(nx*(x.shape[0]-1)).reshape(-1,nx)[:,:-1].reshape(-1)
 faces=np.stack([indices,indices+1,indices+nx+1,indices+nx],-1)
 geom(vert.tolist(),faces.tolist(),'dust',smooth=True)
 # Protect every vertex in a padded footprint, including the step at full throw.
 # The 0.065 m pad on each axis exceeds one full mesh interval near the well.
 busy=(r<1.59)|((abs(x)<.65)&(y>-.01)&(y<1.53))
 hi=z[busy].max()
 floor=SPEC['groundElevation']
 maxDrop=SPEC['lift']['travel']
 reserve=.073
 bellyRest=-.144
 chosen=min(maxDrop,bellyRest-hi-reserve)
 if chosen<4.37:raise ValueError('No boarding at this location, terrain is too high')
 limit=chosen/maxDrop
 print('SURFACE',round(z[busy].min(),4),round(hi,4),'stop',round(chosen,4),'minimum gap',round(bellyRest-chosen-hi,4),flush=True)
 # Fractured rock outcrops at the edge of the landing. Keep the grade unobstructed.
 part('Outpost / Talus')
 for i in range(1597):
  angle=rng.uniform(0,tau)
  dist=2.67+rng.power(.43)*46
  a,b=dist*cos(angle),2+dist*sin(angle)
  size=min(.058+(dist-2)*.029,1.26)*rng.power(.62)
  if dist>4 and abs(a)<5 and b>5:continue
  if abs(b)<5 and abs(a)<1.65:continue
  h=z[np.argmin(abs(y[:,0]-b)),np.argmin(abs(x[0]-a))]
  rows=[];count=int(rng.integers(5,11));rx,ry=rng.uniform(.59,1.48,2);rz=rng.uniform(.22,.86)
  for j in range(count):
   t=j*tau/count;w=.69+rng.random()*.42
   u,v=cos(t)*size*rx*w,sin(t)*size*ry*w
   rows.append([(a+u*f,b+v*f+.16*size*p,h+size*rz*(p+rng.normal(0,.058))) for f,p in [(.9,-.67),(1,0),(.834,.452),(.51,.781),(.26,1)]])
  vs=[p for row in zip(*rows) for p in row]
  fs=[tuple(k+j*count for k in q) for j in range(4) for q in sides(count)]
  fs.append(tuple(range(count*4,count*5)))
  geom(vs,fs,'rock' if i%5 else 'dust')
 return limit

