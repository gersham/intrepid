"""Fabrication primitives. Design space is metres (starboard, station aft, height)."""
import json, math, sys, time, os, random, functools, contextlib
from collections import defaultdict
from math import sin,cos,pi,tau,sqrt,atan2,radians
from pathlib import Path
import bpy
from mathutils import Matrix, Vector, Quaternion
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
import shapely as sh
ROOT=Path(__file__).resolve().parents[1]
ASSETS=ROOT/'model'/'assets'
from stations import SPEC,SHIP,SHIFT,physical,local as module_station,aft as aft_station
import wing
V=Vector
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
MIRROR=Matrix.Diagonal((1,-1,1,1))
MAT=Matrix.Identity(4)
PART='Structure'
data=defaultdict(lambda:[[],[],[]])
lights=[]
groups={}
quality='draft'
SERVICE=None
scene=bpy.context.scene
def lerp(a,b,t):return a+(b-a)*t
def sample(rows,y):
 for (a,x),(b,z) in zip(rows,rows[1:]):
  if y<=b and b>a:return lerp(x,z,max(0,(y-a)/(b-a)))
 return rows[-1][1]
def beam(y):return sample(SPEC['hullHalfWidths'],y)
def world_beam(y):return sample(SHIP['hullHalfWidths'],y)
def depth(y):return sample(SPEC['mechanicalDepths'],y)
def part(name):
 global PART
 PART=name
def col(name):
 if name not in groups:
  c=bpy.data.collections.new(name)
  if ' / ' in name:col(name.rsplit(' / ',1)[0]).children.link(c)
  else:scene.collection.children.link(c)
  groups[name]=c
 return groups[name]
def tr(p):return Matrix.Translation(V(p))
def rot(deg,axis='Z'):return Matrix.Rotation(radians(deg),4,axis)
def basis(x,y,z):return Matrix([tuple(x),tuple(y),tuple(z)]).transposed().to_4x4()
@contextlib.contextmanager
def frame(p=(0,0,0),turn=0,pitch=0,roll=0,mirror=1,m=None):
 global MAT
 old=MAT
 MAT=MAT@tr(p)@(m if m is not None else rot(turn)@rot(pitch,'X')@rot(roll,'Y')@Matrix.Diagonal((mirror,1,1,1)))
 try:yield
 finally:MAT=old
@contextlib.contextmanager
def along(a,b):
 d=V(b)-V(a)
 with frame(a,turn=math.degrees(atan2(d.y,d.x))):yield d.length
lofting=False
# These assemblies bolt to the engine axis. The wing taper must stop at
# their mounting faces, especially on the outboard end of each louvre.
RIGID_TORCH={'Airframe / Torch bonnets','Airframe / Exhaust heat shields',
              'Airframe / Plasma torches','Effects / Torch plume'}
def world_point(p):
 """For consumers intercepting geom(), before final skin lofting."""
 if lofting:
  p.y=physical(p.y)
  if abs(p.x)>wing.ROOT and PART not in RIGID_TORCH:p.z=wing.profile(p.x,p.y,p.z)
 return p
@contextlib.contextmanager
def loft_section():
 """Shift the skin *after* its cutters and part selection have been evaluated.
 Interior/cabin geometry already assembled uses disjoint fabrication batches.
 """
 global lofting
 assert not lofting
 lofting=True
 import share
 existing=set(data)
 first_copy=len(share.INSTANCES)
 first_lamp=len(lights)
 try:yield
 finally:lofting=False
 for key,(verts,_,_) in data.items():
  if key in existing or share.MARK in key[0]:continue
  for i,(x,y,z) in enumerate(verts):
   if -y>SHIP['extension']['fore']:
    station=physical(-y)
    verts[i]=(x,-station,wing.profile(x,station,z) if abs(x)>wing.ROOT and key[0] not in RIGID_TORCH else z)
 for _,_,m in share.INSTANCES[first_copy:]:
  # Prototypes stay at the origin. Shift the rigid placements once.
  assert m.translation.y>=SHIP['extension']['aft']-SHIFT
  m[1][3]+=SHIFT
 for _,_,p,q,*_ in lights[first_lamp:]:
  p.y=-physical(-p.y);q.y=-physical(-q.y)
@contextlib.contextmanager
def in_service(kind):
 """Give everything drawn inside a field-worn finish. `kind` is a key of finish.SERVICE."""
 global SERVICE
 old=SERVICE
 SERVICE=kind
 try:yield
 finally:SERVICE=old
def geom(v,f,mat,bevel=0,uv=None,smooth=False):
 if not v:return
 if SERVICE:
  import finish
  if mat in finish.WORN:mat=SERVICE+'.'+mat
 key=(PART,mat,round(bevel,5),bool(uv is not None),smooth)
 verts,faces,uvs=data[key]
 n=len(verts)
 flip=MAT.to_3x3().determinant()>0
 for a in v:
  b=MAT@V(a);verts.append((b.x,-b.y,b.z))
 faces.extend([tuple(n+j for j in (face[::-1] if flip else face)) for face in f])
 if uv is not None:uvs.extend(uv)
@functools.lru_cache(maxsize=80)
def sides(n):
 return [(j,(j+1)%n,n+(j+1)%n,n+j) for j in range(n)]
def loft(a,b,mat,bv=0,cap=True):
 n=len(a)
 f=sides(n)
 if cap:f=f+[tuple(reversed(range(n))),tuple(range(n,2*n))]
 geom(list(a)+list(b),f,mat,bv)
def cut(w,d,c):
 x=w*.5;y=d*.5
 if c<=0:return [(-x,-y),(x,-y),(x,y),(-x,y)]
 a=min(c,x*.94,y*.94)
 return [(-x+a,-y),(x-a,-y),(x,-y+a),(x,y-a),(x-a,y),(-x+a,y),(-x,y-a),(-x,-y+a)]
def prism(pts,z1,z2,mat,bv=0):
 if sum(x*y2-x2*y for (x,y),(x2,y2) in zip(pts,pts[1:]+pts[:1]))<0:pts=pts[::-1]
 z1,z2=sorted((z1,z2))
 loft([(x,y,z1) for x,y in pts],[(x,y,z2) for x,y in pts],mat,bv)
def box(p,d,mat='metal',bv=0,c=0):
 x,y,z=p;w,l,h=d
 if min(w,l,h)<.00001:return
 prism([(x+i,y+j) for i,j in cut(w,l,c)],z-h/2,z+h/2,mat,min(bv,min(w,l,h)*.42))
def plate(pts,mat,th=.02,bv=0,normal=None):
 a=[V(p) for p in pts]
 n=(a[1]-a[0]).cross(a[2]-a[0]).normalized()
 if normal is not None and n.dot(V(normal))<0:
  a.reverse();n=-n
 if th>0:loft([p-n*th for p in a],a,mat,bv)
 else:geom(a,[tuple(range(len(a)))],mat)
def plane(p,u,v,w,h,mat):
 p=V(p);u=V(u)*(w/2);v=V(v)*(h/2)
 geom([p-u-v,p+u-v,p+u+v,p-u+v],[(0,1,2,3)],mat,uv=[(0,0),(1,0),(1,1),(0,1)])
def bar(a,b,w,h,mat='metal',bv=0,up=Z):
 d=V(b)-V(a)
 if d.length<.0001:return
 x=d.normalized();z=V(up)
 if abs(z.dot(x))>.999:z=Y
 y=z.cross(x).normalized()
 with frame((V(a)+V(b))*.5,m=basis(x,y,x.cross(y))):box((0,0,0),(d.length,w,h),mat,bv)
@functools.lru_cache(maxsize=128)
def polar(n):return [(cos(tau*i/n),sin(tau*i/n)) for i in range(n)]
def tube(a,b,r,mat='metal',n=12,r2=None,bv=0,cap=True):
 a=V(a);b=V(b);d=b-a
 if d.length<.00001:return
 z=d.normalized();x=(Z if abs(z.z)<.975 else X).cross(z).normalized();y=z.cross(x)
 off=[x*u+y*v for u,v in polar(n)]
 loft([a+v*r for v in off],[b+v*(r if r2 is None else r2) for v in off],mat,bv,cap)
def cyl(p,r,h,mat,axis=Z,n=24,bv=0):
 d=V(axis)*(.5*h);tube(V(p)-d,V(p)+d,r,mat,n,bv=bv)
def ring(p,r,inside,h,mat,axis=Z,n=32,bv=0):
 p=V(p);z=V(axis).normalized();x=(Z if abs(z.z)<.975 else X).cross(z).normalized();y=z.cross(x)
 radial=[x*u+y*v for u,v in polar(n)]
 vs=[p+a*rad+z*b for rad,b in [(r,-h/2),(r,h/2),(inside,h/2),(inside,-h/2)] for a in radial]
 geom(vs,[tuple((i+j*n)%(4*n) for i in f) for j in range(4) for f in sides(n)],mat,bv)
def torus(p,r,t,mat,axis=Z,n=32,k=8):
 p=V(p);z=V(axis).normalized();x=(Z if abs(z.z)<.975 else X).cross(z).normalized();y=z.cross(x)
 vs=[p+(x*a+y*b)*(r+t*c)+z*(t*d) for c,d in polar(k) for a,b in polar(n)]
 geom(vs,[tuple((i+j*n)%(n*k) for i in f) for j in range(k) for f in sides(n)],mat,smooth=True)
def orb(p,scale,mat,n=20,l=12):
 p=V(p);a,b,c=scale
 verts=[p+V((a*cos(j*pi/l)*u,b*cos(j*pi/l)*v,c*sin(j*pi/l))) for j in range(1-l//2,l//2) for u,v in polar(n)]
 f=[tuple(i+j*n for i in q) for j in range(l-2) for q in sides(n)]
 for side in [-1,1]:
  k=len(verts);verts.append(p+Z*c*side)
  q=0 if side<0 else (l-2)*n
  for i in range(n):f.append((q+i,q+(i+1)%n,k)[::side])
 geom(verts,f,mat,smooth=True)
def hose(pts,r,mat,n=8,steps=4):
 a=[V(i) for i in pts];path=[]
 for i in range(len(a)-1):
  x,y,z,w=a[max(i-1,0)],a[i],a[i+1],a[min(i+2,len(a)-1)]
  for j in range(steps):
   t=j/steps
   path.append(y+.5*t*((z-x)+t*((2*x-5*y+4*z-w)+t*(3*(y-z)+w-x))))
 path.append(a[-1]);v=[];f=[]
 for i,p in enumerate(path):
  tangent=(path[min(i+1,len(path)-1)]-path[max(0,i-1)]).normalized()
  if not i:u=(Z if abs(tangent.z)<.97 else X).cross(tangent).normalized()
  u=(u-tangent*u.dot(tangent)).normalized();b=tangent.cross(u)
  v.extend([p+(u*x+b*y)*r for x,y in polar(n)])
  if i:f.extend([tuple(k+(i-1)*n for k in a) for a in sides(n)])
 geom(v,f,mat,smooth=True)
def light(name,p,target,power,color=(1,.92,.84),size=1,sy=None,kind='AREA',spot=65):
 if power<=0:return
 lights.append((PART,name,MIRROR@MAT@V(p),MIRROR@MAT@V(target),power,color,size,sy,kind,spot))
def point(p,power,color,size=.1):light('Practical',p,V(p)-Z,power,color,size,kind='POINT')
class Outline(BasePen):
 def __init__(self,g):super().__init__(g);self.paths=[]
 def _moveTo(self,a):self.paths.append([a])
 def _lineTo(self,a):self.paths[-1].append(a)
 def _qCurveToOne(self,b,c):
  a=self.paths[-1][-1]
  for t in [.25,.5,.75,1]:self._lineTo(tuple((1-t)**2*x+2*t*(1-t)*y+t*t*z for x,y,z in zip(a,b,c)))
 def _curveToOne(self,b,c,d):
  a=self.paths[-1][-1]
  for t in [.2,.4,.6,.8,1]:self._lineTo(tuple((1-t)**3*x+3*t*(1-t)**2*y+3*t*t*(1-t)*z+t**3*w for x,y,z,w in zip(a,b,c,d)))
fonts=[TTFont(ASSETS/f) for f in ['barlowcondensed-BarlowCondensed-SemiBold.ttf','barlow-Barlow-Bold.ttf']]
@functools.lru_cache(None)
def glyph(i,ch):
 font=fonts[i];g=font.getGlyphSet();k=font.getBestCmap().get(ord(ch),'space')
 pen=Outline(g);g[k].draw(pen)
 shape=sh.Polygon()
 for path in pen.paths:
  if len(path)>2:shape=shape.symmetric_difference(sh.Polygon(path).buffer(0))
 tris=sh.constrained_delaunay_triangles(shape)
 return g[k].width,[list(sh.orient_polygons(t).exterior.coords)[:3] for t in tris.geoms]
def label(string,p,size,mat='ink',right=X,up=Z,bold=0,tracking=.10,maxw=1000,align=0):
 gs=[glyph(int(bold),ch) for ch in string]
 h=fonts[int(bold)]['OS/2'].sCapHeight
 w=sum(i+tracking*h for i,_ in gs)-tracking*h
 s=min(size/h,maxw/max(w,1))
 x0=-w*(align+1)*.5
 verts=[];faces=[];p=V(p);u=V(right)*s;v=V(up)*s
 for adv,tris in gs:
  for tri in tris:
   j=len(verts);verts.extend([p+u*(a+x0)+v*(b-h*.5) for a,b in tri]);faces.append((j+2,j+1,j))
  x0+=adv+tracking*h
 geom(verts,faces,mat)
def fastener(p,axis=Z,r=.025):
 a=V(axis);p=V(p)
 cyl(p,r,.012,'rim',axis,8)
 cyl(p+a*.006,r*.55,.003,'void',axis,6)
def bake(material,bevels=True):
 for (partname,m,bv,uv,smooth),(verts,faces,uvs) in list(data.items()):
  # A stitched corner can leave zero-area triangles at a shared pole.
  # Repeated loop indices corrupt the topology when passed to BMesh.
  faces=[q for q in faces if len(q)>=3 and len(set(q))==len(q)]
  if not faces:continue
  mesh=bpy.data.meshes.new(m);mesh.from_pydata(verts,[],faces);mesh.update()
  obj=bpy.data.objects.new(partname.split(' / ')[-1]+' • '+m,mesh)
  col(partname).objects.link(obj)
  from alloys import COATS
  key='hull.'+m if partname.startswith(('Airframe /','Machinery / Magazine /','Roof lift / outer')) and m in COATS else m
  mesh.materials.append(material(key))
  if uv:
   layer=mesh.uv_layers.new()
   for loop in mesh.loops:layer.data[loop.index].uv=uvs[loop.vertex_index]
  if smooth or (bv and bevels):mesh.polygons.foreach_set('use_smooth',[True]*len(faces))
  if bv and bevels:
   bevel=obj.modifiers.new('Edge break','BEVEL');bevel.width=bv;bevel.segments=5 if bv>=.024 else 3 if bv>=.01 else 2;bevel.limit_method='ANGLE';bevel.angle_limit=.33;bevel.harden_normals=True
   norm=obj.modifiers.new('Face weighted normals','WEIGHTED_NORMAL');norm.keep_sharp=True
  del data[(partname,m,bv,uv,smooth)]
 for group,name,p,t,w,c,size,sy,kind,spot in lights:
  lt=bpy.data.lights.new(name,kind);lt.energy=w;lt.color=c
  if kind=='AREA':
   lt.shape='RECTANGLE' if sy else 'DISK';lt.size=size
   if sy:lt.size_y=sy
  else:
   if kind=='SUN':lt.angle=radians(size)
   else:lt.shadow_soft_size=size
   if kind=='SPOT':lt.spot_size=radians(spot);lt.spot_blend=.6
  ob=bpy.data.objects.new(name,lt);col(group).objects.link(ob)
  ob.location=p;ob.rotation_euler=(t-p).to_track_quat('-Z','Y').to_euler()
 lights.clear()
