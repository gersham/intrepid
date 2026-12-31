"""SC-07 pressure suit, made from Grab3D's CC0 lunar geologist.

The standing party and both locker banks use one set of material maps.
Pose the downloaded skin in metres before baking static meshes, so the
viewer needs no per-frame skeleton evaluation. The local face is +Y.
"""
from functools import lru_cache

import numpy as np

from kit import ASSETS, Matrix, V, X, Z, box, frame, geom, label, rot, tr
from share import shared

WEB = False
ASSET = ASSETS / 'crew'
FABRIC = 'surfaceSuit'
MAPS = ('base', 'normal', 'metalrough')


@lru_cache(None)
def mesh(live):
    resolution = 'live' if live else 'print'
    with np.load(ASSET / (resolution + '.npz'), allow_pickle=False) as arrays:
        return dict(arrays)


@lru_cache(None)
def pose(role, live):
    """Stationary work poses. A forearm turns around its relocated elbow."""
    m = mesh(live)
    joint = {name: V(p) for name, p in zip(m['names'], m['pivots'])}
    rig = {}
    identity = Matrix.Identity(4)
    locker = role == 'rack'
    yaw, pitch = {'rack': (0, 0), 'ramp': (20, -3), 'check': (-7, -18), 'guide': (22, 4)}[role]
    neck = V((0, .056, 1.551))
    for name in ('neck', 'Head', 'head_end', 'headfront'):
        rig[name] = tr(neck) @ rot(yaw) @ rot(pitch, 'X') @ tr(-neck)

    for side, s in (('Left', 1), ('Right', -1)):
        def aim(start, end, parent, target):
            a, b = joint[side + start], joint[side + end]
            p = parent @ a
            axis = (b-a).rotation_difference(V(target)-p)
            turn = tr(p) @ axis.to_matrix().to_4x4() @ tr(-a)
            rig[side + start] = turn
            return turn

        # Narrow the stance in the cradle. Keep the treads flat and stagger
        # the boots on the apron, with the weight on the downhill foot.
        stride = {'rack': 0, 'ramp': .122, 'check': -.054, 'guide': .094}[role] * s
        span = {'rack': .106, 'ramp': .158, 'check': .142, 'guide': .169}[role]
        thigh = aim('UpLeg', 'Leg', identity, (s*(span+.013), .135+.52*stride, .538))
        calf = aim('Leg', 'Foot', thigh, (s*span, .079+stride, .149))
        ankle = joint[side+'Foot']
        move = calf @ ankle - ankle
        move.z = 0
        foot = tr(ankle+move) @ rot(s*(17 if locker else 8)) @ tr(-ankle)
        rig[side + 'Foot'] = rig[side + 'ToeBase'] = foot

        if locker:
            elbow, hand = (.253*s, .027, 1.224), (.230*s, .130, .960)
        elif role == 'check':
            elbow, hand = (.299*s, .052, 1.236), (.186*s, .296, 1.196+.018*s)
        elif role == 'guide' and s == 1:
            elbow, hand = (.426, .110, 1.304), (.492, .298, 1.481)
        else:
            swing = -.090*s if role == 'ramp' else .016
            elbow, hand = (.309*s, .034+swing, 1.23), (.336*s, .135+2*swing, .928)
        arm = aim('Arm', 'ForeArm', identity, elbow)
        fore = aim('ForeArm', 'Hand', arm, hand)
        wrist = joint[side + 'Hand']
        # The wrist bearing turns the glove separately from the gauntlet.
        if role == 'check':
            tilt = rot(63, 'X') @ rot(27*s, 'Y')
        elif role == 'guide' and s == 1:
            tilt = rot(138, 'X')
        else:
            tilt = rot((8 if locker else 4)*s, 'Y')
        rig[side+'Hand'] = tr(fore @ wrist) @ tilt @ tr(-wrist)

    transforms = np.array([rig.get(n, identity) for n in m['names']])
    weights = m['weights'].astype(float)
    weights /= weights.sum(axis=1, keepdims=True)
    skin = np.einsum('ij,ijkl->ikl', weights, transforms[m['joints']])
    v = np.einsum('ijk,ik->ij', skin[:, :3, :3], m['position']) + skin[:, :3, 3]
    # Flatten the last few millimetres of sole travel so both boots bear.
    for side in (-1, 1):
        boot = v[:, 0] * side > 0
        v[boot, 2] -= v[boot, 2].min() * np.clip(1 - v[boot, 2]/.27, 0, 1)
    if locker:
        v *= (.911, .942, .942)
    return v, m['faces'], m['uv']


def draw(role):
    v, triangles, uv = pose(role, WEB)
    geom(v.tolist(), triangles.tolist(), FABRIC, uv=uv.tolist(), smooth=True)


def material(tree, surface):
    """Match the glTF base, tangent-space and packed G/B maps in Cycles."""
    base = tree.image(ASSET / 'base.jpg')
    normal = tree.image(ASSET / 'normal.jpg', non=True)
    channels = tree.make('SeparateColor')
    tree.set(channels, 0, tree.image(ASSET / 'metalrough.jpg', non=True))
    shader = tree.node('BsdfPrincipled', {
        'Base Color': base, 'Roughness': channels.outputs[1], 'Metallic': channels.outputs[2],
        'Normal': tree.node('NormalMap', {'Color': normal, 'Strength': .85})})
    tree.set(surface, 0, shader)


def badges(role, number, paint):
    """Flat ID overlays on the chest controller and backpack service flap."""
    from interior import fbox
    scale = (.911, .942, .942, 1) if role == 'rack' else (1, 1, 1, 1)
    with frame(m=Matrix.Diagonal(scale)):
        serial = f'{number:02d}'
        # The chest unit has a sloping upper shell. Fit the patch above the
        # controls, leaving both hose sockets clear of the sewn binding.
        with frame((0, .263, 1.416), pitch=10):
            fbox((0, 0, 0), .177, .055, .021, 'navy', .003, .008)
            label('INTREPID', (0, .0116, .005), .018, 'paint', X, Z, 1, .12, .148)
            for side in (-1, 1):
                box((side*.063, .011, -.016), (.032, .002, .005), 'safety')
            label('SC 07  /  '+serial, (0, .012, -.015), .0085, 'paint', X, Z, 1)
        with frame((0, -.286, 1.417), turn=180, pitch=4):
            fbox((0, 0, 0), .222, .168, .026, 'navy', .005, .015)
            label('INTREPID', (0, .014, .052), .024, 'paint', X, Z, 1, .13, .195)
            label(serial, (.025, .014, -.022), .082, 'paint', X, Z, 1, .065, .138)
            box((-.071, .014, -.020), (.017, .003, .088), 'safety')
            box((-.053, .014, -.020), (.007, .003, .088), paint)


# The quick coupling fits the circular port below the ship's patch. Keep
# the hose behind the sill edge and away from the forearm when it hangs.
PURGE = [(-.092, .312, 1.209), (-.092, .336, 1.188),
         (-.115, .332, 1.081), (-.177, .317, .969),
         (-.252, .293, .960), (-.300, .268, 1.035),
         (-.306, .252, 1.153), (-.306, .213, 1.201)]


def umbilical():
    from kit import Y, cyl, hose
    for y, r, depth, stock in [(.283, .024, .024, 'steel'),
                                (.298, .027, .013, 'safety'),
                                (.309, .019, .014, 'rubber')]:
        cyl((-.092, y, 1.209), r, depth, stock, Y, 12, .002)
    hose(PURGE, .0105, 'rubber', 10, 5)
    # A socket fixed to the inboard face of the vertical rail.
    box((-.308, .168, 1.201), (.046, .063, .087), 'iron', .005)
    cyl((-.306, .204, 1.201), .020, .018, 'steel', Y, 12, .002)
    cyl((-.306, .213, 1.201), .015, .009, 'safety', Y, 12, .001)


def suit(p, turn=0, number=1, paint='chalk'):
    with frame(p, turn=turn):
        shared('Survey pressure suit', lambda: draw('rack'))
        badges('rack', number, paint)
        shared('Suit purge line', umbilical)
