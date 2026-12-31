"""Check freight envelopes against the fitted ship, in assembled metres.

Fixed faces are clipped against complete straight-line cargo sweeps. The
transfer sequence, including tier order and coupling, is checked independently
in the viewer with its actual animation functions.
"""
import os
import math
import numpy as np
import kit
from kit import SHIP
import freight
from cargo_hatches import PIVOTS, SWING
from hold_check import clipped
from ramp_check import boxes
import render


def ensure_clear(label, mesh, limits):
    vertices, faces, materials = mesh
    errors = {}
    for low, high in limits:
        lo, hi = np.asarray(low), np.asarray(high)
        reject = np.packbits(np.hstack((vertices < lo, vertices > hi)), axis=1)[:, 0]
        for face, material in zip(faces, materials):
            outside = 255
            for i in face:
                outside &= reject[i]
                if not outside:
                    break
            if not outside and material not in errors:
                poly = clipped(vertices[list(face)], lo, hi)
                if poly:
                    errors[material] = np.mean(poly, axis=0).round(4).tolist()
    assert not errors, (label, errors)
    print(label, len(limits), 'clear prisms')


def fixed(opened):
    def fixed_part(name):
        return name not in PIVOTS and not name.startswith('Load / ')
    mesh = boxes(fixed_part, [-8.40, 59.8, -5.01], [8.40, 88, 3.37])
    v, f, labels = mesh
    for name, pivot in PIVOTS.items():
        p, faces, tags = boxes(lambda part: part == name)
        a = math.copysign(SWING, pivot[0]) if opened else 0
        c, s = math.cos(a), math.sin(a)
        q = (p-pivot) @ np.array([[c,-s,0], [s,c,0], [0,0,1]]) + pivot
        f.extend(tuple(i+len(v) for i in face) for face in faces)
        labels.extend(tags)
        v = np.vstack((v,q))
    return v, f, labels


def check():
    os.environ['INTREPID_CARGO'] = 'freight'
    render.exterior(False)
    render.interiors()
    assert not any(k[0].startswith(freight.APC) for k in kit.data)
    cfg = SHIP['freight']
    deck, ground = SHIP['bayElevation'], SHIP['groundElevation']
    width, length, height = cfg['box']
    w, l = width/2, length/2
    bottom = deck + cfg['seat']
    top = deck + 2*(cfg['seat'] + height)
    carry = top + cfg['carry']
    mid = (SHIP['bayWidth']/2+SHIP['cargoEdge'])/2
    start, end = cfg['centre']['stations']
    pickup = cfg['side']['pickup']
    assert math.isclose(SHIP['bayHeight'], 6.60)
    assert math.isclose(top-deck, 5.302)
    assert abs(2*freight.HX-2.259)<1e-6 and abs(2*freight.HY-5.853)<1e-6
    assert len({r['slot'] for r in freight.RIG.values() if r['role']=='seat'})==12
    stowed, routes = [], []
    for name, rule in freight.RIG.items():
        role = rule['role']
        if role not in ('seat', 'lower', 'upper', 'spreader'):
            continue
        x,z,y = rule['pivot']
        v,_,_ = boxes(lambda p:p==name)
        lo,hi = v.min(axis=0), v.max(axis=0)
        if role=='spreader':
            depth = cfg['centre' if rule['bay']=='C' else 'side']['hoist']
            assert lo[2] >= deck + SHIP['bayHeight'] - depth - .0001
            assert hi[2] < deck + SHIP['bayHeight']
        elif role=='seat':
            assert hi[2] - rule['rise'] < deck
            assert abs(z-deck) < .0001
            for u,t in freight.CORNERS:
                p = v[(np.abs(v[:,0]-x-u)<.083) & (np.abs(v[:,1]-y-t)<.091)]
                assert len(p) and abs(p[:,2].max()-deck-.125)<.0001, name
        else:
            assert np.max(np.abs(v[:,:2]-[x,y]),axis=0)[0] <= w+.002, (name,lo,hi)
            assert abs(hi[2]-z-height)<.0001
            if role=='lower':
                assert abs(z-bottom)<.0001
                stowed.append(([x-w,y-l,bottom],[x+w,y+l,top]))
            else:
                assert abs(z+height-top)<.0001
    assert len(stowed)==12
    ensure_clear('Stowed with side hatches sealed',fixed(False),stowed)
    # Side cranes lift outside the ship and carry in above both tiers.
    for side in (-1,1):
        x=mid*side
        routes.extend([([x-w,pickup-l,ground+.005],[x+w,pickup+l,carry]),
                       ([x-w,cfg['side']['stations'][0]-l,bottom],[x+w,pickup+l,carry])])
    reach = max(cfg['centre']['lanes'])+w
    # The level sled travels beneath the brow with one box. The bridge
    # moves sideways only after the trailing edge clears the ramp sill.
    from_sled = deck+cfg['carrier']['jacking']
    routes.extend([([-w,end-l,from_sled],[w,pickup+l,from_sled+height]),
                   ([-reach,start-l,bottom],[reach,end+l,carry])])
    ensure_clear('Loaded travel, side hatches and lower ramp open',fixed(True),routes)
    print('12 lower and 12 upper containers, 48 deck pins and 48 tier locks.')


if __name__=='__main__':
    check()
