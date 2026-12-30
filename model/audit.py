"""Framing and walk clearance checks using the actual mesh positions."""
from film import *
from scipy.spatial import ConvexHull
import numpy as np
def hull_check(pad=False):
 exterior(not pad)
 pts=np.array([v for (p,*rest),a in data.items() if p.startswith('Airframe') for v in a[0]])
 poly=pts[ConvexHull(pts).vertices]
 for shot in flights.exterior+flights.tests:
  if (shot.stage=='pad')!=pad or shot.name not in ['approach','zenith','departure','taxi','home','reveal','asternpass','limb','egress','coast']:continue
  def boundaries(t):
   a,b,lens,roll=shot.at(t)
   p=MIRROR@V(a)
   q=(MIRROR@V(b)-p).to_track_quat('-Z','Y') @ Quaternion(Z,radians(roll))
   pts=(poly-np.array(p))@np.array(q.to_matrix())
   uv=pts[:,:2]/-pts[:,2:]*lens/np.array([36,20.25])
   return .5+np.array([uv[:,0].min(),uv[:,0].max(),uv[:,1].min(),uv[:,1].max()])
  bounds=np.array([boundaries((f+.5)/flights.FPS) for f in range(shot.frames)])
  print(shot.name,'limits',np.round([bounds[:,0].min(),bounds[:,1].max(),bounds[:,2].min(),bounds[:,3].max()],3))
  for t in np.linspace(0,shot.duration,2*len(shot.keys)-1):
   b=boundaries(t)
   print(f'{t:4.1f} ',(b*100).round().astype(int),'min',round((.5-abs(b-.5).max())*100,1))
if __name__=='__main__':
 hull_check()
 data.clear();lights.clear()
 hull_check(True)
def walk_check(names=()):
 from mathutils.bvhtree import BVHTree
 from math import degrees
 data.clear();lights.clear()
 interiors()
 vertices=[];faces=[]
 for (p,m,*rest),(vs,fs,uvs) in data.items():
  if m in ('dim','ink','paint','sign'):continue
  n=len(vertices);vertices.extend(vs)
  faces.extend(tuple(n+x for x in f) for f in fs)
 spatial=BVHTree.FromPolygons(vertices,faces)
 shots=[s for s in flights.tests+flights.interior if s.stage=='inside' and (not names or s.name in names)]
 assert shots, names
 for s in shots:
  positions=[s.at((f+.5)/flights.FPS) for f in range(s.frames)]
  eyes=[MIRROR@V(p[0]) for p in positions]
  dist=[spatial.find_nearest(a)[-1] for a in eyes]
  lower=[min(spatial.find_nearest(a-Z*k)[-1] for k in (.23,.52,.79,1.08)) for a in eyes]
  looks=[(MIRROR@V(p[1])-v).normalized() for p,v in zip(positions,eyes)]
  print(s.name, 'eye m',round(min(dist),3), 'body m',round(min(lower),3),'closest frame',np.argmin(lower), 'peak deg per s',round(max(degrees(a.angle(b)) for a,b in zip(looks,looks[1:]))*24,2),'total route m',round(sum((a-b).length for a,b in zip(eyes,eyes[1:])),2))
  for f in range(0,len(eyes),6):
   if lower[f]<.255:
    p=eyes[f];near=min((spatial.find_nearest(p-Z*k) for k in (.23,.52,.79,1.08)),key=lambda v:v[-1]);print(f,tuple(round(v,2) for v in p),tuple(round(v,2) for v in near[0]),round(lower[f],3))
  assert min(dist)>.19 and min(lower)>.21
