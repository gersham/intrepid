"""Verify as-fitted Intrepid tank volumes, then check space against the ship."""
import math
import sys
import numpy as np
from tankage import BANK, TANKS, register, contents, BED, PACKING, PELLET, WATER, WATER_FILL, report


def triangulated_properties(rings):
    # Independent boundary integral. Triangulate both caps and every panel,
    # with an origin inside the tank to avoid large cancelling terms aft.
    strips = np.array(rings)
    origin = strips.mean(axis=(0,1))
    strips -= origin
    faces = [strips[0,::-1], strips[-1]]
    for a,b in zip(strips,strips[1:]):
        for i in range(8):
            j = (i+1)%8
            faces.append([a[i],a[j],b[j],b[i]])
    triangles = np.array([[face[0],p,q] for face in faces for p,q in zip(face[1:],face[2:])])
    weights = np.linalg.det(triangles)/6.
    return weights.sum(), origin + np.average(triangles.sum(axis=1)/4,axis=0,weights=weights)


def inventory():
    cells = register()['cells']
    assert len(TANKS)==len({t.key for t in TANKS})
    assert all(0<c['volume'] and c['low'] < c['high'] for c in cells)
    moments = {s:np.zeros(3) for s in ("combined", "fresh")}
    for t in TANKS:
        assert t.length>2*t.wall+2*t.radius and t.left<t.right and t.end_left<t.end_right
        assert t.left>=0 or (t.left==-t.right and t.end_left==-t.end_right)
        assert 0<t.volume()<t.volume(False)
        for inside in (False, True):
            alt, centre = triangulated_properties(t.loft(inside))
            assert math.isclose(alt,t.volume(inside),abs_tol=1e-8,rel_tol=1e-10),(t.key,inside,alt)
        for side in t.sides:
            moments[t.kind] += centre * np.array([side or 1,1,1]) * alt
        if t.bank=='T':
            assert t.fore>75 and t.aft<85.65
        if t.fresh:
            assert t.aft<25.3 and max(p[2] for r in t.loft() for p in r)<0
    for k in BANK:
        sub = [c for c in cells if c['id'][0]==k]
        assert sub
        assert len(sub) == dict(A=46,F=34,K=33,T=24,W=6)[k]
    for kind,count in [('combined',137),('fresh',6)]:
        sub = [c for c in cells if c['kind'] == kind]
        assert len(sub)==count
        assert all((kind=='fresh')==(c['bank']==BANK['W']) for c in sub)
        for c in sub:
            v = c['volume']
            assert math.isclose(c['bed'],c['solid']+c['pores'])
            assert math.isclose(c['bed']+c['freeWater']+c['margin'],v)
            assert math.isclose(c['occupied']+c['margin'],v)
            assert math.isclose(c['pores']+c['freeWater'],c['water'])
            assert math.isclose(c['massKg'],c['carbonKg']+c['waterKg'])
            assert math.isclose(c['massKg'],c['solid']*PELLET+c['water']*WATER)
            if kind=='fresh':
                assert c['bed']==c['carbonKg']==c['pores']==0
                assert math.isclose(c['water']/v,WATER_FILL)
            else:
                assert c['bed']>0 and c['freeWater']>0
                assert math.isclose(c['bed']/v,BED)
                assert math.isclose(c['solid']/c['bed'],PACKING)
                assert math.isclose(c['water']/c['bed'],WATER_FILL)
        volume = math.fsum(c['volume'] for c in sub)
        centre = moments[kind]/volume
        assert abs(centre[0]) < 1e-9
        print(kind, 'volume centre [x, station, z]', centre.round(5))
        totals = contents(volume, fresh=kind=='fresh')
        for key,expected in totals.items():
            assert math.isclose(expected,math.fsum(c[key] for c in sub))
        if kind=='combined':
            bound=contents(volume, fraction=1/(1+PACKING))
            assert bound['massKg']>totals['massKg']
            assert math.isclose(bound['margin'], bound['bed']*(1-WATER_FILL))
            assert math.isclose(totals['massKg'],1115140.015,abs_tol=.001)
    print('Both volume calculations agree for',len(cells),'installed tanks, each liner and jacket.')


def performance():
    # Integrate reciprocal mass flow numerically in equal mass slices. This
    # also checks the piecewise analytic burn on both sides of thrust limit.
    from propulsion import G, DRY, JET_POWER, LIMIT, MAX_FORCE, TORCH, Load, loads
    assert TORCH['units']==2 and MAX_FORCE==200.e6 and abs(LIMIT/G-10)<1e-12
    ref,crew,upper=loads()
    assert round(ref.acceleration(),2)==9.64
    assert round(crew.acceleration(),2)==9.52
    assert round(upper.acceleration(),2)==8.52
    from propulsion import JET_INPUT, TORCH_DRAW, BUS, JUMP, POWER, jump, diamond_kg, leg
    assert POWER['plants']==2 and POWER['maxGWEach']==450 and BUS==.9e12
    assert JUMP['drawGW']==100 and JUMP['ratingC']==450
    assert TORCH_DRAW==360.e9 and JET_INPUT==288.e9 and JET_POWER==28.8e12 and TORCH["reference"]["thrustGain"]==100
    assert math.isclose(MAX_FORCE**2/(2*JET_POWER),694.44444444)
    assert 109.01 < ref.burn(10)[0] < 109.03
    assert abs(sum(ref.burn(10))-3161.606088)<1.e-4
    assert abs(sum(ref.burn(1,.2))/3600-57.374973)<.0001
    assert abs(jump()[0]-36.9609856263)<1.e-6
    assert abs(jump()[1]-2.883988974)<1.e-9
    assert math.isclose(jump(reserve=.2)[1]*.8,jump()[1])
    assert math.isclose(jump(15.,services_gw=100.)[1],jump()[1])
    assert math.isclose(diamond_kg(3600., BUS)*1000,36.04986218)
    from propulsion import jump_range,CAPACITY
    assert POWER['fuel']=='Synthetic diamond' and CAPACITY==2*POWER['rodKgEach']==10.4
    assert math.isclose(diamond_kg(1.,BUS/2)*1.e6,5.0069253,rel_tol=1.e-8)
    assert math.isclose(diamond_kg(1.,BUS)*POWER['conversion']*299792458**2,BUS)
    assert JUMP['nominalDays']==90
    distance,used=jump(JUMP['nominalDays'])
    assert round(distance,2)==110.88 and round(CAPACITY-used,6)==1.748033
    assert math.isclose(jump_range()[0],108.183492655)
    assert math.isclose(jump_range(.2)[0],86.546794124)
    assert math.isclose(jump_range(.2,100)[0]*2,jump_range(.2)[0])
    assert ref.endurance(1,.2,used_kg=used)==(0.,0.)
    assert math.isclose(diamond_kg(3600., TORCH_DRAW)*1000,14.419944872)
    assert math.isclose(ref.endurance(.5,services_gw=540)[0]/3600,288.489313746)
    assert round(ref.endurance(.5)[0]/3600,2)==350.86
    assert round(ref.endurance(1,used_kg=used)[0]/3600,2)==87.71
    duration,watts=ref.endurance(.5,used_kg=used,services_gw=15,balance=True)
    assert math.isclose(duration,watts/TORCH_DRAW*sum(ref.burn(.5)))
    assert math.isclose(diamond_kg(duration,watts+15e9),CAPACITY-used)
    assert watts<TORCH_DRAW and duration>ref.endurance(.5,used_kg=used,services_gw=15)[0]
    assert round(ref.endurance(.5,.2)[0]/3600,2)==229.50
    assert round(ref.endurance(.75)[0]/3600,2)==155.94
    for command in (.5,.75,1,2,10):
        assert math.isclose(ref.endurance(command,.2)[0],sum(ref.burn(command,.2)))
    a,time=leg(384400.,9000.,120.)
    assert .638 < ref.remaining(a,2*time)/ref.propellant < .64
    a,time=leg(138e6,345600.)
    assert .595 < ref.remaining(a,time)/ref.propellant < .596
    for reject in (lambda: jump(-1), lambda: jump(services_gw=801), lambda: ref.endurance(.5,services_gw=541), lambda: jump(reserve=1),
                   lambda: ref.remaining(11*G,1), lambda: ref.remaining(G,320000)):
        try:reject()
        except ValueError:continue
        raise AssertionError('Invalid load accepted')
    assert Load(0.).acceleration()==10
    assert math.isclose(crew.initial-ref.initial,27081.73,abs_tol=.02)
    for load in (ref,crew,upper,Load(6e5,3.e5)):
        for g in (.5,.75,1.,2.,10.,15.):
            for reserve in (0.,.2,1.):
                end=DRY+load.other+reserve*load.propellant
                edges=np.linspace(end,load.initial,12001)
                mass=(edges[:-1]+edges[1:])*.5
                force=np.minimum(MAX_FORCE,mass*min(g*G,LIMIT))
                duration=np.sum(2*JET_POWER*np.diff(edges)/force**2)
                assert math.isclose(sum(load.burn(g,reserve)),duration,rel_tol=7.e-9)
    print('Torch burn and acceleration limits agree in 72 numerical integrations.')


def clearances():
    import render, tank_art
    from kit import data
    from mathutils.bvhtree import BVHTree
    from collections import Counter
    from ramp_check import boxes,bvh
    render.exterior(True)
    render.interiors()
    # Accumulate one tree for the new installation. Check existing batches one
    # at a time to keep memory bounded even for the detailed native geometry.
    tanks = boxes(lambda path:path.startswith(tank_art.ROOT))
    tree = bvh(tanks)
    hits = Counter()
    for (path,mat,*_), (v,f,_) in data.items():
        if not v or not f or path.startswith(tank_art.ROOT):
            continue
        vs = np.array(v)*[1.,-1.,1.]
        lo,hi = vs.min(0),vs.max(0)
        if lo[2]>.01 and hi[2]<2.52 and lo[0]>-7.79 and hi[0]<7.79:
            continue
        obj = BVHTree.FromPolygons(vs.tolist(),f)
        for i,j in tree.overlap(obj):
            key = (tanks[2][i],path,mat)
            if key not in hits:
                print('Tank contact',key,vs[list(f[j])].mean(0).round(3),flush=True)
            hits[key]+=1
    assert not hits,hits
    # A conservative separating test per pair, accounting for services at
    # either end. Check x intervals at both stations of any shared span.
    from shapely.geometry import Polygon
    cells = register()['cells']
    for i,c in enumerate(cells):
        p = Polygon(c['polygon'])
        for d in cells[:i]:
            if c['high']+.088<d['low'] or d['high']+.088<c['low']:
                continue
            assert p.distance(Polygon(d['polygon']))>=.088,(c['id'],d['id'])
    print('All fitted banks clear each other and the assembled model.')


if __name__=='__main__':
    inventory()
    performance()
    report()
    if '--register' not in sys.argv:
        clearances()
