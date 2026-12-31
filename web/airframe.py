"""Extract the airframe drawing from the finished flight mesh.

Run with the cinema dependencies after altering exterior geometry.
Each path comes from a projection of visible triangles in the assembled
native model. The drawing can then be used offline without Python or WebGL.
"""
import argparse
from pathlib import Path
import json

import bpy
import cv2 as cv
import numpy as np
from embreex import rtcore_scene
from embreex.mesh_construction import TriangleMesh

ROOT=Path(__file__).resolve().parents[1]
# Material families on the technical plate, in increasing brightness.
CHART={
    1:'void black blueblk carbon rubber charcoal lens',
    2:'tungsten iron navy oxide silt',
    3:'shell tile primer metal',
    4:'steel rim titanium patinated',
    5:'mustard ochre orange safety caution amber',
    6:'stencil paint whiteL blueL gateL flash cyanL'
}
FAMILY={m:k for k,names in CHART.items() for m in names.split()}


def collect(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    scene=bpy.context.scene
    scene.frame_set(1)
    bpy.context.view_layer.update()
    parts=[]
    for obj in scene.objects:
        if obj.type!='MESH' or obj.hide_render:continue
        name=obj.users_collection[0].name
        if not name.startswith(('Airframe /','Machinery / Magazine','Crew deck / Fore lift','Roof lift / outer')):continue
        if any(k in name.lower() for k in ('plume','afterburn','corona','exhaust glow')):continue
        mesh=obj.data
        if not mesh.loop_triangles or not mesh.materials:continue
        material=mesh.materials[0].name.removeprefix('hull.').split('.')[0]
        a=np.asarray(obj.matrix_world)
        coords=np.empty(3*len(mesh.vertices),'f')
        mesh.vertices.foreach_get('co',coords)
        coords=(coords.reshape(-1,3)@a[:3,:3].T+a[:3,3])*[1.,-1.,1.]
        tris=np.empty(3*len(mesh.loop_triangles),'i')
        mesh.loop_triangles.foreach_get('vertices',tris)
        parts.append((name,coords.astype('f'),tris.reshape(-1,3),FAMILY.get(material,3)))
    return parts


def outline(labels,key,limit,pitch):
    selection=(labels>0 if key==0 else labels==key).astype('uint8')
    if key==0:
        selection=cv.morphologyEx(selection,cv.MORPH_CLOSE,np.ones((5,5),'uint8'))
    contours,_=cv.findContours(selection,cv.RETR_EXTERNAL if key==0 else cv.RETR_LIST,cv.CHAIN_APPROX_SIMPLE)
    paths=[]
    for loop in contours:
        if cv.contourArea(loop)<limit:continue
        poly=cv.approxPolyDP(loop,pitch,True).reshape(-1,2)
        if len(poly)<3:continue
        paths.append('M'+' '.join(f'{x},{y}' for x,y in poly)+'Z')
    return ''.join(paths)


def project(parts,pick,plane,bounds,ppm,cut):
    vertices=[];faces=[];materials=[];offset=0
    for name,v,f,k in parts:
        if not pick(name):continue
        vertices.append(v)
        faces.append(f+offset);offset+=len(v)
        materials.append(np.full(len(f),k,'u1'))
    xyz=np.vstack(vertices);idx=np.vstack(faces)
    scene=rtcore_scene.EmbreeScene()
    mesh=TriangleMesh(scene,xyz,idx)
    # World axes here are starboard, distance aft and height above the deck.
    u,v,w=plane
    x0,y0,width,height=bounds
    nx,ny=round(width*ppm),round(height*ppm)
    labels=np.zeros((ny,nx),'u1')
    shades=np.concatenate(materials)
    edges=xyz[idx]
    normal=np.cross(edges[:,1]-edges[:,0],edges[:,2]-edges[:,0])
    normal/=np.maximum(np.linalg.norm(normal,axis=1),1e-9)[:,None]
    # Use unsigned face angles for the mirror copies and the normal direction
    # in the projection plane to separate adjoining facets.
    light=np.asarray([-.55,-.26,.79])
    scale=np.abs(normal@light)
    blue=(shades==2)|(shades==3)|(shades==4)
    shades[blue & (scale<.36)]=2
    shades[blue & (scale>.925)]=4
    a=(np.arange(nx,dtype='f')+.5)/ppm+x0
    for j in range(0,ny,100):
        b=(np.arange(j,min(ny,j+100),dtype='f')+.5)/ppm+y0
        origins=np.empty((len(b),nx,3),'f')
        origins[:,:,abs(u)-1]=a[None,:]*np.sign(u)
        origins[:,:,abs(v)-1]=b[:,None]*np.sign(v)
        origins[:,:,abs(w)-1]=150.*np.sign(w)
        origins=origins.reshape(-1,3)
        directions=np.zeros_like(origins)
        directions[:,abs(w)-1]=-np.sign(w)
        hit=scene.run(origins,directions)
        labels[j:j+len(b)]=np.where(hit>=0,shades[hit],0).reshape(len(b),nx)
    assert np.count_nonzero(labels)>nx*ny*.045
    filtered=cv.medianBlur(labels,3)
    layers=[outline(filtered,k,cut if k not in (0,5,6) else 8,1.8 if k else 1.35) for k in range(7)]
    print(nx,ny,'samples, paths',sum(len(p) for p in layers))
    return dict(box=bounds,ppm=ppm,paths=layers)


def generate(path):
    parts=collect(path)
    tur=lambda n:n.startswith('Airframe / Foredeck turret')
    cap=lambda n:n.startswith(('Airframe / Rescue','Roof lift / outer'))
    all_parts=lambda n:True
    tip=lambda n:n=='Airframe / Tip emitters / Starboard'
    mount=np.vstack([vs for n,vs,_,_ in parts if tur(n) and n.endswith(' / Mantlet')])
    lo,hi=mount.min(0),mount.max(0)
    print('Turret bounds',lo,hi)
    assert abs(hi[0]-lo[0]-4.288)<.005 and abs(hi[1]-lo[1]-7.132)<.005
    data={
      'top':project(parts,all_parts,(1,2,3),[-23.1,-2.54,46.2,88.95],30,68),
      'front':project(parts,all_parts,(1,-3,-2),[-23.1,-15.25,46.2,18.76],36,51),
      'mount':project(parts,tur,(2,-3,-1),[12.64,-6.13,7.39,1.78],170,26),
      'rescue':project(parts,cap,(1,2,3),[-1.19,28.585,2.38,2.38],232,19),
      'optic':project(parts,tip,(1,-3,-2),[19.45,-2.78,3.65,2.99],170,31)
    }
    return '// Assembled flight projections. Regenerate with web/airframe.py.\nconst outerLines='+json.dumps(data,separators=(',',':'))+'\n'


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--scene',type=Path,default=ROOT/'Intrepid-flight.blend')
    parser.add_argument('--output',type=Path,default=ROOT/'airframe-data.js')
    args=parser.parse_args()
    result=generate(args.scene.resolve())
    if not args.output.exists() or args.output.read_text()!=result:
        args.output.write_text(result)

