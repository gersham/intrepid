"""Two armoured side-hung freight hatches in the aft cheeks, one for each cargo room.

Geometry and HINGE_LOCAL are in local stations. PIVOTS are assembled (physical) coordinates.
Closed leaves are part of the cheek's mould line. They swing aft and outboard about a vertical pin
carried on gooseneck arms, so an open leaf stands outside the clear opening.
"""
from atelier_hull import *
from kit import groups,label,physical,MIRROR
from ramp_motion import CHEEK,WEB
H=SPEC['cargoHatches']
SILL=H['sill'];HEAD=SILL+H['height'];INNER,OUTER=H['inner'],H['outer'];SWING=radians(H['swing'])
HINGE_LOCAL=tuple(H['pivot'])
CHEEK_OUT=8.99
PARTS={side:'Airframe / Cargo hatch / '+('Port' if side<0 else 'Starboard') for side in (-1,1)}
PIVOTS={PARTS[s]:(s*HINGE_LOCAL[0],physical(HINGE_LOCAL[1]),0.) for s in (-1,1)}
def rig():
 """Viewer axes: starboard, up, aft. Rotation is about +Y (up); angle opens the closed export."""
 return {n:dict(pivot=[p[0],p[2],p[1]],axis='y',angle=(1 if p[0]>0 else -1)*SWING,hatch=True) for n,p in PIVOTS.items()}
def attach():
 for name,p in PIVOTS.items():
  if name not in groups:continue
  items=list(groups[name].objects);origin=MIRROR@V(p)
  o=bpy.data.objects.new('Freight hatch • '+name.split(' / ')[-1],None);groups[name].objects.link(o)
  o.location=origin;o.empty_display_size=.24
  for i in items:i.parent=o;i.matrix_parent_inverse=tr(-origin)
def pose(value,frame=None):
 """0 closed, 1 fully open."""
 for name,p in PIVOTS.items():
  o=bpy.data.objects.get('Freight hatch • '+name.split(' / ')[-1])
  if o is None:continue
  o.rotation_euler.z=(1 if p[0]>0 else -1)*SWING*value
  if frame is not None:o.keyframe_insert('rotation_euler',index=2,frame=frame)
def cheek_u(x):return 1+(x-CHEEK)/(CHEEK_OUT-CHEEK)
def opening(grow=0.,*,leaf=False):
 # Match the actual loft of each cheek, so the moving hatch keeps its
 # physical jamb positions when the central door grows.
 span=CHEEK_OUT-CHEEK
 # Keep the moving return below the rolled header, including its fasteners.
 a,b=cheek_u(INNER-.10-grow),cheek_u(OUTER+.10+grow)
 t,s=-(HEAD+(.03 if leaf else .08)+grow),2.62+grow;c=.07;k=c/span
 return Poly([(a+k,t),(b-k,t),(b,t+c),(b,s-c),(b-k,s),(a+k,s),(a,s-c),(a,t+c)])
def face(z):return H['face']+.045*z
def leaf(side):
 from atelier_hull_tail import WRAP as S,AFT
 name=PARTS[side];part(name);tag='P' if side<0 else 'S'
 with frame(mirror=side):
  with frame(m=AFT):
   A=Skin(S,opening(-.012,leaf=True),[step(1,2,1.35,0),step(1,2,-1.62,.40),[(1.54,-4.3),(1.54,-2.1),(1.62,-1.58),(1.62,2.7)]],lambda u,v,i:'shell' if v<1.35 else 'iron',
    [('door',cheek_u(6.2),.58,.14,.62,{'mat':'silt'}),('door',cheek_u(7.13),-2.68,.34,.67,{'mat':'tile'})],0.,name='hatch',th=.13,lip=.02,corner=0.)
   film(S,opening(-.03,leaf=True),-.125,'black')
   A.text(cheek_u((INNER+OUTER)*.5),-.02,'FREIGHT '+tag,.21,'mustard',side,reading='aft',tracking=.16)
   A.text(cheek_u(6.48),-3.07,'0'+('1' if side<0 else '3'),.541,'stencil',side,reading='aft',tracking=.06)
   A.paint(rect(cheek_u(5.93),-3.89,cheek_u(8.14),-3.734),'mustard')
   A.studs(.42,.085,lambda p,i:True,.02);settle()
  # Structural core: a raked slab stepped to seat on the coaming seal.
  x0,x1=INNER+.08,OUTER-.035;z0,z1=SILL+.10,HEAD-.035
  def slab(x0,x1,z0,z1,out,back,mat,bv):
   v=[(x,face(z)-d,z) for z in (z0,z1) for d in (out,back) for x in (x0,x1)]
   geom(v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],mat,bv)
  slab(x0,x1,z0,z1,.115,.27,'steel',.012)
  # The weather strip turns both corners behind the armour, outboard of
  # the liner. It rides with the leaf, leaving the full opening when swung.
  seal=.022
  for a,b in ((INNER-seal,x0+.018),(x1-.018,OUTER+seal)):
   slab(a,b,SILL-.038,HEAD+.043,.142,.221,'rubber',.004)
  for a,b in ((SILL-.038,z0+.016),(z1-.016,HEAD+.043)):
   slab(x0+.013,x1-.013,a,b,.144,.219,'rubber',.004)
  # Inner face: perimeter frame, three ribs and two pressed fields.
  for a,b in ((x0,x0+.13),(x1-.13,x1)):slab(a,b,z0,z1,.265,.308,'iron',.012)
  for z in (z0+.07,z0+1.02,z0+2.02,z0+3.28,z0+4.65,z1-.07):slab(x0+.13,x1-.13,z-.06,z+.06,.265,.304,'iron',.01)
  for a,b in ((z0+.16,z0+.93),(z0+1.11,z0+1.93),(z0+2.11,z0+3.19),(z0+3.37,z0+4.56),(z0+4.74,z1-.16)):slab(x0+.2,x1-.2,a,b,.265,.285,'silt',.012)
  # Shoot bolts on the free edge and the internal release bar.
  for z in (z0+.35,z0+1.52,z1-.35):
   y=face(z)-.305;box((x0+.11,y-.045,z),(.2,.07,.16),'titanium',.012);cyl((x0+.03,y-.03,z),.03,.09,'nickel',X,16,.004)
  z=z0+1.52;y=face(z)-.36;tube((x0+.22,y,z-1.2),(x0+.22,y,z+1.1),.017,'tungsten',12);box((x0+.34,y,z),(.3,.045,.05),'mustard',.01)
  hx,hy=HINGE_LOCAL
  for z in KNUCKLES:
   # Gooseneck: a flat arm bolted to the armour face, turned round the pin.
   cyl((hx,hy,z),.085,.2,'steel',Z,28,.01)
   y=face(z)+.078
   bar((OUTER-.42,y,z),(hx-.03,hy+.043,z),.154,.048,'steel',.012,Y)
   for t in (.33,.2,.07):
    for q in (-.055,.055):fastener((OUTER-t,y+.03,z+q),Y,.018)
KNUCKLES=H['pins']
def coaming():
 """Fixed structure in the current mirrored frame: bulkhead margins, liner, seal, sill and pins."""
 y=H["station"]+.119
 for x0,x1,z0,z1 in ((WEB-.026,INNER-.06,-2.655,4.38),(OUTER+.06,8.99,-2.655,4.38),(INNER-.06,OUTER+.06,HEAD+.06,4.38)):
  box(((x0+x1)/2,y,(z0+z1)/2),(x1-x0,.191,z1-z0),'steel',.03)
 a,b=H["station"],H["face"]-.21
 def lining(x,z,w,h,m='iron',y0=a,y1=b,bv=.012):box((x,(y0+y1)/2,z),(w,y1-y0,h),m,bv)
 m=(SILL+HEAD)/2;h=HEAD-SILL
 # Jambs follow the raked cheek and stop short of the leaf's armour returns.
 def raked(x0,x1,z0,z1,mat):
  v=[(x,y,z) for z in (z0,z1) for y in (a,face(z)-.232) for x in (x0,x1)]
  geom(v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],mat,.012)
 # Faces sit back so the seal and edge strips stay outside the clear opening.
 raked(INNER-.09,INNER-.014,SILL-.09,HEAD+.09,'iron');raked(OUTER+.014,OUTER+.09,SILL-.09,HEAD+.09,'iron')
 raked(INNER-.02,OUTER+.02,HEAD+.026,HEAD+.09,'iron');raked(INNER-.02,OUTER+.02,SILL-.09,SILL,'tungsten')
 # Compression seal behind the leaf and grip bars across the sill.
 for x in (INNER-.008,OUTER+.008):lining(x,m,.014,h-.04,'rubber',a+.361,a+.421,.004)
 lining((INNER+OUTER)/2,HEAD+.014,OUTER-INNER,.026,'rubber',a+.321,a+.381,.004)
 for j in range(4):box(((INNER+OUTER)/2,a+.08+j*.086,SILL-.003),(OUTER-INNER-.2,.04,.01),'grip',.002)
 for x in (INNER-.008,OUTER+.008):lining(x,m,.013,h-.3,'mustard',a+.18,a+.23,.001)
 hx,hy=HINGE_LOCAL
 for z in KNUCKLES:
  for t in (-1,1):
   cyl((hx,hy,z+t*.145),.085,.08,'iron',Z,28,.008)
   bar((hx,hy,z+t*.145),(hx+.05,hy-.45,z+t*.145),.15,.075,'iron',.01,Z)
  cyl((hx,hy,z),.035,.42,'nickel',Z,20,.004)
