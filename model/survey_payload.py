"""Intrepid survey cartridge. The caller supplies the mounting frame and part.

All stations below are local metres, positive Y aft. The main objective, its
shutter and the cold barrel share an axis through the removable pressure lid.
"""
from math import cos, sin, pi, tau, sqrt
import kit as k


_AXIS = (-.335, -.260, 0)
_SPECTROMETER = (1.337, -.296, 0)
_GUIDER = (1.278, 1.410, 0)


def _rim(rows, material, bevel=0):
    """Closed section around an opening. Walk up the outside and down the bore."""
    n = len(rows[0])
    vertices = [v for row in rows for v in row]
    faces = [tuple((j*n+i) % len(vertices) for i in q)
             for j in range(len(rows)) for q in k.sides(n)]
    k.geom(vertices, faces, material, bevel)


def _flat(w, d, clip, z, centre=(0, 0, 0)):
    return [(x+centre[0], y+centre[1], z) for x, y in k.cut(w, d, clip)]


def _oct(r, z, centre=(0, 0, 0)):
    return _flat(2*r, 2*r, (2-sqrt(2))*r, z, centre)


def _socket(r, bore, floor, height, material, steps=12):
    """Machine a round bore through eight straight flats, preserving the corners."""
    a = _oct(r, floor)
    low = [tuple(k.lerp(p[h], q[h], j/steps) for h in range(3))
           for p, q in zip(a, a[1:]+a[:1]) for j in range(steps)]
    n = len(low)
    circle = [(bore*cos(tau*j/n-5*pi/8), bore*sin(tau*j/n-5*pi/8), floor)
              for j in range(n)]
    _rim([low, [(x, y, height) for x, y, _ in low],
          [(x, y, height) for x, y, _ in circle], circle], material, .004)


def _objective(r, edge, rise, material, n=64, parallels=10):
    """Polished spherical cap with a short ground edge and a closed back."""
    radius = (r*r + rise*rise)/(2*rise)
    rows = [(r, edge-.026), (r, edge-.004), (r, edge)]
    for j in range(1, parallels):
        x = r*(1-j/parallels)
        rows.append((x, edge+rise-radius+sqrt(radius*radius-x*x)))
    vertices = [(x*u, x*v, z) for x, z in rows for u, v in k.polar(n)]
    pole = len(vertices)
    vertices.append((0, 0, edge+rise))
    faces = [tuple(j*n+i for i in q)
             for j in range(len(rows)-1) for q in k.sides(n)]
    faces.append(tuple(reversed(range(n))))
    faces.extend((pole-n+j, pole-n+(j+1)%n, pole) for j in range(n))
    k.geom(vertices, faces, material, smooth=True)


def _lid():
    # The square lower gasket fills the corners below the chamfered armour.
    # Both laminations return into the aperture, leaving the optical path open.
    # The optical lid is narrower than the shared deck socket. A stepped
    # compression seal bridges the coaming on all four sides of the tray.
    _rim([_flat(3.856, 4.282, .032, 5.488), _flat(3.856, 4.282, .032, 5.590),
          _flat(3.689, 4.041, .046, 5.590), _flat(3.689, 4.041, .046, 5.488)],
         'black', .004)
    _rim([_flat(3.675, 4.031, .056, 5.499), _flat(3.714, 4.076, .038, 5.562),
          _flat(3.714, 4.076, .038, 5.676), _oct(1.106, 5.676, _AXIS),
          _oct(1.106, 5.499, _AXIS)], 'black', .011)
    _rim([_flat(3.677, 4.048, .105, 5.653), _flat(3.677, 4.048, .105, 5.685),
          _flat(3.487, 3.858, .154, 5.744), _oct(1.106, 5.744, _AXIS),
          _oct(1.106, 5.653, _AXIS)], 'hull.tile', .009)
    for side in (-1, 1):
        for y in (-1.775, 1.782):
            k.fastener((1.631*side, y, 5.746), k.Z, .033)
    # A paired flight-colour band wraps over the leading chamfer.
    for x, width in ((-1.154, .06),):
        for y1, z1, y2, z2 in ((-2.020, 5.690, -1.927, 5.748),
                                (-1.927, 5.748, -1.602, 5.748)):
            k.plate([(x+dx+.55*(y+1.927), y, z)
                     for dx, y, z in ((-width/2, y1, z1), (width/2, y1, z1),
                                      (width/2, y2, z2), (-width/2, y2, z2))],
                    'hull.mustard', .006, .001, k.Z)
    # Recessed tie-downs on the fore sill.
    for x in (-.46, .47, 1.345):
        k.box((x, -1.767, 5.749), (.334, .115, .023), 'iron', .005, .034)
        k.box((x, -1.767, 5.762), (.244, .062, .009), 'void', .002, .021)
        k.box((x, -1.767, 5.774), (.165, .032, .026), 'titanium', .005)
    # Aft service plate, sloped ends, captive quarter-turn locks and a split chevron.
    with k.frame((-.362, 1.475, 0)):
        k.box((0, 0, 5.749), (2.417, .670, .045), 'black', .009, .109)
        k.loft(_flat(2.389, .644, .102, 5.762), _flat(2.255, .510, .084, 5.813),
               'hull.shell', .009)
        for side in (-1, 1):
            x = side*.978
            k.box((x, 0, 5.816), (.122, .298, .019), 'iron', .004, .045)
            k.cyl((x, 0, 5.834), .042, .021, 'titanium', n=16, bv=.003)
            k.box((x, 0, 5.846), (.053, .011, .004), 'void')
        for x in (-.749, -.642):
            k.prism([(x-.035, .096), (x+.025, .096), (x+.135, -.096),
                     (x+.075, -.096)], 5.812, 5.817, 'hull.mustard')
        k.label('SURVEY', (.154, 0, 5.817), .160, 'hull.stencil',
                k.X, -k.Y, 1, .164, 1.025)


def _iris():
    # Each blade has a swept trailing edge and a chord across the pupil.
    # Tilt the leaves locally so the lapped edges catch different highlights.
    pitch = tau/9
    for j in range(9):
        with k.frame(turn=40*j+8):
            def point(t, angle):
                r = .683+t*.282
                a = angle+.62*t*(1.52-.52*t)
                x, y = r*cos(a), r*sin(a)
                return x, y, 5.691+.040*(.645*x-.764*y)

            top = [point(i/10, .004) for i in range(11)]
            top.extend(point(1, .004+(pitch-.008)*i/10) for i in range(1, 10))
            top.extend(point(i/10, pitch-.004) for i in range(10, -1, -1))
            k.loft([(x, y, z-.024) for x, y, z in top], top, 'hull.titanium' if j%3 else 'hull.edge', .002)
            # Narrow burnished land on the lifted edge of each leaf.
            land = [point(i/10, .008) for i in range(1, 10)]
            land.extend(point(i/10, .023) for i in range(9, 0, -1))
            k.loft([(x, y, z-.001) for x, y, z in land],
                   [(x, y, z+.0015) for x, y, z in land], 'hull.rim')
    # Dark backing visible only between the leaves, and the lens retaining cell.
    k.ring((0, 0, 5.624), .982, .666, .064, 'void', n=96)
    k.ring((0, 0, 5.557), .726, .608, .105, 'black', n=96, bv=.005)
    k.ring((0, 0, 5.609), .634, .606, .016, 'brass', n=96, bv=.002)
    k.ring((0, 0, 5.535), .616, .592, .068, 'hull.tungsten', n=96, bv=.003)
    _objective(.611, 5.505, .148, 'visor', 96, 14)


def _fore_optics():
    with k.frame(_AXIS):
        # A shallow, eight-faced hood. Each thermal plate has its own edge
        # break, with the structural frame visible in the narrow reveals.
        low, high = _oct(1.326, 5.754), _oct(1.147, 5.866)
        _rim([_oct(1.326, 5.731), low, high, _oct(1.099, 5.866),
              _oct(1.099, 5.731)], 'iron', .005)
        for i in range(8):
            a, b = k.V(low[i]), k.V(low[(i+1)%8])
            c, d = k.V(high[i]), k.V(high[(i+1)%8])
            up = (b-a).cross(c-a).normalized()

            def skin(u, v, gap):
                return a.lerp(b, u).lerp(c.lerp(d, u), v)+up*gap

            plate = [skin(u, v, .015) for u, v in
                     ((.011, .02), (.989, .02), (.989, .98), (.011, .98))]
            k.plate(plate, 'hull.shell', .019, .004, up)
            if i == 0:
                for u, w in ((.49, .02),):
                    k.plate([skin(t, v, .019) for t, v in
                             ((u, .09), (u+w, .09), (u+w, .91), (u, .91))],
                            'hull.mustard', .005, .0008, up)
        _socket(1.108, 1.028, 5.451, 5.884, 'metal')
        # Staggered knife edges cast a real shadow on the iris. A polished
        # brass shoulder stops just short of the clear pressure window.
        k.ring((0, 0, 5.706), 1.038, .966, .378, 'black', n=96, bv=.006)
        k.ring((0, 0, 5.877), 1.046, .990, .050, 'titanium', n=96, bv=.004)
        k.ring((0, 0, 5.846), .998, .962, .054, 'hull.navy', n=96, bv=.003)
        k.ring((0, 0, 5.805), .974, .942, .017, 'steel', n=96, bv=.002)
        k.ring((0, 0, 5.758), .973, .914, .084, 'iron', n=96, bv=.004)
        k.ring((0, 0, 5.795), .948, .919, .021, 'black', n=96, bv=.003)
        # Index graduation is confined to one quadrant of the fixed collar.
        for i in range(17):
            with k.frame(turn=114+i*5):
                major = i%4 == 0
                k.box((1.017, 0, 5.904), (.036 if major else .017, .012, .005),
                      'hull.mustard' if major else 'carbon')
        _iris()


def _line_scan():
    with k.frame(_SPECTROMETER):
        # The polished cylindrical corrector is continuous along the slit.
        _rim([_flat(.608, 2.522, .119, 5.731), _flat(.608, 2.522, .119, 5.788),
              _flat(.469, 2.383, .093, 5.881), _flat(.323, 2.123, .064, 5.881),
              _flat(.292, 2.092, .051, 5.834), _flat(.292, 2.092, .051, 5.731)],
             'hull.shell', .009)
        _rim([_flat(.310, 2.116, .058, 5.736), _flat(.310, 2.116, .058, 5.841),
              _flat(.233, 2.024, .047, 5.841), _flat(.233, 2.024, .047, 5.736)],
             'black', .004)
        profile = [(-.121, 5.737)]
        profile.extend((x, 5.818-2.86*x*x) for x in (j*.010 for j in range(-12, 13)))
        profile.append((.121, 5.737))
        k.loft([(x, -1.023, z) for x, z in profile],
               [(x, 1.023, z) for x, z in profile], 'panelglass', .002)
        for s in (-1, 1):
            k.box((s*.130, 0, 5.841), (.012, 1.925, .006), 'brass', .001)
            k.box((0, s*1.119, 5.882), (.258, .068, .021), 'steel', .004, .016)
            for t in (-1, 1):
                k.fastener((t*.091, s*1.119, 5.893), k.Z, .017)
        for j in range(3):
            k.box((.193, -.806+j*.066, 5.882), (.042, .035, .005), 'hull.mustard')

    # Small guide telescope on an independent, clipped square seat.
    with k.frame(_GUIDER):
        _rim([_flat(.798, .798, .123, 5.73), _flat(.683, .683, .130, 5.842),
              _oct(.283, 5.842), _oct(.283, 5.73)], 'hull.silt', .009)
        _socket(.289, .251, 5.737, 5.856, 'hull.tungsten', 6)
        k.ring((0, 0, 5.811), .257, .213, .097, 'black', n=48, bv=.004)
        k.ring((0, 0, 5.845), .222, .192, .016, 'titanium', n=48, bv=.002)
        k.ring((0, 0, 5.800), .198, .165, .059, 'steel', n=48, bv=.003)
        _objective(.175, 5.769, .048, 'sensor', 48, 8)
        for i in range(4):
            with k.frame(turn=90*i):
                k.fastener((.229, .229, 5.844), k.Z, .018)


def _chassis():
    # Four keyed feet land below the tapered tray. Slim posts carry the lid
    # independently of the instrument, leaving the sides of the bench open.
    k.loft(_flat(3.455, 3.744, .179, 2.958), _flat(3.572, 3.880, .213, 3.066),
           'iron', .014)
    k.box((0, 0, 3.088), (3.491, 3.802, .071), 'hull.tile', .011, .184)
    for s in (-1, 1):
        k.box((1.605*s, 0, 3.141), (.154, 3.543, .092), 'steel', .009, .026)
        for t in (-1, 1):
            x, y = 1.594*s, 1.731*t
            k.cyl((x, y, 2.955), .129, .118, 'hull.tungsten', n=12, bv=.009)
            k.cyl((x, y, 2.910), .080, .047, 'carbon', n=12, bv=.004)
            k.box((x, y, 4.305), (.136, .139, 2.447), 'metal', .009, .022)
            for z in (3.215, 5.409):
                k.box((x, y, z), (.222, .218, .212), 'iron', .012, .039)
                k.fastener((x+s*.110, y, z), s*k.X, .034)
            k.box((x, y, 3.367), (.149, .152, .058), 'brass', .005, .024)


def _barrel():
    with k.frame(_AXIS):
        # Focal-plane package and tapered cold shield.
        k.cyl((0, 0, 3.175), .697, .139, 'steel', n=24, bv=.013)
        k.cyl((0, 0, 3.322), .523, .207, 'black', n=32, bv=.008)
        k.cyl((0, 0, 3.378), .547, .060, 'hull.foil', n=32, bv=.005)
        k.tube((0, 0, 3.416), (0, 0, 3.947), .598, 'carbon', 24, .91, .013)
        k.cyl((0, 0, 3.466), .647, .073, 'hull.tungsten', n=24, bv=.008)
        for i in range(8):
            with k.frame(turn=45*i+22.5):
                k.bar((.635, 0, 3.480), (.928, 0, 3.985), .088, .072, 'metal', .008)
                k.fastener((.609, 0, 3.245), k.Z, .025)

        k.cyl((0, 0, 4.665), .930, 1.498, 'black', n=48, bv=.008)
        for z, r, h, material in ((3.968, .967, .137, 'steel'), (4.046, .959, .031, 'brass'),
                                  (4.471, .964, .091, 'hull.tungsten'), (5.296, 1.008, .100, 'steel'),
                                  (5.352, 1.012, .026, 'brass'), (5.436, 1.052, .149, 'iron')):
            k.cyl((0, 0, z), r, h, material, n=48, bv=.005)
        k.ring((0, 0, 5.549), 1.011, .708, .112, 'void', n=64)
        # Twelve removable, folded thermal panels on the upper drum.
        for i in range(12):
            with k.frame(turn=30*i):
                panel = [(.972, y, z+4.876) for y, z in k.cut(.502, .681, .054)]
                k.plate(panel, 'hull.shell' if i in (2, 5, 8, 11) else 'hull.tile',
                        .056, .008, k.X)
                if i%3 == 0:
                    for z in (4.604, 5.148):
                        k.fastener((.973, .169, z), k.X, .020)
                    for z, w in ((5.016, .065), (5.081, .017)):
                        k.box((.973, -.047, z), (.005, .294, w), 'hull.mustard')

        # An open A-frame on either side exposes the pivot and focus bell.
        for side in (-1, 1):
            with k.frame(mirror=side):
                for s in (-1, 1):
                    k.box((1.205, .646*s, 3.187), (.316, .344, .152), 'iron', .012, .046)
                    k.bar((1.207, .654*s, 3.218), (1.207, .103*s, 4.255),
                          .173, .159, 'hull.silt', .012, k.X)
                    k.bar((1.292, .594*s, 3.338), (1.292, .252*s, 3.982),
                          .074, .021, 'steel', .005, k.X)
                    k.fastener((1.365, .646*s, 3.191), k.X, .038)
                k.cyl((1.050, 0, 4.238), .221, .334, 'metal', k.X, 32, .009)
                k.cyl((1.203, 0, 4.238), .310, .186, 'iron', k.X, 32, .011)
                k.ring((1.317, 0, 4.238), .268, .169, .078, 'hull.tungsten', k.X, 32, .005)
                k.cyl((1.333, 0, 4.238), .165, .103, 'black', k.X, 32, .004)
                k.cyl((1.384, 0, 4.238), .110, .051, 'titanium', k.X, 12, .004)
                k.cyl((1.411, 0, 4.238), .066, .010, 'carbon', k.X, 6)
                for j in range(6):
                    with k.frame((1.356, 0, 4.238), pitch=60*j):
                        k.fastener((0, .214, 0), k.X, .023)


def _cryostat():
    # Transverse insulated reservoir under the rear service hatch.
    with k.frame((-.353, 1.322, 3.776)):
        k.cyl((0, 0, 0), .321, 1.804, 'metal', k.X, 40, .008)
        k.box((0, .014, 1.288), (2.063, .692, .907), 'hull.tile', .019, .089)
        k.box((0, .003, .845), (1.954, .584, .112), 'hull.tungsten', .009, .050)
        k.box((0, .365, 1.275), (1.252, .058, .594), 'iron', .009, .026)
        k.box((0, .396, 1.275), (1.188, .038, .526), 'hull.shell', .006, .015)
        for s in (-1, 1):
            k.orb((.894*s, 0, 0), (.216, .317, .317), 'titanium', 32, 20)
            k.cyl((.865*s, 0, 0), .339, .071, 'steel', k.X, 32, .006)
            k.cyl((.504*s, 0, 0), .350, .124, 'carbon', k.X, 32, .006)
            k.cyl((.504*s, 0, 0), .354, .085, 'hull.tungsten', k.X, 32, .004)
            k.box((.504*s, 0, -.468), (.174, .479, .381), 'steel', .012, .041)
            k.box((.504*s, 0, -.613), (.269, .577, .107), 'metal', .009, .042)
            for z in (1.081, 1.47):
                k.fastener((s*.507, .417, z), k.Y, .019)
            # Short insulated lines between the cold head and the canister.
            x, x1 = .683*s, .812*s
            for a, z in ((x, 0), (x1, 1.168)):
                k.cyl((a, .355, z), .106, .135, 'steel', k.Y, 12, .005)
                k.cyl((a, .446, z), .076, .068, 'brass', k.Y, 12, .005)
                k.cyl((a, .484, z), .065, .040, 'black', k.Y, 16, .003)
            k.hose([(x, .462, 0), (x, .548, 0), (x, .594, .055), (x, .602, .247),
                    (x1, .600, .859), (x1, .594, 1.103), (x1, .544, 1.168),
                    (x1, .462, 1.168)], .044, 'carbon' if s<0 else 'cu', 12, 4)


def _receiver():
    # The long focal-plane enclosure follows the slit above it. A break in
    # the lower rack reveals the feed lines from the removable electronics.
    with k.frame(_SPECTROMETER):
        k.box((0, 0, 5.139), (.606, 2.388, .758), 'hull.silt', .016, .099)
        k.box((0, 0, 4.727), (.512, 2.231, .126), 'metal', .009, .064)
        k.box((.308, 0, 5.134), (.042, 2.009, .553), 'black', .006, .018)
        with k.frame((.331, 0, 5.134), m=k.basis(k.Y, k.Z, k.X)):
            k.box((0, 0, 0), (1.959, .504, .032), 'hull.tile', .005, .067)
            for s in (-1, 1):
                for t in (-1, 1):
                    k.fastener((s*.871, t*.165, .017), k.Z, .022)
                k.box((s*.651, 0, .020), (.070, .297, .043), 'metal', .005, .016)
        k.box((0, -.653, 3.730), (.551, .847, 1.243), 'iron', .016, .082)
        k.box((.274, -.653, 3.753), (.055, .693, 1.012), 'hull.shell', .009, .024)
        k.box((0, -.653, 4.368), (.466, .726, .084), 'steel', .008, .055)
        for s in (-1, 1):
            k.cyl((0, -.653+s*.184, 4.525), .109, .287, 'carbon', n=20, bv=.006)
            k.cyl((0, -.653+s*.184, 4.594), .116, .050, 'brass', n=20, bv=.004)
        for j in range(2):
            y, z = .492+j*.188, 3.860-j*.202
            k.cyl((0, y, 4.606), .077, .147, 'hull.tungsten', n=12, bv=.006)
            k.cyl((0, -.192, z), .074, .127, 'hull.tungsten', k.Y, 12, .006)
            k.hose([(0, y, 4.591), (0, y, z+.307), (0, y-.038, z+.150),
                    (0, y-.150, z+.038), (0, y-.304, z), (0, -.168, z)],
                   .045, 'cu' if j == 0 else 'carbon', 12, 5)
    with k.frame(_GUIDER):
        k.box((0, 0, 5.325), (.560, .554, .391), 'iron', .014, .146)
        k.cyl((0, 0, 4.785), .237, .713, 'carbon', n=24, bv=.008)
        for z in (4.497, 5.044):
            k.cyl((0, 0, z), .264, .098, 'metal', n=24, bv=.007)
        k.tube((0, 0, 4.184), (0, 0, 4.435), .149, 'hull.tungsten', 24, .231, .006)
        k.cyl((0, 0, 4.142), .178, .119, 'black', n=24, bv=.005)
        k.cyl((0, 0, 4.145), .182, .038, 'brass', n=24, bv=.003)


def survey(inset=0.):
    """Append one complete payload to the caller's current kit part and frame."""
    _chassis()
    _barrel()
    _cryostat()
    _receiver()
    with k.frame((0,0,-inset)):
        _lid()
        _fore_optics()
        _line_scan()
