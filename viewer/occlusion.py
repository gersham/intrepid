"""Assign metre-scale contact occlusion to vertices. No UV seams or baked-in sun.
Input is the uncompressed output of model/realtime.py. Never darken emitters or glazing.
"""
import json, math, struct, time, argparse
from pathlib import Path
import numpy as np
from embreex import rtcore_scene
from embreex.mesh_construction import TriangleMesh
from concurrent.futures import ThreadPoolExecutor
HERE=Path(__file__).resolve().parent
WORK=HERE.parent/'renders'/'work'
def read_glb(fn):
 data=Path(fn).read_bytes()
 length=struct.unpack_from('<I',data,12)[0]
 return json.loads(data[20:20+length]),data[28+length:]
def write_glb(fn,doc,buf):
 buf+=bytes(-len(buf)%4)
 doc['buffers']=[dict(byteLength=len(buf))]
 text=json.dumps(doc,separators=(',',':')).encode()
 text+=b' '*(-len(text)%4)
 with fn.open('wb') as f:
  f.write(struct.pack('<4sIII4s',b'glTF',2,28+len(buf)+len(text),len(text),b'JSON'))
  f.write(text);f.write(struct.pack('<I4s',len(buf),b'BIN\0'));f.write(buf)
def placements(root):
 """Yield (section index, section node, mesh, [(rotation, translation)]) for every mesh in the raw export.
 A section can own shared fittings as child nodes that list their copies in extras.placements."""
 for k in root['scenes'][0]['nodes']:
  node=root['nodes'][k]
  shift=np.asarray(node.get('translation',[0.,0.,0.]),dtype='f')
  yield k,node,root['meshes'][node['mesh']],[(None,shift)]
  for c in node.get('children',()):
   child=root['nodes'][c];spots=[]
   for a,b,h,x,y,z,w in child['extras']['placements']:
    spots.append((np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],
                            [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]],dtype='f'),np.array([a,b,h],dtype='f')+shift))
   yield k,node,root['meshes'][child['mesh']],spots
def bake(rays,threads,model='Intrepid'):
 start=time.monotonic()
 root,blob=read_glb(WORK/f'{model}-raw.glb')
 output=bytearray(blob)
 def accessor(i):
  a=root['accessors'][i];b=root['bufferViews'][a['bufferView']]
  n={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']]
  d={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
  return np.frombuffer(blob,d,n*a['count'],b.get('byteOffset',0)+a.get('byteOffset',0)).reshape((-1,n))
 def colors(attr,x):
  rgba=np.full((len(x),4),255,dtype=np.uint8)
  rgba[:,:3]=x[:,None]
  i=len(root['bufferViews']);a=len(root['accessors'])
  root['bufferViews'].append(dict(buffer=0,byteOffset=len(output),byteLength=rgba.nbytes,target=34962))
  output.extend(rgba.tobytes())
  root['accessors'].append(dict(bufferView=i,componentType=5121,normalized=True,count=len(x),type='VEC4'))
  attr['COLOR_0']=a
 scene=rtcore_scene.EmbreeScene()
 jobs=[];triangles=[];nr=0
 shared={}
 for _,node,mesh,spots in placements(root):
  area=node['extras']['section']
  # A stowed slider would bake its surrounding wall into the extended leaf.
  if ' / Doors / ' in area or 'Atmosphere processors / ' in area:continue
  # An exchange pack would cast into the default loadout.
  if node['extras'].get('fitted') is False or area.startswith('Roof lift / '):continue
  if area.startswith('Load / ') and not area.endswith(' / vehicles'):continue
  for p,(turn,shift) in ((p,s) for p in mesh['primitives'] for s in spots):
   m=root['materials'][p['material']];key=m['name']
   if 'emissiveFactor' in m or m.get('alphaMode')=='BLEND':continue
   attrs=p['attributes']
   v=accessor(attrs['POSITION']);norm=accessor(attrs['NORMAL'])
   if turn is not None:v=(v@turn.T).astype('f');norm=np.ascontiguousarray(norm@turn.T,dtype='f')
   v=v+shift
   if node['extras'].get('payload')!='apc' and key not in ('ink','paint','hull.stencil','hull.mustard') and '/ Lid' not in area and area!='Airframe / Foredeck turret':
    idx=accessor(p['indices']).reshape((-1,3)).astype('<i4')
    triangles.append(TriangleMesh(scene,v,idx))
   if key in ('ink','paint','hull.stencil','hull.mustard','hull.ochre','hull.flake'):continue
   hull=area.startswith('Airframe')
   # Directional cavities at the bases of panels and the joins in the upholstery.
   if turn is not None:shared.setdefault(id(attrs),[attrs,[]])[1].append(len(jobs))
   jobs.append((v,norm,attrs,.424 if hull else .179,.48 if hull else .37))
   nr+=len(v)
 v0=jobs[0][0][:1];scene.run(v0,jobs[0][1][:1])
 print('Casting',rays,'rays at',nr,'vertices',round(time.monotonic()-start,2),flush=True)
 def block(args):
  p,n,span,depth=args
  # Rotate a cosine-weighted Fibonacci disk onto the hemisphere centred on the normal.
  v=np.empty_like(n);v[:,0]=-n[:,1];v[:,1]=n[:,0];v[:,2]=0
  mask=np.abs(n[:,2])>.997
  v[mask]=(0,1,0)
  v/=np.maximum(np.linalg.norm(v,axis=1),1e-8)[:,None]
  u=np.cross(n,v)
  pos=p+n*.00265
  acc=np.zeros(len(n),'f')
  tmax=np.empty(len(n),'f')
  for k in range(rays):
   a=k*2.3999632297;r=math.sqrt((k+.5)/rays)
   d=u*(math.cos(a)*r)+v*(math.sin(a)*r)+n*math.sqrt(1-r*r)
   tmax.fill(span)
   hits=scene.run(pos,d,tmax,query='DISTANCE')
   acc+=np.clip(1.-hits/span,0.,1.)**1.49
  return np.round(np.clip(1.-acc*(depth/rays),0.,1.)*255).astype('u1')
 with ThreadPoolExecutor(threads) as pool:
  for k,(v,n,attr,span,depth) in enumerate(jobs):
   pieces=[(v[a:a+65536],n[a:a+65536],span,depth) for a in range(0,len(v),65536)]
   shade=np.concatenate(list(pool.map(block,pieces)))
   if id(attr) in shared:
    # One set of colours serves every copy: average the contact shade over all of them.
    entry=shared[id(attr)];spot=next(i for i,s in enumerate(entry[1]) if isinstance(s,int) and s==k);entry[1][spot]=shade.astype('f')
    if any(isinstance(s,int) for s in entry[1]):continue
    stack=np.stack(entry[1]);shade=np.round(stack.mean(0)).astype('u1');spread=np.abs(stack-stack.mean(0))
    print('Shared colours',len(stack),'copies, mean deviation',round(float(spread.mean()),2),'99th percentile',round(float(np.percentile(spread,99)),1),'of 255',flush=True)
   colors(attr,shade)
   if k%100==0:print('Batch',k,len(jobs),float(np.mean(shade)).__round__(2),round(time.monotonic()-start,1),flush=True)
 write_glb(WORK/f'{model}-ao.glb',root,output)
 print('Completed in',round(time.monotonic()-start,2),'s',flush=True)
if __name__=='__main__':
 p=argparse.ArgumentParser()
 p.add_argument('--samples',type=int,default=24);p.add_argument('--threads',type=int,default=5)
 p.add_argument('--model',default='Intrepid',choices=('Berth','Intrepid'))
 args=p.parse_args()
 bake(args.samples,args.threads,args.model)

