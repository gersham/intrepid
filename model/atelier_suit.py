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

    v = deform(m, rig)
    # Flatten the last few millimetres of sole travel so both boots bear.
    for side in (-1, 1):
        boot = v[:, 0] * side > 0
        v[boot, 2] -= v[boot, 2].min() * np.clip(1 - v[boot, 2]/.27, 0, 1)
    if locker:
        v *= (.911, .942, .942)
    return v, m['faces'], m['uv']


def deform(m, rig):
    transforms = np.array([rig.get(n, Matrix.Identity(4)) for n in m['names']])
    weights = m['weights'].astype(float)
    weights /= weights.sum(axis=1, keepdims=True)
    skin = np.einsum('ij,ijkl->ikl', weights, transforms[m['joints']])
    return np.einsum('ijk,ik->ij', skin[:, :3, :3], m['position']) + skin[:, :3, 3]


@lru_cache(None)
def operator_pose(bike, steer=0):
    """Solve the arms with both hands attached to their grips."""
    m = mesh(True)
    joints = {name: V(p) for name, p in zip(m['names'], m['pivots'])}
    # The operator in the loader uses the short suit and a seat-fed life
    # support pack. The trail suit carries its own air behind the shoulders.
    scale = .945 if bike else .801
    centre = V((0, .09, .94))
    seat = V((0, -.205, .875) if bike else (0, .091, 1.808))
    torso = tr(seat) @ rot(-18 if bike else -5, 'X') @ Matrix.Scale(scale, 4) @ tr(-centre)
    rig = dict.fromkeys(m['names'], torso)
    neck = V((0, .056, 1.551))
    for name in ('neck', 'Head', 'head_end', 'headfront'):
        rig[name] = torso @ tr(neck) @ rot(12 if bike else 2, 'X') @ tr(-neck)
    if bike:
        # The stem is raked through the fork crown. Use that same axis for
        # the hands, then solve each elbow outwards with fixed bone lengths.
        pivot = V((0, .392, 1.069))
        bars = tr(pivot) @ Matrix.Rotation(steer, 4, V((0, -.339, .738))) @ tr(-pivot)

    for side, s in (('Left', 1), ('Right', -1)):
        def fit(name, child, start, end):
            a, b = joints[side+name], joints[side+child]
            d = b-a
            turn = d.rotation_difference(end-start).to_matrix().to_4x4()
            length = Matrix.Scale((end-start).length / (scale*d.length), 4, d.normalized())
            rig[side+name] = tr(start) @ turn @ length @ Matrix.Scale(scale, 4) @ tr(-a)

        hip = torso @ joints[side+'UpLeg']
        shoulder = torso @ joints[side+'Arm']
        if bike:
            knee, boot = V((.193*s,.163,.741)), V((.196*s,-.107,.488))
            wrist = bars @ V((.292*s,.223,1.101))
            axis = wrist - shoulder
            reach = axis.length
            axis.normalize()
            pole = V((.96*s, -.5, -.7))
            pole = (pole - axis * pole.dot(axis)).normalized()
            upper, lower = .289, .256
            assert abs(upper-lower) < reach < upper+lower
            along = (reach**2 + upper**2 - lower**2) / (2*reach)
            elbow = shoulder + axis*along + pole*(upper**2 - along**2)**.5
        else:
            knee, boot = V((.124*s,.363,1.792)), V((.128*s,.332,1.605))
            elbow, wrist = V((.202*s,.053,2.078)), V((.222*s,.135,2.066))
        fit('UpLeg', 'Leg', hip, knee)
        fit('Leg', 'Foot', knee, boot)
        fit('Arm', 'ForeArm', shoulder, elbow)
        fit('ForeArm', 'Hand', elbow, wrist)
        for name, target, angle, joint in [('Foot',boot,0,'Foot'), ('ToeBase',boot,0,'Foot'),
                                           ('Hand',wrist,76,'Hand')]:
            rig[side+name] = tr(target) @ rot(angle, 'X') @ Matrix.Scale(scale,4) @ tr(-joints[side+joint])
        if bike:
            rig[side+'Hand'] = bars @ tr((.292*s,.223,1.101)) @ rot(93,'X') @ Matrix.Scale(scale,4) @ tr(-joints[side+'Hand'])
    v = deform(m, rig)
    if not bike:
        v[:,1] = np.maximum(v[:,1], -.106)
    return v, torso


STEERING = (-.58, -.29, .29, .58)


@lru_cache(None)
def steering_offsets():
    """Relative glTF shapes, in the suit's original vertex order."""
    straight = operator_pose(True)[0]
    return np.hstack([(operator_pose(True, angle)[0]-straight)[:, (0,2,1)]
                      for angle in STEERING]).astype('<f4')


def seated(bike):
    """Fit the pressure suit to the pegs and bars or the loader's twin sticks."""
    m = mesh(True)
    v, torso = operator_pose(bike)
    geom(v.tolist(), m['faces'].tolist(), FABRIC, uv=m['uv'].tolist(), smooth=True)
    if bike:
        with frame(m=torso):
            badges('trail', 1, 'safety')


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
