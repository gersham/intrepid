"""Surface-modelling kernel for the outer mould line.

A Loft is a set of transverse profiles interpolated along the ship's length with
rolled breaks or straight chamfers defined in atelier_hull_facets. Each plate
is cut in (u, station) coordinates, so its seams, recesses and markings follow
the profile. Rebates and return lips are built into the plate geometry.
"""
from kit import *
import numpy as np
import shapely as sh
from shapely.ops import polygonize,unary_union
from scipy.interpolate import PchipInterpolator
from mathutils.geometry import delaunay_2d_cdt
Poly=sh.Polygon
def rect(u0,v0,u1,v1):return Poly([(u0,v0),(u1,v0),(u1,v1),(u0,v1)])
def polys(g):
 if g.is_empty:return []
 if g.geom_type=='Polygon':return [g]
 return [p for p in getattr(g,'geoms',[]) if p.geom_type=='Polygon' and p.area>1e-6]
from stations import FORE,AFT as _AFT,SHIFT as _SHIFT,SPAN as _SPAN
def stretch(y):
 """Longitudinal scale applied later by kit.loft_section(). Openings, lettering and fittings are
 drawn pre-compressed by this factor so that they finish at their true size."""
 y=np.asarray(y,float);return np.where((y>FORE)&(y<_AFT-_SHIFT),1+_SHIFT/_SPAN,1.)
class Loft:
 def __init__(self,rows,roll=.13,rolls=None,pitch=1.3,out=(0,0,1)):
  # rows: (station, [(x,z), ...]); roll is the share of each facet given to its break.
  self.y=np.array([r[0] for r in rows],float)
  self.p=np.array([r[1] for r in rows],float)
  self.n=self.p.shape[1];self.f=PchipInterpolator(self.y,self.p,axis=0)
  self.roll=np.full(self.n,roll)
  for k,v in (rolls or {}).items():self.roll[k]=v
  self.v0,self.v1=self.y[0],self.y[-1];self.pitch=pitch*.7;self.sign=1
  c=np.array([[(self.n-1)*.5,(self.v0+self.v1)*.5]])
  if (self.frame_at(c)[2][0]@np.array(out,float))<0:self.sign=-1
  lines=[]
  for k in range(1,self.n-1):
   r=self.roll[k];s=min(.04,r*.5);lines+=[k-r-s,k-r,k-r*.4,k+r*.4,k+r,k+r+s]
  self.ulines=np.array(lines)
 def at(self,q):
  q=np.asarray(q,float).reshape(-1,2)
  u=np.clip(q[:,0],0,self.n-1);v=np.clip(q[:,1],self.v0,self.v1)
  P=self.f(v);i=np.arange(len(q));a=np.minimum(u.astype(int),self.n-2);t=(u-a)[:,None]
  xz=P[i,a]*(1-t)+P[i,a+1]*t
  k=np.rint(u).astype(int);r=self.roll[k];d=u-k
  m=(k>0)&(k<self.n-1)&(np.abs(d)<r)
  if m.any():
   I=i[m];K=k[m];R=r[m][:,None];s=(d[m][:,None]+R)/(2*R);C=P[I,K]
   A=C+(P[I,K-1]-C)*R;B=C+(P[I,K+1]-C)*R
   xz[m]=A*(1-s)**2+2*C*s*(1-s)+B*s*s
  return np.column_stack([xz[:,0],v,xz[:,1]])
 def frame_at(self,q):
  q=np.asarray(q,float).reshape(-1,2);h=2e-3
  lo=q.copy();hi=q.copy();lo[:,0]=np.maximum(lo[:,0]-h,0);hi[:,0]=np.minimum(hi[:,0]+h,self.n-1)
  su=(self.at(hi)-self.at(lo))/(hi[:,0]-lo[:,0])[:,None]
  lo=q.copy();hi=q.copy();lo[:,1]=np.maximum(lo[:,1]-h,self.v0);hi[:,1]=np.minimum(hi[:,1]+h,self.v1)
  sv=(self.at(hi)-self.at(lo))/(hi[:,1]-lo[:,1])[:,None]
  n=np.cross(su,sv);n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]
  return su,sv,n*self.sign
 def lift(self,q,h=0.):
  p=self.at(q)
  if np.any(h):p=p+self.frame_at(q)[2]*(np.asarray(h,float).reshape(-1,1) if np.ndim(h) else h)
  return p
 def built(self,q):
  # Tangents and normal in assembled metres.
  su,sv,n=self.frame_at(q);s=stretch(np.asarray(q,float).reshape(-1,2)[:,1])
  if (s!=1).any():
   sv=sv.copy();sv[:,1]*=s;n=np.cross(su,sv);n=n/np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]*self.sign
  return su,sv,n
 def metric(self,q,d):
  # Convert metre offsets in the tangent plane (along u, along the ship) to parameters.
  su,sv,n=self.built(q)
  d=np.asarray(d,float).reshape(-1,2)
  e1=su/np.maximum(np.linalg.norm(su,axis=1),1e-9)[:,None];e2=np.cross(n,e1)*self.sign
  a=(su*e1).sum(1);b=(sv*e1).sum(1);c=np.where(np.abs((sv*e2).sum(1))<1e-6,1e-6,(sv*e2).sum(1))
  dv=d[:,1]/c;du=(d[:,0]-b*dv)/np.maximum(a,1e-6)
  return np.column_stack([du,dv])
 def flat(self,q,d):
  # Parameter differences expressed as metres in the same plane.
  su,sv,n=self.built(q)
  e1=su/np.maximum(np.linalg.norm(su,axis=1),1e-9)[:,None];e2=np.cross(n,e1)*self.sign
  t=su*d[:,:1]+sv*d[:,1:]
  return np.column_stack([(t*e1).sum(1),(t*e2).sum(1)])
 def pose(self,u,v,h=0):
  q=[(u,v)];su,sv,n=self.built(q);n=V(n[0]);x=V(su[0]).normalized();s=float(stretch(v))
  if self.sign<0:x=-x
  return frame(V(self.lift(q,h)[0]),m=Matrix.Diagonal((1,1/s,1,1))@basis(x,n.cross(x),n))
def loop(ring):return np.array(ring.coords)[:-1]
def directions(S,p,inside=1.):
 # Unit inset vectors, mitred in the surface tangent plane and returned in parameters.
 a=S.flat(p,p-np.roll(p,1,0));b=S.flat(p,np.roll(p,-1,0)-p)
 a/=np.maximum(np.linalg.norm(a,axis=1),1e-9)[:,None];b/=np.maximum(np.linalg.norm(b,axis=1),1e-9)[:,None]
 na=np.column_stack([-a[:,1],a[:,0]]);nb=np.column_stack([-b[:,1],b[:,0]])
 m=na+nb;m/=np.maximum(np.linalg.norm(m,axis=1),1e-6)[:,None]
 m/=np.maximum((m*na).sum(1),.45)[:,None]
 return S.metric(p,m)
def inset(S,poly,d):
 # Positive d shrinks; interior rings grow by the same amount.
 rings=[]
 for r in [poly.exterior,*poly.interiors]:
  p=loop(r);rings.append(p+directions(S,p)*d)
 q=Poly(rings[0],rings[1:])
 if not q.is_valid:
  parts=polys(q.buffer(0));q=max(parts,key=lambda a:a.area) if parts else Poly()
 return q
def chamfer(S,poly,c,only=None):
 if c<=0:return poly
 rings=[]
 for r in [poly.exterior,*poly.interiors]:
  p=loop(r);out=[];n=len(p)
  la=np.linalg.norm(S.flat(p,np.roll(p,1,0)-p),axis=1);lb=np.linalg.norm(S.flat(p,np.roll(p,-1,0)-p),axis=1)
  fa=S.flat(p,p-np.roll(p,1,0));fb=S.flat(p,np.roll(p,-1,0)-p)
  for i in range(n):
   t=abs(atan2(fa[i,0]*fb[i,1]-fa[i,1]*fb[i,0],fa[i]@fb[i]))
   if t<.42 or min(la[i],lb[i])<1e-6:out.append(p[i]);continue
   e=c if np.ndim(c)==0 else c[i%len(c)]
   s=min(.38,e/la[i]);w=min(.38,e/lb[i])
   out+=[p[i]+(p[i-1]-p[i])*s,p[i]+(p[(i+1)%n]-p[i])*w]
  rings.append(out)
 q=Poly(rings[0],rings[1:])
 return q if q.is_valid else poly
def dense(S,p):
 # Break edges at rolled edges and at regular stations, so that a plate hugs the form.
 out=[]
 for a,b in zip(p,np.roll(p,-1,0)):
  ts=[0.]
  du,dv=b-a
  if abs(du)>1e-7:ts+=[t for t in (S.ulines-a[0])/du if .004<t<.996]
  if abs(dv)>1e-7:
   k=np.arange(math.floor(min(a[1],b[1])/S.pitch),math.ceil(max(a[1],b[1])/S.pitch)+1)*S.pitch
   if hasattr(S,'vlines'):k=np.unique(np.r_[k,S.vlines])
   ts+=[t for t in (k-a[1])/dv if .004<t<.996]
  ts.sort();last=-1
  for t in ts:
   if t-last>.003:out.append(a+(b-a)*t);last=t
 return np.array(out)
def fill(S,rings,h,mat,smooth=True):
 # Constrained face with structured interior samples along the loft.
 su=np.linalg.norm(S.frame_at(rings[0][:1])[0][0]);k=np.array([max(su,.05),1.])
 poly=Poly(rings[0],rings[1:])
 if not poly.is_valid:poly=poly.buffer(0)
 if poly.is_empty:return
 u0,v0,u1,v1=poly.bounds
 us=[u for u in S.ulines if u0<u<u1];vs=np.arange(math.ceil(v0/S.pitch),math.floor(v1/S.pitch)+1)*S.pitch
 pts=[];edges=[]
 for r in rings:
  n=len(pts);pts+=list(map(tuple,r));edges+=[(n+i,n+(i+1)%len(r)) for i in range(len(r))]
 # A machined break must run right to the boundary, including recessed
 # doors and paint. Cut the mesh at the physical station, not a regular
 # tessellation row. Curved production lofts retain their old triangulation.
 if hasattr(S,'vlines'):
  smooth=False
  for v in S.vlines:
   if not v0+1e-5<v<v1-1e-5:continue
   hit=poly.intersection(sh.LineString([(u0-1,v),(u1+1,v)]))
   for g in getattr(hit,'geoms',[hit]):
    if g.geom_type!='LineString' or g.length<1e-5:continue
    n=len(pts);pts.extend((g.coords[0],g.coords[-1]));edges.append((n,n+1))
 core=(poly if hasattr(S,'vlines') else poly.buffer(-.004)) if us else None
 if us and not core.is_empty:
  # The breaks are constrained edges: no triangle may bridge a roll, which would dent the highlight.
  for u in us:
   hit=core.intersection(sh.LineString([(u,v0-1),(u,v1+1)]))
   for g in getattr(hit,'geoms',[hit]):
    if g.geom_type!='LineString' or g.length<.012:continue
    a,b=sorted((g.coords[0][1],g.coords[-1][1]));w=[a]+[v for v in vs if a+.03<v<b-.03]+[b]
    n=len(pts);pts+=[(u,v) for v in w];edges+=[(n+i,n+i+1) for i in range(len(w)-1)]
 co,_,fs,*_=delaunay_2d_cdt([Vector((a*k[0],b*k[1])) for a,b in pts],edges,[],0,1e-6)
 q=np.array([(c.x/k[0],c.y/k[1]) for c in co]);fs=np.array([f for f in fs if len(f)==3])
 if not len(fs):return
 c=q[fs].mean(1);fs=fs[sh.contains_xy(poly,c[:,0],c[:,1])]
 p=S.lift(q,h)
 # The stock wing taper is curved within each panel. Interpolate those
 # normals inside one panel at a time. Split vertices at every real fold
 # and change of direction so the long highlight stops exactly on the edge.
 if getattr(S,'airfoil',False) and len(fs) and p[:,0].max()>14.42:
  c=q[fs].mean(1)
  group=np.searchsorted(S.keys,c[:,0])+len(S.keys)*np.searchsorted(S.vlines,c[:,1])
  for k in np.unique(group):emit(S,q,p,fs[group==k],mat,True)
 else:emit(S,q,p,fs,mat,smooth)
def emit(S,q,p,fs,mat,smooth=True):
 if not len(fs):return
 t=q[fs];ar=(t[:,1,0]-t[:,0,0])*(t[:,2,1]-t[:,0,1])-(t[:,1,1]-t[:,0,1])*(t[:,2,0]-t[:,0,0])
 fs=np.where((ar*S.sign<0)[:,None],fs[:,::-1],fs)[np.abs(ar)>1e-10]
 used,inv=np.unique(fs,return_inverse=True);inv=inv.reshape(-1,3)
 geom([tuple(a) for a in p[used]],[tuple(int(i) for i in f) for f in inv],mat,smooth=smooth)
def strip(S,rows,mat,smooth=True):
 n=len(rows[0]);v=[tuple(p) for r in rows for p in r]
 f=[tuple(a*n+i for i in q) for a in range(len(rows)-1) for q in sides(n)]
 if S.sign<0:f=[q[::-1] for q in f]
 geom(v,f,mat,smooth=smooth)
class Plate:
 """A cut plate. face is the painted area in loft parameters, h its height above the mould line."""
 def __init__(self,S,poly,h=0.,mat='shell',th=.11,lip=.016,gap=.022,corner=.07,edge=None):
  self.S=S;self.h=h;self.mat=mat
  poly=sh.orient_polygons(poly) if hasattr(sh,'orient_polygons') else poly
  poly=inset(S,poly,gap)
  if poly.is_empty or poly.geom_type!='Polygon':self.face=Poly();return
  poly=sh.orient_polygons(chamfer(S,poly.simplify(1e-5),corner))
  tops=[]
  for r in [poly.exterior,*poly.interiors]:
   p=dense(S,loop(r));d=directions(S,p)
   ring=[S.lift(p+d*a,h+b) for a,b in [(0,-th),(0,-lip),(lip*.29,-lip*.29),(lip,0),(lip+.03,0)]]
   strip(S,ring[:2],edge or 'blueblk',False);strip(S,ring[1:],mat)
   tops.append(p+d*(lip+.03))
  self.face=Poly(tops[0],tops[1:])
  if not self.face.is_valid:self.face=self.face.buffer(0)
  if self.face.geom_type!='Polygon':self.face=max(polys(self.face) or [Poly()],key=lambda a:a.area)
  fill(S,tops,h,mat)
 def paint(self,shape,mat,up=.004):
  for p in polys(self.face.intersection(shape)):film(self.S,p,self.h+up,mat)
def film(S,p,h,mat):
 p=sh.orient_polygons(p.simplify(1e-5))
 rings=[dense(S,loop(r)) for r in [p.exterior,*p.interiors]]
 if len(rings[0])>2:fill(S,rings,h,mat)
def backing(S,u0,v0,u1,v1,h,mat='black',holes=()):
 p=Poly([(u0,v0),(u1,v0),(u1,v1),(u0,v1)],[loop(h0.exterior) for h0 in holes])
 film(S,p,h,mat)
def cut(S,region,seams,least=.004):
 """Divide a region with polylines in (u, station). Returns plates ordered fore to aft."""
 if not hasattr(region,'geom_type'):region=Poly(region)
 net=unary_union([region.boundary]+[sh.LineString(s) for s in seams])
 out=[p for p in polygonize(net) if region.contains(p.representative_point()) and p.area>least]
 return sorted(out,key=lambda p:(round(p.centroid.y,2),p.centroid.x))
def text(S,u,v,string,size,mat,h,side=1,reading='out',bold=1,tracking=.13,squeeze=1.):
 """Stencil mapped to the loft. 'out' reads from outboard with the baseline running aft;
 'aft' reads from ahead with letters across the hull. side undoes the mirrored frame."""
 gs=[glyph(int(bold),ch) for ch in string];cap=fonts[int(bold)]['OS/2'].sCapHeight;s=size/cap
 w=sum(a+tracking*cap for a,_ in gs)-tracking*cap;x=-w*.5;pts=[];fs=[]
 for adv,tris in gs:
  for t in tris:
   n=len(pts);pts+=[((a+x)*s*squeeze,(b-cap*.5)*s) for a,b in t];fs.append((n,n+1,n+2))
  x+=adv+tracking*cap
 if not pts:return
 pts=np.array(pts)
 # Local metres: a runs outboard, b runs aft.
 if reading=='foil':d=np.column_stack([-pts[:,0]*side,pts[:,1]])
 elif reading=='out':d=np.column_stack([-pts[:,1],-pts[:,0]*side])
 elif reading=='port':d=np.column_stack([pts[:,1],pts[:,0]])  # full-beam lofts read from the port side
 else:d=np.column_stack([pts[:,0]*side,-pts[:,1]])
 q=place(S,(u,v),d)
 fs=np.array(fs)
 for _ in range(5):
  # Halve long edges until each glyph lies against the plate within half a millimetre.
  t=q[fs];mid=(t+np.roll(t,-1,1))*.5;sag=np.linalg.norm(S.at(mid)-(S.at(t)+S.at(np.roll(t,-1,1).reshape(-1,2))).reshape(-1,3)*.5,axis=1).reshape(-1,3)
  j=sag.argmax(1);m=sag.max(1)>.0006
  if not m.any():break
  a,b,c=(fs[m,(j[m]+k)%3] for k in range(3));n=len(q)+np.arange(m.sum())
  q=np.r_[q,mid[m,j[m]]];fs=np.r_[fs[~m],np.column_stack([a,n,c]),np.column_stack([n,b,c])]
 emit(S,q,S.lift(q,h),fs,mat,False)
def close(S,v,mat='steel',face='black',depth=.14):
 """Bulkhead and recessed inner face for the exposed end of a rail."""
 s=1 if v>(S.v0+S.v1)/2 else -1;q=[(u,v) for u in np.linspace(0,S.n-1,(S.n-1)*6+1)]
 p=S.at(q);n=S.frame_at(q)[2]
 a=p-n*.03;b=p-n*depth;o=np.array([0,-s,0.])
 rows=[a+o*.004,b+o*.004,b+o*.16]
 geom([tuple(x) for r in rows for x in r],[(i+j*len(p),i+1+j*len(p),i+1+(j+1)*len(p),i+(j+1)*len(p)) for j in range(2) for i in range(len(p)-1)],mat)
 geom([tuple(x) for x in rows[2]],[tuple(range(len(p)))],face)
def returns(S,v,u0=0,u1=None,depth=.55,mat='steel'):
 """Fold the open end of a strip back to the pressure wall."""
 us=np.linspace(u0,S.n-1 if u1 is None else u1,17);q=[(u,v) for u in us];p=S.at(q);n=S.frame_at(q)[2]
 for a,b,na,nb in zip(p,p[1:],n,n[1:]):geom([tuple(a-na*.02),tuple(b-nb*.02),tuple(b-nb*depth),tuple(a-na*depth)],[(0,1,2,3)],mat)
def studs(S,line,step,h=0.,r=.021,mat='tungsten',phase=.5):
 """Flush quarter-turn fasteners on a line of parameters."""
 a=np.array(line,float);p=S.at(a);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
 k=max(1,int(l[-1]/step))
 for i in range(k):
  t=(i+phase)*l[-1]/k;u=np.interp(t,l,a[:,0]);v=np.interp(t,l,a[:,1])
  with S.pose(u,v,h):
   disc(r,.002,'void',8);disc(r*.76,.0045,mat,6)
def disc(r,z,mat,n):geom([(r*a,r*b,z) for a,b in polar(n)],[tuple(range(n))],mat)
def place(S,c,d):
 """Put flat drawing offsets (metres) onto the loft without shear where the profiles converge."""
 d=np.asarray(d,float).reshape(-1,2);c=np.array([c],float);n=len(d)
 o=S.at(c)[0];k_=np.array([1,float(stretch(c[0,1])),1]);at=lambda q:o+(S.at(q)-o)*k_
 su,sv,nn=S.built(c);e1=su[0]/np.linalg.norm(su[0]);e2=np.cross(nn[0],e1)*S.sign
 goal=o+d[:,:1]*e1+d[:,1:]*e2;q=np.repeat(c,n,0)+S.metric(c,d)
 for _ in range(6):
  su,sv,_n=S.frame_at(q);sv=sv*k_;e=goal-at(q)
  a=(su*su).sum(1);b=(su*sv).sum(1);g=(sv*sv).sum(1);x=(su*e).sum(1);y=(sv*e).sum(1);k=np.maximum(a*g-b*b,1e-9)
  q=q+np.clip(np.column_stack([(g*x-b*y)/k,(a*y-b*x)/k]),-.5,.5)
 return q
def window(S,u,v,w,l,c=.07,skew=0.):
 """A chamfered aperture in metres around a point on the loft."""
 a=w*.5;b=l*.5
 d=[(-a+c,-b-skew),(a-c,-b+skew),(a,-b+c+skew),(a,b-c+skew),(a-c,b+skew),(-a+c,b-skew),(-a,b-c-skew),(-a,-b+c-skew)]
 q=place(S,(u,v),d)
 p=Poly(q);return p if p.exterior.is_ccw else Poly(q[::-1])
def well(S,hole,h,depth,mat='carbon',wall='steel'):
 """Returns and floor of a recess behind an aperture."""
 p=dense(S,loop(sh.orient_polygons(hole).exterior));d=directions(S,p)
 rows=[S.lift(p-d*.03,h-.03),S.lift(p-d*.012,h-depth),S.lift(p+d*.01,h-depth)]
 n=len(p);v=[tuple(a) for r in rows for a in r]
 f=[tuple(a*n+i for i in q)[::-1 if S.sign>0 else 1] for a in range(2) for q in sides(n)]
 geom(v,f,wall);film(S,Poly(p-d*.02),h-depth,mat)
def louvres(S,u,v,w,l,h=0.,count=None,mat='iron',across=True,tilt=36,depth=.17):
 """Slats set below the mould line in a well, with a slim centre stay."""
 with S.pose(u,v,h):
  span,run=(w,l) if across else (l,w);n=count or max(3,int(run/.2))
  with frame(turn=0 if across else 90):
   p=run/n
   for i in range(n):
    with frame((0,(i-(n-1)*.5)*p,-.026-p*.3),pitch=-tilt):box((0,0,0),(span+.02,p*1.02,min(.04,p*.24)),mat,.007)
   if span>1.1:
    for x in ([0] if span<2.4 else [-span/6,span/6]):box((x,0,-.03),(.035,run-.05,.028),'tungsten',.005)
def scribe(S,line,w=.018,h=.003,mat='black',within=None):
 """Engraved service line: a narrow dark reveal following the plate."""
 p=np.array(line,float);out=[]
 for a,b in zip(p,p[1:]):
  d=dense(S,np.array([a,b]))
  k=int(np.argmin(np.linalg.norm(d-b,axis=1)));out+=list(d[:k])
 out.append(p[-1]);q=np.array(out)
 t=np.gradient(q,axis=0);f=S.flat(q,t);f/=np.maximum(np.linalg.norm(f,axis=1),1e-9)[:,None]
 o=S.metric(q,np.column_stack([-f[:,1],f[:,0]])*w*.5)
 poly=Poly(np.r_[q+o,(q-o)[::-1]])
 if not poly.is_valid:poly=poly.buffer(0)
 for g in polys(poly if within is None else poly.intersection(within)):film(S,g,h,mat)
PENDING=[]
def settle():
 """Run the queued shop detail once every marking is placed, so nothing crosses a legend."""
 import kit
 for name,skin,a in PENDING:part(name);skin.dress(*a)
 PENDING.clear()
class Skin:
 """An assembly of plates over a loft, with planned openings and conformal markings."""
 def __init__(self,S,region,seams,mats,features=(),lift=0.,th=.11,gap=.022,corner=.07,lip=.016,name='',seed=1):
  self.S=S;self.plates=[];self.name=name;self.legend=[];self.fitted=[];self.coats=[];rnd=random.Random(seed)
  cells=cut(S,region,seams);left=list(features)
  for i,cell in enumerate(cells):
   c=cell.centroid;m=mats(c.x,c.y,i) if callable(mats) else mats
   h=lift(c.x,c.y,i) if callable(lift) else lift
   if m is None:continue
   poly=cell;mine=[]
   for f in list(left):
    win=window(S,f[1],f[2],f[3],f[4],f[5].get('c',.07),f[5].get('skew',0)) if len(f)>5 else window(S,*f[1:5])
    if cell.buffer(-.004).contains(win):mine.append((f,win));left.remove(f)
   # Holes are given at their finished size; the gap offset is compensated.
   for f,win in mine:poly=poly.difference(inset(S,win,gap))
   p=Plate(S,poly,h,m,th,lip,gap,corner);self.plates.append(p)
   for f,win in mine:self.fit(f,win,h)
  if left:
   for f in left:
    win=window(S,*f[1:5]);print('Unplaced on',name,f[:5],np.round(win.bounds,2),[np.round(c.bounds,2).tolist() for c in cells if c.contains(sh.Point(f[1],f[2]))],flush=True)
 def fit(self,f,win,h):
  self.fitted.append(inset(self.S,win,-.12))
  S=self.S;kind,u,v,w,l=f[:5];o=f[5] if len(f)>5 else {}
  if kind=='vent':
   well(S,win,h,o.get('depth',.15),'black','steel')
   rim=inset(S,win,-.07).difference(inset(S,win,-.006))
   for g in polys(rim):film(S,g,h+.004,'steel')
   louvres(S,u,v,w,l,h,o.get('n'),o.get('mat','iron'),o.get('across',True))
  elif kind=='door':
   well(S,win,h,.07,'black','tungsten')
   Plate(S,win,h-.004,o.get('mat','tile'),.05,.01,.014,.05)
   for a in (-1,1):
    for b in (-1,1):
     with S.pose(u,v,h-.004):
      with frame((a*(w*.5-.075),b*(l*.5-.075),0)):disc(.02,.003,'void',8);disc(.014,.005,'tungsten',6)
   if min(w,l)>.42:
    with S.pose(u,v,h-.004):
     disc(.06,.002,'void',12)
     box((0,0,.001),(.075,.018,.012),'metal',.003)
  elif kind=='rcs':
   well(S,win,h,.19,'black','titanium');n=o.get('n',2)
   with S.pose(u,v,h-.19):
    for j in range(n):
     p=(j-(n-1)*.5)*l/n
     tube((0,p,.02),(0,p,.165),min(w,l/n)*.22,'patinated',20,min(w,l/n)*.4,0,False)
     cyl((0,p,.02),min(w,l/n)*.22,.02,'void',n=16)
  elif kind=='lines':
   well(S,win,h,.24,'black','steel')
   with S.pose(u,v,h-.13):
    n=o.get('n',3)
    for j in range(n):
     x=(j-(n-1)*.5)*w*.74/max(1,n-1)
     tube((x,-l*.5-.02,0),(x,l*.5+.02,0),min(.06,w*.1),['titanium','cu','tungsten'][j%3],10)
    for j in range(max(2,int(l/.9))):
     y=(j+.5)*l/max(2,int(l/.9))-l*.5
     box((0,y,.02),(w+.02,.07,.13),'metal',.012)
  elif kind=='array':
   well(S,win,h,.09,'carbon','tungsten')
   with S.pose(u,v,h-.075):
    a=max(2,round(w/.3));b=max(2,round(l/.3))
    for i in range(a):
     for j in range(b):box(((i-(a-1)*.5)*w*.94/a,(j-(b-1)*.5)*l*.94/b,.018),(w*.94/a-.022,l*.94/b-.022,.036),'radome',.006)
  elif kind=='lamp':
   well(S,win,h,.06,'black','metal')
   with S.pose(u,v,h-.05):box((0,0,.012),(w-.07,l-.07,.024),o.get('mat','softL'),.004)
  elif kind=='open':
   if o.get('depth'):well(S,win,h,o['depth'],'black','steel')
 def paint(self,shape,mat,up=.004):
  if hasattr(self.S,'vlines'):self.coats.append((shape,mat,up))
  for p in self.plates:
   if p.face.intersects(shape):p.paint(shape,mat,up)
 def scribe(self,line,w=.018):
  for p in self.plates:
   if p.face.intersects(sh.LineString(line)):scribe(self.S,line,w,p.h+.0025,'black',p.face)
 def tool(self,seed=7,density=.8,mark='stencil',side=1):
  import kit
  PENDING.append((kit.PART,self,(seed,density,mark,side)))
 def dress(self,seed,density,mark,side):
  """Shop detail at hand scale. Appliques, access fields and part lines are placed per plate and
  vary in type; legends, openings and a share of the large areas are left clear."""
  rnd=random.Random(seed);S=self.S
  busy=unary_union(self.legend+self.fitted) if self.legend or self.fitted else Poly()
  for i,p in enumerate(self.plates):
   if p.face.is_empty or rnd.random()>density:continue
   u0,v0,u1,v1=p.face.bounds;q=[((u0+u1)/2,(v0+v1)/2)];wu=np.linalg.norm(S.frame_at(q)[0][0]);w=(u1-u0)*wu;l=v1-v0
   if w<.42 or l<1.6:continue
   free=inset(S,Poly(p.face.exterior),.09).intersection(p.face).difference(busy);h=p.h+.0025
   f=lambda a,b:(lerp(u0,u1,a),lerp(v0,v1,b));used=[]
   bends=[(k-S.roll[k]-.02,k+S.roll[k]+.02) for k in range(1,S.n-1)]
   lanes=[]
   for k in range(S.n-1):
    a=max(u0,k+(S.roll[k]+.03 if k else 0));b=min(u1,k+1-(S.roll[k+1]+.03 if k+1<S.n-1 else 0))
    if b>a and (b-a)*np.linalg.norm(S.frame_at([((a+b)/2,(v0+v1)/2)])[0][0])>.34:lanes.append((a,b,(b-a)*np.linalg.norm(S.frame_at([((a+b)/2,(v0+v1)/2)])[0][0])))
   if not lanes:continue
   def clear(win):return not any(win.bounds[0]<b and win.bounds[2]>a for a,b in bends) and free.contains(win) and not any(win.intersects(o) for o in used)
   # Doubler plate: a thin bolted layer whose cut corner follows the direction of flight.
   if w>.75 and l>3 and rnd.random()<.72:
    for _ in range(14):
     a,b,w=rnd.choice(lanes);c=(lerp(a,b,rnd.uniform(.4,.6)),lerp(v0,v1,rnd.uniform(.2,.8)));ww=min(w*.74,rnd.uniform(.5,1.3));ll=min(l*.5,rnd.uniform(1.3,2.9))
     a,b=ww/2,ll/2;s=rnd.choice((-1,1));k=min(.45,ww*.4)
     d=np.array([(-a,-b+k*(s<0)),(-a+k*(s<0),-b),(a-k*(s>0),-b),(a,-b+k*(s>0)),(a,b-k*.4),(a-k*.4,b),(-a,b)],float)
     d=np.array([x for n,x in enumerate(d) if np.linalg.norm(x-d[n-1])>.01])
     win=Poly(place(S,c,d))
     if win.is_valid and clear(win):
      used.append(inset(S,win,-.08));P=Plate(S,win,p.h+.022,p.mat if rnd.random()<.7 else 'silt',.03,.009,0,.0);n=np.repeat([c],4,0)
      # Recognition bands continue over the replaceable doubler plates.
      for mask,coat,film_height in self.coats:
       if P.face.intersects(mask):P.paint(mask,coat,film_height)
      ring=inset(S,Poly(P.face.exterior),.05)
      if not ring.is_empty:studs(S,list(ring.exterior.coords),.42,P.h,.016)
      break
   for _ in range(2+int(min(5,(u1-u0)*wu*l/2.6))):
    kind=rnd.choice('field field catch catch line line tick'.split());a,b,w=rnd.choice(lanes)
    c=(lerp(a,b,rnd.uniform(.2,.8)),lerp(v0,v1,rnd.uniform(.08,.92)))
    if kind=='field':
     hw=min(.26,w*.17);hl=rnd.uniform(.28,.6);win=window(S,*c,hw*2,hl*2,.05)
     if clear(win):
      used.append(win)
      for g in polys(win.difference(inset(S,win,.015))):film(S,g,h,'black')
      for a in (-1,1):
       for b in (-1,1):
        r=np.array([c])+S.metric([c],[(a*(hw-.05),b*(hl-.05))])
        with S.pose(*r[0],h):disc(.018,.002,'void',8);disc(.0125,.004,'tungsten',6)
      rnd.choice('ABCF');rnd.randint(11,89)  # Codes are not lettered; draws kept so the layout is stable.
    elif kind=='catch':
     # Two flush quarter-turn catches replace the repeated rows of black slots.
     length=rnd.choice((.4,.6,.6,1.))
     win=window(S,*c,.16,length,.01)
     if clear(win):
      used.append(win)
      for s in (-1,1):
       r=np.array([c])+S.metric([c],[(0,s*(length*.5-.09))])
       with S.pose(*r[0],h):
        disc(.044,.001,'black',12);disc(.034,.003,'metal',12)
        box((0,0,.004),(.047,.009,.004),'tungsten')
    elif kind=='line':
     s=rnd.choice((-1,1));L=min(l*.45,rnd.uniform(1.2,3.6));k=min(.2,w*.14)
     d=[(0,-L/2),(0,0),(s*k,k),(s*k,L/2)]
     line=np.repeat([c],4,0)+S.metric([c],d)
     cover=free.difference(unary_union(used)) if used else free
     scribe(S,line,.016,h,'black',cover)
     if rnd.random()<.5:scribe(S,line+S.metric([c],[(.06,.03)]),.009,h,'black',cover)
    else:
     s=np.repeat([c],2,0)+S.metric([c],[(-w,0),(w,0)])
     scribe(S,s,.014,h,'black',free.difference(unary_union(used)) if used else free)
 def height(self,u,v):
  q=sh.Point(u,v)
  return next((p.h for p in self.plates if p.face.buffer(.02).contains(q)),0.)
 def text(self,u,v,*a,**k):
  string,size,mat=a[:3];self.legend.append(window(self.S,u,v,size*1.7,size*(len(string)*.8+1.2),.01));text(self.S,u,v,string,size,mat,self.height(u,v)+.0058,*a[3:],**k)
 def studs(self,every=.55,inset_by=.075,pick=lambda p,i:True,r=.02):
  for i,p in enumerate(self.plates):
   if p.face.is_empty or not pick(p,i):continue
   ring=inset(self.S,Poly(p.face.exterior),inset_by)
   if ring.is_empty:continue
   studs(self.S,list(ring.exterior.coords),every,p.h,r)
def sweep(S,k,a,b,u0,u1,n=28):
 """Region between two oblique planes, station = k*x + offset, carried over any loft."""
 us=np.linspace(u0,u1,n);side=[]
 for c in (a,b):
  v=np.full(n,(S.v0+S.v1)*.5)
  for _ in range(40):v=.5*v+.5*(c+k*S.at(np.column_stack([us,v]))[:,0])
  side.append(np.column_stack([us,np.clip(v,S.v0-3,S.v1+3)]))
 p=Poly(np.r_[side[0],side[1][::-1]]);return p if p.is_valid else p.buffer(0)
def step(u0,u1,v,dv=0.,at=.5,run=.16):
 """Transverse shut line with one raked dog-leg."""
 a=lerp(u0,u1,at)
 return [(u0-.05,v),(a-run/2,v),(a+run/2,v+dv),(u1+.05,v+dv)]
def under(names,keep,top,bounds):
 """Retire superseded surface hardware beneath a new mould line. Islands are removed whole."""
 from scipy.sparse import coo_matrix
 from scipy.sparse.csgraph import connected_components
 removed=0
 for key in list(data):
  if key[0] not in names:continue
  vs,fs,uvs=data[key]
  if uvs or not vs:continue
  p=np.array(vs)*[1,-1,1];n=len(p)
  a=np.array([f[0] for f in fs for _ in f]);b=np.array([i for f in fs for i in f])
  k,lab=connected_components(coo_matrix((np.ones(len(a)),(a,b)),(n,n)),False)
  cnt=np.bincount(lab,minlength=k);c=np.column_stack([np.bincount(lab,p[:,i],k)/cnt for i in range(3)])
  hi=np.full(k,-1e9);np.maximum.at(hi,lab,p[:,2])
  drop=np.array([bounds(*q) and not keep(key,q,h) for q,h in zip(c,hi)])
  if not drop.any():continue
  removed+=int(drop.sum());stay=~drop[lab];ids=np.cumsum(stay)-1
  nf=[tuple(int(ids[i]) for i in f) for f in fs if stay[f[0]]]
  data[key]=[[v for v,s in zip(vs,stay) if s],nf,uvs]
  if not nf:del data[key]
 return removed
