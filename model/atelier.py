"""Moulded interior surfaces: draped upholstery, formed skins and swept castings.

Every surface here is a parametric sheet. `field` cuts a trimmed outline out of a sheet, turns
its perimeter over a rolled edge and fills the face on a regular grid, so highlights follow the
form instead of the triangulation. Outlines run anticlockwise. Metres throughout.
"""
from kit import *
from press import corners,shell,spun,aperture
import numpy as np
from scipy.interpolate import CubicSpline,PchipInterpolator

def fillet(p,w,d,h,r,mat,b=.012,n=None):
 """Moulded block with a rolled edge. Lean enough to use by the hundred."""
 b=min(b,h*.496,w*.2,d*.2);n=n or (3 if r<.03 else 5);n=min(n,2 if r<.006 else 4 if r<.05 else 7)
 k=min(b*.12,.001);mid=[(h*.5-b,0),(h*.5-.5*b,.134*b),(h*.5-.13*b,.5*b),(h*.5,b),(h*.5,b+k)]
 if b<.0022:mid=[(h*.5-b,0),(h*.5-.29*b,.29*b),(h*.5,b)]
 rows=([(-z,s) for z,s in mid[::-1]] if h>.03 else [(-h*.5,0)])+mid
 with frame(p):shell([[(x,y,z) for x,y in corners(w-2*s,d-2*s,max(r-s,.0004),n)] for z,s in rows],mat)
def ease(t):
 t=np.clip(t,0,1);return t*t*(3-2*t)
def rounded(points,radii,seg=4,closed=True,hold=.18):
 """Fillet a polyline. A support point on either side of each corner holds the flats flat."""
 p=[V((*a,0)) for a in points];n=len(p)
 if isinstance(radii,(int,float)):radii=[radii]*n
 out=[]
 for i,(b,r) in enumerate(zip(p,radii)):
  if not closed and i in (0,n-1):out.append((b.x,b.y));continue
  a=p[i-1];c=p[(i+1)%n];u=a-b;v=c-b
  lu,lv=u.length,v.length;u.normalize();v.normalize()
  ang=u.angle(v)
  if ang>pi-.02 or r<=0:out.append((b.x,b.y));continue
  t=min(r/math.tan(ang/2),lu*.42,lv*.42);r=t*math.tan(ang/2)
  m=b+(u+v).normalized()*(r/sin(ang/2))
  s=b+u*t;e=b+v*t;k=min(hold*t,.003)
  if hold:q=s+u*k;out.append((q.x,q.y))
  for j in range(seg+1):
   d=(s-m).lerp(e-m,j/seg).normalized()*r+m
   if j in (0,seg):d=s if j==0 else e
   out.append((d.x,d.y))
  if hold:q=e+v*k;out.append((q.x,q.y))
 return out
def rect(cx,cy,w,h,r=.01,n=4):return [(cx+x,cy+y) for x,y in corners(w,h,r,n)]
def flat(u,v):return np.stack([u,v,np.zeros_like(u)],-1)
def drape(pos,u,v,h,flip=False):
 u=np.asarray(u,float);v=np.asarray(v,float);e=.0011
 a=pos(u,v)
 n=np.cross(pos(u+e,v)-pos(u-e,v),pos(u,v+e)-pos(u,v-e))
 n/=np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-12)
 return a+n*(np.asarray(h)[...,None]*(-1 if flip else 1))
def offset(path,t):
 q=np.asarray(path,float);a=q-np.roll(q,1,0);b=np.roll(q,-1,0)-q
 a/=np.maximum(np.linalg.norm(a,axis=1,keepdims=True),1e-9);b/=np.maximum(np.linalg.norm(b,axis=1,keepdims=True),1e-9)
 m=a+b;m/=np.maximum(np.linalg.norm(m,axis=1,keepdims=True),1e-9)
 k=np.maximum(.45,(a*m).sum(1))[:,None]
 return q+np.stack([-m[:,1],m[:,0]],1)*t/k
def dense(path,step,wide=None):
 """Subdivide long edges. A sheet curved only along v can take a much coarser u step."""
 out=[];wide=wide or step
 for a,b in zip(path,[*path[1:],path[0]]):
  n=max(1,math.ceil(max(abs(b[0]-a[0])/wide,abs(b[1]-a[1])/step)-1e-6))
  out.extend((lerp(a[0],b[0],i/n),lerp(a[1],b[1],i/n)) for i in range(n))
 return out
def field(outline,holes,pos,rim,height,mat,step=.03,flip=False,wide=None,split=False):
 """rim is a list of (inset, extra height). height(u,v) is added over the whole sheet."""
 vs=[];fs=[];lut={}
 def vert(uv,h):
  k=len(vs)
  vs.extend(map(tuple,drape(pos,uv[:,0],uv[:,1],h,flip)))
  return k
 sg=-1 if flip else 1
 loops=[]
 for path in [outline,*holes]:
  ring=sh.Polygon(path).exterior
  inner=path is not outline
  if ring.is_ccw==inner:path=path[::-1]
  small=inner and abs(sh.Polygon(path).area)<.012
  path=[p for q,p in enumerate(path) if abs(p[0]-path[q-1][0])+abs(p[1]-path[q-1][1])>2e-6]
  path=dense(path,step,wide);n=len(path);prev=None
  for j,(ins,dh) in enumerate([rim[0],rim[-1]] if small else rim):
   uv=offset(path,ins);k=vert(uv,height(uv[:,0],uv[:,1])+dh)
   if prev is not None:fs.extend([tuple(prev+i if i<n else k+i-n for i in q)[::sg] for q in sides(n)])
   prev=k
  if not split:
   for i,(a,b) in enumerate(uv):lut[round(a,6),round(b,6)]=prev+i
  loops.append(uv)
 face=sh.Polygon(loops[0],loops[1:])
 if not face.is_valid:face=face.buffer(0)
 x0,y0,x1,y1=face.bounds
 nx=max(1,math.ceil((x1-x0)/(wide or step)));ny=max(1,math.ceil((y1-y0)/step))
 gx=np.linspace(x0,x1,nx+1);gy=np.linspace(y0,y1,ny+1)
 i,j=np.meshgrid(range(nx),range(ny),indexing='ij');i=i.ravel();j=j.ravel()
 cells=sh.intersection(face,sh.box(gx[i],gy[j],gx[i+1],gy[j+1]))
 new=[];polys=[]
 for part in sh.get_parts(cells):
  if part.geom_type!='Polygon' or part.area<1e-9:continue
  pieces=[part]
  if part.interiors or len(part.exterior.coords)>5:pieces=list(sh.constrained_delaunay_triangles(part).geoms)
  for t in pieces:
   if t.area<1e-11:continue
   poly=[]
   for a,b in list(sh.orient_polygons(t).exterior.coords)[:-1]:
    key=round(a,6),round(b,6)
    if key not in lut:lut[key]=len(vs)+len(new);new.append((a,b))
    poly.append(lut[key])
   poly=[k for q,k in enumerate(poly) if k!=poly[q-1]]
   if len(set(poly))==len(poly)>2:polys.append(tuple(poly[::sg]))
 if new:
  uv=np.array(new);k=vert(uv,height(uv[:,0],uv[:,1])+rim[-1][1])
  if split:
   # A planar face is exported flat: slivers in it must not bend the shading normal.
   q=np.array(vs[k:]);c=q-q.mean(0)
   if np.linalg.svd(c.T@c,compute_uv=False)[-1]<1e-9*len(q):
    geom(vs[k:],[tuple(i-k for i in p) for p in polys],mat);vs=vs[:k];polys=[]
 geom(vs,fs+polys,mat,smooth=True)
def skin(outline,pos=flat,cap=.004,base=0.,mat='slate',bevel=.0025,holes=(),step=.05,flip=False,edge='black',wide=None,lean=False):
 """Thin die-formed plate. The return is a separate dark edge, giving a hairline shadow seam."""
 z=lambda u,v:np.zeros_like(u)
 b=min(bevel,abs(cap-base)*.9)
 rim=[(0,cap-b),(.2*b,cap-.42*b),(.6*b,cap-.08*b),(b,cap)]
 field(outline,holes,pos,rim[::3] if lean else rim,z,mat,step,flip,wide,True)
 for path in [outline,*holes]:
  if sh.Polygon(path).exterior.is_ccw==(path is not outline):path=path[::-1]
  q=np.array(dense(path,step,wide));n=len(q)
  a=drape(pos,q[:,0],q[:,1],np.full(n,base),flip);b2=drape(pos,q[:,0],q[:,1],np.full(n,cap-b),flip)
  geom([*map(tuple,a),*map(tuple,b2)],[f[::-1 if flip else 1] for f in sides(n)],edge)
def cushion(outline,pos,t,mat,r=.022,crown=.006,seams=(),depth=.006,width=.0085,step=.021,flip=False,
            welt=None,thread=None,base=-.004):
 """Upholstered insert. The crown is a function of distance from the sewn edge and each seam
 pulls the cover down into the foam. seams are polylines in sheet coordinates."""
 if not sh.Polygon(outline).exterior.is_ccw:outline=outline[::-1]
 border=sh.Polygon(outline).exterior
 lines=[sh.LineString(s) for s in seams]
 def h(u,v):
  p=sh.points(np.stack([u,v],-1));d=sh.distance(border,p)
  q=1-np.clip(d/r,0,1)
  z=t*np.sqrt(np.maximum(0,1-q*q))+crown*(1-np.exp(-d/.055))
  for l in lines:
   e=sh.distance(l,p);z=z-depth*np.exp(-(e/width)**2)*np.clip(d/r,0,1)-depth*.3*np.exp(-(e/(width*2.7))**2)*np.clip(d/r,0,1)
  # Low amplitude tension creases run out of the seams.
  return z+.0007*np.sin(71*u+19*v)*np.sin(43*v-11*u)*np.clip(d/r,0,1)
 rim=[(0,base),(.0001,0),(.05*r,0),(.17*r,0),(.36*r,0),(.62*r,0),(.92*r,0)]
 field(outline,[],pos,rim,h,mat,step,flip)
 if welt:
  uv=offset(dense(outline,.03),.055*r);p=drape(pos,uv[:,0],uv[:,1],np.full(len(uv),t*.3),flip)
  hose([*p,p[0]],.0021,welt,5,1)
 if thread:
  for l in lines:
   c=np.array(sh.segmentize(l,.018).coords)
   for s in (-1,1):
    q=np.array(sh.LineString(c).parallel_offset(width*.62,'left' if s>0 else 'right').segmentize(.017).coords)
    p=drape(pos,q[:,0],q[:,1],h(q[:,0],q[:,1])+.0004,flip)
    for a,b in zip(p[1:-2:1],p[2:-1:1]):
     bar(a,V(a).lerp(V(b),.6),.0014,.0012,thread)
def band(rows,mat,cap=False):
 """Open strip between successive polylines of equal length."""
 n=len(rows[0]);fs=[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(len(rows)-1) for i in range(n-1)]
 geom([tuple(p) for r in rows for p in r],fs,mat,smooth=True)
def limb(rows,mat,up=X,r=.35,steps=6,ends=.45,seg=3,power=None,roll=(.0,.06,.2,.45,.75)):
 """Cast member. rows are (point, width along `up`, depth, [corner radius ratio]). Ends are rolled."""
 p=np.array([[*a[0]] for a in rows],float);k=np.array([[a[1],a[2],a[3] if len(a)>3 else r] for a in rows],float)
 t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
 c=CubicSpline(t,p,bc_type='natural') if len(t)>2 else lambda q,nu=0:(p[0]+(p[1]-p[0])*q/t[-1] if nu==0 else (p[1]-p[0])/t[-1])
 d=PchipInterpolator(t,k) if len(t)>1 else None
 T=np.linspace(0,t[-1],steps*(len(t)-1)+1);e=min(.4*t[-1],ends*min(k[0,1],k[-1,1],k[0,0],k[-1,0]))
 if e>.0004:
  roll=np.array(roll)*e
  T=np.unique(np.round(np.r_[roll,T[(T>e*1.05)&(T<t[-1]-e*1.05)],e,t[-1]-e,t[-1]-roll],7))
 out=[]
 for q in T:
  c0=V(c(q));dirn=V(c(q,1)).normalized();w,h,rad=d(min(max(q,0.),t[-1]))
  x=(V(up)-dirn*V(up).dot(dirn)).normalized();y=dirn.cross(x)
  m=min(1.,max(0.,float(min(q,t[-1]-q)/max(e,1e-9))));g=1. if e<=.0004 else max(0.,1-(1-m)**2)**.5
  s=e*(1-g)*.8
  w=max(w-2*s,w*.1);h=max(h-2*s,h*.1)
  out.append([c0+x*a+y*b for a,b in corners(w,h,rad*min(w,h)*.99,seg)])
 shell(out,mat)
def lathe(p,profile,mat,axis=Z,n=28,cap=True):
 """profile is (height, radius) from the bottom."""
 z=V(axis).normalized();x=(Z if abs(z.z)<.975 else X).cross(z).normalized();y=z.cross(x);p=V(p)
 shell([[p+z*h+(x*a+y*b)*r for a,b in polar(n)] for h,r in profile],mat,cap)
def knob(p,r,h,axis=Z,mat='black',cap='titanium',mark='paint',n=18,turn=0):
 """Knurled encoder with a turned insert and a painted index."""
 z=V(axis).normalized();x=(Z if abs(z.z)<.975 else X).cross(z).normalized();y=z.cross(x);p=V(p)
 lathe(p,[(0,r*1.28),(h*.08,r*1.28),(h*.12,r*1.2),(h*.12,r)],'steel',z,20)
 rows=[]
 for q,s in [(.1,1),(.82,.97),(.93,.92),(1,.8)]:
  rows.append([p+z*h*q+(x*a+y*b)*r*s*(1 if i%2 else .925) for i,(a,b) in enumerate(polar(2*n))])
 shell(rows,mat,True,False)
 lathe(p,[(h,r*.76),(h*1.03,r*.7),(h*1.03,r*.1)],cap,z,18)
 a=cos(turn);b=sin(turn);d=x*a+y*b
 bar(p+z*h*1.035+d*r*.2,p+z*h*1.035+d*r*.72,r*.12,.0012,mark,0,z)
def keycap(x,y,w,h,z=.0,t=.0055,mat='black',legend=None,travel=0):
 """Low sculpted key. Ten faces, so whole keyboards stay cheap."""
 z+=travel
 v=[(x+a,y+b,z+q) for s,q in [(0,0),(.0002,t*.6),(.002,t)] for a,b in cut(w-2*s,h-2*s,0)]
 geom(v,[tuple(j*4+i for i in q) for j in range(2) for q in sides(4)]+[(8,9,10,11)],mat)
 if legend:plane((x,y+h*.14,z+t+.0003),X,Y,w*.42,max(.0011,h*.085),legend)
def keyboard(cx,cy,cols,rows,px,py,lit=(),z=0,seed=1,wide=()):
 r=random.Random(seed)
 skin(rect(cx,cy,cols*px+.007,rows*py+.007,.004,2),flat,z+.0012,z-.002,'void',.001,step=.4)
 for j in range(rows):
  i=0
  while i<cols:
   n=2 if (i,j) in wide and i<cols-1 else 1
   x=cx+(i+n*.5-cols*.5)*px;y=cy+((rows-1)*.5-j)*py
   m=lit[(i,j)] if isinstance(lit,dict) and (i,j) in lit else ('sign' if r.random()<.6 else None)
   keycap(x,y,n*px-.0022,py-.0022,z+.0012,mat='iron' if (j==0 or r.random()<.08) else 'black',legend=m)
   i+=n
def guarded(x,y,z=0,on=False,c='amberL'):
 """Toggle between two formed guards."""
 fillet((x,y,z+.002),.021,.036,.004,.004,'steel',.0015,3)
 lathe((x,y,z+.003),[(0,.0065),(.004,.006),(.005,.004)],'titanium',Z,12)
 tube((x,y,z+.006),(x,y+(.008 if on else -.008),z+.024),.0022,'rim',8,.0034)
 for s in (-1,1):bar((x+s*.0118,y,z+.004),(x+s*.0118,y,z+.021),.026,.0024,'metal',0,X)
 plane((x,y+.024,z+.0012),X,Y,.012,.003,c if on else 'dim')
def screen(w,h,key,z=0,uv=None,glass=.011):
 """Bonded display in a machined tray: hairline rim, black border glass, lit image."""
 aperture((0,0,z),w+2*glass+.012,h+2*glass+.012,[(-.004,0,.012),(.002,0,.012),(.0045,.001,.012),(.0052,.0025,.011),(.0045,.0042,.009),(.0005,.0046,.009)],'steel',4)
 geom([(x,y,z+.0012) for x,y in corners(w+2*glass+.004,h+2*glass+.004,.009,4)],[tuple(range(20))],'void')
 a,b,c,d=uv or (0,0,1,1)
 geom([(-w/2,-h/2,z+.0022),(w/2,-h/2,z+.0022),(w/2,h/2,z+.0022),(-w/2,h/2,z+.0022)],[(0,1,2,3)],'lcd.'+str(key),uv=[(a,b),(c,b),(c,d),(a,d)])
def cap(p,r=.0055,axis=Z,mat='rim'):
 """Countersunk socket cap flush with the finished face."""
 a=V(axis).normalized();p=V(p)
 x=(Z if abs(a.z)<.975 else X).cross(a).normalized();y=a.cross(x);
 def disc(q,h,n,m):geom([p+a*h+(x*u+y*v)*q for u,v in polar(n)],[tuple(range(n))],m)
 disc(r*1.35,.0005,10,'black')
 lo=[p+(x*u+y*v)*r for u,v in polar(10)];hi=[q+a*.0017 for q in lo]
 geom(lo+hi,sides(10)+[tuple(range(10,20))],mat)
 disc(r*.52,.0021,6,'void')
def slot(cx,cy,w,h,ang=0):
 c,s=cos(ang),sin(ang)
 return [(cx+x*c-y*s,cy+x*s+y*c) for x,y in corners(w,h,h*.48,2)]
def louvre(cx,cy,w,h,n,ang=0):
 """A run of parallel slots for a skin."""
 return [slot(cx,cy+(k-(n-1)/2)*h/n,w,h/n*.5,ang) for k in range(n)]
def facing(p,right=X,up=Z,out=Y):
 """Local x to the reader's right, y up and z out of the surface."""
 return frame(p,m=basis(V(right),V(up),V(out)))
def harness_cable(points,r=.006,mat='rubber',clips=0):
 hose(points,r,mat,7,5)
