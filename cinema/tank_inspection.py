"""Photograph the A23C upper tank and an illustrative longitudinal section.

Use the installed jacket and inner loft. The removable section shows the two
fill fractions at rest. The filters, lines and enlarged granules are illustrative,
outside the flight mesh. The load is calculated from the liner, never the props.
"""
import argparse
from functools import lru_cache
import math
from pathlib import Path
import random
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'model'))
import bpy
import bmesh
from kit import (V, X, Y, Z, scene, part, bake, box, bar, cyl, ring, torus, geom,
                 light, label, hose, tube)
from finish import material, color
from tankage import TANKS, contents
import tank_art
import render

CELL = next(t for t in TANKS if t.key == 'A23')
ORIGIN = .5*(CELL.fore+CELL.aft)
A, B, CUT = CELL.fore+.50, CELL.aft-.49, -.36
JACKET = 'A23C / Exterior'
INTERNAL = 'A23C / Interior'
OUTPUT = ROOT/'renders'/'work'/'tank-fit'/'vessel'


def volume_below(z):
    """Integrate exactly in the straight section between the two chines."""
    def area(p):
        # In this central zone the water plane cuts only vertical walls.
        assert max(p[0][2],p[5][2]) < z < min(p[1][2],p[4][2])
        q = p[:1]+[(p[i][0],p[i][1],z) for i in (0,5)]+p[5:]
        return .5*math.fsum(a[2]*b[0]-a[0]*b[2] for a,b in zip(q,q[1:]+q[:1]))
    rings = CELL.loft(True)
    total = 0.
    for a,b in zip(rings,rings[1:]):
        mid = [tuple((x+y)*.5 for x,y in zip(p,q)) for p,q in zip(a,b)]
        total += (b[0][1]-a[0][1])*(area(a)+4*area(mid)+area(b))/6
    return total


def surface(volume):
    mid = (CELL.top+CELL.bottom)/2
    base = volume_below(mid)
    level = mid+(volume-base)*.1/(volume_below(mid+.1)-base)
    assert abs(volume_below(level)-volume) < 1e-8
    return level


LOAD = contents(CELL.volume())
BED = surface(LOAD['bed'])
WET = surface(LOAD['occupied'])


def remove_window(obj):
    """Cut only the outer skin facing the camera, between two end collars."""
    mesh = bmesh.new()
    mesh.from_mesh(obj.data)
    for point,normal in [((0,-A,0),Y), ((0,-B,0),Y), ((CUT,0,0),X)]:
        bmesh.ops.bisect_plane(mesh, geom=[*mesh.verts,*mesh.edges,*mesh.faces],
            dist=.00001, plane_co=point, plane_no=normal)
    hiding = []
    for face in mesh.faces:
        x,y,_ = face.calc_center_median()
        if x < CUT-1e-5 and A < -y < B:
            hiding.append(face)
    if hiding:
        bmesh.ops.delete(mesh,geom=hiding,context='FACES')
        mesh.to_mesh(obj.data)
        obj.data.update()
    mesh.free()


def reveal():
    # The section edges connect corresponding points of the two real lofts.
    # Keep the titanium skin, insulated core and liner visible in the cut.
    def outline(y,offset):
        p=CELL.section(y,offset)
        return [(CUT,y,p[7][2]),p[7],p[0],p[1],p[2],(CUT,y,p[2][2])]
    def join(a,b,coat):
        v=a+b
        n=len(a)
        geom(v,[(i,i+1,n+i+1,n+i) for i in range(n-1)],coat)
    for d,e,m in [(0,.014,'nickel'),(.014,.02,'black'),(.02,.033,'brass'),
                  (.033,.065,'graphite'),(.065,.072,'brass'),(.072,CELL.wall,'nickel')]:
        p,q=outline(A,d),outline(B,d)
        r,s=outline(A,e),outline(B,e)
        for start,end in [(p,r),(q,s),([p[0],q[0]],[r[0],s[0]]),([p[-1],q[-1]],[r[-1],s[-1]])]:
            join(start,end,m)
    part(INTERNAL+' / Liner')
    tank_art.wrap(CELL.loft(True),'titanium',ends=True)


@lru_cache(None)
def coat(key):
    if key not in ('pool','wash','flood','waterline','graphite','grain','flake'):
        return material(key)
    m=bpy.data.materials.new(key)
    if not m.use_nodes:
        m.use_nodes=True
    tree=m.node_tree
    bs=tree.nodes.get('Principled BSDF')
    surface=tree.nodes.get('Material Output')
    if key in ('graphite','grain','flake'):
        bs.inputs['Base Color'].default_value=color({'graphite':'27303a','grain':'16222b','flake':'3d4851'}[key])
        bs.inputs['Metallic'].default_value=.48
        bs.inputs['Roughness'].default_value=.295
        bs.inputs['Coat Weight'].default_value=.42
        return m
    bs.inputs['Metallic'].default_value=.059
    bs.inputs['Specular IOR Level'].default_value=.16
    bs.inputs['Roughness'].default_value=.24
    bs.inputs['Base Color'].default_value=color('128499')
    bs.inputs['Emission Color'].default_value=color('198ca1' if key!='waterline' else '9bfaf7')
    bs.inputs['Emission Strength'].default_value={'pool':.8,'flood':.64,'wash':.19,'waterline':1.3}[key]
    if key!='waterline':
        through=tree.nodes.new('ShaderNodeBsdfTransparent')
        through.inputs[0].default_value=(.77,.96,1.,1) if key!='wash' else (.95,.98,.99,1)
        mix=tree.nodes.new('ShaderNodeMixShader')
        mix.inputs[0].default_value={'pool':.32,'flood':.169,'wash':.023}[key]
        tree.links.new(through.outputs[0],mix.inputs[1])
        tree.links.new(bs.outputs[0],mix.inputs[2])
        tree.links.new(mix.outputs[0],surface.inputs[0])
    return m


def liquid():
    def face(points,mat):
        geom(points,[(0,1,2,3)],mat)
    left,right=CUT+.026,.606
    face([(x,y,WET) for x,y in [(left,A),(left,B),(right,B),(right,A)]],'pool')
    for m,lo,hi in [('flood',BED,WET),('wash',CELL.bottom+.19,BED)]:
        face([(left,y,z) for y,z in [(A,lo),(B,lo),(B,hi),(A,hi)]],m)
    tube((left,A,WET),(left,B,WET),.0043,'waterline',12)
    tube((left+.008,A,WET-.013),(left+.008,B,WET-.013),.006,'pool',12)


def grains():
    # Several dense, staggered rows represent a section through the bead field.
    # Only show the outer layers. The underlying bulk has the same finish.
    rng=random.Random(72316)
    low=CELL.bottom+.19
    box((.15,(A+B)/2,(low+BED)/2-.06),(.72,B-A,BED-low-.07),'grain',.018,.06)
    step=.0357
    rows=math.floor((BED-low)/(step*.881))
    for layer in range(3):
        for k in range(rows):
            z=BED-.027-k*step*.881
            for j in range(int((B-A-.04)/step)):
                y=A+.021+j*step+((k+layer)%2)*.5*step
                centre=V((CUT+.081+layer*step*.852+rng.uniform(-.003,.003),y+rng.uniform(-.003,.003),z+rng.uniform(-.0045,.0045)))
                # Slight faceting, with one chipped shoulder per pellet.
                r=rng.uniform(.0146,.0176)
                axis=V((rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(-1,1))).normalized()
                u=axis.orthogonal().normalized()
                v=axis.cross(u)
                rim=[math.cos(j*math.tau/7)*u+math.sin(j*math.tau/7)*v for j in range(7)]
                verts=[centre+axis*(r*d)+w*(r*q) for d,q in [(-.9,.56),(-.41,.95),(.46,1.),(.87,.52)] for w in rim]
                faces=[(i+n*7,(i+1)%7+n*7,(i+1)%7+7+n*7,i+7+n*7) for i in range(7) for n in range(3)]
                faces.extend([tuple(range(6,-1,-1)),tuple(range(21,28))])
                geom(verts,faces,rng.choice(['graphite','grain','grain','graphite','flake']),smooth=True)


def screen():
    """An expanded-metal panel survives at both ends of the cut basket."""
    front=CUT+.04
    z0=CELL.bottom+.156
    for y1,y2 in [(A,A+.75),(B-.48,B)]:
        for s in (-1,1):
            for row in range(-34,76):
                v=row*.024
                left=max(0.,-v) if s>0 else max(0.,v-(BED-z0))
                right=min(y2-y1,BED-z0-v) if s>0 else min(y2-y1,v)
                if left+.006<right:
                    bar((front,y1+left,z0+v+s*left),(front,y1+right,z0+v+s*right),.0039,.004,'metal')
        for y in (y1,y2):
            box((front-.009,y,(BED+z0)/2),(.02,.032,BED-z0),'rim',.002)
            for i in range(7):
                cyl((front-.024,y,z0+.046+i*(BED-z0-.092)/6),.009,.011,'steel',X,6)
    for z in (z0,BED):
        box((front,(A+B)/2,z),(.066,B-A,.043),'titanium',.006)
        box((front-.034,(A+B)/2,z+.004),(.005,B-A,.009),'brass',.001)
    for y in (A+.041*i for i in range(int((B-A)/.041))):
        bar((front,y,BED),(.57,y,BED),.0033,.004,'steel')
    for i in range(43):
        x=front+.021*i
        bar((x,A,BED),(x,B,BED),.003,.003,'steel')
    for y in [A+.14,A+.75,(A+B)/2,B-.48,B-.14]:
        box((.12,y,BED+.019),(.92,.038,.031),'metal',.004)
        for x in (front,.01,.54):
            cyl((x,y,BED+.04),.013,.015,'nickel',Z,6)
    # Capture shoes are interrupted at the cut end, like the tension hoops.
    for frac in (.297,.703):
        y=CELL.fore+CELL.length*frac
        tank_art.wrap([CELL.section(y-.072,.081),CELL.section(y+.072,.081)],'steel',omit=(0,1,7))
        for d in (-.067,.067):
            for j in (2,3,4,5,6):
                row=CELL.section(y+d,.098)
                bar(row[j], row[j+1],.012,.022,'rim')
        for dz in [0,.184,.368,.552]:
            cyl((.585,y,BED+.118+dz),.025,.023,'rim',X,8,.002)


def pickups():
    # Follow the existing short transfer manifold. Colour-coded return bends
    # frame the water volume and retained basket without obscuring the cut.
    for i in range(3):
        z=4.708+.061*i
        bar((.449,A-.227,z),(.449,B+.17,z),.047,.048,['teal','rim','steel'][i],.005)
        for y in [A+.16,A+.72,B-.82,B-.16]:
            cyl((.449,y,z),.036,.046,'steel',Y,16,.002)
    y=B-.254
    x=.157
    # Slotted pickup sleeve with contrasting ferrules.
    cyl((x,y,BED+.358),.072,.653,'carbon',Z,32)
    for i in range(40):
        cyl((x,y,BED+.072+.0144*i),.078,.007,'rim',Z,32,.001)
    for a in range(8):
        q=math.pi*a/4
        box((x+.078*math.sin(q),y+.078*math.cos(q),BED+.356),(.007,.007,.577),'nickel')
    for z in (BED+.06,BED+.664):
        for coat_,r,d in [('steel',.103,0),('teal',.092,.021),('rim',.09,.042)]:
            cyl((x,y,z+d),r,.023,coat_,Z,32,.003)
        for i in range(10):
            a=i*math.tau/10
            cyl((x+.092*math.cos(a),y+.092*math.sin(a),z+.013),.008,.011,'brass',Z,6)
    hose([(x,y,4.634),(x,y,4.771),(x,y-.044,4.818),(x,y-.189,4.833),
          (x,A+.02,4.833),(x,A-.166,4.815),(x,A-.31,4.72),(x,A-.436,4.11),
          (x,CELL.fore+.088,3.952)],.047,'teal',24,8)
    for station in (A+.188,A+.289,A+1.752,A+1.812,B-.706):
        cyl((x,station,4.833),.058,.029,'nickel',Y,18,.002)
    y=A+.263
    # Inlet distributor over the screened carbon bed.
    low=BED+.034
    cyl((-.01,y,low+.418),.058,.83,'steel',Z,20)
    for i in range(7):
        cyl((-.01,y,low+.137+i*.089),.064,.028,'brass' if i%2==0 else 'carbon',Z,20,.003)
    for z in (low+.023,low+.85):
        for r,d,h,m in ((.137,0,.028,'metal'),(.124,.027,.024,'brass'),(.1,.051,.026,'steel')):
            cyl((-.01,y,z+d),r,h,m,Z,20,.003)
        for j in range(10):
            a=j*math.tau/10
            cyl((-.01+.125*math.cos(a),y+.125*math.sin(a),z+.025),.009,.021,'rim',Z,6)
    for z,txt,coat_ in ((BED-.16,'C   /   23','brass'),(WET-.387,'H2O','teal')):
        y=A+.284 if coat_=='brass' else B-.264
        x=CUT+.001 if coat_=='brass' else .077
        box((x,y,z),(.024,.274,.109),coat_,.004,.016)
        box((x-.014,y,z),(.011,.238,.081),'black',.002,.006)
        label(txt,(x-.022,y,z),.04,'paint',Y,Z,1,.119,.202)
    # Flow plenum beneath the basket.
    for x in (-.28,-.145,0.,.145,.28):
        tube((x,A-.08,2.866),(x,B+.081,2.866),.031,'cu' if x<0 else 'steel',24)
        for i in range(7):
            cyl((x,A+.196+i*.445,2.866),.04,.055,'metal',Y,18)


def close_detail():
    """Seals and fasteners made visible in the enlarged service drawing."""
    t=CELL
    lo,hi=t.bottom+.35,t.top-.35
    y=t.fore
    centre=.5*(t.top+t.bottom)
    # The inset endplate surrounds the real transfer block. The two
    # pass-throughs remain at the same level as the model.
    for x in (-.486,.486):
        bar((x,y-.007,lo),(x,y-.007,hi),.013,.027,'steel',.003)
        for k in range(10):
            z=lo+.064+k*(hi-lo-.128)/9
            cyl((x,y-.014,z),.025,.019,'metal',Y,16,.002)
            cyl((x,y-.025,z),.014,.01,'steel',Y,6)
            cyl((x,y-.031,z),.007,.002,'black',Y,6)
    for z in (lo,hi):
        bar((-.49,y-.007,z),(.49,y-.007,z),.014,.022,'titanium',.002)
        for x in (-.25,0,.25):
            cyl((x,y-.021,z),.015,.012,'steel',Y,6,.002)
    for k in (-1,1):
        for i in range(2):
            z=centre+k*(.189+.021*i)
            bar((-.29,y-.004,z),(.29,y-.004,z),.009,.013,'carbon' if i==0 else 'rim',.001)
        for x in (-.292,.292):
            z=centre+k*.142
            cyl((x,y-.01,z),.023,.012,'black',Y,8)
            cyl((x,y-.021,z),.014,.013,'nickel',Y,6)
    z=hi-.32
    box((0,y-.012,z),(.781,.024,.347),'black',.008,.005)
    label('A23C',(0,y-.027,z+.049),.146,'paint',-X,Z,1,.143,.643)
    label('C   /   H2O',(0,y-.027,z-.092),.053,'safety',-X,Z,1,.20,.517)
    for z in (lo+.177,lo+.24):
        for x in (-.228,.228):
            bar((x-.17,y-.003,z),(x+.17,y-.003,z),.006,.026,'brass',.001)
    # Stamped fillets alongside both retaining bands.
    for station in (t.fore+.24,t.aft-.24):
        for k in range(8):
            z=lo+k*(hi-lo-.035)/7
            for dy in (-.065,.065):
                p=(t.left-.027,station+dy,z)
                cyl(p,.016,.014,'steel',X,12,.001)
                cyl((p[0]-.009,p[1],p[2]),.009,.005,'nickel',X,6)
    for station in (t.fore+.36,t.aft-.36):
        for z in (lo+.028,hi-.028):
            box((t.left-.005,station,z),(.008,.037,.075),'brass',.001)
    for f in (.297,.703):
        s=t.fore+t.length*f
        for z in (lo+.04,hi-.04):
            for k in range(3):
                cyl((t.left-.025,s,z+k*.047),.014,.011,'black',X,8)
                cyl((t.left-.032,s,z+k*.047),.008,.006,'rim',X,6)
    box((t.left-.004,ORIGIN,centre+.048),(.012,.914,.447),'blueblk',.003,.006)
    label('A23C',(t.left-.012,ORIGIN,centre+.135),.127,'paint',Y,Z,1,.176,.715)
    label('UPPER    /    C + H2O',(t.left-.012,ORIGIN,centre-.035),.042,'rim',Y,Z,1,.19,.684)
    box((t.left-.012,ORIGIN,centre-.112),(.004,.661,.012),'safety')


def float_strip():
    """Water window, guard and retaining rings on the near side of the cut."""
    x,y=CUT+.09,A+.319
    for z in (BED+.063,WET-.143):
        box((x+.115,y,z),(.256,.062,.029),'iron',.003)
        cyl((x,y,z),.047,.06,'rim',Z,18,.003)
        cyl((x,y,z+.028),.042,.018,'brass',Z,16,.002)
    cyl((x,y,BED+.417),.024,.729,'steel',Z,20)
    cyl((x,y,WET+.019),.045,.032,'brass',Z,24,.003)
    cyl((x,y,WET-.017),.044,.028,'black',Z,24,.005)
    cyl((x,y,WET+.063),.018,.1,'nickel',Z,24,.002)
    for i in range(27):
        z=BED+.084+i*.019
        box((x-.028,y,z),(.012,.071 if i%5==0 else .037,.004),'paint')
    for y in (A+.75,B-.48):
        for k in range(3):
            torus((.157,y+.067*k,4.833),.049,.007,'brass',Y,24,8)
        for d in (-1,1):
            tube((.459,y,4.934),(.459,y+d*.298,4.254),.016,'metal',16)
    # Darker kick plate visually separates the jacket and the cut.
    for y in (A+.094,B-.094):
        for z in (BED+.176,WET-.064):
            cyl((.51,y,z),.041,.146,'steel',X,16,.003)
            cyl((.429,y,z),.027,.024,'rim',X,8,.002)


def studio():
    target=(0,ORIGIN,3.942)
    part('Lighting')
    scene.world=bpy.data.worlds.new('Deep blue')
    if not scene.world.use_nodes:
        scene.world.use_nodes=True
    background=scene.world.node_tree.nodes.get('Background')
    background.inputs[0].default_value=(.007,.015,.029,1.)
    background.inputs[1].default_value=.77
    light('Upper softbox',(-3.244,ORIGIN-2.04,8.44),target,427,(.89,.93,1),3.45,2.17)
    light('Long edge',(2.62,ORIGIN+1.73,6.74),target,379,(.58,.78,1),4.5,1)
    light('Front edge',(-1.463,ORIGIN-4.161,4.677),target,362,(1.,.786,.58),3.,.86)
    light('Side key',(-3.221,ORIGIN+3.81,4.17),target,136,(.63,.864,1.),1.033,2.75)
    light('Warm rebate',(.022,ORIGIN-1.25,4.957),(0,ORIGIN-1.35,3.83),3.69,(1.,.693,.441),.77,.098)
    light('Upper channel',(-.07,ORIGIN+.533,4.955),(0,ORIGIN+.299,4.),6.23,(.58,.87,1),1.7,.058)
    light('Under water',(-.225,ORIGIN+.665,4.549),(.01,ORIGIN+1.236,4.224),1.976,(.43,.89,1.),.227,.078)
    light('Lower bounce',(-2.1,ORIGIN-.758,2.21),(0,ORIGIN,3.39),48,(.53,.72,1.),2.9,.38)
    eye=(-10.7,ORIGIN-4.88,7.673)
    return render.camera('A23C',(eye,target,68,0))


def inspect(args):
    print('A23C',CELL.volume(),'m3. Levels',BED,WET,'m above datum',flush=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    scene.camera=studio()
    render.settings(args)
    for style in ('Bare','Cut'):
        part(JACKET+' / '+style)
        tank_art.vessel(CELL,0)
        close_detail()
    part(INTERNAL)
    reveal()
    part(INTERNAL)
    liquid()
    screen()
    pickups()
    float_strip()
    grains()
    bake(coat)
    cut=bpy.data.collections[JACKET+' / Cut']
    bare=bpy.data.collections[JACKET+' / Bare']
    core=bpy.data.collections[INTERNAL]
    for obj in [*cut.objects,*bpy.data.collections[INTERNAL+' / Liner'].objects]:
        remove_window(obj)
    OUTPUT.mkdir(parents=True,exist_ok=True)
    for mode in args.shots:
        cut.hide_render=core.hide_render=(mode=='closed')
        for lamp in scene.objects:
            if lamp.type=='LIGHT' and lamp.name in ('Upper channel','Warm rebate','Under water'):
                lamp.hide_render=mode=='closed'
        bare.hide_render=not cut.hide_render
        file = OUTPUT/(mode+'-'+str(args.width)+'.png')
        if args.publish:
            file = ROOT/'renders'/'final'/('cellcut.png' if mode=='section' else 'cellclosed.png')
            file.parent.mkdir(parents=True,exist_ok=True)
        tmp=file.with_suffix('.pending.png')
        scene.render.filepath=str(tmp)
        bpy.ops.render.render(write_still=True)
        tmp.replace(file)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('shots',nargs='+',choices=('closed','section'))
    p.add_argument('--publish',action='store_true',help='write both full-size gallery frames')
    p.add_argument('--width',type=int,default=3840)
    p.add_argument('--samples',type=int,default=48)
    p.add_argument('--threads',type=int,default=10)
    p.add_argument('--exposure',type=float,default=.42)
    p.add_argument('--metal',action='store_true')
    args=p.parse_args()
    if args.publish and (args.width<2880 or set(args.shots)!={'section','closed'} or args.samples<32):
        p.error('publish both views together at a minimum width of 2880 and at least 32 samples')
    inspect(args)
