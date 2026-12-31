"""Verify the geometry and reserved space in both flight and landed configurations."""
from kit import *
import numpy as np
from collections import Counter

def obstructions(lo,hi,omit=()):
 # Inspect the actual faces in ship space, including spanning panels without any vertex inside the box.
 lo=np.array(lo);hi=np.array(hi)
 obstacles=Counter()
 for (path,m,*_),(vertices,faces,_) in data.items():
  if path.startswith(omit):continue
  vv=np.asarray(vertices,dtype=np.float32)*[1,-1,1]
  if not len(vv) or (vv.max(axis=0)<lo).any() or (vv.min(axis=0)>hi).any():continue
  # Face clipping against six half-spaces rules out diagonal false positives.
  for face in faces:
   p=vv[list(face)]
   if (p.max(axis=0)<lo).any() or (p.min(axis=0)>hi).any():continue
   poly=list(p)
   for k in range(3):
    for limit,sign in ((lo[k],1),(hi[k],-1)):
     new=[]
     for a,b in zip(poly,poly[1:]+poly[:1]):
      A=sign*(a[k]-limit)>0;B=sign*(b[k]-limit)>0
      if A:new.append(a)
      if A!=B:new.append(a+(b-a)*(limit-a[k])/(b[k]-a[k]))
     poly=new
   if poly:obstacles[(path,m)]+=1
 return obstacles
def door_check():
 from mathutils.bvhtree import BVHTree
 from outfitting import HINGES
 if not HINGES:return True
 m=SHIP['magazine'];w,d,y=m['width']*.5,m['length']*.5,m['station']
 stations=[aft_station(p[1]) for _,p in HINGES.values()]
 low=np.array([-w-.71,-max(stations)-d-.15,5.34]);high=np.array([w+.71,-min(stations)+d+.15,8.7+max(bay.get("rise",0) for bay in SHIP["missionBays"])])
 obstacles=[];labels=[];faces=[];lids={k:([],[]) for k in HINGES}
 for (path,mat,*_),(verts,fs,_) in data.items():
  if path in lids:
   v0,f0=lids[path]
   f0.extend([tuple(q+len(v0) for q in f) for f in fs]);v0.extend(verts)
   continue
  pos=np.asarray(verts,dtype='f')
  if not len(pos) or (pos.max(0)<low).any() or (pos.min(0)>high).any():continue
  keep=[]
  for f in fs:
   a=pos[list(f)]
   if (a.min(0)>high).any() or (a.max(0)<low).any():continue
   keep.append(f);labels.append((path,mat))
  if keep:
   n=len(obstacles)
   faces.extend([tuple(n+i for i in f) for f in keep]);obstacles.extend(verts)
 fixed=BVHTree.FromPolygons(obstacles,faces)
 misses=Counter()
 for angle in range(0,103,2):
  parts=[]
  for name,(side,pivot) in HINGES.items():
   p=MIRROR@V((pivot[0],aft_station(pivot[1]),pivot[2]))
   tx=tr(p)@rot(angle*side,'Y')@tr(-p)
   v0,f0=lids[name]
   vertices=[tx@V(q) for q in v0]
   tree=BVHTree.FromPolygons(vertices,f0)
   for a,b in fixed.overlap(tree):
    if not misses:
     print('First overlap at',angle,labels[a])
     print('fixed',np.round(np.array([obstacles[i] for i in faces[a]]),3))
     print('lid',np.round(np.array([vertices[i] for i in f0[b]]),3))
    misses[labels[a],angle]+=1
   for t in parts:
    assert not t.overlap(tree),('Lid interference',angle,name)
   parts.append(tree)
 print('Sweep clashes',len(misses),misses.most_common(6))
 return not misses
def check_survey_seal(slot,bay,m,top):
 # The pressure lid is smaller than the interchangeable coaming. Sample
 # the annulus between them, including the four cut corners of the lid.
 from ramp_check import boxes,bvh
 names={'Airframe / Magazine / Coaming '+slot,'Airframe / Survey '+slot}
 mesh=boxes(names.__contains__);tree=bvh(mesh)
 w=m['width']/2-.11;d=m['length']/2-.13
 for s in (-1,1):
  for inset in np.arange(0,.16,.012):
   edges=([(s*(w-inset),y) for y in np.arange(-d,d,.018)]+
          [(x,s*(d-inset)) for x in np.arange(-w,w,.018)])
   for x,y in edges:
    pos=(x,y+bay['station'],top+.1)
    assert tree.ray_cast(pos,(0,0,-1),.61)[0] is not None,('Survey seal',slot,pos)
 print('Survey lid sealed to coaming',slot)

def check_deck():
 # The packs, the deck between them and every leaf share one plane.
 # Allow the thin stencils to stand proud.
 import outfitting as o
 from mission import LEVEL as top,slope,DECK
 def high(path,mat=None):
  return max(z for (p,m,*_),(v,_,_) in data.items() if p==path and (not mat or m==mat) for x,y,z in v)
 # One raked plane carries the three access lids. Nothing stands off it but
 # the hinge straps and stencils.
 def proud(path,mat=None):
  return max(z-slope(-y) for (p,m,*_),(v,_,_) in data.items() if p==path and (not mat or m==mat) for x,y,z in v)
 assert abs(proud(DECK,'shell'))<.00001,proud(DECK,'shell')
 assert proud(DECK)<.03,proud(DECK)
 for code,coat in (('JD','shell'),('R1','tile'),('R2','tile')):
  assert abs(proud(DECK+' / '+code,coat))<.002,(code,proud(DECK+' / '+code,coat))
  assert proud(DECK+' / '+code)<.03,code
 deck=high('Airframe / Mission sills','shell')
 assert abs(deck-top)<.00001,('Deck level',deck)
 assert high('Airframe / Mission sills')<top+.004
 for index,(bay,choice) in enumerate(zip(o.BAYS,o.loadout())):
  slot=bay['id']
  if choice=='blank':continue
  assert high('Airframe / Magazine / Coaming '+slot)<=top
  if choice=='survey':
   assert top-.002<high('Airframe / Survey '+slot)<=top
   check_survey_seal(slot,bay,SHIP['magazine'],top)
   continue
  for i in range(index*4+1,index*4+5):
   key=f'Airframe / Magazine / Lid {i:02d}'
   assert abs(high(key,'tile')-top)<.00001,key
   assert high(key)<top+.003,key
   assert abs(o.HINGES[key][1][2]+.056-top)<.00001,key
 # One metre of deck between neighbouring openings, on the fabricated plate.
 if not o.COMPACT:
  half=SHIP['magazine']['width']*.5+.11
  rims=np.array([(-y,x) for (p,m,*_),(v,_,_) in data.items() if (p,m)==('Airframe / Mission sills','shell') for x,y,z in v if abs(z-top)<.0001 and abs(x)<half])
  spans=[]
  for bay in o.BAYS:
   near=rims[abs(rims[:,0]-bay['station'])<SHIP['magazine']['length']*.5+.2,0]
   spans.append((near.min(),near.max()))
  gaps=[b[0]-a[1] for a,b in zip(spans,spans[1:])]
  assert len(gaps)==len(o.BAYS)-1 and max(abs(g-1) for g in gaps)<.0005,gaps
  print('Deck between openings (m)',np.round(gaps,4))
 print('All three access lids lie on the raked plane. Every pack and the deck between them lie on one plane',round(top,3),'m')

def report(flight):
 from render import exterior,interiors
 from outfitting import HINGES
 data.clear();lights.clear();HINGES.clear()
 exterior(flight);interiors()
 m=SHIP['magazine'];w,d,y=m['width']*.5,m['length']*.5,m['station']
 import outfitting
 choices=outfitting.loadout()
 for bay,choice in zip(outfitting.BAYS,choices):
  if choice=='blank':continue
  y=m['station'] if outfitting.COMPACT else bay['station']
  rise=bay.get('rise',0)
  bad=obstructions((-w,y-d,m['base']+rise),(w,y+d,8+rise),('Airframe / Magazine','Machinery / Magazine','Airframe / Survey '+bay['id']))
  print('Flight' if flight else 'Ground',choice,'bay',bay['id'],y,'m',bad,flush=True)
  assert not bad
 rounds=defaultdict(list)
 for (partname,*_),(vs,_,_) in data.items():
  if 'Magazine / Round ' in partname:rounds[partname].extend(vs)
 count=choices.count('missiles')
 assert len(rounds)==m['doors']*m['perDoor']*count and len(HINGES)==m['doors']*count and m['doors']==4
 for name,points in rounds.items():
  n=int(name.split()[-1])-1
  idx=n//(m['doors']*m['perDoor'])
  assert choices[idx]=='missiles'
  y=m['station'] if outfitting.COMPACT else outfitting.BAYS[idx]['station']
  pos=np.asarray(points)
  assert abs(np.ptp(pos[:,2])-m['missileLength'])<.0001,name
  rise=outfitting.BAYS[idx].get('rise',0)
  assert pos[:,2].min()>m['base']+rise and pos[:,2].max()<m['roof']+rise
  assert np.abs(pos[:,0]).max()<w and np.abs(pos[:,1]+y).max()<d
 print('Total',len(rounds),'rounds;',len(HINGES),'doors')
 check_deck()
 assert door_check()
if __name__=='__main__':
 for flight in [True,False]:report(flight)
