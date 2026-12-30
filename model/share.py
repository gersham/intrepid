"""Geometry that the browser stores once and places many times.

shared(name, draw) simply calls draw() for Cycles, the native files and navigation.
The web exporter sets WEB. The first copy of a name then goes into a prototype part in
local space and every copy is logged in INSTANCES. Lights are still emitted per copy.
Every copy is drawn and compared with its prototype, so a part that varies cannot be
shared by mistake. Mirrored copies get their own prototype to keep the winding right."""
from kit import *
import kit
import numpy as np
WEB=False
MARK=' / Shared / '
INSTANCES=[]
PROTOS={}
_open=False
def reset():
 INSTANCES.clear();PROTOS.clear()
def _record(draw):
 """Run draw() and return only the geometry that it added."""
 global _open
 held,kit.data=kit.data,defaultdict(lambda:[[],[],[]])
 _open=True
 try:draw();return kit.data
 finally:kit.data=held;_open=False
def _points(batches,m):
 """Batches in local coordinates, by material. kit.geom stores points with y mirrored."""
 inv=np.array(m.inverted());out={}
 for key,(v,f,_) in batches.items():
  p=np.array(v,float);p[:,1]*=-1;out[key[1:]]=(p@inv[:3,:3].T+inv[:3,3],len(f))
 return out
def shared(name,draw):
 if not WEB or _open:return draw()
 area=kit.PART;m=kit.MAT.copy();r=np.array(m)[:3,:3]
 assert abs(r@r.T-np.eye(3)).max()<1e-4,name+' is scaled and cannot be shared'
 flip=Matrix.Identity(4)
 if m.determinant()<0:flip=Matrix.Diagonal((-1,1,1,1));name+=' mirrored';m=m@flip
 copy=_record(draw)
 assert {k[0] for k in copy}=={area} and kit.PART==area,name+' must stay in one part'
 if name not in PROTOS:
  lamps=len(lights);base=kit.MAT;kit.MAT=flip
  try:local=_record(draw)
  finally:kit.MAT=base;del lights[lamps:]
  path=area+MARK+name;PROTOS[name]=(path,_points(local,Matrix.Identity(4)))
  for key,value in local.items():kit.data[(path,*key[1:])]=value
 path,want=PROTOS[name];got=_points(copy,m)
 assert want.keys()==got.keys(),name+' changes its materials between copies'
 for key,(p,n) in want.items():
  q,k=got[key]
  assert p.shape==q.shape and n==k and abs(p-q).max()<2e-4,name+' differs between copies: '+str(key)
 INSTANCES.append((path,area,m))
