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
            assert math.isclose(totals['massKg'],1125390.661,abs_tol=.001)
    print('Both volume calculations agree for',len(cells),'installed tanks, each liner and jacket.')


def performance():
    # Integrate reciprocal mass flow numerically in equal mass slices. This
    # also checks the piecewise analytic burn on both sides of thrust limit.
    from propulsion import G, DRY, JET_POWER, LIMIT, MAX_FORCE, TORCH, Load, loads
    assert TORCH['units']==2 and MAX_FORCE==200.e6 and abs(LIMIT/G-10)<1e-12
    ref,crew,upper=loads()
    assert round(ref.acceleration(),2)==9.60
    assert round(crew.acceleration(),2)==9.47
    assert round(upper.acceleration(),2)==8.47
    assert 56 < ref.burn(10)[0] < 57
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
