"""Lower hull: continuous belly armour, tail overhang underside and torch exhaust collars.

The belly loft is sampled from hull.section(), so it follows the pressure shell. Gear wells, their
moving covers and the lift aperture (drop.keel) are left open. Ventral thrusters sit in the skins.
"""
from atelier_hull import *
from atelier_hull_service import FUEL_U,FUEL_Y,fuel_port
from fuel_hatches import WELL as FUEL_WELL, REACT, WELL_MAM, canister
MAM_U,MAM_Y=REACT['loft'],module_station(REACT['station'])
from hull import section
TAIL=SPEC.get('tailShift',4.0);NOSE,END=6.18,69.46
SPANS=[6.1,8,10,13,16,19,22,25,29,33,35.5,38,41,44.2,47.5,49.6,51.7,54.4,55.6,57,59,61,64.7,66.8,69.5]
SPANS=sorted(set(SPANS+[module_station(y) for y,_ in SHIP['noseGear']['keel']]))
def lower(y):
 p=[(a.x,a.z) for a in section(y,-1)];out=[]
 # Offset along the averaged facet normals, clear of every plate and edge bar on the pressure wall.
 for i,(x,z) in enumerate(p):
  n=np.zeros(2)
  for a,b in zip(p[max(0,i-1):],p[max(0,i-1)+1:i+2]):
   d=np.array([b[1]-a[1],-(b[0]-a[0])]);n+=d/max(1e-6,np.linalg.norm(d))
  n/=np.linalg.norm(n);h=.17 if i<3 else .22
  out.append((x+n[0]*h if i else 0.,z+n[1]*h))
 return (y,out)
BELLY=Loft([lower(y) for y in SPANS],roll=.08,rolls={1:.1,5:.06},pitch=2.2,out=(0,0,-1))
def nose_rail(y):
 x=BELLY.f(y)[:,0]
 return np.interp(SPEC['noseGear']['wellEdge']+.145,x,range(len(x)))
def nose_opening():
 # The constant-width rail spans two tapered facets. Follow it in loft
 # coordinates so the cover ends just inboard of the apron lamps.
 d=SPEC['noseGear'];a,b=d['wellFore']-.07,d['wellAft']+.07
 rail=[(nose_rail(y),y) for y in np.linspace(a,b,13)]
 return Poly([(-1,a),*rail,(-1,b)])
WELLS=(nose_opening(),rect(-1,SPEC['mainGear']['wellFore']-.07,3.03,SPEC['bayStairs']['fore']+.07))
def landing_covers():
 # Skin both leaves on the same loft as the adjacent armour. A flat
 # underside would stand clear of the chine at the front of the main well.
 part('Airframe / Landing covers')
 for side in (-1,1):
  with frame(mirror=side):
   for opening in WELLS:
    _,a,u,b=opening.bounds
    face=opening.intersection(rect(0,a,u,b))
    film(BELLY,face,-.114,'black')
    panel=Skin(BELLY,face,[],'metal',lift=.012,name='landing cover',th=.123,lip=.021,gap=.031,corner=.146)
    panel.studs(.73,.094,r=.021)
    edge=nose_rail if opening is WELLS[0] else lambda y:u
    path=[(edge(y)-.103,y) for y in np.linspace(a+.45,b-.25,9)]
    panel.scribe([(.11,a+.25),(edge(a+.25)-.175,a+.25),*path,(.11,b-.25)],.023)
    for v in (a+.68,b-.68):
     panel.paint(rect(edge(v)-.149,v-.18,edge(v)-.118,v+.18),'mustard')
def belly(side):
 part('Airframe / Belly armour')
 S=BELLY;region=rect(0,NOSE,6,END)
 import escape,watchposts
 guard=watchposts.aperture(S,-1)
 for w in (*WELLS,escape.aperture(S),guard):region=region.difference(w)
 escape.keel(S)
 part('Airframe / Belly armour')
 seams=[[(1.16,5),(1.16,70)],[(2.55,5),(2.55,47.0),(2.35,48.6),(2.35,58.4),(2.6,60),(2.6,70)],[(4.45,5),(4.45,70)]]
 seams+=[step(0,1.16,v,d) for v,d in ((11.6,.5),(18.2,.5),(38.6,.6),(45.4,.6),(62.6,.6))]
 seams+=[step(1.16,2.55,v,d) for v,d in ((9.8,1.1),(16.4,-1.1),(22.8,1.2),(29.6,-1.2),(35.8,1.2),(42.2,1.3),(48.4,-1.1),(59.6,1.2),(65.0,-1.2))]
 seams+=[step(2.45,4.45,v,d) for v,d in ((13.2,1.2),(20.0,1.2),(26.6,1.3),(33.4,-1.3),(40.2,1.4),(46.4,1.6),(53.6,1.6),(60.6,-1.6),(66.2,1.0))]
 seams+=[step(4.45,6,v,d) for v,d in ((11.2,.5),(18.6,.6),(25.4,.6),(32.4,.6),(39.4,.6),(47.6,.8),(56.0,.8),(63.2,.8))]
 # Outboard of the keel, aft of the nose well and forward of both scoops.
 # Cut the casting into this plate before the shop detail is laid down.
 service_height=.04
 features=[('rcs',1.62,8.35,.5,1.1),('rcs',1.6,67.4,.6,1.25),
  ('open',FUEL_U,FUEL_Y,*FUEL_WELL[:2],{'c':.112,'depth':FUEL_WELL[2]}),
  ('open',MAM_U,MAM_Y,*WELL_MAM[:2],{'c':.049,'depth':WELL_MAM[2]}),
  ('lines',.56,56.7,.56,1.5,{'n':3}),
  ('door',1.55,57.3,.9,1.3),('door',.56,66.0,1.0,1.7),
  ('door',1.62,13.6,.8,1.4),('door',1.62,20.0,.9,1.6,{'mat':'silt'}),('door',1.62,33.0,1.1,1.8),
  ('door',1.62,45.6,1.2,1.9,{'mat':'silt'}),('door',3.5,17.0,.3,.8),
  ('door',3.45,44.2,.9,1.6),('door',3.45,50.4,1.5,2.3,{'mat':'silt'}),('door',3.5,63.4,1.4,2.2)]
 A=Skin(S,region,seams,lambda u,v,i:'iron' if u<1.16 else 'shell' if u<2.5 else 'tile' if u<4.45 else 'silt',features,
  lambda u,v,i:service_height if 1.16<u<2.5 else 0.,name='belly',corner=.14,th=.13,lip=.022,gap=.026)
 film(S,region,-.13,'black')
 for v in (NOSE,END):returns(S,v,depth=.3)
 A.fitted.extend([escape.aperture(S,.18),guard.buffer(.12)])
 watchposts.leaves(S,side,-1)
 A.studs(.95,.12,lambda p,i:p.face.area>1.2 and i%2==0 and not p.face.intersects(escape.aperture(S,.24)) and p.face.distance(guard)>.12,.024);A.tool(67,.75,side=side)
 A.paint(Poly([(1.24,24.2),(1.3,24.2),(1.3,33.8),(1.24,33.8)]),'mustard')
 fuel_port(S,side,service_height)
 with S.pose(MAM_U,MAM_Y,0),frame(m=basis(Y*side,-X,Z)):canister(side)
def fairing(y):
 """Lower edge of the hull's fixed overhang: half-width and height, from the same stations."""
 return min(6.74,beam(y)),lerp(1.,3.8,(y-75.5)/6.5)
def under_row(y):
 r,k=fairing(y);d=.08;c=.103
 return (y,[(-.79*r,k+.2),(-.77*r,k-c),(-.3*r,k-c-d*.5),(.3*r,k-c-d*.5),(.77*r,k-c),(.79*r,k+.2)])
OVERHANG=Loft([under_row(y) for y in (75.6,76.6,78.2,80,82)],roll=.1,rolls={1:.05,2:.08,3:.08,4:.05},pitch=1.7,out=(0,0,-1))
def overhang():
 part('Airframe / Ramp side fairing')
 S=OVERHANG;region=rect(0,75.72,5,81.95)
 seams=[[(2.0-.12,75),(1.88,86)],[(3.12,75),(3.12,86)],step(1.88,3.12,79.9,0),step(0,1.88,78.8,.7),step(3.12,5,79.5,-.7)]
 A=Skin(S,region,seams,lambda u,v,i:'iron' if 1.88<u<3.12 else 'tile' if v<79.4 else 'shell',
  [('door',2.5,78.2,1.1,1.6,{'mat':'silt'}),('rcs',2.5,80.85,.55,1.05)],
  lambda u,v,i:.04 if 1.88<u<3.12 else 0.,name='overhang',corner=.12,th=.12)
 film(S,region,-.13,'black');returns(S,75.72,depth=.3);returns(S,81.95,depth=.2)
 A.studs(.7,.1,lambda p,i:p.face.area>.8);A.tool(19,.8)
E=SPEC['engine'];AFT=E['throat']+E['nozzle']
def duct(y,w,h,c=.34):
 return (y,[(-w,0),(-w,h-c),(-w+c,h),(w-c,h),(w,h-c),(w,-h+c),(w-c,-h),(-w+c,-h),(-w,-h+c),(-w,0)])
COLLAR=Loft([duct(AFT-2.5,3.3,1.86),duct(AFT-1.2,3.24,1.74),duct(AFT-.2,3.14,1.56),duct(AFT+.42,3.02,1.4)],roll=.2,pitch=1.0,out=(0,0,1))
def collar(side):
 """Segmented heat-shield ring around the vectoring slot, with a machined lip inside it."""
 part('Airframe / Exhaust heat shields')
 S=COLLAR;a,b=AFT-2.45,AFT+.42
 with frame((E['offset'],0,1.25)):
  seams=[[(u,a-1),(u,b+1)] for u in (1.5,2.36,2.64,3.5,5.5,6.36,6.64,7.5)]+[step(0,9,AFT-.55,0)]
  A=Skin(S,rect(0,a,9,b),seams,lambda u,v,i:'tungsten' if v>AFT-.55 else 'iron' if 2.36<u%4<2.64 else 'tile',lift=lambda u,v,i:.02 if v<AFT-.55 else 0.,name='collar',corner=.07,th=.12,lip=.02)
  film(S,rect(0,a,9,b),-.125,'black')
  A.studs(.42,.075,lambda p,i:p.face.centroid.y<AFT-.55 and p.face.area>.3,.02)
  us=np.linspace(0,9,109)[:-1];shape=S.at(np.column_stack([us,np.full(len(us),b)]))
  def ring_(w,h,y):
   q=shape*[w/3.02,0,h/1.4];q[:,1]=y;return q
  rows=[S.lift(np.column_stack([us,np.full(len(us),b)]),-.03),ring_(2.94,1.32,b+.03),ring_(2.86,1.22,b+.01),ring_(2.82,1.17,b-.14),ring_(2.79,1.12,b-.17),ring_(2.76,1.09,AFT-.06)]
  for p,q,m in zip(rows,rows[1:],('tungsten','titanium','titanium','steel','patinated')):
   n=len(us);geom([tuple(x) for x in np.r_[p,q]],[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],m,smooth=False)
  # Four vane actuators in one guarded rack at each side.
  for s in (-1,1):
   for z in (-.95,-.32,.32,.95):
    cyl((s*2.79,b+.0,z*.92),.055,.1,'steel',Y,16,.008);fastener((s*2.79,b+.05,z*.92),Y,.03)
 # Close the cowl with a solid ceramic header. The four vectoring
 # louvres below this lip belong to the plasma duct in nozzle.slot().
 with frame((E['offset']+.1,72.06,3.0)):
  box((0,0,.05),(4.3,.08,.62),'black',.02)
  for t in (-1,1):box((0,.03,.05+t*.33),(4.5,.16,.07),'steel',.014)
  for t in (-1,1):
   box((t*1.069,.06,.05),(2.094,.11,.553),'ceramic2',.017,.048)
   for x in (.146,1.98):fastener((t*x,.117,.05),Y,.033)
def clear():
 def skinplate(x,y,z):
  if not 6.05<y<69.6 or z>.95:return False
  p=section(y,-1)
  for a,b,x1 in ((SPEC['noseGear']['wellFore'],SPEC['noseGear']['wellAft'],SPEC['noseGear']['wellEdge']+.12),
                 (SPEC['mainGear']['wellFore'],SPEC['bayStairs']['fore'],p[3].x+.01)):
   if a<y<b and abs(x)<x1:return False
  x=min(abs(x),p[-1].x-1e-4)
  for a,b in zip(p,p[1:]):
   if x<=b.x:return z<lerp(a.z,b.z,(x-a.x)/max(1e-6,b.x-a.x))-.02
 never=lambda *a:False
 n=under({'Airframe / Pressure shell'},never,None,skinplate)
 n+=under({'Airframe / Stern returns'},never,None,lambda x,y,z:y>75.85 and z>.8)
 c=E['offset']
 around=lambda x,y,z:y>AFT-1.4 and 7.7<abs(x)<14.75 and (abs(z-1.25)>1.16 or abs(abs(x)-c)>2.71)
 n+=under({k[0] for k in data if k[0]=='Airframe / Plasma torches'},never,None,around)
 n+=under({'Airframe / Pressure shell'},never,None,lambda x,y,z:y>AFT-.4 and 7.7<abs(x)<14.3)
 return n
def systems(flight):
 """Working lamps set flush in the belly skin."""
 part('Airframe / Ventral systems')
 for s in (-1,1):
  with frame(mirror=s):
   for y in (31,50.6,60):
    u=np.interp(3.37,[p[0] for p in lower(y)[1]],range(7));p=V(BELLY.lift([(u,y)])[0])
    box(p+Z*.0,(.52,.62,.07),'iron',.012,.07)
    box(p-Z*.036,(.38,.42,.02),'carbon' if flight else 'softL',.005,.04)
    if not flight:light('Apron lamp',p-Z*.12,(4,y,-5),50,(1,.78,.5),.25)
def build():
 print('Belly: retired',clear())
 overhang();settle()
 for side in (-1,1):
  with frame(mirror=side):belly(side);settle();collar(side);settle()
