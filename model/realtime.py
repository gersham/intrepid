"""Export the scout to glTF. Run under the same bpy distribution as render.py.
Model-space is metres. Only bevel tessellation, materials and the grouping differ from Cycles.
"""
from kit import *
import render, mechanisms, outfitting, finish, alloys, drop, ramp_motion, atelier_suit, share
import freight as loading,rooflift,fieldrig
import cargo_hatches,folding,gates,scoops,foredeck,fuel_hatches
import numpy as np
import atelier_desk
from collections import OrderedDict
import argparse, struct

WORK=ROOT/'renders'/'work'
DIR=ROOT/'viewer'/'payload'
def xyz(p):
 return [round(float(v),6) for v in (p[0],p[2],-p[1])]
# The model is published stowed, with the same hinges as the two native configurations.
def deployment():
 arms=ramp_motion.rig()
 for i,(x,y) in enumerate(SHIP['landingGear']):
  nose=i==0
  key='Airframe / Landing gear / '+('Nose','Port','Starboard')[i]
  d=SPEC['noseGear' if nose else 'mainGear']
  arms[key+' strut']=dict(pivot=[x,-d['depth'],y],axis='x' if nose else 'z',angle=-pi/2 if nose or x<0 else pi/2)
  if not nose:
   # The wing pans counter-rotate at the saddle and remain level. Use
   # the actual stowed hinge and its displacement to the loaded stop.
   side=-1 if x<0 else 1
   drop=-SPEC['groundElevation']-d['depth']-d['hingeHeight']
   for sign,label in [(-1,' inboard'),(1,' outboard')]:
    offset=sign*d['hingeOffset']
    arms[key+label]=dict(pivot=[x-side*drop,-d['depth']-offset,y],
                         delta=[side*(drop+offset),offset-drop,0])
 length=-SPEC['groundElevation']-SPEC['noseGear']['depth']-SPEC['noseGear']['padDrop']
 arms['Airframe / Landing gear / Nose shoe']=dict(pivot=[0,0,0],delta=[0,-length,length])
 import landing_pads
 landing_pads.add_arms(arms,SHIP)
 return arms
ARMS=deployment()
def group(part):
 if share.MARK in part or part in mechanisms.MOTION or part.startswith('Airframe / Survey '):return part
 if part in loading.RIG or part in fieldrig.RIG or part in rooflift.RIG:return part
 if part.startswith(loading.APC):return loading.APC
 if part in atelier_desk.DESKS:return part
 if part in gates.MOTION or part in scoops.MOTION or part in fuel_hatches.MOTION:return part
 if part.startswith(foredeck.MOUNT):return foredeck.MOUNT
 if share.MARK in part or part in cargo_hatches.PIVOTS or part in folding.rig():return part
 if part in ARMS or part=='Airframe / Landing covers' or part in drop.MOTION:return part
 if part in outfitting.HINGES:return part
 if part.startswith('Airframe /'):
  if any(a in part for a in ('Upswept stern','torch','Coil pack','heat shield','Stern returns','Aft thermal','Cargo door','Ramp side')):return 'Airframe / Stern'
  if 'Landing gear' in part or 'Ventral' in part:return 'Airframe / Ventral'
  if 'Tip emitters' in part:return 'Airframe / Tip emitters'
  if 'Magazine' in part:return 'Airframe / Magazine / Coaming'
  return 'Airframe / Hull'
 if part.startswith('Machinery / Magazine'):
  last=part.split()[-1]
  if last.isdigit():
   span=36 if '/ Round ' in part else 4
   last=SHIP['missionBays'][(int(last)-1)//span]['id']
  assert last in [b['id'] for b in SHIP['missionBays']],part
  return 'Machinery / Magazine '+last
 if part.startswith('Machinery / Power plant'):return 'Machinery / Power plants'
 if part.startswith('Machinery / ') and ('reserves' in part or 'air separation' in part):return 'Machinery / Wing systems'
 if part.startswith('Crew deck / Command'):return 'Crew deck / Command'
 if part.startswith('Crew deck / Accommodation'):
  room=part.split(' / ')[-1]
  if room in ('Wardroom','Galley','Mess','Lounge'):return 'Crew deck / Accommodation / Lounge'
  if room in ('Captain','Crew','Crew 01','Crew 02','Guest','Office','Shower','Head','Linen','Wet room'):return 'Crew deck / Accommodation / Quarters'
  return 'Crew deck / Science'
 if 'EVA /' in part:return part.split(' / ')[0]+' / '+part.split(' / ')[1]
 if ' stores /' in part:return part.rsplit(' / ',1)[0]
 if part.startswith('Vehicle deck / '):return 'Vehicle deck / Hold'
 return part
def gather(style,berth=False):
 atelier_suit.WEB=True
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 if berth:
  import outpost
  outpost.apron();outpost.boarding();drop.apron_emitters()
  from flood import ramp_lamps
  with frame((0,SHIP['stations'][-1]-67,0)):ramp_lamps()
 else:
  # Repeated fittings are stored once (see share.py). Suits also use their lighter mesh.
  share.reset();share.WEB=True
  render.exterior(True,exchange=True);render.interiors()
 lamps=[dict(group=grp,name=name,position=xyz(p),target=xyz(t),color=list(c),power=w,size=size,sy=sy,kind=kind,spot=spot)
        for grp,name,p,t,w,c,size,sy,kind,spot in lights if kind in ('AREA','POINT','SPOT')]
 @functools.lru_cache(None)
 def dummy(m):return bpy.data.materials.new(m)
 bake(dummy)
 objects=defaultdict(list)
 for o in scene.objects:
  if o.type!='MESH':continue
  mat=o.data.materials[0].name
  if mat in ('plume','plume2'):continue  # Offline participating volumes are replaced in the viewer
  if berth and mat=='concrete':continue  # The WebGL apron has its own weathering and contact shader
  path=o.users_collection[0].name
  area=group(path)
  bv=o.modifiers.get('Edge break')
  if bv is not None:
   threshold=.006 if area.startswith('Airframe') else .009
   if style=='light':threshold*=2.2
   if bv.width<threshold:
    o.modifiers.clear()
    o.data.polygons.foreach_set('use_smooth',np.zeros(len(o.data.polygons),dtype=bool))
    o.data.update()
   else:bv.segments=2 if bv.width>=.028 else 1
  objects[(area,mat)].append(o)
 print('Prepared',len(objects),'material batches;',len(lamps),'lights.',flush=True)
 return objects,lamps
def attr(seq,key,dim,dtype):
 out=np.empty(len(seq)*dim,dtype=dtype)
 seq.foreach_get(key,out)
 return out if dim==1 else out.reshape((-1,dim))
def collect(objs,mat,origin,depsgraph,steering=False):
 # Per-corner data preserves face weighted edge breaks and UV boundaries.
 pieces=[];refs=[];count=0
 textured=mat.startswith('lcd.') or mat==atelier_suit.FABRIC
 for obj in objs:
  m=obj.evaluated_get(depsgraph).data if len(obj.modifiers) else obj.data
  m.calc_loop_triangles()
  if not len(m.loop_triangles):continue
  points=attr(m.vertices,'co',3,'<f4')
  inds=attr(m.loops,'vertex_index',1,'<i4')
  verts=points[inds]
  normals=attr(m.corner_normals,'vector',3,'<f4')
  tris=attr(m.loop_triangles,'loops',3,'<i4')
  verts=verts[:,(0,2,1)].copy();verts[:,2]*=-1
  verts-=origin
  normals=normals[:,(0,2,1)].copy();normals[:,2]*=-1
  # Incorrect zero normals on sliver faces are repaired before indexing.
  mag=np.linalg.norm(normals,axis=1)
  normals[mag<.01]=[0.,1.,0.]
  normals/=np.maximum(np.linalg.norm(normals,axis=1),1e-5)[:,None]
  channels=[verts,normals]
  if textured:
   uv=attr(m.uv_layers[0].data,'uv',2,'<f4');uv[:,1]=1.-uv[:,1]
   channels.append(uv)
   if mat==atelier_suit.FABRIC:
    # Preserve Blender's MikkTSpace at mirrored UV seams. The axis change
    # is a rotation, but flipping V reverses the bitangent in glTF.
    m.calc_tangents(uvmap=m.uv_layers[0].name)
    tangent=attr(m.loops,'tangent',3,'<f4')[:,(0,2,1)].copy()
    tangent[:,2]*=-1
    sign=attr(m.loops,'bitangent_sign',1,'<f4')
    m.free_tangents()
    # Degenerate UV triangles on a cuff or seam can return a zero vector
    # or borrow a neighbour's tangent. Orthogonalise against the final normal.
    tangent-=normals*np.sum(tangent*normals,axis=1,keepdims=True)
    bad=np.linalg.norm(tangent,axis=1)<1e-4
    if bad.any():
     n=normals[bad]
     axis=np.eye(3,dtype='<f4')[np.argmin(np.abs(n),axis=1)]
     tangent[bad]=np.cross(n,axis)
    tangent/=np.linalg.norm(tangent,axis=1,keepdims=True)
    channels.extend([tangent,-sign[:,None]])
    if steering:
     # Carry the poses through the same UV splits and vertex weld as the
     # neutral suit. Only the two animated riders need these attributes.
     offsets=atelier_suit.steering_offsets()
     assert len(points)==len(offsets)
     channels.append(offsets[inds])
  pieces.append(np.concatenate(channels,axis=1))
  refs.append(tris+count)
  count+=len(verts)
 vertices=np.concatenate(pieces).astype('<f4',copy=False)
 refs=np.concatenate(refs)
 # Merge only matching position and normal pairs, leaving hard seams intact.
 vertices[:,3:6]=np.round(vertices[:,3:6],decimals=5)
 vertices[vertices==0]=0.
 _,keep,inv=np.unique(vertices.view('V'+str(vertices.strides[0])).ravel(),return_index=True,return_inverse=True)
 vertices=vertices[keep]
 index=inv.reshape(-1)[refs]
 valid=np.logical_and.reduce([index[:,0]!=index[:,1],index[:,1]!=index[:,2],index[:,2]!=index[:,0]])
 index=index[valid]
 if not len(index):return None
 return vertices,index.astype('<u4' if len(vertices)>65534 else '<u2').reshape(-1)
def glb(destination,doc,buf):
 while len(buf)%4:buf.append(0)
 doc['buffers']=[{'byteLength':len(buf)}]
 header=json.dumps(doc,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()
 header+=b' '*(-len(header)%4)
 with destination.open('wb') as of:
  of.write(struct.pack('<4s4I',b'glTF',2,len(header)+len(buf)+28,len(header),0x4e4f534a))
  of.write(header)
  of.write(struct.pack('<II',len(buf),0x004e4942))
  of.write(buf)
def attributes(vertices,accessor):
 attrs=dict(POSITION=accessor(vertices[:,:3],True),NORMAL=accessor(vertices[:,3:6]))
 if vertices.shape[1]>=8:attrs['TEXCOORD_0']=accessor(vertices[:,6:8])
 if vertices.shape[1]==12:attrs['TANGENT']=accessor(vertices[:,8:12])
 return attrs
def instances(data,meta,protos,accessor,material,dg):
 """Add shared fittings as child nodes of the section that owns them. Each lists its copies in
 extras.placements (position, quaternion). viewer/instances.py makes them glTF instances after packing.
 Primitives that are identical in several paints become one batch, so paint costs few draws."""
 swap=np.array([[1.,0,0],[0,0,1.],[0,1.,0]])
 placed=defaultdict(lambda:defaultdict(list))
 for proto,area,m in share.INSTANCES:placed[proto][group(area)].append(m)
 shapes=OrderedDict()
 for proto,items in protos.items():
  for m,objs in items:
   result=collect(objs,m,np.zeros(3,dtype='<f4'),dg)
   if result is None:continue
   key=(m,result[0].tobytes(),result[1].tobytes())
   shapes.setdefault(key,[result,[]])[1].append(proto)
 batches=OrderedDict()
 for (m,_,_),(result,users) in shapes.items():batches.setdefault(tuple(users),[]).append((m,*result))
 names={area:slug for slug,area in meta['groups'].items()};count=0;unique=0
 for k,(users,prims) in enumerate(batches.items()):
  mesh=dict(name='Shared_%02d'%(k+1),primitives=[]);data['meshes'].append(mesh);tris=0
  for m,vertices,inds in prims:
   attrs=attributes(vertices,accessor)
   mesh['primitives'].append(dict(attributes=attrs,indices=accessor(inds,index=True),material=material(m)))
   tris+=len(inds)//3;unique+=len(vertices)
  points=np.concatenate([v[:,:3] for _,v,_ in prims]).astype(float)
  for area in OrderedDict.fromkeys(a for u in users for a in placed[u]):
   slug=names[area];parent=next(n for n in data['nodes'] if n['name']==slug)
   # Local positions must follow the mechanism pivot just like the
   # parent's own vertices. The visibility and bounds data stay in world space.
   assert not {'rotation','scale','matrix'} & parent.keys()
   origin=np.asarray(parent.get('translation',[0.,0.,0.]))
   shift=[];turn=[];lo,hi=(np.array(b) for b in meta['bounds'][slug])
   for u in users:
    for M in placed[u][area]:
     R=swap@np.array(M.to_3x3())@swap;t=swap@np.array(M.translation)
     q=Matrix(R).to_quaternion();shift.append(t-origin);turn.append((q.x,q.y,q.z,q.w))
     w=points@R.T+t;lo=np.minimum(lo,w.min(0));hi=np.maximum(hi,w.max(0))
   parent.setdefault('children',[]).append(len(data['nodes']))
   # gltfpack keeps only named nodes below their section, where visibility is switched.
   placements=np.round(np.hstack([shift,turn]),7).tolist()
   data['nodes'].append(dict(name=mesh['name']+'_'+slug,mesh=len(data['meshes'])-1,extras=dict(placements=placements,**({'twistHead':True} if any(u.split(share.MARK)[-1] in ('ISO turn','Tier turn','Hoist turn') for u in users) else {}))))
   meta['bounds'][slug]=[lo.tolist(),hi.tolist()]
   stats=meta['meshStats'][slug];stats['triangles']+=tris*len(shift);stats['draws']+=len(prims);count+=tris*len(shift)
   print('Shared',mesh['name'],area,len(shift),'x',tris,'triangles',len(prims),'draws',flush=True)
 return count,unique
def export(style,berth=False):
 t=time.monotonic()
 WORK.mkdir(parents=True,exist_ok=True);DIR.mkdir(exist_ok=True,parents=True)
 objects,lamps=gather(style,berth)
 data=dict(asset=dict(version='2.0',generator='Intrepid shipyard / SC-07'),scene=0,
           scenes=[dict(name='Intrepid',nodes=[])],nodes=[],meshes=[],materials=[],accessors=[],bufferViews=[],
           images=[],textures=[],extensionsUsed=['KHR_materials_emissive_strength'])
 bin=bytearray()
 def view(raw,target=None):
  bin.extend(b'\0'*(-len(bin)%4))
  i=len(data['bufferViews'])
  item=dict(buffer=0,byteOffset=len(bin),byteLength=len(raw))
  if target:item['target']=target
  data['bufferViews'].append(item);bin.extend(raw)
  return i
 def accessor(array,pos=False,index=False):
  d=array.shape[1] if array.ndim==2 else 1
  comp={np.dtype('<u4'):5125,np.dtype('<u2'):5123,np.dtype('<f4'):5126}[array.dtype]
  item=dict(bufferView=view(array.tobytes(),34963 if index else 34962),componentType=comp,
            count=len(array),type=['','SCALAR','VEC2','VEC3','VEC4'][d])
  if pos:item.update(min=array.min(0).tolist(),max=array.max(0).tolist())
  data['accessors'].append(item);return len(data['accessors'])-1
 @functools.lru_cache(None)
 def material(key):
  paint=dict(baseColorFactor=[1.,1.,1.,1.],metallicFactor=0.,roughnessFactor=.55)
  entry=dict(name=key,doubleSided=True,pbrMetallicRoughness=paint)
  if key==atelier_suit.FABRIC:
   textures={}
   for name in atelier_suit.MAPS:
    raw=(atelier_suit.ASSET/(name+'.jpg')).read_bytes()
    idx=len(data['images'])
    data['images'].append(dict(name=key+'.'+name,mimeType='image/jpeg',bufferView=view(raw)))
    data['textures'].append(dict(source=idx))
    textures[name]=dict(index=len(data['textures'])-1)
   paint.update(baseColorTexture=textures['base'],metallicRoughnessTexture=textures['metalrough'],
                metallicFactor=1.,roughnessFactor=1.)
   entry['normalTexture']=dict(**textures['normal'],scale=.85)
  elif key in finish.EMIT or key=='arc' or key.startswith('lcd.'):
   if key.startswith('lcd.'):
    idx=len(data['images'])
    data['images'].append(dict(name=key,mimeType='image/png',bufferView=view((ASSETS/(key+'.png')).read_bytes())))
    data['textures'].append(dict(source=idx));entry['emissiveTexture']=dict(index=idx)
    c,p=[1.,1.,1.],1.15 if key=='lcd.track' else 1.54
   elif key=='arc':c,p=[.026,.292,1.],5.38
   else:c,p=finish.EMIT[key]
   entry['emissiveFactor']=list(c)
   if p!=1:entry['extensions']=dict(KHR_materials_emissive_strength=dict(emissiveStrength=p))
   paint['baseColorFactor']=[.001,.001,.001,1.]
  elif key in ('glass','canopy'):
   paint.update(baseColorFactor=[.115,.268,.36,.127],metallicFactor=.3,roughnessFactor=.115)
   entry['alphaMode']='BLEND'
  else:
   c,metal,r=alloys.COATS[key[5:]] if key.startswith('hull.') else finish.PAINT[finish.plain(key)][:3]
   paint.update(baseColorFactor=list(finish.color(c)),metallicFactor=metal,roughnessFactor=r)
  data['materials'].append(entry)
  return len(data['materials'])-1
 groups=OrderedDict()
 for (kind,m),items in objects.items():groups.setdefault(kind,[]).append((m,items))
 fittings=folding.rig()
 freight=cargo_hatches.rig()
 meta=dict(loadRig=[],fieldRig=[],roof=[],apc=None,mechanisms=[],modules={},deployment=dict(cargo=[],cabin=[]),groups={},lights=lamps,gates=[],consoles=[],scoops=[],fuel=[],doors=[],bounds={},meshStats={},landing=[],lock=[],tracks=drop.TRACKS)
 if not berth:
  import rockbed,landing_pads
  meta['terrain']=dict(**rockbed.terrain(),centres=SHIP['landingGear'],travel=landing_pads.BEAM-landing_pads.JOINT)
 count=0;vertcount=0;dg=bpy.context.evaluated_depsgraph_get()
 protos={area:groups.pop(area) for area in list(groups) if share.MARK in area}
 assert set(protos)=={i[0] for i in share.INSTANCES}
 for idx,(area,items) in enumerate(groups.items()):
  slug='SC07_'+str(idx+1).zfill(2)+'_'+area.rsplit(' / ',1)[-1].replace(' ','_')
  origin=np.zeros(3,dtype='<f4');node=dict(name=slug,mesh=idx,extras=dict(section=area))
  if area==loading.APC:
   meta['apc']=slug
   node['extras']['payload']='apc'
  steering=False
  if area in fieldrig.RIG:
   rule=fieldrig.RIG[area]
   steering=rule['joint']=='pilot' and rule['unit'].startswith('trail')
   if steering:
    rule=dict(**rule,steering=atelier_suit.STEERING)
   origin[:]=rule['pivot']
   node['translation']=origin.tolist()
   meta['fieldRig'].append(dict(name=slug,**rule))
   node['extras'].update(payload='operator' if rule['joint']=='pilot' else 'apc',
                         vehicleBay=rule['slot'],fieldUnit=rule['unit'],joint=rule['joint'])
  if area in loading.RIG:
   rule=loading.RIG[area]
   origin[:]=rule['pivot']
   node['translation']=origin.tolist()
   meta['loadRig'].append(dict(name=slug,**rule))
   if rule['role']=='vehicles':
    node['extras']['payload']='apc'
    node['extras']['vehicleBay']=rule['slot']
   if rule['role'] in ('lower','upper'):
    node['extras']['payload']='freight'
    if rule.get('locked'):node['extras']['aboard']=True
  if area in rooflift.RIG:
   rule=rooflift.RIG[area]
   if rule['role']=='columns':
    origin[:]=[0,-.12,SHIP['crossroads']['rescue']]
    node['translation']=origin.tolist()
   meta['roof'].append(dict(name=slug,pivot=origin.tolist(),**rule))
  if area in mechanisms.MOTION:
   rule=mechanisms.MOTION[area]
   origin[:]=rule['pivot']
   if np.any(origin):node.update(translation=origin.tolist())
   meta['mechanisms'].append(dict(name=slug,**rule))
   node['extras']['mechanism']=rule['gate']
  if area.startswith(('Airframe / Survey ','Machinery / Magazine ')) or area in outfitting.HINGES:
   slot=SHIP['missionBays'][(int(area[-2:])-1)//SHIP['magazine']['doors']]['id'] if area in outfitting.HINGES else area[-1]
   pack='survey' if area.startswith('Airframe / Survey ') else 'missiles'
   meta['modules'][slug]=dict(bay=slot,pack=pack)
   node['extras']['missionBay']=slot
   node['extras']['payload']=pack
   # viewer/instances.py leaves the default fit in the main scene.
   node['extras']['fitted']=pack==next(b['default'] for b in SHIP['missionBays'] if b['id']==slot)
  if area in atelier_desk.DESKS:meta['consoles'].append(dict(name=slug,**atelier_desk.DESKS[area]))
  if area in fuel_hatches.MOTION:meta['fuel'].append(dict(name=slug,release=fuel_hatches.CONFIG['release'],**fuel_hatches.MOTION[area]))
  if area in scoops.MOTION:meta['scoops'].append(dict(name=slug,**scoops.MOTION[area]))
  if area==foredeck.MOUNT:meta['turret']=slug
  if area in gates.MOTION:meta['gates'].append(dict(name=slug,**gates.MOTION[area]))
  if area in outfitting.HINGES:
   side,pivot=outfitting.HINGES[area];origin[:]=[pivot[0],pivot[2],aft_station(pivot[1])]
   node.update(translation=origin.tolist())
   meta['doors'].append(dict(name=slug,gate='lid'+str(int(area[-2:])),angle=-side*radians(102.),pivot=origin.tolist()))
   node['extras']['openRadians']=-side*radians(102)
  if area in freight or area in fittings:
   kind,motion=('cargo',freight[area]) if area in freight else ('cabin',fittings[area])
   origin[:]=motion['pivot'];node['translation']=origin.tolist()
   meta['deployment'][kind].append(dict(name=slug,**motion))
  if area in ARMS:
   arm=ARMS[area];origin[:]=arm['pivot'];node['translation']=origin.tolist()
   if 'contact' in arm:arm=dict(**arm,bed=rockbed.settle()[area][3])
   meta['landing'].append(dict(name=slug,**arm))
  if area in drop.MOTION:
   motion=drop.MOTION[area].copy()
   if 'pivot' in motion:
    x,y,z=motion['pivot'];motion['pivot']=[x,z,y];origin[:]=motion['pivot'];node['translation']=origin.tolist()
   if 'axis' in motion:motion['axis']='y'
   meta['lock'].append(dict(name=slug,**motion))
  data['nodes'].append(node);data['scenes'][0]['nodes'].append(idx);meta['groups'][slug]=area
  mesh=dict(name=slug+'_body',primitives=[]);data['meshes'].append(mesh)
  if steering:mesh['weights']=[0.]*len(atelier_suit.STEERING)
  mn=np.full(3,np.inf);mx=-mn
  tris=0
  for m,objs in items:
   result=collect(objs,m,origin,dg,steering)
   if result is None:continue
   vertices,inds=result
   vertcount+=len(vertices)
   mn=np.minimum(mn,vertices[:,:3].min(0)+origin);mx=np.maximum(mx,vertices[:,:3].max(0)+origin)
   attrs=attributes(vertices[:,:12],accessor)
   primitive=dict(attributes=attrs,indices=accessor(inds,index=True),material=material(m))
   if steering:
    # glTF requires equal target counts on the rider and fixed suit patches.
    zero=accessor(np.zeros_like(vertices[:,:3]),True) if m!=atelier_suit.FABRIC else None
    primitive['targets']=[dict(POSITION=zero if zero is not None else accessor(vertices[:,i:i+3],True))
                          for i in range(12,12+3*len(atelier_suit.STEERING),3)]
   mesh['primitives'].append(primitive)
   tris+=len(inds)//3
  meta['bounds'][slug]=[mn.tolist(),mx.tolist()]
  meta['meshStats'][slug]=dict(triangles=tris,draws=len(mesh['primitives']))
  count+=tris
  print('%4ds'%(time.monotonic()-t),area,len(items),tris,flush=True)
 if protos:
  extra,unique=instances(data,meta,protos,accessor,material,dg)
  count+=extra;vertcount+=unique
 if berth:
  data['scenes'][0]['name']='Caldera • Apron 09'
  if not data['images']:
   del data['images'],data['textures']
  assert any('Surface party' in area for area in groups) and not meta['landing']
  glb(WORK/'Berth-raw.glb',data,bin)
 else:
  assert len(meta['deployment']['cargo'])==2 and len(meta['deployment']['cabin'])==len(fittings)
  assert meta['apc'] and len(meta['loadRig'])==len(loading.RIG)>=52
  assert len(meta['roof'])==len(rooflift.RIG)==7
  assert len(meta['fuel'])==len(fuel_hatches.MOTION)==8
  assert len(meta['scoops'])==len(scoops.MOTION)==12 and meta['turret'] in meta['groups']
  assert len(meta['gates'])==len(gates.MOTION)
  for key in gates.GATES:
   leaves=5 if key.startswith(('shaft','storeP4','storeS4')) else 2
   assert sum(item['gate']==key for item in meta['gates'])==leaves,key
  # The web ship carries both cartridge options for every bay. Only eight
  # lids show in patrol trim, but fitting all three magazines needs twelve.
  per_bay=SHIP['magazine']['doors']
  bays=SHIP['missionBays']
  assert len(meta['mechanisms'])==len(mechanisms.MOTION)
  assert len(meta['modules'])==(per_bay+2)*len(bays)
  assert len(meta['doors'])==len(outfitting.HINGES)==per_bay*len(bays)
  for bay in bays:
   assert sum(meta['modules'][d['name']]['bay']==bay['id'] for d in meta['doors'])==per_bay
  assert len(meta['landing'])==len(ARMS) and len(meta['lock'])==len(drop.MOTION)
  glb(WORK/'Intrepid-raw.glb',data,bin)
  (DIR/'manifest.json').write_text(json.dumps(meta,separators=(',',':'),allow_nan=False))
 print('Exported',count,'triangles',vertcount,'vertices',len(data['nodes']),'nodes',len(data['materials']),'materials in',round(time.monotonic()-t,2),'s')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--style',default='desktop',choices=('desktop','light'))
 p.add_argument('--berth',action='store_true',help='Export the apron structures and ground crew separately')
 args=p.parse_args()
 export(args.style,args.berth)

