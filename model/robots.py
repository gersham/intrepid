"""Intrepid service machines. Each entry draws one stationary, docked unit.

Coordinates are local metres. The face of the rack looks along +Y. The H6
and D8 marks identify interchangeable equipment families, not hull numbers.
"""
from interior import *
import kit
from atelier import rounded, rect, slot, louvre, offset, np
from shells import *

__all__ = ('humanoid', 'spider', 'spares', 'history', 'forearm')


def _mark(text, x, y, z, h, mat='paint', width=1):
    label(text, (x, y, z), h, mat, X, Z, 1, .105, width)


def _wheel(p, r, w, trim='rim', n=12):
    """Sealed joint motor: a turned housing, a clamp ring and a recessed output hub."""
    p = V(p)-X*(.5*w)
    k = .10*r
    lathe(p, [(0, r-k), (k, r), (k*1.3, r), (w-k*1.3, r), (w-k, r), (w, r-k), (w, r-k*1.4)], 'iron', X, 26)
    for q in (.30, .70):
        ring(p+X*(w*q), r*1.012, r*.96, w*.035, 'black', X, 26)
    q = p+X*w
    lathe(q, [(-.002, r*.86), (r*.075, r*.86), (r*.10, r*.83), (r*.10, r*.80), (r*.10, r*.64), (r*.055, r*.61),
              (r*.055, r*.2)], trim, X, 26)
    lathe(q, [(r*.05, r*.50), (r*.12, r*.50), (r*.145, r*.46), (r*.145, r*.2)], 'black', X, 20)
    for j in range(6):
        t = tau*j/6
        kit.cyl(q+X*(r*.108)+(Y*cos(t)+Z*sin(t))*r*.725, r*.055, r*.03, 'void', X, 6)
    kit.cyl(q+X*(r*.155), r*.16, r*.03, 'nickel', X, 6)


def _ram(a, b, r, sleeve='steel', collar='brass', n=8):
    """Rod, barrel and gland. The rod end is at b."""
    a, b = V(a), V(b)
    c = a.lerp(b, .61)
    tube(a, c, r, sleeve, n)
    tube(a.lerp(b, .55), a.lerp(b, .64), r*1.13, collar, n)
    tube(c, b, r*.59, 'nickel', n)


def _optic(p, r, n, bezel, lamp=True):
    """Machined barrel with a dark coated front element and a hairline ring lamp."""
    p = V(p)
    n = max(n, 18)
    lathe(p, [(-.42*r, r*.97), (.06*r, r*.97), (.13*r, .92*r), (.13*r, .88*r), (.13*r, .80*r),
              (.02*r, .75*r), (.02*r, .1*r)], bezel, Y, n)
    orb(p+Y*(.02*r), (.73*r, .17*r, .73*r), 'visor', n, 8)
    if lamp:
        ring(p + Y*(r*.137), .872*r, .836*r, .012*r, 'led', Y, n)


def _cradle():
    # Folded spine and replaceable outer rails. Open space around the limbs
    # leaves the rear harness and the release catches visible from the aisle.
    fbox((0, .0235, 1.076), .688, 2.104, .046, 'black', 0, .078)
    for z in (.207, 1.058, 1.945):
        box((0, .004, z), (.609, .008, .057), 'rubber')
    fbox((0, .049, 1.059), .595, 1.988, .015, 'resin', 0, .086)
    fbox((0, .059, 1.130), .454, 1.775, .017, 'carbon', 0, .090)
    fbox((0, .075, 1.036), .145, 1.734, .043, 'steel', 0, .039)
    for side in (-1, 1):
        with frame(mirror=side):
            fbox((.322, .070, 1.049), .065, 1.957, .104, 'iron', 0, .027)
            fbox((.322, .122, 1.026), .040, 1.788, .012, 'blueblk', 0, .014)
            box((.335, .129, 1.041), (.005, .005, 1.705), 'rim')
            box((.311, .130, 1.514), (.007, .005, .381), 'dim')
            for z in (.174, .747, 1.360, 1.907):
                fbox((.324, .132, z), .056, .066, .025, 'metal', 0, .010)
                cyl((.324, .147, z), .010, .007, 'black', Y, 6)
            fbox((.261, .069, .935), .035, 1.649, .044, 'metal', 0, .012)
            box((.261, .092, .924), (.013, .009, 1.551), 'void')
            for z in (.391, .949, 1.516):
                # Sliding restraint shoes in a T-track.
                fbox((.255, .106, z), .072, .108, .054, 'steel', 0, .015)
                box((.229, .137, z), (.083, .049, .062), 'black', 0, .011)
                box((.207, .162, z), (.046, .008, .046), 'grip')
                box((.271, .135, z), (.012, .008, .054), 'safety')
            bar((.232, .137, .391), (.109, .169, .391), .032, .046, 'steel')
            cyl((.109, .190, .391), .029, .060, 'iron', Y, 10)
            cyl((.109, .218, .391), .032, .019, 'rubber', Y, 10)
            for z in (.366, .975, 1.486):
                for j in range(3):
                    box((.314, .130, z+j*.015), (.014-j*.003, .004, .003), 'tile')
            # Heel blocks, induction shoes and wheel stops on separate skids.
            box((.116, .268, .020), (.213, .528, .040), 'iron', 0, .041)
            box((.116, .332, .047), (.182, .409, .020), 'black', 0, .028)
            box((.116, .334, .064), (.154, .347, .016), 'grip', 0, .028)
            box((.116, .141, .078), (.167, .100, .118), 'steel', 0, .019)
            fbox((.116, .191, .100), .139, .066, .031, 'rubber', 0, .015)
            for x in (.037, .195):
                box((x, .325, .062), (.007, .286, .014), 'brass')
            box((.116, .513, .044), (.124, .018, .009), 'safety')
            for j in range(3):
                box((.080+j*.019, .533, .020), (.012, .003, .005), 'tealL')
            # Two insulated saddles behind the shoulder blades.
            cyl((.113, .133, 1.450), .061, .137, 'iron', Y, 12)
            cyl((.113, .193, 1.450), .058, .036, 'rubber', Y, 12)
            box((.114, .117, 1.034), (.121, .148, .104), 'steel', 0, .024)
            tube((.114, .183, 1.034), (.114, .244, 1.034), .039, 'brass', 10, .032)

    # The overhead converter has a fused isolator on one side, a vented
    # rectifier on the other and a pair of keyed leads to the cervical dock.
    fbox((0, .095, 2.019), .706, .228, .182, 'iron', 0, .046)
    fbox((0, .179, 2.008), .661, .151, .047, 'metal', 0, .031)
    fbox((0, .201, 2.011), .606, .102, .030, 'black', 0, .016)
    _mark('H6   /   CHARGE', .046, .217, 2.010, .037, 'paint', .375)
    for k in range(5):
        box((-.269 + .017*k, .218, 2.011), (.010, .004, .037), 'tealL' if k else 'iron')
    for x in (-.274, .274):
        box((x, .188, 1.944), (.067, .035, .015), 'safety')
    fbox((.225, .108, 1.795), .141, .222, .113, 'navy', 0, .025)
    fbox((.225, .166, 1.795), .111, .191, .014, 'black', 0, .017)
    for j in range(6):
        box((.225, .178, 1.826 + .011*j), (.073, .016, .004), 'metal')
    for x in (.203, .247):
        cyl((x, .178, 1.750), .017, .026, 'rim', Y, 10)
        cyl((x, .192, 1.750), .013, .012, 'void', Y, 10)
        for dx, dz in ((-.005, .004), (.005, .004), (0, -.005)):
            cyl((x+dx, .199, 1.75+dz), .0028, .006, 'gold', Y, 6)
    fbox((-.226, .108, 1.808), .126, .210, .115, 'metal', 0, .017)
    fbox((-.226, .169, 1.809), .105, .181, .018, 'carbon', 0, .011)
    cyl((-.226, .185, 1.834), .041, .022, 'safety', Y, 12)
    cyl((-.226, .199, 1.834), .029, .026, 'red', Y, 12)
    with frame((-.226, .217, 1.834), roll=33):
        fbox((0, 0, 0), .017, .059, .019, 'ember', 0, .005)
    _mark('ISO', -.226, .180, 1.754, .014)
    for side in (-1, 1):
        with frame(mirror=side):
            cyl((.129, .150, 1.937), .025, .069, 'black', Z, 12)
            cyl((.129, .150, 1.907), .021, .025, 'brass', Z, 10)
            hose([(.129, .15, 1.905), (.144, .17, 1.860), (.142, .182, 1.765),
                  (.112, .190, 1.687), (.065, .191, 1.646), (.045, .221, 1.631)],
                 .011, 'safety' if side > 0 else 'grip', 7, 3)
            tube((.065, .191, 1.646), (.044, .222, 1.631), .017, 'iron', 8)
            cyl((.044, .238, 1.631), .021, .046, 'brass', Y, 10)
            cyl((.044, .260, 1.631), .024, .016, 'black', Y, 10)


# Sections shared by the cores and the covers that wrap them.
HEAD = ((.000, 0, .020, .086, .100), (.030, 0, .012, .124, .146), (.085, 0, .002, .156, .184),
        (.140, 0, -.004, .162, .192), (.182, 0, -.010, .140, .166), (.212, 0, -.016, .078, .098))
CHEST = ((1.249, 0, .284, .205, .160), (1.290, 0, .287, .262, .200), (1.390, 0, .287, .352, .240),
         (1.480, 0, .280, .384, .232), (1.545, 0, .274, .330, .196), (1.590, 0, .276, .205, .150))
PELVIS = ((.925, 0, .284, .100, .120), (.975, 0, .285, .255, .170), (1.030, 0, .286, .305, .192),
          (1.075, 0, .283, .275, .172), (1.100, 0, .281, .210, .145))
DELTOID = ((1.440, .246, .284, .098, .120), (1.478, .244, .284, .138, .164), (1.525, .236, .283, .148, .172),
           (1.562, .223, .281, .126, .148), (1.588, .212, .280, .070, .084))
BICEP = ((1.268, .243, .262, .078, .092), (1.310, .241, .266, .096, .116), (1.375, .237, .272, .108, .132),
         (1.440, .234, .278, .094, .114))
FOREARM = ((-.238, 0, 0, .060, .062), (-.190, 0, .000, .076, .082), (-.110, 0, .002, .102, .112),
           (-.062, 0, .000, .098, .106), (-.040, 0, .000, .074, .080))
THIGH = ((.652, .108, .312, .096, .108), (.710, .107, .314, .122, .140), (.800, .105, .304, .154, .172),
         (.880, .101, .289, .162, .176), (.940, .099, .280, .120, .140))
SHIN = ((.205, .105, .277, .068, .074), (.270, .106, .283, .080, .090), (.370, .107, .288, .110, .128),
        (.450, .109, .291, .130, .152), (.520, .110, .300, .112, .130))


def _head():
    # Bellows neck between two pushrods, then a yaw ring and the pitch gimbal.
    lathe((0, .289, 1.588), [(0, .066), (.006, .070), (.014, .070), (.018, .064), (.018, .05)], 'steel', Z, 26)
    pleat = [(.012, .044)]
    for j in range(5):
        pleat += [(.018+j*.0125, .051), (.0243+j*.0125, .043)]
    lathe((0, .291, 1.590), pleat, 'rubber', Z, 24)
    for s in (-1, 1):
        _ram((s*.063, .302, 1.600), (s*.047, .322, 1.690), .0095, 'steel', n=10)
        _ram((s*.052, .247, 1.600), (s*.040, .262, 1.690), .008, 'iron', n=10)
    with frame((0, .291, 1.665), turn=-5, pitch=-4):
        form('carbon', *HEAD, n=36, roll=.018)
        pos = surf(*HEAD)
        # One continuous wrapped visor. All the optics sit behind and through it.
        panel(pos, [(-.094, .076), (-.040, .066), (.040, .066), (.094, .076), (.100, .122),
                     (.084, .139), (-.084, .139), (-.100, .122)], 'sensor', .0050, .014, step=.012)
        # Cranial cover: a brow line that dips over the visor and wraps past the ears.
        panel(pos, [(-.150, .150), (-.092, .150), (-.074, .148), (.074, .148), (.092, .150), (.150, .150),
                     (.112, .193), (.052, .2015), (-.052, .2015), (-.112, .193)], 'porcelain', .0095, .010, step=.012)
        form('porcelain', (.186, 0, -.0105, .146, .172), (.205, 0, -.014, .114, .138), (.219, 0, -.017, .050, .066),
              n=36, roll=.012)
        # Jaw covers meet the cheek under the visor, split by a small voice grille.
        for s in (-1, 1):
            with frame(mirror=s):
                panel(pos, [(.0225, .011), (.046, .017), (.094, .050), (.100, .066), (.044, .056), (.0225, .054)],
                       'shell', .0075, .006, step=.012)
                _wheel((.079, -.012, .104), .034, .018, 'rim')
                ring((.0905, -.012, .104), .0385, .0345, .010, 'porcelain', X, 26, .001)
                # Rear data blade, with a status lamp on its trailing edge.
                bar((.079, -.045, .080), (.071, -.068, .162), .010, .020, 'iron', .002)
                box((.0805, -.060, .138), (.003, .006, .022), 'tealL')
                tube((.044, .066, .010), (.073, .004, .086), .0045, 'rim', 8)
        panel(pos, [(-.0185, .012), (.0185, .012), (.0185, .054), (-.0185, .054)], 'metal', .0055, .005,
               [slot(0, .021+j*.0075, .024, .0036) for j in range(4)], .012)
        # The main camera sits to one side. A ranging head, a thermal eye and a
        # structured light source share the other, so it reads as an instrument.
        for u, v, r, trim in ((.036, .1025, .0200, 'metal'), (-.029, .1100, .0095, 'rim'),
                              (-.053, .1045, .0095, 'brass'), (-.040, .0905, .0050, 'rim')):
            p, x, z, q = on(pos, u, v, .003)
            with frame(p, m=basis(x, q, z)):
                _optic((0, 0, 0), r, 20, trim, r > .015)
        p, x, z, q = on(pos, -.041, .1255, .0058)
        with frame(p, m=basis(x, q, z)):
            box((0, 0, 0), (.026, .002, .0020), 'tealL')
        p, x, z, q = on(pos, 0, .166, .0100)
        with frame(p, m=basis(x, q, z)):
            box((0, 0, 0), (.0105, .003, .034), 'safety')


def _trunk():
    # Pelvic casting under wrapped iliac covers and a central service plate.
    form('iron', *PELVIS, n=36, roll=.014)
    hip = surf(*PELVIS)
    panel(hip, [(-.026, .955), (.026, .955), (.043, 1.026), (.032, 1.072), (-.032, 1.072), (-.043, 1.026)],
           'shell', .012, .010)
    p, x, z, q = on(hip, 0, 1.034, .012)
    with frame(p, m=basis(x, q, z)):
        sbox((0, .001, 0), .046, .015, .006, 'black', .005, .0015)
        box((0, .005, 0), (.030, .002, .004), 'safety')
    for s in (-1, 1):
        with frame(mirror=s):
            panel(hip, [(.052, 1.030), (.060, 1.000), (.105, 1.018), (.180, 1.024), (.186, 1.066), (.120, 1.082), (.044, 1.079)],
                   'porcelain', .011, .011)
            bolt(hip, .072, 1.060, .0115)
            bolt(hip, .165, 1.050, .0115)
            _wheel((.102, .283, .983), .064, .119, 'titanium')
    # Flexible waist. A pleated boot covers the spine and three floating lames
    # guard it in front. The lift rams and lines stay exposed at the flanks.
    rows = [(1.082, .084), (1.090, .092)]
    for j in range(9):
        z = 1.096+j*.0172
        w = .087+.010*abs(j-4)/4
        rows += [(z, w), (z+.0050, w+.0035), (z+.0086, w+.0040), (z+.0122, w+.0035), (z+.0150, w-.004)]
    lathe((0, .282, 0), rows+[(1.256, .098), (1.262, .090)], 'rubber', Z, 30)
    waist = surf((1.08, 0, .282, .206, .200), (1.17, 0, .282, .190, .190), (1.26, 0, .284, .212, .204), p=2.1)
    for j in range(3):
        z = 1.112+j*.047
        w = .050+.007*j
        panel(waist, [(-w+.008, z), (w-.008, z), (w, z+.036), (.012, z+.040), (-.012, z+.040), (-w, z+.036)],
               'shell' if j else 'metal', .011+.002*j, .007, base=.004)
        for s in (-1, 1):
            p, x, y, q = on(waist, s*(w-.020), z+.020, .0116+.002*j)
            kit.cyl(p, .0032, .003, 'void', q, 6)
    for s in (-1, 1):
        with frame(mirror=s):
            _ram((.118, .306, 1.062), (.108, .329, 1.284), .0155, n=12)
            _ram((.098, .226, 1.070), (.128, .246, 1.300), .0135, 'iron', n=12)
            hose([(.126, .262, 1.064), (.136, .246, 1.130), (.130, .246, 1.215), (.140, .254, 1.298)], .0075, 'cu', 8, 4)
            hose([(.133, .284, 1.056), (.146, .270, 1.132), (.141, .274, 1.211), (.150, .290, 1.296)], .0085, 'black', 8, 4)
    # Thoracic tub. The breast, flank and shoulder covers all follow its section.
    form('navy', *CHEST, n=44, steps=4, roll=.018)
    pos = surf(*CHEST)
    for s in (-1, 1):
        with frame(mirror=s):
            panel(pos, [(.019, 1.402), (.052, 1.380), (.118, 1.396), (.166, 1.440), (.176, 1.492),
                         (.140, 1.538), (.060, 1.552), (.019, 1.535)], 'porcelain', .0125, .014, step=.018)
            panel(pos, [(.036, 1.284), (.098, 1.293), (.158, 1.366), (.158, 1.418), (.122, 1.381), (.052, 1.364), (.040, 1.346)],
                   'metal', .0085, .009, [slot(.090+.012*j, 1.318+.015*j, .046, .0065, .30) for j in range(3)], .018)
            panel(pos, [(.184, 1.330), (.262, 1.316), (.276, 1.440), (.200, 1.424)], 'shell', .009, .012,
                   louvre(.232, 1.366, .046, .050, 4))
            for u, v in ((.156, 1.452), (.034, 1.520), (.044, 1.398)):
                bolt(pos, u, v, .0128)
            # Lifting eye let into the trapezius plate.
            form('metal', (1.545, .096, .276, .120, .150), (1.570, .092, .277, .096, .132), (1.588, .086, .279, .058, .094), roll=.010)
            ring((.100, .270, 1.589), .014, .0085, .008, 'steel', Y, 18, .001)
            if s > 0:
                decal('H6', pos, .100, 1.468, .0131, .042, 'ink')
                panel(pos, [(.050, 1.514), (.128, 1.512), (.140, 1.526), (.060, 1.531)], 'safety', .0135, .003, step=.02, base=.010)
            else:
                p, x, z, q = on(pos, .098, 1.476, .0128)
                with frame(p, m=basis(x, q, z)):
                    sbox((0, .002, 0), .078, .036, .007, 'black', .007, .002)
                    box((0, .0062, .006), (.060, .0016, .005), 'tealL')
                    for j in range(5):
                        box((-.024+j*.012, .0062, -.008), (.008, .0016, .0028), 'dim' if j > 2 else 'tealL')
    # Sternum channel with a service light over the charging receptacle.
    p, x, z, q = on(pos, 0, 1.470, 0)
    with frame(p, m=basis(x, q, z)):
        sbox((0, .003, 0), .022, .118, .008, 'black', .006, .002)
        box((0, .0078, .008), (.0035, .0018, .078), 'led')
    p, x, z, q = on(pos, 0, 1.334, 0)
    with frame(p, m=basis(x, q, z)):
        lathe((0, -.004, 0), [(0, .043), (.012, .043), (.016, .039), (.016, .036), (.016, .033), (.007, .030), (.007, .01)], 'steel', Y, 30)
        ring((0, .0125, 0), .0325, .0285, .004, 'brass', Y, 30)
        cyl((0, .006, 0), .024, .012, 'black', Y, 16)
        for u, v in ((-.010, .006), (.010, .006), (0, -.011)):
            kit.cyl((u, .0125, v), .0042, .006, 'gold', Y, 8)


def _hand():
    # Palm faces +Y with the index on +X. Each digit has its own reach and curl,
    # sealed knuckles and a rubber pad on every phalanx.
    lathe((0, 0, -.022), [(0, .021), (.004, .025), (.016, .025), (.020, .022)], 'black', Z, 20)
    limb([((0, .001, -.014), .046, .034, .42), ((0, .000, -.044), .070, .038, .42), ((0, .000, -.074), .084, .034, .42),
          ((0, .002, -.098), .078, .026, .42)], 'iron', X, steps=3, seg=3, ends=.35)
    # Knuckle guard on the back of the hand.
    with frame(turn=180):
        back = surf((-.10, 0, 0, .088, .038), (-.03, 0, 0, .064, .042), p=3)
        panel(back, [(-.034, -.092), (.034, -.092), (.029, -.046), (.018, -.034), (-.018, -.034), (-.029, -.046)],
               'porcelain', .006, .007, step=.02, bevel=.002)
    limb([((0, .019, -.040), .036, .008, .45), ((0, .019, -.084), .062, .008, .45)], 'grip', X, steps=2, seg=2)
    for j, (x, dz, length, curl) in enumerate((
            (-.0315, .002, .066, .66), (-.0105, -.002, .080, .54),
            (.0105, -.002, .086, .45), (.0315, .002, .077, .33))):
        p = V((x, .002, -.098+dz))
        for k, f in enumerate((.46, .31, .23)):
            angle = curl*(.42+k*.88)
            q = p+V((x*.050, sin(angle)*length*f, -cos(angle)*length*f))
            r = (.0088-k*.0009)*(.90 if j == 0 else 1)
            kit.cyl(p, r*.98, r*2.05, 'black', X, 10)
            kit.cyl(p, r*.42, r*2.2, 'rim', X, 8)
            d = (q-p).normalized()
            limb([(p+d*r*.45, r*1.72, r*1.80, .45), (q-d*r*(.45 if k < 2 else -.25), r*(1.60 if k < 2 else 1.25), r*(1.66 if k < 2 else 1.2), .45)],
                 'shell' if k != 1 else 'metal', X, steps=2, seg=2, ends=.45, roll=(0, .25, .7))
            off = V((0, cos(angle), sin(angle)))*r*.86
            bar(p.lerp(q, .30)+off, p.lerp(q, .86)+off, r*1.05, .0030, 'grip', up=off.normalized())
            p = q
    a, b, c, e = [V(q) for q in ((.032, .008, -.040), (.052, .027, -.066), (.053, .049, -.090), (.040, .062, -.111))]
    for i, (p, q) in enumerate(((a, b), (b, c), (c, e))):
        r = .0125-i*.0016
        orb(p, (r*.98,)*3, 'black', 12, 8)
        d = (q-p).normalized()
        limb([(p+d*r*.4, r*1.8, r*1.8, .46), (q-d*r*(.4 if i < 2 else 0), r*1.5, r*1.55, .46)],
             'metal' if i == 0 else 'shell', X, steps=2, seg=2, ends=.45, roll=(0, .25, .7))


def _arm(side):
    # The abduction motor passes through the yoke under a one-piece deltoid.
    _wheel((.236, .282, 1.502), .066, .160, 'rim')
    form('iron', (1.418, .238, .276, .080, .100), (1.470, .233, .279, .118, .140), (1.530, .226, .281, .122, .144), roll=.012)
    paint = 'safety' if side < 0 else 'porcelain'
    pos = surf(*DELTOID)
    # The outer cover is notched around the motor face at the shoulder.
    form('black', *((z, x, y, w-.012, d-.012) for z, x, y, w, d in DELTOID), n=30, roll=.012)
    panel(pos, [(-.092, 1.472), (.066, 1.472), (.072, 1.540), (.040, 1.566), (-.060, 1.566), (-.098, 1.535)], paint, .0085, .014, step=.016)
    panel(pos, [(-.250, 1.480), (-.112, 1.480), (-.112, 1.548), (-.244, 1.548)], paint, .0085, .014, step=.02)
    form(paint, (1.556, .224, .281, .127, .149), (1.580, .216, .280, .094, .112), (1.592, .211, .280, .044, .056), n=30, roll=.009)
    p, x, z, q = on(pos, -.012, 1.516, .0085)
    with frame(p, m=basis(x, q, z)):
        sbox((0, .001, 0), .040, .040, .006, 'navy', .009, .002)
        label('L' if side > 0 else 'R', (0, .0048, 0), .022, 'paint', X*side, Z, 1)
    # Upper arm: actuator and cable run behind a short wrapped sleeve.
    form('black', *BICEP, n=26, roll=.010)
    arm = surf(*BICEP)
    panel(arm, [(-.150, 1.300), (.104, 1.300), (.112, 1.412), (.040, 1.434), (-.110, 1.434), (-.158, 1.404)],
           'porcelain', .008, .013, [slot(-.004, 1.330+.011*j, .034, .0048) for j in range(4)], .02)
    _ram((.259, .219, 1.410), (.262, .212, 1.222), .0135, 'metal', n=12)
    hose([(.280, .240, 1.420), (.300, .230, 1.360), (.300, .216, 1.280), (.287, .196, 1.226), (.272, .216, 1.180)],
         .0065, 'cu', 8, 5)
    _wheel((.249, .249, 1.211), .049, .104, 'metal')
    # Fork cheeks joining the elbow motor to the two links.
    for x in (.217, .281):
        bar((x, .252, 1.225), (x-.004, .264, 1.292), .046, .010, 'iron', .003, X)
    with frame((.249, .249, 1.211), pitch=20, roll=1.7):
        _forearm(side)


def _forearm(side):
    """Elbow fork to fingertips along local -Z. The workshop overhauls one on its own."""
    for x in (-.032, .032):
        bar((x, 0, -.010), (x*.9, 0, -.075), .044, .010, 'iron', .003, X)
    form('navy', *FOREARM, n=28, roll=.010)
    pos = surf(*FOREARM)
    # Two halves of the gauntlet, with a tool rail left open between them.
    panel(pos, [(.014, -.200), (.100, -.200), (.120, -.110), (.112, -.062), (.018, -.058)], 'porcelain', .0085, .012, step=.02)
    panel(pos, [(-.100, -.200), (-.014, -.200), (-.018, -.058), (-.112, -.062), (-.120, -.110)], 'porcelain', .0085, .012, step=.02)
    panel(pos, [(-.0085, -.196), (.0085, -.196), (.0115, -.066), (-.0115, -.066)], 'black', .0045, .004)
    p, x, z, q = on(pos, 0, -.126, .005)
    with frame(p, m=basis(x, q, z)):
        if side > 0:
            sbox((0, .001, 0), .014, .092, .005, 'safety', .004, .0015)
            for j in range(3):
                box((0, .0042, .026-j*.012), (.008, .0012, .0035), 'ink')
        else:
            for j in range(5):
                box((0, .001, .032-j*.016), (.0075, .0025, .009), 'tealL' if j < 4 else 'dim')
    lathe((0, 0, -.254), [(0, .027), (.004, .031), (.016, .031), (.020, .028), (.024, .028)], 'steel', Z, 24)
    ring((0, 0, -.245), .0322, .030, .003, 'safety' if side < 0 else 'rim', Z, 24)
    with frame((0, 0, -.256), pitch=-14, turn=50 if side > 0 else 57):
        _hand()


def _boot():
    # Split sole with separate toe and heel pads, a sprung ankle and a full toe cap.
    with frame((.105, .290, 0), turn=-5):
        sole = [(-.049, -.072), (-.040, -.092), (.040, -.092), (.049, -.072), (.051, .020), (.064, .110),
                (.058, .168), (.036, .191), (-.036, .191), (-.058, .168), (-.064, .110), (-.051, .020)]
        path = rounded(sole, .018, 3)
        shell([[(x, y, z) for x, y in offset(path, q)] for z, q in ((.073, .004), (.076, 0), (.094, 0), (.097, .003), (.097, .006))], 'rubber')
        shell([[(x, y, z) for x, y in offset(path, q)] for z, q in ((.096, .005), (.099, .002), (.108, .002), (.111, .006), (.111, .009))], 'iron')
        for y, w in ((-.066, .080), (-.040, .090), (.060, .106), (.088, .112), (.116, .114), (.144, .106)):
            box((0, y, .070), (w, .015, .010), 'grip', 0, .004)
        # Sleeved ankle, then upper, toe cap and heel counter.
        limb([((0, -.014, .222), .070, .078, .45), ((0, -.010, .180), .084, .104, .45), ((0, .006, .140), .102, .142, .45),
              ((0, .020, .110), .112, .170, .45)], 'black', X, steps=4, seg=4, ends=.2)
        limb([((0, .070, .139), .094, .066, .46), ((0, .112, .129), .118, .054, .46), ((0, .150, .120), .114, .040, .46),
              ((0, .184, .112), .078, .024, .46)], 'porcelain', X, steps=4, seg=4, ends=.45)
        heel = surf((.10, 0, .000, .112, .176), (.20, 0, -.012, .088, .120))
        with frame(turn=180):
            back = surf((.10, 0, .008, .112, .158), (.21, 0, .012, .084, .108))
            panel(back, [(-.086, .114), (.086, .114), (.066, .160), (.030, .202), (-.030, .202), (-.066, .160)], 'metal', .006, .012, step=.02)
        # Laminated instep guard over the ankle bend.
        for j in range(3):
            y = .036+j*.017
            z = .188-j*.0165
            limb([((-.044, y-.012, z-.020), .024, .007, .4), ((0, y+.004, z), .026, .008, .4), ((.044, y-.012, z-.020), .024, .007, .4)],
                 'navy', V((0, .7, -.7)), steps=4, seg=2, ends=.4)
        _wheel((0, -.007, .213), .040, .104, 'rim')
        for i in (-1, 1):
            bar((i*.057, .060, .128), (i*.051, .004, .204), .010, .014, 'titanium', .003)
        box((0, .191, .103), (.052, .004, .005), 'safety')


def _leg():
    _boot()
    # Hip to knee: a load ram inside the thigh with a sculpted cover around it.
    _ram((.103, .283, .969), (.109, .323, .601), .046, 'steel', 'metal', 14)
    form('navy', *THIGH, n=32, roll=.014)
    pos = surf(*THIGH)
    panel(pos, [(-.108, .716), (-.046, .690), (.040, .690), (.092, .716), (.128, .800), (.134, .880), (.092, .914),
                 (-.070, .914), (-.122, .880), (-.126, .800)], 'porcelain', .010, .018, step=.02)
    panel(pos, [(.140, .756), (.205, .770), (.222, .884), (.152, .892)], 'shell', .008, .013, louvre(.180, .826, .036, .050, 4), .022)
    panel(pos, [(-.222, .884), (-.205, .770), (-.140, .756), (-.146, .892)], 'metal', .007, .013, step=.024)
    # Recessed grip and a coloured identification bar on the thigh.
    p, x, z, q = on(pos, .020, .858, .0100)
    with frame(p, m=basis(x, q, z)):
        sbox((0, .001, 0), .066, .020, .006, 'black', .007, .002)
        box((-.010, .0045, 0), (.032, .0016, .0045), 'safety')
    for u, v in ((-.052, .712), (.044, .712), (.104, .880), (-.096, .880)):
        bolt(pos, u, v, .0103)
    # Knee motor between two cheeks, under a floating cap.
    _wheel((.110, .318, .594), .058, .134, 'rim')
    for x in (.058, .162):
        bar((x, .318, .600), (x*.9+.011, .312, .690), .064, .012, 'iron', .004, X)
        bar((x, .318, .588), (x*.9+.011, .300, .500), .060, .012, 'iron', .004, X)
    knee = surf((.530, .110, .318, .100, .122), (.594, .110, .322, .128, .150), (.656, .110, .322, .108, .128), p=2.4)
    panel(knee, [(-.030, .540), (.030, .540), (.058, .582), (.056, .622), (.032, .650), (-.032, .650), (-.056, .622), (-.058, .582)],
           'shell', .012, .014, step=.018, base=.002)
    panel(knee, [(-.026, .562), (.026, .562), (.034, .590), (.026, .612), (-.026, .612), (-.034, .590)], 'grip', .015, .009, step=.02, base=.011)
    # Shank: damper and signal line show behind the calf.
    _ram((.110, .306, .560), (.105, .280, .200), .034, 'steel', 'iron', 14)
    hose([(.156, .270, .540), (.177, .250, .473), (.172, .238, .384), (.150, .240, .296), (.138, .262, .222)], .0075, 'black', 8, 5)
    form('navy', *SHIN, n=30, roll=.012)
    pos = surf(*SHIN)
    panel(pos, [(-.054, .262), (.054, .262), (.090, .380), (.104, .462), (.080, .506), (.034, .520), (-.034, .520),
                 (-.080, .506), (-.104, .462), (-.090, .380)], 'porcelain', .009, .016, step=.02)
    panel(pos, [(-.0125, .300), (.0125, .300), (.0205, .440), (.012, .458), (-.012, .458), (-.0205, .440)], 'navy', .0115, .005, step=.03, base=.008)
    for j in range(3):
        p, x, z, q = on(pos, 0, .404+j*.013, .0118)
        box(p, (.016+.002*j, .0025, .0045), 'safety' if j == 2 else 'black')
    panel(pos, [(.112, .352), (.168, .360), (.180, .478), (.122, .478)], 'metal', .007, .011, [slot(.146, .418, .008, .072)], .022)
    panel(pos, [(-.180, .478), (-.168, .360), (-.112, .352), (-.122, .478)], 'metal', .007, .011, step=.024)
    lathe((.105, .278, .222), [(0, .037), (.004, .041), (.018, .042), (.022, .039)], 'steel', Z, 24)


def forearm(side=1):
    """One detached arm, for the bench."""
    with in_service('bot'):
        _forearm(side)
        _wheel((0, 0, 0), .049, .104, 'metal')
        # Local +Y points down into the bench mat. Lay the unplugged ends
        # flat with their connector shells supporting the last bend.
        for x, m in ((-.012, 'cu'), (.004, 'safety'), (.018, 'rubber')):
            end = x*4.5
            hose([(x, .010, .040), (x*1.7, .048, .070), (x*3.8, .079, .093),
                  (end, .082, .108)], .0042, m, 6, 4)
            cyl((end, .082, .113), .008, .019, 'black', Z, 10, .001)
            cyl((end, .082, .124), .006, .005, 'nickel', Z, 8)
            cyl((end, .082, .127), .0032, .002, 'rubber', Z, 8)


def humanoid():
    """One H6 maintenance unit, from sole tread to cranial cover, and its rack."""
    _cradle()
    with in_service('bot'):
        _trunk()
        _head()
        for side in (-1, 1):
            with frame(mirror=side):
                _arm(side)
                _leg()


def history(unit):
    """What has happened to each H6: replaced covers, tape, tallies and burns.

    These sit over the shared body, so the four units can be told apart."""
    chest, thigh, shin = surf(*CHEST), surf(*THIGH), surf(*SHIN)
    with in_service('bot'):
        if unit in (1, 4):
            # A cover from the spares bin. It never got its topcoat.
            s = -1 if unit == 1 else 1
            with frame(mirror=s):
                panel(shin, [(-.056, .260), (.056, .260), (.092, .380), (.106, .462), (.081, .507), (.036, .521), (-.036, .521),
                             (-.081, .507), (-.106, .462), (-.092, .380)], 'olive2' if unit == 1 else 'ember', .0106, .016,
                      [rect(0, .380, .046, .170, .006, 2)], .024)
        if unit in (1, 3):
            # Tape over a cracked breast cover, lifted at one corner.
            for u, v, a, w in ((-.108, 1.418, 24, .094), (-.112, 1.418, -38, .080)):
                p, x, z, q = on(chest, u, v, .0138)
                with frame(p, m=basis(x, q, z)), frame(roll=a):
                    box((0, 0, 0), (w, .0012, .020), 'strap' if unit == 3 else 'safety')
        if unit == 2:
            # A welded doubler on the thigh, ground back and left in primer.
            path = rounded([(-.076, .748), (.020, .738), (.034, .800), (-.062, .812)], .008, 3)
            panel(thigh, [(-.076, .748), (.020, .738), (.034, .800), (-.062, .812)], 'steel', .0125, .008, step=.024)
            q = offset(path, -.002)
            hose([on(thigh, u, v, .0112)[0] for u, v in [*q, q[0]]], .0024, 'metal', 6, 1)
        if unit in (2, 4):
            # Tallies of completed hull walks, in paint pen.
            for j in range(9 if unit == 2 else 13):
                g, k = divmod(j, 5)
                p, x, z, q = on(thigh, .034+.0062*(k if k < 4 else 1.5)-.044*(g % 2), .776-.026*(g//2)+(.0 if unit == 4 else .054), .0104 if unit == 4 else .0104)
                with frame(p, m=basis(x, q, z)), frame(roll=52 if k == 4 else 4*(-1)**j):
                    box((0, 0, 0), (.0020, .0012, .028 if k == 4 else .018), 'ink')
    name = ('PATCH', 'TALLY', 'GREASE', 'LEFTY')[(unit-1) % 4]
    decal(name, chest, -.088, 1.514, .0136, .0125, 'ink')


def _spider_tray():
    box((0, .195, .009), (.425, .388, .018), 'iron', 0, .027)
    box((0, .195, .021), (.409, .371, .011), 'carbon', 0, .025)
    box((0, .195, .027), (.266, .320, .007), 'steel', 0, .046)
    for side in (-1, 1):
        with frame(mirror=side):
            box((.204, .195, .024), (.014, .315, .019), 'metal', 0, .004)
            box((.204, .195, .034), (.007, .112, .003), 'safety')
            for y in (.068, .329):
                cyl((.204, y, .035), .005, .004, 'black', Z, 6)
            box((.151, .381, .018), (.047, .014, .018), 'safety', 0, .005)
            for y in (.108, .193, .278):
                box((.107, y, .031), (.022, .052, .002), 'black', 0, .006)
    fbox((0, .382, .021), .179, .037, .018, 'navy', 0, .008)
    _mark('D8', .052, .392, .020, .020)
    for j in range(4):
        box((-.066+j*.016, .392, .021), (.010, .002, .008), 'tealL')
    # Rear capture block and a two-pole spring coupling under the battery.
    casting('iron',
             (.025, 0, .050, .158, .096, .015),
             (.054, 0, .050, .154, .096, .016),
             (.124, 0, .034, .129, .062, .013),
             (.138, 0, .034, .113, .056, .012))
    box((0, .035, .140), (.084, .035, .007), 'black', 0, .006)
    for x in (-.031, .031):
        cyl((x, .071, .107), .022, .044, 'black', Y, 10)
        cyl((x, .090, .107), .017, .019, 'brass', Y, 10)
        cyl((x, .104, .107), .011, .022, 'nickel', Y, 10)
        box((x, .035, .144), (.013, .020, .003), 'safety')


def _spider_strut(p, q, w, h, mat, ratio):
    """Forged link in the leg's radial plane, waisted between its two bosses."""
    p, q = V(p), V(q)
    limb([(p, w, h, .34), (p.lerp(q, .22), w*.86, h*1.10, .34), (p.lerp(q, .70), w*(.40+.5*ratio), h*(.25+.7*ratio), .34),
          (q, w*ratio, h*ratio, .34)], mat, Y, steps=2, seg=2, ends=.3, roll=(0, .3))


def _spider_leg(x, y, tx, ty, rise, t):
    reach = math.hypot(tx-x, ty-y)
    with frame((x, y, 0), turn=math.degrees(atan2(ty-y, tx-x))):
        hip, knee, ankle = V((0, 0, .118)), V((t*reach, 0, rise)), V((reach, 0, .054))
        # Yaw motor in the chassis rim, then a pair of joints with sealed hubs.
        lathe((0, 0, .098), [(0, .018), (.003, .021), (.040, .021), (.044, .018), (.044, .015)], 'iron', Z, 18)
        lathe((0, 0, .142), [(0, .013), (.004, .013), (.006, .011), (.006, .004)], 'rim', Z, 16)
        d = (knee-hip).normalized()
        _spider_strut(hip+d*.006, knee-d*.010, .028, .024, 'porcelain', .80)
        for s in (-1, 1):
            hose([(.004, s*.0155, .114), (t*reach*.5, s*.0175, lerp(.118, rise, .5)-.012), (t*reach-.006, s*.0150, rise-.008)], .0026,
                 'cu' if s > 0 else 'black', 6, 3)
        lathe(knee-Y*.019, [(0, .013), (.0025, .0165), (.006, .0165), (.032, .0165), (.0355, .0165), (.038, .013), (.038, .010)], 'iron', Y, 20)
        for s in (-1, 1):
            lathe(knee+Y*s*.0185, [(0, .0115), (.0024, .0115), (.0034, .0105), (.0034, .004)], 'rim', Y*s, 16)
            kit.cyl(knee+Y*s*.0222, .0042, .0018, 'void', Y, 6)
        d = (ankle-knee).normalized()
        _spider_strut(knee+d*.010, ankle-d*.004, .023, .023, 'metal', .52)
        # Sensor sheath on the outer face of the shin and the return ram inside.
        n = V((-d.z, 0, d.x))
        n = n if n.x > 0 else -n
        a, b = knee.lerp(ankle, .26)+n*.0115, knee.lerp(ankle, .66)+n*.0085
        limb([(a, .0125, .0055, .4), (b, .0085, .0045, .4)], 'porcelain', Y, steps=2, seg=2, ends=.4, roll=(0, .4))
        bar(knee.lerp(ankle, .33)+n*.0142, knee.lerp(ankle, .42)+n*.0137, .0075, .0014, 'safety', 0, n)
        _ram((t*reach-.015, 0, rise-.016), (reach-.011, 0, .062), .0042, 'steel', 'brass', 8)
        orb(ankle, (.0098, .0098, .0098), 'steel', 14, 8)
        # Compliant magnetic foot, seated in the charger's locating ring.
        lathe((reach, 0, .029), [(0, .022), (.002, .0235), (.006, .0235), (.008, .021), (.008, .019)], 'metal', Z, 20)
        lathe((reach, 0, .036), [(0, .0165), (.003, .0175), (.006, .0165), (.010, .012), (.015, .0095)], 'rubber', Z, 18)


SHELL = ((.112, 0, .196, .124, .176), (.130, 0, .196, .152, .206), (.150, 0, .195, .156, .208),
         (.172, 0, .193, .134, .184), (.188, 0, .191, .098, .142), (.197, 0, .190, .044, .076))


def _spider_body():
    # Flat chassis pan under one smooth carapace, split for the battery.
    form('black', (.076, 0, .192, .098, .140), (.092, 0, .192, .134, .186), (.120, 0, .194, .148, .200), n=32, p=3.2, roll=.007)
    form('navy', *((z-.004, x, y, w-.012, d-.012) for z, x, y, w, d in SHELL), n=36, p=2.5, roll=.004)
    pos = surf(*SHELL, p=2.5)
    # Carapace covers, defined in plan and projected onto the crown.
    def top(u, v):
        u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float))
        q = np.clip(np.abs(u/.0800)**2.5+np.abs((v-.195)/.1060)**2.5, 0, 1)
        return np.stack([u, v, .137+.060*(1-q)**.55], -1)
    def cover(path, mat, r=.010, holes=(), cap=.0035, base=-.006):
        skin(rounded(path, r, 3), top, cap, base, mat, .0018, holes, sheet(.011), False, 'black', None, True)
    cover([(-.052, .192), (.052, .192), (.055, .240), (.040, .268), (-.040, .268), (-.055, .240)], 'porcelain', .012,
          [slot(s*(.020+.008*j), .256, .0036, .016, 0) for s in (-1, 1) for j in range(2)])
    cover([(-.050, .122), (.050, .122), (.056, .150), (.054, .186), (-.054, .186), (-.056, .150)], 'safety', .010)
    cover([(-.026, .131), (.026, .131), (.026, .172), (-.026, .172)], 'black', .006, [slot(0, .139+.0083*j, .040, .0036) for j in range(4)], .0050, .002)
    a, b = (V(top(np.array(0.), np.array(q))) for q in (.202, .232))
    up = (a-b).normalized()
    label('D8', (a+b)*.5+up.cross(X).normalized()*.0052, .022, 'ink', X, up, 1, .07)
    for s in (-1, 1):
        with frame(mirror=s):
            panel(pos, [(.050, .121), (.124, .121), (.128, .146), (.056, .148)], 'shell', .0035, .006, step=.014, bevel=.0015)
            panel(pos, [(.146, .121), (.205, .121), (.205, .146), (.146, .146)], 'iron', .0035, .006, louvre(.176, .133, .038, .015, 3), .014, bevel=.0015)
            # Handling loop on either flank.
            hose([(.059, .162, .172), (.066, .166, .183), (.066, .194, .186), (.066, .222, .183), (.059, .226, .172)], .0032, 'steel', 8, 4)
    # Sensor head: one dark wrapped window between two tool pivots.
    face = surf((.088, 0, .252, .098, .092), (.112, 0, .252, .136, .118), (.142, 0, .252, .138, .118), (.160, 0, .248, .104, .092), p=2.8)
    form('iron', (.088, 0, .252, .098, .092), (.112, 0, .252, .136, .118), (.142, 0, .252, .138, .118), (.160, 0, .248, .104, .092), n=30, roll=.006)
    panel(face, [(-.058, .104), (.058, .104), (.066, .128), (.056, .148), (-.056, .148), (-.066, .128)], 'sensor', .0035, .008, step=.012, bevel=.0015)
    panel(face, [(-.072, .1525), (.072, .1525), (.058, .1615), (-.058, .1615)], 'porcelain', .0065, .003, step=.012, bevel=.0015)
    for u, v, r in ((.024, .1270, .0180), (-.024, .1325, .0085), (-.044, .1275, .0085), (-.030, .1150, .0050)):
        p, x, z, q = on(face, u, v, .002)
        with frame(p, m=basis(x, q, z)):
            _optic((0, 0, 0), r, 18, 'metal' if r > .01 else 'rim', r > .01)
    p, x, z, q = on(face, 0, .157, .0072)
    with frame(p, m=basis(x, q, z)):
        box((0, 0, 0), (.030, .0018, .0024), 'tealL')
    # One tool is a cable gripper. The other is a ceramic-tipped spot welder.
    for s in (-1, 1):
        with frame(mirror=s):
            _wheel((.050, .284, .089), .0145, .030, 'metal')
            limb([((.054, .286, .089), .015, .014, .4), ((.049, .308, .087), .013, .013, .4), ((.041, .328, .078), .011, .012, .4)],
                 'safety', X, steps=2, seg=2, ends=.4)
            _wheel((.041, .328, .078), .0095, .020, 'steel')
            if s > 0:
                for sign in (-1, 1):
                    limb([((.041+sign*.004, .333, .077), .0055, .009, .35), ((.041+sign*.012, .350, .075), .0050, .009, .35),
                          ((.041+sign*.0045, .366, .071), .0035, .007, .35)], 'rim', X, steps=3, seg=2, ends=.3, roll=(0, .4))
                    box((.041+sign*.0052, .360, .0722), (.0018, .012, .006), 'grip')
            else:
                lathe((.041, .331, .078), [(0, .0085), (.002, .0098), (.017, .0098), (.022, .0078), (.030, .0068), (.031, .005)], 'porcelain',
                      V((-.12, .98, -.11)), 18)
                tube((.0375, .358, .0750), (.0365, .366, .0741), .0050, 'cu', 8, .0040)
                tube((.0365, .366, .0741), (.0350, .377, .0729), .0022, 'nickel', 8, .0010)


def spider():
    """One folded D8 damage-control crawler with eight independent legs."""
    _spider_tray()
    with in_service('bot'):
        _spider_body()
        _spider_legs()


def _spider_legs():
    for s in (-1, 1):
        with frame(mirror=s):
            for leg in ((.044, .261, .123, .345, .160, .68),
                        (.069, .219, .183, .260, .172, .63),
                        (.069, .172, .183, .133, .169, .66),
                        (.044, .127, .123, .046, .157, .68)):
                _spider_leg(*leg)


def _drawer(x, tag, index):
    with frame((x, 0, .123)):
        fbox((0, .239, 0), .257, .163, .031, 'navy', 0, .015)
        shield('shell', .252, .265,
                [(-.121, -.058), (-.104, -.075), (.110, -.075), (.121, -.064),
                 (.121, .058), (.104, .075), (-.110, .075), (-.121, .064)], .004)
        fbox((.023, .266, .034), .163, .040, .006, 'blueblk', 0, .005)
        _mark(tag, .023, .270, .034, .017, 'paint', .151)
        # Flush escutcheon, two cast feet and a lip with room for gloved fingers.
        fbox((.020, .267, -.022), .161, .060, .009, 'black', 0, .010)
        for p in (-.047, .087):
            box((p, .279, -.005), (.018, .026, .024), 'steel', 0, .004)
        box((.020, .289, -.006), (.151, .013, .021), 'metal', 0, .005)
        box((.020, .296, -.004), (.121, .002, .006), 'rim')
        # Quarter-turn lock, closed-position witness mark and keyway.
        cyl((-.086, .267, -.017), .025, .013, 'black', Y, 12)
        cyl((-.086, .276, -.017), .019, .010, 'rim', Y, 12)
        cyl((-.086, .282, -.017), .011, .005, 'steel', Y, 8)
        box((-.086, .285, -.017), (.004, .003, .015), 'void')
        box((-.086, .267, .015), (.006, .006, .011), 'orange')
        fbox((-.086, .268, .040), .033, .024, .007, 'metal', 0, .004)
        box((-.086, .273, .040), (.019, .004, .005), 'tealL')
        for j in range(index):
            box((.092-j*.015, .266, -.061), (.010, .004, .005), 'ink')


def _driver():
    # Cordless torque driver held by the motor barrel and a shoe under the cell.
    box((.293, .135, .531), (.108, .089, .087), 'iron', 0, .013)
    box((.301, .150, .301), (.142, .117, .026), 'metal', 0, .011)
    box((.301, .203, .319), (.118, .021, .038), 'navy', 0, .005)
    shield('black', .132, .205,
            [(.269, .330), (.326, .330), (.318, .372), (.299, .458),
             (.316, .502), (.237, .510), (.230, .478), (.255, .462),
             (.273, .382)], .005)
    shield('grip', .202, .212,
            [(.279, .349), (.316, .349), (.291, .460), (.257, .460)], .003)
    for j in range(5):
        x = .293-.0045*j
        z = .382+.014*j
        bar((x-.011, .213, z), (x+.011, .213, z+.004), .004, .004, 'metal')
    shield('safety', .154, .193,
            [(.223, .450), (.243, .447), (.249, .482), (.222, .489)], .003)
    casting('navy',
             (.310, .292, .170, .123, .073, .011),
             (.319, .292, .170, .134, .083, .014),
             (.354, .292, .170, .134, .083, .014),
             (.366, .294, .170, .106, .068, .009))
    fbox((.292, .212, .337), .091, .027, .008, 'steel', 0, .005)
    for j in range(4):
        box((.272+j*.011, .217, .337), (.007, .004, .011), 'tealL' if j < 3 else 'black')
    box((.327, .215, .337), (.012, .010, .017), 'safety', 0, .003)
    shield('safety', .122, .219,
            [(.213, .491), (.222, .560), (.245, .577), (.326, .572),
             (.351, .553), (.351, .510), (.322, .478), (.253, .475)], .006)
    shield('black', .217, .224,
            [(.267, .515), (.278, .551), (.322, .552), (.338, .536), (.328, .515)], .002)
    for j in range(4):
        x = .280+.012*j
        bar((x, .225, .521), (x+.006, .225, .545), .004, .005, 'metal')
    cyl((.353, .171, .531), .035, .015, 'iron', X, 12)
    cyl((.212, .171, .531), .044, .039, 'metal', X, 12)
    for j in range(3):
        cyl((.195+j*.010, .171, .531), .045, .003, 'black', X, 12)
    tube((.194, .171, .531), (.164, .171, .531), .034, 'grip', 12, .022)
    cyl((.161, .171, .531), .020, .012, 'rim', X, 10)
    cyl((.135, .171, .531), .007, .043, 'steel', X, 6)
    tube((.115, .171, .531), (.105, .171, .531), .007, 'nickel', 6, .003)
    cyl((.246, .219, .524), .011, .006, 'black', Y, 10)
    cyl((.246, .223, .524), .005, .003, 'rim', Y, 6)
    # Four sockets, increasing by size and captive on a single rail.
    box((.154, .135, .332), (.112, .091, .038), 'metal', 0, .008)
    for j in range(4):
        x = .114+j*.027
        r = .0075+j*.0015
        cyl((x, .159, .364), .006, .031, 'brass', Z, 6)
        cyl((x, .159, .390+j*.006), r, .035+j*.012, 'rim', Z, 10)
        cyl((x, .159, .408+j*.012), r*.78, .003, 'void', Z, 6)
    box((.154, .182, .333), (.076, .005, .006), 'safety')


def _spanner(x, length, k):
    with frame((x, .157, .325)):
        # Open jaw at the top and a ring spanner on the lower end.
        for z in (.044, length-.051):
            fbox((0, -.032, z), .047, .033, .055, 'black', 0, .006)
        shield('rim', -.009, .009,
                [(-.013, .012), (.013, .012), (.009, .043), (.010, length-.032),
                 (.017, length-.017), (-.017, length-.017), (-.010, length-.032),
                 (-.009, .043)], .0015)
        fbox((0, .009, length*.50), .009, length-.120, .002, 'metal', 0, .003)
        ring((0, 0, 0), .019*k, .012*k, .018, 'rim', Y, 12)
        with frame((0, 0, length-.009), roll=17):
            shield('nickel', -.010, .010,
                    [(-.027*k, .006), (-.024*k, .021), (-.016*k, .027),
                     (-.014*k, .006), (0, -.001), (.014*k, .006),
                     (.016*k, .027), (.024*k, .021), (.027*k, .006),
                     (.022*k, -.012), (.011*k, -.022), (-.011*k, -.022),
                     (-.022*k, -.012)], .0015)
        for z in (.045, length-.051):
            for side in (-1, 1):
                box((side*.017, 0, z), (.010, .035, .021), 'iron', 0, .003)
            box((0, .016, z), (.039, .008, .013), 'safety', 0, .003)


def _replacement_set():
    # Matched stereo pair in dust boots, above three sealed linear drives.
    for x, trim in ((-.190, 'rim'), (-.301, 'brass')):
        cyl((x, .121, .527), .051, .059, 'black', Y, 12)
        cyl((x, .151, .527), .045, .023, 'metal', Y, 12)
        ring((x, .167, .527), .042, .033, .021, trim, Y, 16)
        cyl((x, .171, .527), .0335, .018, 'visor', Y, 16)
        cyl((x, .180, .527), .020, .006, 'panelglass', Y, 14)
        cyl((x, .184, .527), .012, .004, 'sensor', Y, 12)
        for j in (-1, 1):
            fbox((x+j*.036, .173, .492), .017, .021, .021, 'safety', 0, .004)
    box((-.245, .128, .302), (.223, .080, .032), 'iron', 0, .007)
    box((-.245, .128, .450), (.223, .080, .022), 'steel', 0, .007)
    for j in range(3):
        x = -.167-j*.078
        cyl((x, .159, .318), .029, .023, 'black', Z, 10)
        _ram((x, .159, .322), (x, .159, .438), .020, 'metal', 'brass', 10)
        cyl((x, .159, .438), .020, .014, 'black', Z, 10)
        for z in (.339, .372):
            cyl((x, .159, z), .021, .005, 'navy', Z, 10)
        fbox((x, .181, .355), .027, .022, .007, 'shell', 0, .004)
        box((x, .185, .355), (.012, .003, .005), 'ink')
        fbox((x, .173, .303), .030, .013, .014, 'safety', 0, .004)


def spares():
    """One wall cassette with captive tools, replacement units and locked bins."""
    fbox((0, .0365, .343), .872, .682, .072, 'iron', 0, .040)
    for z in (.076, .610):
        box((0, .004, z), (.813, .008, .040), 'rubber')
    fbox((0, .076, .347), .828, .638, .045, 'black', 0, .029)
    fbox((0, .095, .431), .772, .356, .015, 'resin', 0, .023)
    for x, w in ((.237, .286), (-.010, .187), (-.246, .257)):
        fbox((x, .101, .430), w, .322, .011, 'carbon', 0, .016)
    for s in (-1, 1):
        with frame(mirror=s):
            box((.411, .143, .340), (.046, .214, .582), 'metal', 0, .011)
            box((.411, .248, .374), (.035, .015, .463), 'navy')
            for z in (.084, .561):
                cyl((.411, .254, z), .010, .012, 'rim', Y, 6)
                cyl((.411, .260, z), .005, .004, 'black', Y, 6)
            box((.411, .257, .328), (.010, .005, .120), 'safety')
    # Common carcass. The lower reveal keeps the three lock faces separate.
    box((0, .142, .123), (.832, .210, .230), 'steel', 0, .012)
    box((0, .154, .237), (.844, .229, .028), 'metal', 0, .009)
    box((0, .258, .251), (.783, .020, .022), 'black', 0, .005)
    box((0, .147, .636), (.839, .217, .084), 'iron', 0, .017)
    fbox((0, .255, .636), .784, .066, .023, 'blueblk', 0, .014)
    _mark('H6  /  D8', .258, .268, .636, .027, 'paint', .185)
    box((.108, .268, .636), (.005, .004, .030), 'safety')
    _mark('FIELD KIT', -.029, .268, .636, .026, 'paint', .202)
    for j in range(7):
        with frame((-.349+j*.021, .268, .636), roll=23):
            box((0, 0, 0), (.009, .004, .026), 'safety' if j < 3 else 'metal')
    _driver()
    _spanner(.051, .225, 1)
    _spanner(-.011, .200, .90)
    _spanner(-.072, .174, .78)
    _replacement_set()
    for i, tag in enumerate(('01   SEALS', '02   JOINTS', '03   CELLS')):
        _drawer((1-i)*.266, tag, i+1)
