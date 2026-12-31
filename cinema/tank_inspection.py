"""Photograph the A23C upper tank and a section through its transverse pellet basket.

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


# The new transverse tank lies between bays A and B. In the section the
# central pillar stays in place, with the two real quick disconnects on it.
SEAM = CELL.fore
FACE = SEAM + CELL.wall
INNER, OUTER = .365, CELL.right-.321
SILL, HEAD = CELL.bottom+.213, CELL.top-.213
MID = (CELL.bottom+CELL.top)/2
assert CELL.right == -CELL.left and CELL.right == CELL.end_right
assert not any((CELL.tx,CELL.ty,CELL.bx,CELL.by))
assert SILL < BED < WET < HEAD


def remove_window(obj):
    # Cut the forward jacket and matching liner, leaving both end radii intact.
    mesh = bmesh.new()
    mesh.from_mesh(obj.data)
    planes = [((x,0,0),X) for x in (-OUTER,-INNER,INNER,OUTER)]
    planes += [((0,0,z),Z) for z in (SILL,HEAD)]
    for point,normal in planes:
        bmesh.ops.bisect_plane(mesh, geom=[*mesh.verts,*mesh.edges,*mesh.faces],
            dist=.00001, plane_co=point, plane_no=normal)
    hiding = []
    for face in mesh.faces:
        x,y,z = face.calc_center_median()
        if INNER < abs(x) < OUTER and SILL < z < HEAD and -y < FACE+.012:
            hiding.append(face)
    bmesh.ops.delete(mesh, geom=hiding, context='FACES')
    mesh.to_mesh(obj.data)
    obj.data.update()
    mesh.free()


def reveal():
    # Follow the thickness of the installed liner at both cuts.
    for side in (-1,1):
        for lo,hi,m in [(0,.014,'nickel'),(.014,.021,'black'),(.021,.029,'brass'),
                       (.029,.062,'graphite'),(.062,.071,'brass'),(.071,CELL.wall,'nickel')]:
            def rim(d):
                return [(side*x,SEAM+d,z) for x,z in
                        ((INNER,SILL),(OUTER,SILL),(OUTER,HEAD),(INNER,HEAD))]
            geom(rim(lo)+rim(hi),[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)],m)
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
    # The blue faces are exposed water planes, including water in the bed.
    for side in (-1,1):
        left,right=sorted((side*(INNER-.008),side*(OUTER+.008)))
        y=FACE+.045
        def sheet(a,b,c,d,finish):
            geom([a,b,c,d],[(0,1,2,3)],finish)
        back=CELL.aft-CELL.wall-.069
        sheet((left,y,WET),(right,y,WET),(right,back,WET),(left,back,WET),'pool')
        for finish,lo,hi in [('flood',BED,WET),('wash',SILL-.034,BED)]:
            sheet((left,y,lo),(right,y,lo),(right,y,hi),(left,y,hi),finish)
        tube((left,y,WET),(right,y,WET),.0048,'waterline',12)
        tube((left,y+.009,WET-.014),(right,y+.009,WET-.014),.007,'pool',12)


def grains():
    # Stagger the visible layers of pellets in front of a dark graphite core.
    rng=random.Random(72316)
    low=SILL-.054
    step=.0348
    rows=math.ceil((BED-low)/(step*.881))
    faces=[(i+n*7,(i+1)%7+n*7,(i+1)%7+7+n*7,i+7+n*7) for i in range(7) for n in range(3)]
    faces.extend([tuple(range(6,-1,-1)),tuple(range(21,28))])
    for side in (-1,1):
        x0,x1=INNER-.029,OUTER+.029
        y0,y1=FACE+.143,CELL.aft-CELL.wall-.07
        box((side*(x0+x1)/2,(y0+y1)/2,(low+BED)/2-.025),
            (x1-x0,y1-y0,BED-low-.019),'grain',.01,.024)
        for layer in range(3):
            for k in range(rows):
                z=BED-.023-k*step*.881
                for j in range(int((x1-x0)/step)):
                    x=x0+.013+j*step+((k+layer)%2)*.5*step
                    y=FACE+.109+layer*step*.852
                    centre=V((side*x+rng.uniform(-.003,.003),y+rng.uniform(-.003,.003),z+rng.uniform(-.004,.004)))
                    r=rng.uniform(.0142,.0173)
                    axis=V((rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(-1,1))).normalized()
                    u=axis.orthogonal().normalized()
                    v=axis.cross(u)
                    rim=[math.cos(j*math.tau/7)*u+math.sin(j*math.tau/7)*v for j in range(7)]
                    verts=[centre+axis*(r*d)+w*(r*q) for d,q in [(-.91,.54),(-.41,.95),(.46,1.),(.87,.52)] for w in rim]
                    geom(verts,faces,rng.choice(['graphite','grain','grain','graphite','flake']),smooth=True)


def screen():
    # Cut through the basket, leaving expanded metal at its outer ends.
    y=FACE+.075
    low=SILL-.031
    for side in (-1,1):
        for a,b in [(INNER-.016,INNER+.184),(OUTER-.4,OUTER+.02)]:
            for s in (-1,1):
                for row in range(-24,68):
                    h=row*.025
                    first=max(0.,-h) if s>0 else max(0.,h-(BED-low))
                    last=min(b-a,BED-low-h) if s>0 else min(b-a,h)
                    if first+.005<last:
                        bar((side*(a+first),y,low+h+s*first),(side*(a+last),y,low+h+s*last),.004,.004,'steel')
            for x in (a,b):
                box((side*x,y-.005,(BED+low)/2),(.032,.023,BED-low),'rim',.002)
                for i in range(7):
                    cyl((side*x,y-.021,low+.04+i*(BED-low-.08)/6),.008,.011,'steel',Y,6)
        for z in (low,BED):
            box((side*(INNER+OUTER)/2,y,z),(OUTER-INNER+.07,.043,.044),'titanium',.005)
            box((side*(INNER+OUTER)/2,y-.024,z+.002),(OUTER-INNER+.07,.006,.009),'brass',.001)
        for i in range(46):
            x=side*(INNER+i*(OUTER-INNER)/45)
            bar((x,y,BED),(x,CELL.aft-.15,BED),.004,.004,'rim')


def pickups():
    # Two strainer stacks feed the same header. A separate pair of return
    # pipes comes through the central block above the flooded baskets.
    y=ORIGIN+.014
    high=HEAD-.067
    for xsign in (-1,1):
        x=xsign*(OUTER-.276)
        foot=BED+.062
        neck=WET-.127
        cyl((x,y,(foot+neck)/2),.083,neck-foot,'carbon',Z,32)
        for i in range(29):
            z=foot+.013+i*(neck-foot-.026)/28
            ring((x,y,z),.088,.077,.006,'nickel',Z,28,.001)
        for k in range(6):
            a=k*math.pi/3
            bar((x+.086*math.cos(a),y+.086*math.sin(a),foot),
                (x+.086*math.cos(a),y+.086*math.sin(a),neck),.012,.018,'steel',.002)
        for z in (foot,neck):
            cyl((x,y,z),.094,.026,'titanium',Z,28,.003)
            torus((x,y,z),.092,.007,'brass',Z,40,8)
        hose([(x,y,neck),(x,y,high-.092),(x-xsign*.066,y,high),
              (x-xsign*.18,y,high),(.19*xsign,y,high),(0,y,high)],.043,'teal',24)
        for i in range(4):
            xx=xsign*(.45+i*.37)
            cyl((xx,y,high),.056,.043,'rim',X,20,.004)
            bar((xx,y,high+.048),(xx,y,CELL.top-CELL.wall),.027,.048,'steel',.003)
        for j in range(2):
            z=BED+.175+j*.148
            yy=CELL.aft-.139
            tube((0,yy,z),(xsign*(OUTER+.126),yy,z),.032,'cu' if not j else 'steel',20)
            for i in range(5):
                xx=xsign*(.442+i*.383)
                cyl((xx,yy,z),.045,.047,'titanium',X,20,.002)
    hose([(0,y,high),(.006,y,high-.21),(.125,y,MID+.126),
          (.128,FACE+.085,MID),(.128,FACE,MID)],.047,'teal',20)


def close_detail():
    # These inspection-scale fittings stay with the removable aluminium panels.
    for s,accent in ((1,'teal'),(-1,'safety')):
        centre=s*(INNER+OUTER)*.5
        width=OUTER-INNER
        for x in (s*(INNER-.044),s*(OUTER+.044)):
            box((x,SEAM-.006,MID),(.053,.015,HEAD-SILL+.078),'titanium',.003)
            for i in range(12):
                z=SILL+.018+i*(HEAD-SILL-.036)/11
                cyl((x,SEAM-.018,z),.017,.011,'steel',Y,6,.001)
                cyl((x,SEAM-.024,z),.007,.002,'void',Y,6)
        for z in (SILL-.036,HEAD+.036):
            box((centre,SEAM-.005,z),(width+.034,.014,.044),'nickel',.003)
            for i in range(12):
                cyl((s*(INNER+.043+i*(width-.086)/11),SEAM-.016,z),.014,.012,'steel',Y,6)
        box((centre,SEAM-.003,MID),(width-.022,.011,HEAD-SILL-.026),'blueblk',.004)
        box((centre,SEAM-.015,MID),(width-.059,.022,HEAD-SILL-.064),'navy',.006,.04)
        # Amber identifies the cartridge feed, teal the water side.
        box((s*(OUTER-.161),SEAM-.028,MID),(.202,.006,HEAD-SILL-.079),accent,.002)
        box((s*(OUTER-.283),SEAM-.028,MID),(.014,.006,HEAD-SILL-.079),'nickel',.001)
        for z in (SILL+.118,HEAD-.118):
            for x in (s*(INNER+.105),s*(OUTER-.416)):
                box((x,SEAM-.03,z),(.111,.012,.056),'carbon',.003,.021)
                box((x,SEAM-.038,z),(.075,.005,.024),'steel',.002,.01)
        label('H2O' if s>0 else 'C',(s*(OUTER-.16),SEAM-.032,MID+.487),.053,
              'paint' if s>0 else 'ink',-X,Z,1,.095,.166)
        for i in range(4):
            box((s*(OUTER-.16),SEAM-.032,MID-.46-.036*i),(.165,.002,.015),'carbon')
    box((0,SEAM-.009,MID+.414),(.566,.023,.269),'carbon',.006,.024)
    label('A23C',(0,SEAM-.022,MID+.459),.126,'paint',-X,Z,1,.124,.484)
    label('SC-07    /    C + H2O',(0,SEAM-.022,MID+.343),.022,'safety',-X,Z,1,.128,.452)
    for i in (-1,1):
        box((i*.125,SEAM-.006,MID-.179),(.202,.016,.018),'safety' if i<0 else 'teal')
    # Inspection strip on the fixed central spine, visible with both covers off.
    box((0,SEAM-.009,MID-.5),(.159,.021,.393),'steel',.005,.018)
    box((0,SEAM-.023,MID-.5),(.064,.015,.354),'carbon',.004,.015)
    for i in range(12):
        z=MID-.646+.027*i
        box((0,SEAM-.032,z),(.042,.006,.015),'ice' if i<9 else 'navy',.001)
        box((.055,SEAM-.022,z),(.023 if i%3==0 else .011,.002,.006),'paint')


def studio():
    target=(0,ORIGIN,MID)
    part('Lighting')
    scene.world=bpy.data.worlds.new('Deep blue')
    if not scene.world.use_nodes:
        scene.world.use_nodes=True
    background=scene.world.node_tree.nodes.get('Background')
    background.inputs[0].default_value=(.007,.015,.029,1.)
    background.inputs[1].default_value=.77
    light('Upper softbox',(2.15,ORIGIN-2.9,MID+4.55),target,513,(.89,.93,1),3.45,2.17)
    light('Long edge',(-2.4,ORIGIN+2.21,MID+3.1),target,548,(.58,.78,1),4.5,1)
    light('Front edge',(-3.61,ORIGIN-3.56,MID+.67),target,312,(1.,.786,.58),3.,.86)
    light('Side key',(4.1,ORIGIN-.81,MID+1.23),target,233,(.63,.864,1.),1.033,2.75)
    light('Warm rebate',(-.98,FACE+.21,HEAD),(-1.494,FACE+.14,BED),4.1,(1.,.693,.441),1.21,.064)
    light('Upper channel',(1.24,FACE+.18,HEAD),(1.27,FACE+.12,BED),4.78,(.58,.87,1),1.53,.063)
    light('Under water',(0,FACE+.136,WET-.107),(0,FACE+.32,MID+.1),2.96,(.36,.83,1.),3.97,.059)
    light('Lower bounce',(.995,ORIGIN-1.998,MID-2.),target,88,(.53,.72,1.),2.9,.38)
    eye=(4.38,ORIGIN-10.9,MID+3.45)
    return render.camera('A23C',(eye,target,72,0))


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
        bpy.data.collections[INTERNAL+' / Liner'].hide_render=core.hide_render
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
