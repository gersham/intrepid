"""Build conservative potentially visible sets from the flight mesh and walkable floor.
Store one bit per named part group per half-metre square. Nearby squares are unioned
to cover the gaps between ray samples, in addition to a runtime near-field check.
 The sliding leaves never block a ray. They are targets, over the whole stroke.
"""
from occlusion import *
import shapely as sh
from collections import defaultdict

def strokes(manifest):
 """The box swept by every sliding leaf: its rest pose joined to the other end of the stroke."""
 for part in manifest['gates']:
  lo,hi=np.array(manifest['bounds'][part['name']])
  far=np.array(part['delta'])*(-1 if part['rest'] else 1)
  yield part['name'],np.minimum(lo,lo+far),np.maximum(hi,hi+far)

def targets(lo,hi):
 """Points just in front of both faces of a panel. The thinnest axis is the one it slides across."""
 span=hi-lo;axis=int(np.argmin(span));rows=[]
 for k in range(3):
  if k==axis:rows.append(np.array([lo[k]-.03,hi[k]+.03]))
  else:rows.append(lo[k]+span[k]*np.linspace(.04,.96,max(4,math.ceil(span[k]/.18)+1)))
 return np.stack(np.meshgrid(*rows,indexing='ij'),-1).reshape(-1,3)

def sightlines(scene,eyes,points,reach=70.):
 """Which eyes see at least one of the points past the fixed structure."""
 seen=np.zeros(len(eyes),bool)
 near=np.flatnonzero(np.abs(eyes-points.mean(0)).max(1)<reach)
 for chunk in np.array_split(near,max(1,math.ceil(len(near)*len(points)/4e6))):
  pos=np.repeat(eyes[chunk],len(points),axis=0).astype('f')
  ray=np.tile(points,(len(chunk),1)).astype('f')-pos
  blocked=scene.run(pos,ray,dists=np.full(len(ray),.999,'f'),query='OCCLUDED')
  seen[chunk]=(blocked.reshape(-1,len(points))<0).any(1)
 return seen

def trace():
 root,blob=read_glb(WORK/'Intrepid-raw.glb')
 nav=json.loads((HERE/'control'/'deck.json').read_text())
 manifest=json.loads((HERE/'payload'/'manifest.json').read_text())
 verts=[];faces=[];ids=[];off=0;names=[]
 def get(i):
  a=root['accessors'][i];b=root['bufferViews'][a['bufferView']]
  d={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
  return np.frombuffer(blob,d,3*a['count'] if a['type']=='VEC3' else a['count'],b['byteOffset']).reshape((-1,3))
 for k,node,mesh,spots in placements(root):
  if node['name'] not in names:
   assert k==len(names);names.append(node['name'])
  # Movable and swappable parts cannot occlude a static sightline. The
  # controller supplies the current payload and door visibility at runtime.
  extra=node['extras']
  if extra.get('mechanism') or extra.get('payload') or extra['section'].startswith(('Load / ','Roof lift / ')):continue
  if any(t in node['extras']['section'] for t in (' / Doors / ','Atmosphere processors / ','Foredeck turret')):continue
  for prim,(turn,shift) in ((p,s) for p in mesh['primitives'] for s in spots):
   m=root['materials'][prim['material']]
   if m.get('alphaMode')=='BLEND':continue
   v=get(prim['attributes']['POSITION'])
   if turn is not None:v=(v@turn.T).astype('f')
   v=v+shift
   idx=get(prim['indices']).astype('<i4')+off
   verts.append(v);off+=len(v);faces.append(idx)
   ids.extend([k]*len(idx))
 ids=np.asarray(ids,dtype='<i2')
 scene=rtcore_scene.EmbreeScene()
 meshes=TriangleMesh(scene,np.vstack(verts),np.vstack(faces))
 floor=sh.Polygon()
 for r in nav.get('layouts',{}).get('empty',nav['rings']):floor=floor.symmetric_difference(sh.Polygon(np.reshape(r,(-1,2))*.001).buffer(0))
 sh.prepare(floor)
 cells=defaultdict(list);grid=.5
 x,z=np.mgrid[-10.9375:11:.25,.0625:80.5:.25]
 mask=sh.contains_xy(floor,x,z)
 x=x[mask];z=z[mask]
 ns=nav['stairs']
 deck=-2.5
 stair=deck*np.clip((ns['top']-abs(x))/(ns['top']-ns['bottom']),0,1)
 y=np.where(z<ns['fore'],0.,np.where(z>=ns['aft'],deck,stair))
 wells=nav['wells']
 y-=np.where((abs(abs(x)-wells['offset'])<wells['halfWidth']) & (abs(z-wells['station'])<wells['halfLength']),wells['depth'],0)
 dais=nav['dais']
 lift=nav.get('lift') or {'station':2,'radius':1.31,'height':.083}
 y+=np.where((np.abs(x)<dais['halfWidth'])&(np.abs(z-dais['station'])<dais['halfLength']),dais['height'],0)
 y+=np.where(np.hypot(x,z-lift['station'])<lift['radius'],lift['height'],0)
 for i in range(len(x)):
  cells[math.floor(x[i]/grid),math.floor(z[i]/grid)].append((x[i],y[i]+1.51+.12*np.sin(i*1.63),z[i]))
 print('Floor grid',len(x),'probe locations in',len(cells),'bins',flush=True)
 # Include low-angle rays along both long axes in addition to a uniform sphere.
 N=4200
 j=np.arange(N)+.5;t=j*2.3999632297
 q=1-2*j/N;r=np.sqrt(1-q*q)
 normals=[np.column_stack([np.cos(t)*r,q,np.sin(t)*r])]
 a,b=np.mgrid[-.084:.085:.006,-.045:.045:.006]
 for side in [-1,1]:
  forward=np.full_like(a,side)
  normals.extend([np.column_stack([a.ravel(),b.ravel(),forward.ravel()]),np.column_stack([forward.ravel(),b.ravel(),a.ravel()])])
 directions=np.concatenate(normals).astype('f')
 directions/=np.linalg.norm(directions,axis=1)[:,None]
 hits={}
 n=len(directions)
 for key,lst in cells.items():
  pos=np.repeat(np.asarray(lst,dtype='f'),n,axis=0)
  face=scene.run(pos,np.tile(directions,(len(lst),1)))
  seen=np.unique(ids[face[face>=0]])
  hits[key]=sum(1<<int(a) for a in seen)
 # A closed leaf is thin and far away. Aim at it, rather than hope that a
 # uniform ray finds the slit it shows between two frames.
 eyes=np.concatenate([np.asarray(lst) for lst in cells.values()])
 owner=[key for key,lst in cells.items() for _ in lst]
 for name,lo,hi in strokes(manifest):
  bit=1<<names.index(name)
  for i in np.flatnonzero(sightlines(scene,eyes,targets(lo,hi))):hits[owner[i]]|=bit
 # Keep the immediate neighbours of the sight lines through the long, open
 # passages. A threshold can occupy less than one ray at the opposite end.
 bits={manifest['groups'][name]:1<<i for i,name in enumerate(names)}
 adjacency={
  'Command':['Transit / Command threshold'],
  'Transit / Spine':['Accommodation / Quarters','Transit / Command threshold'],
  'Transit / Lock junction':['Accommodation / Quarters','Transit / Command threshold'],
  'Transit / Starboard':['Starboard stores','Transit / Lock junction'],
  'Transit / Port':['Port stores','Transit / Lock junction'],
 }
 portal=[(bits['Crew deck / '+a],sum(bits['Crew deck / '+b] for b in neighbors))
         for a,neighbors in adjacency.items()]
 # The two stairheads face one another across the open hold. Keep both
 # approaches visible even through the very narrow slit above a cargo case.
 portal.insert(0,(bits['Vehicle deck / Hold'],
                  bits['Crew deck / Transit / Port']|bits['Crew deck / Transit / Starboard']))
 # One-metre guard band. Unknown/edited locations always fall back to normal visibility.
 field={}
 counts=[];doors=[]
 leaves=[part['name'] for part in manifest['gates']]
 for k in cells:
  mask=0
  for dx in range(-2,3):
   for dz in range(-2,3):mask|=hits.get((k[0]+dx,k[1]+dz),0)
  for trigger,additional in portal:
   if mask&trigger:mask|=additional
  field[str(k[0]+32+k[1]*64)]=[(mask>>i)&0xffffffff for i in range(0,len(names),32)]
  counts.append(sum(manifest['meshStats'][key]['triangles'] for i,key in enumerate(names) if mask & (1<<i)))
  doors.append(sum(1 for name in leaves if mask & bits[manifest['groups'][name]]))
 (HERE/'payload'/'visibility.json').write_text(json.dumps(dict(names=names,leaves=True,cells=field),separators=(',',':')))
 print('Median geometry budget',np.median(counts),'triangles, 95th percentile',np.percentile(counts,95))
 print('Leaves in sight: median',np.median(doors),'of',len(leaves),'95th percentile',np.percentile(doors,95))
if __name__=='__main__':trace()

