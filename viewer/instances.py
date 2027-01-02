"""Turn the shared fittings of a packed ship into standard GPU instances.

gltfpack moves EXT_mesh_gpu_instancing nodes out of the sections that own them, and
section visibility depends on that ownership. model/realtime.py therefore exports each
shared mesh once per section with its copies in extras.placements. This step runs after
gltfpack: it folds the quantization transform into every copy and writes the extension.
"""
import argparse, json, struct
from pathlib import Path
import numpy as np
EXT='EXT_mesh_gpu_instancing'

def rotate(q,v):
 x,w=q[:,:3],q[:,3:]
 t=2*np.cross(x,v)
 return v+w*t+np.cross(x,t)

def expand(path):
 data=path.read_bytes()
 size=struct.unpack_from('<I',data,12)[0]
 doc=json.loads(data[20:20+size]);blob=bytearray(data[28+size:])
 nodes=doc['nodes']
 def accessor(array):
  blob.extend(b'\0'*(-len(blob)%4))
  doc['bufferViews'].append(dict(buffer=0,byteOffset=len(blob),byteLength=array.nbytes))
  blob.extend(array.tobytes())
  doc['accessors'].append(dict(bufferView=len(doc['bufferViews'])-1,componentType=5126,
                               count=len(array),type='VEC%d'%array.shape[1]))
  return len(doc['accessors'])-1
 total=0
 for owner in list(nodes):
  spots=owner.get('extras',{}).pop('placements',None)
  if spots is None:continue
  if not owner['extras']:del owner['extras']
  assert not {'translation','rotation','scale','matrix'} & owner.keys(), owner['name']
  meshes=[owner] if 'mesh' in owner else [nodes[i] for i in owner.get('children',())]
  assert meshes and all('mesh' in n and 'children' not in n for n in meshes if n is not owner),owner['name']
  spots=np.array(spots,dtype='f8')
  for node in meshes:
   assert 'rotation' not in node and 'matrix' not in node
   move=np.array(node.pop('translation',[0,0,0]),dtype='f8');scale=np.array(node.pop('scale',[1,1,1]),dtype='f8')
   assert np.ptp(scale)<1e-9
   n=len(spots)
   attributes=dict(TRANSLATION=accessor((spots[:,:3]+rotate(spots[:,3:],np.tile(move,(n,1)))).astype('<f4')),
                   ROTATION=accessor(spots[:,3:].astype('<f4')),
                   SCALE=accessor(np.tile(scale,(n,1)).astype('<f4')))
   node.setdefault('extensions',{})[EXT]=dict(attributes=attributes)
   total+=n
 # The main scene carries the default pack in every bay. The exchange packs
 # go in a second scene, so the main scene imports cleanly by itself.
 main=doc['scenes'][doc.get('scene',0)]
 alternatives=[i for i in main['nodes'] if nodes[i].get('extras',{}).get('fitted') is False]
 if alternatives:
  bays={nodes[i]['extras']['missionBay'] for i in alternatives}
  fitted={nodes[i]['extras']['missionBay'] for i in main['nodes'] if nodes[i].get('extras',{}).get('fitted')}
  assert bays==fitted,(bays,fitted)
  main['nodes']=[i for i in main['nodes'] if i not in alternatives]
  doc['scenes'].append(dict(name='Exchange packs',nodes=alternatives))
 cargo=[i for i in main['nodes'] if nodes[i].get('extras',{}).get('payload')=='freight']
 if cargo:
  # The default scene shows the two vehicle saddles and the P2/S2 stacks.
  aboard=[i for i in cargo if nodes[i]['extras'].get('aboard')]
  assert len(cargo)>=24 and len(aboard)==4,(cargo,aboard)
  cargo=[i for i in cargo if i not in aboard]
  main['nodes']=[i for i in main['nodes'] if i not in cargo]
  doc['scenes'].append(dict(name='ISO freight',nodes=cargo))
 # Keep the unoccupied showroom pose in ordinary glTF readers. The viewer
 # restores the riders and shows only the one who is actually at the controls.
 operators=[i for i in main['nodes'] if nodes[i].get('extras',{}).get('payload')=='operator']
 if operators:
  assert len(operators)==3
  main['nodes']=[i for i in main['nodes'] if i not in operators]
  doc['scenes'].append(dict(name='Field operators',nodes=operators))
 if total:
  for key in ('extensionsUsed','extensionsRequired'):
   if EXT not in doc.setdefault(key,[]):doc[key].append(EXT)
 blob.extend(b'\0'*(-len(blob)%4))
 doc['buffers'][0]['byteLength']=len(blob)
 text=json.dumps(doc,ensure_ascii=False,separators=(',',':')).encode()
 text+=b' '*(-len(text)%4)
 path.write_bytes(struct.pack('<4s4I',b'glTF',2,28+len(text)+len(blob),len(text),0x4e4f534a)+text+
                  struct.pack('<II',len(blob),0x004e4942)+blob)
 print('Placed',total,'instances in',path.name)

if __name__=='__main__':
 parser=argparse.ArgumentParser(description=__doc__)
 parser.add_argument('glb',type=Path)
 expand(parser.parse_args().glb)
