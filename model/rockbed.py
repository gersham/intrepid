"""Shared irregular test surface and passive tread pose for Blender and glTF.

Heights are quantised before the contact solve. The viewer draws the same
triangles and applies the same poses to the individually exported shoes.
A geometrical seating study only. This is not a load or stress calculation.
"""
import base64
from functools import lru_cache
import math
import numpy as np
import bpy  # Register mathutils in the headless Python runtime.
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from scipy.optimize import linprog
import shapely as sh
import landing_pads as pads
from stations import SHIP

STEP = .08
WIDTH,DEPTH = 124,96
CENTRES=SHIP['landingGear']
DATUM=SHIP['groundElevation']
EPS=.00065  # Allow for triangulation and bevel clamping in the final modifier stack.

@lru_cache
def bed(idx):
    u,v = np.meshgrid((np.arange(WIDTH+1)-WIDTH*.5)*STEP,
                      (np.arange(DEPTH+1)-DEPTH*.5)*STEP)
    x,y=u+idx*2.17,v-idx*.81
    # Two low shelves split by a tilted fracture. The long and short waves
    # are independent of the pad locations and gaps between tread blocks.
    h=.026*np.tanh((u+.57*v-.71)*3.9) + .022*np.sin(2.48*x+.87*y)
    h+=.015*np.cos(1.43*y-1.03*x)+.007*np.sin(6.725*y+4.17*np.sin(x*.936))
    h+=.003*np.cos(11.8*y-3.6*x)+.003*np.sin(12.3*x-4.1*y)-.014
    split=u+.28*np.sin(v*2.41)+.68*v-1.071
    h-=.071*np.exp(-np.square(split/.163))
    rim=np.maximum(abs(u)-4.06,abs(v)-(2.965 if idx==0 else 2.29))
    rough=np.clip(rim/.54,0.,1.)
    h+=rough*(.071*np.sin(4.03*x-1.86*y)+.043*np.cos(7.54*y+1.22*x)+
              .022*np.cos(8.775*x-9.245*y)+.016*np.sin(15.3*y+8.66*x)-.038)
    # Meet the instrumented apron exactly at the perimeter.
    h*=np.clip(np.minimum(WIDTH*STEP*.5-abs(u),DEPTH*STEP*.5-abs(v))/.46,0.,1.)
    height=np.rint(h*10000).astype('<i2')
    pts = np.column_stack([u.ravel(),v.ravel(),height.ravel()*.0001])
    a=np.arange(u.size).reshape(u.shape)[:-1,:-1].flatten()
    b=a+1
    c=a+WIDTH+1
    d=c+1
    faces=np.vstack([np.c_[a,b,d],np.c_[a,d,c]]).tolist()
    return pts,faces,base64.b64encode(height.tobytes()).decode('ascii')

def terrain():
    return dict(step=STEP,width=WIDTH,depth=DEPTH,
                heights=[bed(i)[2] for i in range(3)])

def mesh(c,axes,side):
    from undercarriage import tread_lugs
    from kit import sides
    import bmesh
    vertices=[];faces=[];bottom=[]
    for a,b,bv in tread_lugs(c,side):
        pts=np.array(a+b)
        pts[:,:2]=pts[:,:2]@np.array(axes)
        source=len(vertices)
        n=len(a)
        # Seat the rounded lug, including its small edge break. An ideal
        # square corner can make first contact over a millimetre too soon.
        bm=bmesh.new()
        vs=[bm.verts.new(v) for v in pts]
        for face in [*sides(n),tuple(reversed(range(n))),tuple(range(n,n*2))]:
            bm.faces.new([vs[j] for j in face])
        bm.normal_update()
        edges=[e for e in bm.edges if e.calc_face_angle(0.)>.33]
        bmesh.ops.bevel(bm,geom=edges,offset=bv,segments=2,affect='EDGES',clamp_overlap=True)
        bm.verts.index_update()
        vertices.extend(tuple(v.co) for v in bm.verts)
        faces.extend([tuple(v.index+source for v in face.verts) for face in bm.faces])
        bm.free()
        bottom.append(sh.Polygon(pts[:n,:2]).buffer(-bv))
    return np.array(vertices),faces,sh.union_all(bottom)

def orientation(a,b):
    return Vector((0,0,1)).rotation_difference(Vector((-a,-b,1)).normalized()).to_matrix()

def first_contact(idx,c,at,axes,side):
    u,v=np.array(at)-CENTRES[idx]
    points,faces,_=bed(idx)
    vtx,sole,poly=mesh(c,axes,side)
    # Seek the lowest stable supporting plane over the lug faces with a
    # bounded spherical joint. An inscribed regular polygon bounds tilt.
    local=points-[u,v,0]
    sub=local[(abs(local[:,0])<1.4)&(abs(local[:,1])<1.4)]
    z=sub[sh.contains_xy(poly,sub[:,0],sub[:,1])]
    polar=np.arange(24)*math.tau/24
    limit=math.tan(pads.LIMIT)*math.cos(math.pi/24)
    result=linprog([1.,0.,0.],np.vstack([-np.c_[np.ones(len(z)),z[:,:2]],
                     np.c_[np.zeros(len(polar)),np.cos(polar),np.sin(polar)]]),
                     np.r_[-z[:,2],np.full(len(polar),limit)],bounds=(None,None),method='highs')
    assert result.success
    h,a,b=result.x
    rotate=np.array(orientation(a,b))
    pivot=np.array([0,0,pads.JOINT])
    points=(vtx-pivot)@rotate.T+pivot+[u,v,0]
    obstacle=tree(idx)
    def hit(elevation):
        return bool(obstacle.overlap(BVHTree.FromPolygons((points+[0,0,elevation]).tolist(),sole)))
    # Rim contacts and the upturned toe can occur between sample points.
    # Refine vertically against all actual triangles including the lug sides.
    h+=pads.JOINT*(math.hypot(1.,a,b)-1.)
    lo,hi=h-.018,h+.037
    assert hit(lo) and not hit(hi),(idx,c.index,lo,hi)
    for _ in range(15):
        mid=.5*(lo+hi)
        if hit(mid):lo=mid
        else:hi=mid
    z=hi+EPS
    assert abs(z)<pads.TRAVEL and math.atan(math.hypot(a,b))<=pads.LIMIT+1e-6,(idx,c,z,a,b)
    return [round(float(x),7) for x in (z,a,b)]

@lru_cache
def tree(idx):
    points,faces,_=bed(idx)
    return BVHTree.FromPolygons(points.tolist(),faces,all_triangles=True)

@lru_cache
def settle():
    result={}
    for group,cell,at,axes in pads.groups(SHIP):
        index=next(i for i,key in enumerate(('Nose','Port','Starboard')) if key in group)
        side=1 if group.endswith('outboard') else -1 if group.endswith('inboard') else 0
        pose=first_contact(index,cell,at,axes,side)
        for spring in (False,True):
            result[cell.part(group,spring)]=(index,at,spring,pose)
    return result

def transform(label,relative=False):
    idx,(u,v),spring,(rise,a,b)=settle()[label]
    if relative:
        x,y=CENTRES[idx]
        u-=x;v-=y
    z=DATUM+(pads.BEAM if spring else pads.JOINT)
    if spring:
        core=Matrix.Diagonal((1.,1.,1.-rise/(pads.BEAM-pads.JOINT),1.))
    else:
        core=Matrix.Translation((0.,0.,rise))@orientation(a,-b).to_4x4()
    p=Vector((u,-v,z))
    return Matrix.Translation(p)@core@Matrix.Translation(-p)

def place(leg):
    import kit as k
    points,faces,_=bed(leg)
    k.part('Terrain / Test strip')
    k.geom((points+[0,0,DATUM]).tolist(),faces,'rock',smooth=False)
    x,y=WIDTH*STEP*.5,DEPTH*STEP*.5
    for sign in (-1,1):
        k.box(((x+20.)*sign,0,DATUM-.051),(40.,80.,.102),'rock')
        k.box((0,(y+20.)*sign,DATUM-.051),(x*2,40.,.102),'rock')

def seat():
    import kit as k
    for obj in k.scene.objects:
        if obj.type!='MESH':continue
        label=obj.users_collection[0].name
        if label in settle():obj.matrix_world=transform(label,True)@obj.matrix_world
    k.bpy.context.view_layer.update()

if __name__=='__main__':
    for i in range(3):
        rows=np.array([pose for idx,_,spring,pose in settle().values() if not spring and idx==i])
        print(i,len(rows),'range mm',np.round(rows[:,0].min()*1000,2),np.round(rows[:,0].max()*1000,2),
              'maximum tilt',round(math.degrees(math.atan(np.hypot(*rows[:,1:].T).max())),3))
