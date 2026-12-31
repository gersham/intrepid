"""Check the fixed hull round both engine tails and the dorsal ridges.

Every ray must land on one of the intended outer skins. Backing sheets, the
old pressure wall and any interior part count as an opening.
"""
import numpy as np
from collections import Counter
from kit import SHIP,SPEC,SHIFT,frame,loft_section
from ramp_check import boxes,bvh
import render,cargo_hatches,structure

OUTER={'Airframe / Exhaust heat shields','Airframe / Wing roots','Airframe / Mantle','Airframe / Belly armour',
       'Airframe / Torch bonnets','Airframe / Ramp side frames','Airframe / Upswept stern','Airframe / Longerons',
       'Airframe / Stern heat shields','Airframe / Dorsal shoulders','Airframe / Aft thermal bridge',
       'Airframe / Stabilizer / Port','Airframe / Stabilizer / Starboard','Airframe / Stern door frames'}

def survey(tree,mesh,points,ray,allowed):
 """Return the share of rays on allowed skins and the first few failures."""
 ray=np.array(ray,float);ray/=np.linalg.norm(ray)
 bad=[];seams=0
 for p in points:
  o=np.array(p,float)-ray*14.
  hit,_,i,_=tree.ray_cast(o.tolist(),ray.tolist())
  if hit is None:bad.append((np.round(p,2).tolist(),'open'));continue
  k,m=mesh[2][i]
  if k not in allowed:bad.append((np.round(hit,2).tolist(),k,m))
  elif m=='black':seams+=1
 return bad,seams/len(points)

def check_surround():
 mesh=boxes(lambda p:not p.startswith('Effects /'),[-23,68,-4],[23,88,12]);tree=bvh(mesh);failed=0
 # Aft of station 77 there is clear space between each engine tail and the hatch wall.
 side=lambda y:np.interp(y,[76.9,79.05],[9.1,9.83])
 for s in (-1,1):
  # Above and below: freight shoulder, buttress, casing and wing root.
  top=[(s*x,y,3.) for y in np.arange(73.46,79.,.13) for x in np.arange(8.7,15.,.09) if not 9.1<x<side(y)]
  low=[(s*x,y,0.) for y in np.arange(73.5,79.,.13) for x in np.arange(9.25,14.8,.09) if x>side(y)]
  wing=[(s*x,y,1.3) for y in np.arange(73.5,76.3,.1) for x in np.arange(15.1,18.4-(y-73.5),.1)]
  # The oblique view that used to reach the tanks through the inner shoulder.
  slot=[(s*x,y,z) for x in np.arange(7.7,9.4,.07) for y in np.arange(73.46,75.6,.06) for z in (5.5,)]
  # Aim along the forward shoulder lap and across the horizontal
  # jamb reveal. Straight down, the wing masks both potential leaks.
  lap=[(s*x,y,5.39) for x in np.arange(8.30,8.75,.01) for y in np.arange(73.86,74.38,.01)]
  gusset=[(s*x,y,5.53) for x in np.arange(7.86,8.02,.007) for y in np.arange(73.12,73.25,.007)]
  reveal=[(s*x,y,4.217) for x in np.arange(8.22,8.43,.009) for y in np.arange(75.26,76.01,.018)]
  for name,points,ray in (('above',top,(0,0,-1)),('below',low,(0,0,1)),
                          ('shoulder lap',lap,(-s*1.05,1.33,-1)),
                          ('cheek gusset',gusset,(-s*2.6,-.77,-1)),
                          ('freight jamb',reveal,(-s*2.6,-.77,-1)),('wing above',wing,(0,0,-1)),
                          ('wing below',wing,(0,0,1)),('inner shoulder',slot,(-s*2.6,-.77,-1)),
                          ('low quarter',low,(-s*.5,-.6,1)),('rear quarter',top,(-s*.8,-.7,-1))):
   bad,seam=survey(tree,mesh,points,ray,OUTER)
   print('Port' if s<0 else 'Starboard',name,len(points),'rays,',len(bad),'stray, seams %.1f%%'%(100*seam),
         Counter(b[1:] for b in bad).most_common(5),bad[:3],flush=True)
   failed+=bool(bad) or seam>=.05
 assert not failed

def check_sightlines():
 """Old openings at the engine roots, tried from every outside quarter at once."""
 mesh=boxes(lambda p:not p.startswith('Effects /'),[-30,-6,-9],[30,92,18]);tree=bvh(mesh)
 # Keep the whole ship: a clipped mesh would let rays in at its cut end.
 inside=lambda k:not k.startswith('Airframe /') or k.startswith(('Airframe / Coil','Airframe / Pressure shell'))
 n=0;near=[];away=[]
 for x,y,z in ((8.89,74.70,5.89),(7.38,75.18,6.35),(9.22,76.5,2.7),(15.5,73.4,2.6),(15.5,76.45,1.6),(8.1,74.25,5.5)):
  for s in (-1,1):
   for a in np.linspace(0,2*np.pi,48,endpoint=False):
    for h in np.linspace(-1.3,1.45,23):
     d=np.array([np.cos(a)*np.cos(h),np.sin(a)*np.cos(h),np.sin(h)])
     o=np.array([s*x,y,z])+d*40
     # A shallow line can start within the length of the ship. Skip those.
     if tree.ray_cast(o.tolist(),d.tolist())[0] is not None or tree.ray_cast(o.tolist(),[0,0,1])[0] is not None:continue
     hit,_,i,_=tree.ray_cast(o.tolist(),(-d).tolist())
     if hit is None:continue
     n+=1;k=mesh[2][i]
     # The strips along the trailing edge are the outer surface there.
     if k in (('Airframe / Pressure shell','metal'),('Airframe / Pressure shell','blueblk')) and hit[1]>74 and abs(hit[0])>15.4:continue
     if not inside(k[0]):continue
     hit=np.array(hit)
     # A strike far from the root entered the ship somewhere else. Report it only.
     (near if np.linalg.norm(hit-[s*x,y,z])<4 else away).append((k[0],np.round(hit,1).tolist(),np.round(-d,2).tolist()))
 print(n,'sightlines through the engine roots,',len(near),'reach the inside:',near[:8])
 print('Other openings seen on the way:',Counter(a[0] for a in away),away[::max(1,len(away)//12)])
 assert not near

def check_outlet():
 """The inboard edge moved out half a metre. The outboard edge stayed put."""
 engine=SHIP['engine'];aft=engine['throat']+engine['nozzle']
 for s in (-1,1):
  v,_,_=boxes(lambda p:p=='Airframe / Exhaust heat shields',[min(s*8,s*16),aft-.05,-1],[max(s*8,s*16),aft+.6,4])
  x=np.abs(v[v[:,1]>aft-.1][:,0]);print('Outlet',round(x.min(),3),'to',round(x.max(),3))
  assert abs(x.min()-(engine['offset']-3.02+.5))<.02 and abs(x.max()-(engine['offset']+3.02))<.02

def check_faces():
 # The visible casing, buttresses and spine are flat: test the finished vertices.
 from atelier_hull_belly import COLLAR,buttresses
 from atelier_hull_tail import FLARE
 for S,u,rows in ((COLLAR,(2.1,2.9),(66,72.5)),*((S,(.05,.95),(S.v0,S.v1)) for S in buttresses())):
  p=S.at([(a,v) for a in np.linspace(*u,9) for v in np.linspace(*rows,17)])
  c=p-p.mean(0);flat=np.abs(c@np.linalg.svd(c,full_matrices=False)[2][2]).max()
  assert flat<.012,('twisted face',flat)
 print('Engine crown and both buttresses are flat')

def check_ridges():
 """Both fin ridges, their shoes and the shoulders end below the roof line, with no blunt face."""
 from hull import roof_height
 from stations import local
 for name in ('Airframe / Longerons','Airframe / Dorsal shoulders','Airframe / Stabilizer / Port','Airframe / Stabilizer / Starboard'):
  v,_,_=boxes(lambda p:p==name)
  if 'Stabilizer' in name:v=v[v[:,2]<8.]
  end=v[:,1].max();tip=v[v[:,1]>end-.08]
  proud=max(z-roof_height(x,local(y)) for x,y,z in tip)
  print(name,'ends at',round(end,2),'proud of the roof (mm)',round(proud*1000))
  assert proud<.19,(name,proud)

def check_weather_seals():
 """Neither the stepped shoulder nor the closed hatch may admit a sightline."""
 cfg=SHIP['cargoHatches']
 skin=bvh(boxes(lambda p:p in OUTER or p in cargo_hatches.PARTS.values(),
                [-10,72,0],[10,83,8]))
 def check(group,point,direction):
  # Start in clear air, finish just behind the seal, before any internal fittings.
  p,d=np.array(point),np.array(direction)
  hit=skin.ray_cast(p+d*4,-d,4.5*np.linalg.norm(d))[0]
  assert hit is not None,(group,point,direction)
 for side in (-1,1):
  for x in np.linspace(7.28,7.32,17):
   for z in np.linspace(6.32,6.39,15):
    for angle in (2.8,3.8):
     check('shoulder lap',(side*x,75.2,z),(0,-angle,1))
  top=cfg['sill']+cfg['height']
  for x in np.linspace(cfg['inner']-.08,cfg['outer']+.08,149):
   for z in np.linspace(top-.04,top+.08,25):
    for angle in (0,.357):
     check('hatch header',(side*x,cfg['face']+.045*top,z),(0,1,angle))
 print('Aft shoulder laps and upper freight seals closed on both sides')

def check_hatches():
 """Sweep each leaf through its full travel against all the new fixed hull."""
 from math import cos,sin
 names=set(cargo_hatches.PARTS.values())
 for side,name in cargo_hatches.PARTS.items():
  v,f,m=boxes(lambda p:p==name);px,py,_=cargo_hatches.PIVOTS[name]
  fixed=boxes(lambda p:p.startswith('Airframe /') and p not in names,[min(side*4,side*16),76,-3.2],[max(side*4,side*16),86,6.])
  # The jamb, seal and knuckles share a pin with the leaf. They are tested in refit_check.
  keep=[i for i,k in enumerate(fixed[2]) if k[0] in ('Airframe / Exhaust heat shields','Airframe / Wing roots','Airframe / Upswept stern','Airframe / Plasma torches')]
  wall=bvh((fixed[0],[fixed[1][i] for i in keep],[fixed[2][i] for i in keep]))
  for t in np.linspace(0.02,1,99):
   a=side*cargo_hatches.SWING*t;w=v.copy();x,y=v[:,0]-px,v[:,1]-py
   w[:,0]=px+x*cos(a)+y*sin(a);w[:,1]=py-x*sin(a)+y*cos(a)
   hit=wall.overlap(bvh((w,f,m)))
   assert not hit,(name,round(t,3),[fixed[2][keep[i]] for i,_ in hit[:3]],w[list(f[hit[0][1]])].mean(0))
  print(name,'sweeps clear. Open leaf reaches',w.min(0).round(2),w.max(0).round(2))

if __name__=='__main__':
 render.exterior(True)
 import tank_art
 with loft_section():structure.build()
 tank_art.build()
 check_outlet();check_faces();check_ridges();check_hatches();check_weather_seals();check_surround();check_sightlines()
 print('Stern surround checked.')
