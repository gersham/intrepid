"""Intrepid's survey craft. Metres in the caller's frame, forward along -Y."""

from math import cos, radians, sin, sqrt

import kit as k
from hardware import cheek, octa, sections


def _sections(rows, mat, bevel=0, *, loop=False, smooth=False):
    """Closed skin through matching sections, CCW looking back along the sweep."""
    n = len(rows[0])
    vertices = [p for row in rows for p in row]
    faces = [tuple((j*n+i) % len(vertices) for i in face)
             for j in range(len(rows) if loop else len(rows)-1)
             for face in k.sides(n)]
    if not loop:
        faces.extend((tuple(reversed(range(n))), tuple(range(len(vertices)-n, len(vertices)))))
    k.geom(vertices, faces, mat, bevel, smooth=smooth)


def _shell(rows, mat, bevel=0):
    """Clipped rectangular stations (height, width, length, corner)."""
    _sections([[(x, y, z) for x, y in k.cut(w, d, c)] for z, w, d, c in rows], mat, bevel)


def _spin(profile, mat, n, *, hollow=False, smooth=False):
    """Turn a radial section about local Z, beginning at the lower outside edge."""
    _sections([[(r*x, r*y, z) for x, y in k.polar(n)] for r, z in profile],
              mat, loop=hollow, smooth=smooth)


def _arc(inner, outer, bottom, top, start, stop, steps, mat):
    rows = []
    for i in range(steps+1):
        a = radians(start + (stop-start)*i/steps)
        rows.append([(r*cos(a), r*sin(a), h) for r, h in
                     ((outer, bottom), (inner, bottom), (inner, top), (outer, top))])
    _sections(rows, mat)


def _bolt(p, r=.010, axis=k.Z):
    # Low flush head. A deep socket is what reads at this size, not a bright cap.
    k.cyl(p, .9*r, .3*r, 'tungsten', axis, 12)
    k.cyl(k.V(p)+axis*(.155*r), .5*r, .06*r, 'void', axis, 6)


def _optic(r, n):
    """Recessed objective, focus drum, interrupted calibration scale and meniscus."""
    _spin([(r, 0), (r, .19*r), (.933*r, .29*r), (.929*r, .428*r),
           (.871*r, .487*r), (.762*r, .487*r), (.736*r, .436*r), (.736*r, 0)],
          'carbon', n, hollow=True)
    k.ring((0, 0, .172*r), 1.013*r, .966*r, .089*r, 'titanium', n=n)
    k.ring((0, 0, .472*r), .867*r, .825*r, .054*r, 'rim', n=n)
    _spin([(.767*r, .09*r), (.767*r, .404*r), (.677*r, .331*r),
           (.61*r, .324*r), (.61*r, .09*r)], 'void', n, hollow=True)
    k.ring((0, 0, .34*r), .681*r, .636*r, .04*r, 'tungsten', n=n)
    _spin([(.65*r, .08*r), (.65*r, .29*r), (.618*r, .342*r),
           (.52*r, .378*r), (.36*r, .415*r), (.165*r, .437*r)],
          'visor', n, smooth=True)
    # A faint internal reflection at the edge of the inner lens group.
    k.ring((0, 0, .394*r), .46*r, .437*r, .012*r, 'navy', n=n)
    for a in range(0, 360, 45):
        with k.frame(turn=a):
            k.box((0, .788*r, .486*r), (.094*r if not a else .024*r, .044*r, .013*r),
                  'mustard' if not a else 'titanium')


def _jet():
    # Cold-gas nozzle sunk in an armoured boss. Only the throat is seen.
    _spin([(.058,-.004), (.058,.02), (.05,.034), (.041,.034), (.022,.006), (.022,-.004)],
          'steel', 24, hollow=True)
    k.cyl((0, 0, .002), .024, .008, 'void', n=16)


def _feed(span):
    """Paired propellant headers and the saddles that clamp them to a load belt."""
    k.box((0, 0, .006), (span, .103, .031), 'black', .004, .022)
    for s in (-1, 1):
        k.cyl((0, .019*s, .027), .012, span-.014, 'titanium', k.X, 10)
        x = s*(span/2-.037)
        k.box((x, 0, .024), (.047, .096, .051), 'metal', .003, .01)
        _bolt((x, 0, .05), .011)
    k.box((-.087*span, 0, .028), (.058, .081, .039), 'iron', .003, .012)


def _attitude():
    # A triad at each corner leaves the sight line, array hinges and capture ring clear.
    for side in (-1, 1):
        with k.frame(mirror=side):
            for z in (.205, 1.307):
                with k.frame((.484, 0, z), m=k.basis(k.Y, k.Z, k.X)):
                    _feed(.426)
            for end in (-1, 1):
                y = end*.366
                k.box((.456, y*.87, .756), (.079, .084, 1.088), 'steel', .008, .017)
                k.box((.462, end*.362, .756), (.043, .034, .91), 'titanium', .004, .008)
                for z, up in ((.205, -1), (1.307, 1)):
                    k.box((.411, .83*y, z), (.222, .208, .211), 'iron', .009, .044)
                    with k.frame((.492, y, z)):
                        _shell([(-.089,.111,.111,.025), (-.062,.155,.155,.027),
                                (.062,.155,.155,.027), (.089,.111,.111,.025)], 'black', .004)
                        with k.frame((.073, 0, 0), roll=90):
                            _jet()
                        with k.frame((0, .073*end, 0), pitch=-90*end):
                            _jet()
                        with k.frame((0, 0, .086*up), pitch=90-90*up):
                            _jet()
    with k.frame((0, -.381, 1.325), pitch=90):
        _feed(.637)
    with k.frame((0, .381, .185), m=k.basis(-k.X, k.Z, k.Y)):
        _feed(.637)


def _solar_wing():
    """One pair of hinged leaves, latched flat along the bus. Local +Z is outboard."""
    k.box((0, 0, .012), (.532, .872, .086), 'steel', .008, .046)
    k.box((0, 0, .059), (.554, .892, .036), 'carbon', .005, .028)
    k.box((0, 0, .080), (.569, .904, .023), 'metal', .004, .018)
    k.box((0, 0, .093), (.540, .862, .011), 'void', .002, .009)
    for j in range(6):
        v = (j-2.5)*.14
        for i in (-1, 0, 1):
            u = i*.174
            k.box((u, v, .099), (.168, .134, .006), 'visor', 0, .011)
            for s in (-1, 1):
                k.box((u+s*.041, v, .102), (.0018, .129, .0014), 'metal')
    for u in (-.087, .087):
        k.box((u, 0, .1005), (.003, .84, .005), 'metal')
    for s in (-1, 1):
        k.box((0, s*.44, .094), (.422, .018, .013), 'porcelain', .002, .005)
        k.box((-.131, s*.44, .101), (.087, .016, .003), 'mustard')
        for u in (-.238, .238):
            _bolt((u, s*.439, .092), .009)
        k.box((s*.27, 0, .012), (.042, .894, .074), 'black', .005, .01)
    for v in (-.315, 0, .315):
        k.box((-.266, v, .049), (.08, .16, .052), 'iron', .004, .013)
        k.cyl((-.297, v, .062), .026, .172, 'titanium', k.Y, 12)
        for j in (-1, 1):
            k.cyl((-.297, v+j*.055, .062), .031, .033, 'black', k.Y, 12)
        k.box((.281, v, .056), (.038, .081, .067), 'steel', .003, .008)
        k.box((.282, v, .093), (.031, .053, .014), 'titanium', .002)
        _bolt((.282, v, .101), .007)


def _scanner():
    # The optical bench rides between two trunnions. Local +Z looks out of the nose.
    with k.frame((0, -.272, .935), pitch=90):
        _shell([(-.067,.768,.682,.138), (.036,.777,.692,.138),
                (.085,.70,.652,.135)], 'black', .008)
        _shell([(.061,.731,.671,.132), (.105,.707,.655,.125),
                (.129,.662,.618,.118)], 'porcelain', .005)
        k.cyl((0, 0, .13), .305, .039, 'iron', n=16, bv=.004)
        with k.frame((0, 0, .084)):
            _optic(.278, 48)
        for a in (45, 135, 225, 315):
            with k.frame(turn=a):
                k.box((0, .308, .143), (.095, .05, .034), 'navy', .004, .014)
        # Brow with a broken ochre band above the focus reference.
        _arc(.287, .311, .147, .211, 52, 128, 16, 'porcelain')
        _arc(.288, .312, .202, .215, 82, 98, 6, 'mustard')
        for s in (-1, 1):
            with k.frame(mirror=s):
                k.cyl((.369, 0, .025), .091, .122, 'metal', k.X, 16, .004)
                k.cyl((.433, 0, .025), .068, .034, 'carbon', k.X, 16)
                k.cyl((.452, 0, .025), .036, .015, 'titanium', k.X, 8)
                k.box((.4, 0, .067), (.064, .32, .093), 'iron', .005, .023)
                k.box((.4, 0, .116), (.04, .228, .014), 'black', .002, .009)
                for v in (-.082, .082):
                    _bolt((.4, v, .124), .011)


def _capture():
    # Passive capture flange and concentric contact tracks on the underside.
    _spin([(.308,.021), (.308,.067), (.363,.109), (.363,.153)], 'steel', 32)
    k.ring((0, 0, .025), .335, .251, .042, 'iron', n=32, bv=.004)
    for r in (.223, .196):
        k.ring((0, 0, .018), r, r-.011, .012, 'brass', n=32)
    k.cyl((0, 0, .025), .149, .023, 'black', n=16)
    for a in range(0, 360, 90):
        with k.frame(turn=a):
            k.box((0, .318, .047), (.124, .106, .078), 'metal', .006, .017)
            k.box((0, .363, .048), (.082, .027, .039), 'mustard', .004)
            for x in (-.036, .036):
                _bolt((x, .349, .008), .011, -k.Z)
            with k.frame(turn=45):
                k.box((0, .293, .006), (.107, .056, .008), 'black', .002, .009)
                for x in (-.036, .036):
                    k.cyl((x, .293, .002), .012, .004, 'brass', n=12)


def _avionics():
    with k.frame((0, -.335, .368), pitch=90):
        k.box((0, 0, 0), (.737, .413, .105), 'steel', .008, .063)
        _shell([(.043,.706,.383,.071), (.076,.696,.37,.065),
                (.103,.642,.322,.051)], 'porcelain', .005)
        k.box((0, .019, .104), (.548, .181, .023), 'carbon', .004, .028)
        k.box((-.111, .019, .119), (.296, .153, .014), 'void', .002, .018)
        for i in range(9):
            with k.frame((-.23+.029*i, .019, .135), turn=-13):
                k.box((0, 0, 0), (.014, .111, .025), 'iron', .003)
        k.box((.152, .02, .116), (.192, .123, .018), 'steel', .002, .013)
        k.box((.152, .039, .127), (.146, .036, .014), 'void', .002)
        for j in range(5):
            k.box((.1+j*.026, .039, .135), (.016, .019, .004),
                  'dim' if j < 2 else 'iron')
        k.box((.154, -.013, .127), (.136, .015, .007), 'mustard')
        k.box((-.138, -.117, .104), (.12, .018, .003), 'mustard')
        for x in (-.284, .284):
            for v in (-.103, .103):
                _bolt((x, v, .104), .009)
    for s in (-1, 1):
        with k.frame(mirror=s):
            k.box((.379, -.325, .443), (.089, .095, .283), 'black', .008, .019)
            k.tube((.381,-.369,.31), (.381,-.369,.568), .024, 'titanium', 12)
            for z in (.335, .414, .549):
                k.cyl((.381, -.369, z), .033, .042, 'iron', n=12)
            k.bar((.348,-.32,.519), (.423,-.31,.788), .061, .054, 'metal', .006)
    k.box((0, -.357, .581), (.457, .103, .052), 'carbon', .004, .02)
    for x in (-.181, .181):
        k.box((x, -.399, .581), (.056, .034, .035), 'titanium', .003)


def _radiator():
    # Rear thermal shutters, two coolant headers and the service disconnect.
    with k.frame((0, .343, .791), m=k.basis(-k.X, k.Z, k.Y)):
        k.box((0, 0, .014), (.757, 1.021, .094), 'black', .008, .071)
        k.box((0, .113, .065), (.631, .712, .046), 'metal', .007, .047)
        for s in (-1, 1):
            x = s*.149
            k.box((x, .108, .089), (.267, .647, .021), 'void', .004, .02)
            for j in range(12):
                with k.frame((x, -.177+j*.052, .108), pitch=-24):
                    k.box((0, 0, 0), (.241, .022, .049), 'iron', .003)
            k.cyl((s*.345, 0, .075), .023, .805, 'steel', k.Y, 16)
            for v in (-.381, -.179, .193, .381):
                k.box((s*.345, v, .067), (.079, .048, .084), 'steel', .004, .013)
                _bolt((s*.345, v, .11), .009)
        k.box((0, -.363, .073), (.59, .201, .081), 'porcelain', .005, .04)
        k.box((.049, -.365, .116), (.376, .102, .031), 'black', .003, .018)
        for i in range(6):
            k.box((-.085+i*.053, -.365, .133), (.026, .06, .01), 'tungsten', .002)
        k.box((-.204, -.36, .115), (.018, .15, .006), 'mustard')


def _antenna():
    # Canted, folded flat-panel antenna on a transverse shaft. The hinge remains visible.
    k.cyl((0, 0, 1.387), .28, .095, 'steel', n=24, bv=.006)
    k.cyl((0, 0, 1.438), .225, .032, 'black', n=24, bv=.004)
    k.cyl((0, .027, 1.456), .04, .736, 'metal', k.X, 16)
    for s in (-1, 1):
        k.box((s*.334, .023, 1.41), (.085, .167, .148), 'iron', .006, .023)
        k.cyl((s*.374, .027, 1.456), .059, .049, 'black', k.X, 16, .004)
        k.cyl((s*.403, .027, 1.456), .034, .017, 'rim', k.X, 12)
        _bolt((s*.412, .027, 1.456), .018, s*k.X)
        for j in (-1, 1):
            k.box((s*.371, j*.204, 1.378), (.109, .179, .049), 'carbon', .004, .015)
            for i in range(4):
                k.box((s*.371, j*.204+(i-1.5)*.036, 1.405),
                      (.075, .016, .021), 'titanium', .002)
    with k.frame((0, .019, 1.46), pitch=12):
        _shell([(-.033,.553,.419,.089), (.005,.68,.556,.095),
                (.031,.68,.556,.095)], 'iron', .004)
        k.box((0, 0, .033), (.661, .537, .019), 'carbon', .003, .085)
        _shell([(.04,.649,.525,.088), (.058,.649,.525,.088),
                (.074,.601,.481,.074)], 'porcelain', .004)
        k.box((-.168, 0, .074), (.03, .472, .003), 'mustard')
        for s in (-1, 1):
            for x in (-.253, .253):
                _bolt((x, .153*s, .074), .009)
        for j in range(3):
            k.box((.094, .108+j*.028, .074), (.223, .011, .003), 'navy', 0, .004)


def orbital():
    """One autonomous scanner with stowed arrays, in a 1.25 x 1.00 x 1.60 m bay."""
    _shell([(.1,.742,.643,.121), (.171,.896,.707,.084),
            (1.296,.896,.707,.084), (1.374,.798,.672,.111)], 'carbon', .009)
    for z in (.198, 1.305):
        k.box((0, 0, z), (.963, .757, .15), 'iron', .008, .079)
        k.box((0, 0, z), (.972, .768, .047), 'steel', .004, .085)
    for side in (-1, 1):
        with k.frame(mirror=side):
            k.box((.48, 0, .756), (.111, .496, .839), 'black', .006, .033)
            with k.frame((.5, 0, .756), m=k.basis(k.Y, k.Z, k.X)):
                _solar_wing()
    _attitude()
    _capture()
    _scanner()
    _avionics()
    _radiator()
    _antenna()


def _duct(forward):
    # One rolled aerofoil duct with a full lip. The bore stays at 322 mm.
    _spin([(.1645,.198), (.1715,.211), (.1755,.234), (.1755,.262), (.1735,.2695),
           (.1685,.2725), (.1638,.2695), (.161,.262), (.161,.204)], 'navy', 56, hollow=True, smooth=True)
    # Forward pair only: a painted lip gives the heading at a glance.
    if forward:
        _arc(.1632, .1739, .2692, .2738, -62, 62, 20, 'mustard')
    # A dark joint where the two half ducts are bonded.
    for a in (-104, 104):
        with k.frame(turn=a):
            k.box((.1683, 0, .236), (.0166, .005, .0765), 'black')


def _blade():
    # Sections run along the radius. Pitch falls away from the root and the swept
    # tip is cropped short of the duct. Mirroring a whole rotor reverses its pitch.
    sections = []
    for radius, sweep, chord, depth, pitch in (
            (.018, .000, .015, .006, 19), (.037,-.005, .026, .005, 23),
            (.062,-.010, .040, .004, 18), (.093,-.008, .041, .0035, 13),
            (.122, .001, .033, .003, 10), (.136, .008, .027, .003, 8),
            (.145, .014, .021, .0027, 6), (.149, .018, .012, .0023, 5)):
        c, s = cos(radians(pitch)), sin(radians(pitch))
        sections.append([(radius, sweep+chord*u*c-depth*v*s, .237+chord*u*s+depth*v*c)
                         for u, v in ((-.47,-.24), (-.24,-.48), (.48,-.17),
                                      (.50,.04), (-.14,.55), (-.48,.28))])
    _sections(sections[:6], 'titanium')
    _sections(sections[5:], 'stencil')


def _rotor(forward, phase):
    # Local +X points away from the airframe along the diagonal spar.
    _duct(forward)
    _sections([[(x, y, z+dz) for y, dz in k.cut(w, h, .007)]
               for x, z, w, h in ((-.238,.168,.082,.056), (-.182,.18,.06,.046),
                                  (-.135,.188,.034,.032), (-.028,.189,.026,.027),
                                  (.005,.189,.042,.031))], 'tile', .002)
    # Two flat stators finish the tripod that holds the motor.
    for a in (-68, 68):
        with k.frame(turn=a):
            _sections([[(x, y, z) for y, z in ((-.003, b), (.003, b), (.003, t), (-.003, t))]
                       for x, b, t in ((.02,.176,.206), (.164,.203,.226))], 'tile')
    _spin([(.022,.158), (.034,.168), (.038,.186), (.036,.21), (.031,.214)], 'black', 24)
    _spin([(.036,.217), (.037,.224), (.03,.231), (.025,.234),
           (.025,.243), (.02,.252), (.009,.258)], 'tungsten', 24)
    for a in range(0, 360, 120):
        with k.frame(turn=phase+a):
            _blade()


def _skid():
    """One flat runner on two raked legs, with its charge shoes underneath."""
    run = [(-.204,.042), (-.182,.014), (-.162,.003), (.162,.003), (.182,.014), (.204,.042),
           (.196,.048), (.172,.022), (.156,.015), (-.156,.015), (-.172,.022), (-.196,.048)]
    cheek(run, .1045, .1175, 'black', .0015)
    for s in (-1, 1):
        k.box((.111, s*.112, .004), (.022, .07, .008), 'titanium', .001, .005)
        _sections([[(x+u, y*s*1., z) for u, y in ((-h, y0-d), (h, y0-d), (h, y0+d), (-h, y0+d))][::s]
                   for x, y0, z, h, d in ((.111,.112,.008,.0055,.026), (.09,.1,.07,.006,.014),
                                          (.062,.086,.148,.008,.02))], 'tile', .001)


def _sensor():
    """Survey head: a clipped housing between two side plates, behind flat glass."""
    k.cyl((0, -.137, .13), .038, .03, 'black', n=24)
    for s in (-1, 1):
        cheek([(-.19,.07), (-.166,.052), (-.146,.062), (-.118,.118), (-.118,.142), (-.158,.142), (-.19,.1)],
              s*.0545, s*.064, 'tile', .0015)
        k.cyl((s*.0655, -.167, .083), .013, .005, 'steel', k.X, 16)
    sections([octa(*q) for q in ((.046,.05,.116,.016,.012,-.202), (.052,.043,.124,.02,.014,-.194),
                                 (.052,.043,.124,.02,.014,-.134), (.036,.055,.112,.014,.01,-.112))], 'chalk', .002)
    k.box((0, -.2025, .083), (.082, .003, .054), 'tungsten', .0008, .008)
    k.box((0, -.2042, .083), (.07, .0016, .042), 'visor', 0, .005)
    # Two unequal lenses sit behind the one window.
    for x, r in ((-.014, .015), (.021, .008)):
        k.ring((x, -.2054, .083), r, r*.72, .0014, 'titanium', k.Y, 24)


def _fuselage():
    # The concave shoulders follow the four ducts, leaving the annuli separate.
    side = [(.018,-.154), (.027,-.123), (.044,-.093), (.066,-.064),
            (.097,-.038), (.125,-.017), (.125,.017), (.097,.038),
            (.066,.064), (.044,.093), (.027,.123), (.018,.154)]
    plan = side + [(-x, y) for x, y in reversed(side)]
    def fairing(stations, mat, bevel=.002):
        _sections([[(x*w, y*d, z) for x, y in plan] for z, w, d in stations], mat, bevel)

    # Belly, with a long rising stern.
    sections([octa(*q) for q in ((.04,.142,.186,.012,.012,-.172), (.07,.117,.198,.02,.02,-.132),
                                 (.076,.11,.198,.02,.022,.075), (.05,.14,.194,.016,.014,.176))], 'tile', .002)
    fairing([(.172,.86,.96), (.194,1,1), (.238,1,1), (.246,.96,.98)], 'navy')
    fairing([(.244,.93,.955), (.25,.93,.955)], 'black', 0)
    # A single roof shell. Its long bevel carries the light round the waist.
    fairing([(.249,.95,.97), (.264,.92,.945), (.288,.66,.83)], 'chalk')
    k.prism([(-.026,-.098), (.026,-.098), (.034,-.03), (.034,.06), (.024,.074), (-.024,.074), (-.034,.06), (-.034,-.03)],
            .2875, .2985, 'chalk', .002)
    k.box((-.0215, -.002, .2988), (.006, .104, .0012), 'mustard')
    k.box((0, .098, .2882), (.03, .022, .002), 'black', 0, .004)
    k.box((0, -.116, .2882), (.022, .006, .002), 'dim')
    for s in (-1, 1):
        with k.frame(mirror=s):
            _skid()
    # Battery drawer and its one pull.
    k.box((0, .02, .1105), (.094, .15, .012), 'navy', .002, .014)
    k.box((0, .078, .1035), (.044, .012, .003), 'mustard', .0005)
    k.box((0, .178, .166), (.05, .008, .02), 'black', .001, .004)


def quad():
    """One ducted four-rotor survey craft, resting on its own charge shoes."""
    _fuselage()
    _sensor()
    for x in (-1, 1):
        for y in (-1, 1):
            with k.frame((x*.198, y*.198, 0), turn=y*(45 if x > 0 else 135)):
                # Reflect across local X (radial direction) for counter-rotating pairs.
                with k.frame(m=k.basis(k.X, (x*y)*k.Y, k.Z)):
                    _rotor(y < 0, 13*x+24*y)
