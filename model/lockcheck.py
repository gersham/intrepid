"""Inspect the actual moving and fixed meshes of the ventral boarding lock.
Contact is measured in Blender metres on the un-bevelled geometry.
"""
from kit import *
import drop
import numpy as np
from collections import Counter
from mathutils.bvhtree import BVHTree

def keep_mesh(bounds):
 lo,hi=bounds
 return not (min(hi[0],2.05)<max(lo[0],-2.05) or min(hi[1],-.012)<max(lo[1],-4.144) or lo[2]>2.53 or hi[2]<-5.01)
def inspect(full=False,steps=44):
 if full:
  import render
  render.exterior(False);render.interiors()
 else:
  drop.build();drop.underside(False)
 groups=defaultdict(lambda:([],[],[]))
 for (path,mat,*_),(v,faces,_) in data.items():
  if not v:continue
  p=np.array(v)
  if path not in drop.MOTION and not keep_mesh((p.min(0),p.max(0))):continue
  vert,ind,labels=groups[path if path in drop.MOTION else 'Fixed']
  n=len(vert)
  outside=np.packbits(np.hstack((p<[-2.05,-4.145,-5],p>[2.05,-.011,2.53])),axis=1)[:,0].tolist()
  for q in faces:
   if len(set(q))!=len(q):continue
   if path not in drop.MOTION:
    mask=255
    for j in q:mask&=outside[j]
    if mask:continue
   ind.append(tuple(i+n for i in q));labels.append((path.split(' / ')[-1],mat))
  vert.extend(v)
 assert set(drop.MOTION)==set(groups)-{'Fixed'}
 for name,(v,f,labels) in groups.items():groups[name]=(np.array(v,dtype='f'),f,labels)
 fixed=BVHTree.FromPolygons(*groups['Fixed'][:2])
 pairs=Counter();first={}
 phases=np.unique(np.concatenate((np.linspace(0.,1.,steps+1),np.array(list(drop.TRACKS.values())).ravel())))
 for t in phases:
  parts={'Fixed':(fixed,groups['Fixed'][0],groups['Fixed'][1],groups['Fixed'][2])}
  for name,e in drop.MOTION.items():
   pos,angle=drop.transform(e,t)
   origin=MIRROR@V(e.get('pivot',(0,0,0)))
   m=tr(pos)@rot(math.degrees(angle),e.get('axis','Z'))@tr(-origin)
   v,f,l=groups[name]
   vv=v@np.array(m.to_3x3(),dtype='f').T+np.array(m.translation,dtype='f')
   tree=BVHTree.FromPolygons(vv,f)
   if name==drop.SOLE:
    z=float(vv[:,2].min())
    stroke=drop.TRAVEL*drop.ease(*drop.TRACKS['travel'],t)
    assert abs(z-min(-drop.KEEL,SPEC['groundElevation']+drop.LOCK['baseClearance']+drop.TRAVEL-stroke))<1e-5
    if t in (0,1):print('Shoe',round(z,5),'clearance',round(z-SPEC['groundElevation'],5))
   if name==drop.INNER:
    roof=parts[drop.CARRIER][1][:,2].max()
    assert roof-vv[:,2].min()>.12,'Cabin roof exposed'
   if name==drop.OUTER:
    overlap=parts[drop.INNER][1][:,2].max()-vv[:,2].min()
    seat=vv[:,2].max()+drop.KEEL
    assert min(seat,overlap)>.2,'Lost shroud overlap'
    if t==1:print('Sleeves overlap',round(float(overlap),5),'socket engagement',round(float(seat),5))
   for other,(b,w,g,h) in parts.items():
    for i,j in tree.overlap(b):
     key=(l[i],h[j]);pairs[key]+=1
     if key not in first:first[key]=(round(float(t),3),vv[list(f[i])].mean(0).round(3).tolist(),w[list(g[j])].mean(0).round(3).tolist())
   parts[name]=(tree,vv,f,l)
 print(len(phases),'poses',len(pairs),'pairs',sum(pairs.values()),'contacts')
 for key,n in pairs.most_common(42):print(key,n,*first[key])
 if pairs:sys.exit(1)
if __name__=='__main__':inspect('--full' in sys.argv,72 if '--full' in sys.argv else 20)
