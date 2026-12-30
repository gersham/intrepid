"""Record eye and facing at the point where each cushion is fitted.

Only the navigation bake enables this collector. A scene can be rebuilt in
different poses without accumulating stale seats in the Blender session.
"""
import math

import kit

seats = None


def start():
    global seats
    seats = {}


def register(kind, title, eye, facing=(0, -1, 0), *, number=None, fitting=None, pitch=-.14):
    if seats is None:
        return
    if number is None:
        number = 1 + sum(1 for s in seats.values() if s['kind'] == kind)
    key = kind if kind in ('captain', 'helm', 'operations') else f'{kind}{number:02}'
    if key in seats:
        raise ValueError('Duplicate seat ' + key)
    p = kit.MAT @ kit.V(eye)
    d = kit.MAT.to_3x3() @ kit.V(facing)
    if math.hypot(d.x, d.y) < .001:
        raise ValueError('Invalid facing for ' + key)
    # Model xy is across and aft. Three.js uses y for height.
    seats[key] = dict(id=key, kind=kind, title=title,
                      eye=[round(t, 4) for t in (p.x, p.z, p.y)],
                      yaw=round(math.atan2(d.x, -d.y), 6), pitch=pitch)
    if fitting:
        seats[key]['fitting'] = fitting
