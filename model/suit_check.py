"""Check both suit resolutions, each pose and the real locker instances."""
import numpy as np

import atelier_suit as suits
from mathutils.bvhtree import BVHTree
import eva
import kit
import share


def check_pose(role, live):
    v, faces, uv = suits.pose(role, live)
    assert v.shape[0] == len(uv) and faces.shape[1] == 3
    assert np.isfinite(v).all() and np.isfinite(uv).all()
    assert faces.max() < len(v) and len(faces) <= (40000 if live else 74000)
    for s in (-1, 1):
        foot = v[v[:, 0] * s > 0, 2]
        assert abs(foot.min()) < .0001, (role, live, s, foot.min())
    if role == 'rack':
        # From the inside of the mullions, back rail and overhead lamp.
        assert np.max(np.abs(v[:, 0])) < .308
        assert -.255 < v[:, 1].min() + .032 < -.226
        assert v[:, 1].max() + .032 < .34
        assert v[:, 2].max() + .224 < 2.04
    elif role == 'guide':
        assert np.any((v[:, 0] > .42) & (v[:, 2] > 1.53))
    elif role == 'check':
        for s in (-1, 1):
            hand = v[(v[:, 1] > .38) & (v[:, 0]*s > .10)]
            assert len(hand) > 30 and hand[:, 1].max() > .48
    # The identification patches must sit on the hard shell.
    surface = BVHTree.FromPolygons(v, faces, all_triangles=True)
    for side, y, z in ((1, .263, 1.416), (-1, -.286, 1.417)):
        scale = .942 if role == 'rack' else 1.
        hit = surface.ray_cast((0, side, scale*z), (0, -side, 0))[0]
        assert hit and abs(hit.y - y*scale) < .010, (role, live, side, hit)


def check_banks():
    suits.WEB = share.WEB = True
    share.reset()
    for s in (-1, 1):
        eva.ready(s)
    copies = [(proto, room, transform) for proto, room, transform in share.INSTANCES
              if proto.endswith(' / Survey pressure suit')]
    assert len(copies) == 8 and len({k for k, _, _ in copies}) == 1
    for side in ('Port', 'Starboard'):
        cradles = [m for _, room, m in copies if side+' EVA' in room]
        assert len(cradles) == 4
        stations = sorted(m.translation.y for m in cradles)
        assert np.allclose(np.diff(stations), .69, atol=1e-5)
        for m in cradles:
            p = m.translation
            assert np.isclose(p.z, .224)
            assert abs((m @ kit.Y).x) < abs(p.x), 'face the aisle'


if __name__ == '__main__':
    for live in (False, True):
        for role in ('rack', 'ramp', 'check', 'guide'):
            check_pose(role, live)
    check_banks()
    print('Surface party • three postures, two resolutions and eight cradles on one suit mesh')
