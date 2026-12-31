"""Check the actual eight ventral plug leaves, sleeves and filling sockets in metres."""
from collections import Counter
import sys
import numpy as np
import kit
from kit import frame,loft_section,basis,X,Y,Z,physical
from atelier_hull import place
from atelier_hull_belly import belly,BELLY,FUEL_U,FUEL_Y
import fuel_hatches as fuel
from ramp_check import boxes,bvh

def generate(full=False):
 if full:
  import render
  render.exterior(True)
  render.interiors()
 else:
  with loft_section():
   for side in (-1,1):
    with frame(mirror=side):belly(side)

def check():
 assert len(fuel.MOTION)==8
 for cfg,base,u,v,height,key in ((fuel.CONFIG,fuel.FIXED,FUEL_U,FUEL_Y,.04,'fuel'),
                                 (fuel.REACT,fuel.ROD_PORT,fuel.REACT['loft'],kit.module_station(fuel.REACT['station']),0,'react')):
  check_pair(cfg,base,u,v,height,key)

def check_seam(leaves,cfg,origin,axes,drop):
 # Shoot from clear air into the joint. Ignore the contents of the well:
 # the two leaves alone must mask the full width of the gap until they part.
 for v in np.linspace(-cfg['width']/2+.026,cfg['width']/2-.026,31):
  for u in np.linspace(-.005,.005,11):
   point=origin+axes@np.array([u,v,-.0074-drop])
   for slope in (-3.,-1.,0.,1.,3.):
    ray=axes@np.array([slope,0.,-1.])
    start=point-.026*ray
    assert any(leaf.ray_cast(start,ray,.05*np.linalg.norm(ray))[0] is not None
               for leaf in leaves),('sightline through plug joint',u,v,slope,drop)

def check_pair(cfg,base,u,v,height,stem):
 # Compare the nominal face against the finished, uncut belly. Applied
 # lettering and wear strips are checked separately from the armour.
 centre=[(u,v)]
 samples=[(a,b) for a in np.linspace(-cfg['width']/2,cfg['width']/2,27)
                for b in np.linspace(-cfg['length']/2,cfg['length']/2,45)]
 points=place(BELLY,centre[0],samples)
 offset=(BELLY.lift(points,height)-BELLY.lift(centre,height)[0])@BELLY.built(centre)[2][0]
 assert np.max(abs(offset))<.00025
 print(f'Nominal plate fit against {len(samples)} skin samples: {np.max(abs(offset))*1000:.3f} mm peak deviation')
 for side,title in ((-1,'Port'),(1,'Starboard')):
  with frame(mirror=side),BELLY.pose(u,v,height),frame(m=basis(Y*side,-X,Z)):
   origin=np.array(kit.MAT.translation)
   origin[1]=physical(origin[1])
   ax=np.array(kit.MAT.to_3x3())
  assert np.linalg.norm(origin-[side*cfg['offset'],cfg['station'],cfg['height']])<.001
  def local(points):return (points-origin)@ax
  lo=origin-[.97,2.03,.365]
  hi=origin+[.97,2.03,.49]
  static=boxes(lambda k:k not in fuel.MOTION,lo,hi)
  fixed=bvh(static)
  res=[(boxes(lambda k:k==key),m) for key,m in fuel.MOTION.items() if m['gate']==stem+title[0]]
  assert len(res)==2
  exposed=np.concatenate([local(mesh[0]) for mesh,_ in res])
  assert abs(exposed[:,2].min()+.013)<.0001 and exposed[:,2].max()<.005
  assert abs(exposed[:,0]).max()<cfg['length']/2 and abs(exposed[:,1]).max()<cfg['width']/2
  for mesh,_ in res:
   shell={v for face,(_,mat) in zip(mesh[1],mesh[2]) if mat=='shell' for v in face}
   assert shell and abs(local(mesh[0][list(shell)])[:,2].max())<.00001
  if stem=='react':
   # Reconstruct the faceted crystal volume from the installed mesh rather
   # than trusting nominal dimensions or counting the metal sleeve as fuel.
   rod=base+' / '+title+' / Diamond cartridge'
   points,faces,materials=boxes(lambda k:k==rod)
   q=local(points)
   crystal=[f for f,(_,m) in zip(faces,materials) if m in ('glass','ice')]
   triangles=np.asarray([(f[0],f[j],f[j+1]) for f in crystal for j in range(1,len(f)-1)])
   volume=abs(np.linalg.det(q[triangles]).sum())/6
   mass=volume*fuel.DIAMOND_DENSITY
   assert abs(mass-kit.SHIP['systems']['power']['rodKgEach'])<.001,(title,mass)
   assert q[:,2].max()<-(.013+cfg['setback']+.006)
   print(f'{title} diamond rod • {mass:.3f} kg • {(q[triangles,2].max()-q[triangles,2].min())*1000:.1f} mm')
  cast=boxes(lambda k:k==base+' / '+title)
  socket=local(cast[0])
  socket=socket[(np.abs(socket[:,0])<min(cfg['length']*.45,.68))&(np.abs(socket[:,1])<min(cfg['width']*.45,.46))]
  # Exclude the exterior trim above the wells. The maximum is the
  # tip of the release dogs beneath the moving covers.
  top=socket[:,2].max()
  assert top<-(.013+cfg['setback']+.006),(title,top)
  failures=Counter()
  poses=np.unique(np.r_[np.linspace(0,1,81),fuel.CONFIG['release']])
  for p in poses:
   leaves=[]
   for mesh,track in res:
    x,z,y=fuel.travel(track,p)
    points=mesh[0]+(x,y,z)
    tree=bvh((points,mesh[1]))
    for a,b in tree.overlap(fixed):failures[(mesh[2][a],static[2][b])]+=1
    for other in leaves:assert not tree.overlap(other),(title,p)
    leaves.append(tree)
    if p==1:
     q=local(points)
     assert abs(q[:,0]).min()>cfg['length']/2 and q[:,2].max()<-cfg['setback']+.005
   if p==0 or p==fuel.CONFIG['release']:
    check_seam(leaves,cfg,origin,ax,0 if p==0 else cfg['setback'])
   if failures:
    print(title,'first contact',p,failures.most_common(5))
    break
  assert not failures
  print(f'{stem} {title} • {len(poses)} poses, flush 13 mm leaves • {1000*top:.1f} mm lug height relative to skin • {1000*(-top-.013-cfg["setback"]):.1f} mm lug clearance')
if __name__=='__main__':
 generate('--full' in sys.argv)
 check()
