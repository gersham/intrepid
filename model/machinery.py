"""Machinery under the two flights in the vehicle bay, in local bay metres.

X runs outboard from the centreline, Y aft from the bulkhead and Z up from the bay deck.
Port carries the hydraulic power pack for the ramp. Starboard carries the air set for the
tyres and tools. Everything stays below the stringers and forward of the stair rails.
"""
from kit import *
from interior import DAY
from shells import fbox
from atelier import lathe, knob
from workshop import gauge


def headroom(x):
    """Underside of the stair beams above the bay deck."""
    s = SPEC['bayStairs']
    return -SPEC['bayElevation'] - .385 - (s['top'] - x) * (-SPEC['bayElevation'] - .2083) / (s['top'] - s['bottom'])


def text(side, p, words, size, mat='paint', *more):
    with frame(p):
        with frame(mirror=side):
            label(words, (0, 0, 0), size, mat, X, Z, 1, *more)


def skid(x0, x1, y0, y1):
    """Channel frame on rubber mounts, with a drip tray and lifting eyes."""
    cx, cy, w = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0
    for y in (y0, y1):
        box((cx, y, .115), (w, .070, .012), 'safety', .002)
        box((cx, y, .061), (w, .070, .012), 'safety', .002)
        box((cx, y, .088), (w, .012, .050), 'safety', .001)
        for x in (x0 + .10, cx, x1 - .10):
            box((x, y, .006), (.130, .120, .012), 'steel', .002, .012)
            cyl((x, y, .033), .038, .044, 'rubber', Z, 18, .004)
            for s in (-1, 1):
                fastener((x + s * .047, y, .014), Z, .010)
    for x in (x0 + .02, cx, x1 - .02):
        box((x, cy, .088), (.050, y1 - y0, .060), 'iron', .004)
    box((cx, cy, .126), (w - .05, y1 - y0 - .04, .010), 'steel', .002)
    for y in (y0 + .05, y1 - .05):
        box((cx, y, .138), (w - .05, .008, .024), 'steel', .001)
    for x in (x0, x1):
        torus((x, y1, .140), .026, .007, 'nickel', Y, 18, 8)


def motor(p, r, length, axis, base, mat='slate'):
    """Finned motor with a terminal box. The shaft end is at +axis."""
    a = V(axis)
    p = V(p)
    cyl(p, r * .90, length, mat, axis, 28, .006)
    for k in range(7):
        cyl(p + a * ((k - 3) * length * .105), r, length * .034, mat, axis, 24)
    cyl(p - a * length * .53, r * .97, length * .11, 'black', axis, 28, .008)
    cyl(p + a * length * .52, r * .97, length * .06, 'iron', axis, 28, .004)
    box(p + Z * r * 1.03, (r * .85, r * .85, r * .46), 'iron', .006, .012)
    top = p.z - r * .68
    for s in (-1, 1):
        foot = p + (X if abs(a.y) > .5 else Y) * s * r * .58
        box((foot.x, foot.y, (top + base) / 2), (r * .52, r * .52, top - base + .003), 'iron', .004)


def bulkhead(lines, clips):
    """Surface runs turn into a common gland plate on the pressure skin."""
    low, high = lines[0][0], lines[-1][0]
    for x in clips:
        box((x, .132, (high + low) / 2), (.040, .128, high - low + .06), 'black', .003)
    box((4.98, .085, (high + low) / 2), (.144, .058, high - low + .112), 'steel', .004, .014)
    for z, r, mat in lines:
        cyl((4.98, .141, z), r + .015, .069, 'iron', Y, 8, .003)
        cyl((4.98, .190, z), r + .009, .042, mat, Y, 10, .002)


def lamp(x, y):
    """Bulkhead light clamped below the aft stair beam."""
    z = headroom(x) - .050
    # Hang the body inboard of the inclined flange, on a short return clip.
    with frame((x, y - .038, z)):
        box((.035, .018, .055), (.042, .048, .078), 'steel', .003)
        box((.035, .065, .080), (.042, .100, .028), 'steel', .003)
        box((0, 0, 0), (.260, .090, .044), 'iron', .008, .014)
        box((0, -.004, -.024), (.215, .058, .008), 'whiteL', .002)
        for k in range(4):
            tube((-.085 + .057 * k, -.046, -.024), (-.085 + .057 * k, .044, -.036), .003, 'rim', 6)
    light('Machinery', (x, y - .06, z - .045), (x - .30, .72, .35), 15, DAY, .240, .070)


def hydraulic(side):
    skid(2.36, 3.92, .27, 1.06)
    # Reservoir against the bulkhead, with a bolted lid, breather and sight glass.
    for x in (3.122, 3.758):
        box((x, .455, .145), (.082, .290, .034), 'iron', .004)
    fbox((3.44, .455, .640), .800, .960, .330, 'slate', .012, .030)
    box((3.44, .455, 1.128), (.840, .370, .022), 'steel', .004, .020)
    for x in (3.10, 3.27, 3.44, 3.61, 3.78):
        for y in (.300, .610):
            fastener((x, y, 1.141), Z, .010)
    cyl((3.66, .455, 1.175), .052, .072, 'black', Z, 20, .006)
    cyl((3.42, .455, 1.200), .066, .120, 'ember', Z, 24, .008)
    cyl((3.42, .455, 1.270), .040, .026, 'nickel', Z, 16, .003)
    box((3.115, .624, .760), (.050, .012, .420), 'nickel', .003)
    box((3.115, .632, .760), (.022, .006, .370), 'amberL', .001)
    for z in (.575, .945):
        fastener((3.115, .634, z), Y, .012)
    box((3.350, .624, .880), (.390, .006, .170), 'navy', .001, .010)
    text(side, (3.350, .629, .905), 'RAMP  HYDRAULICS', .026)
    text(side, (3.350, .629, .850), '210 BAR  /  VENT BEFORE SERVICE', .0145, 'safety')
    # Motor, bellhousing and gear pump.
    motor((3.190, .860, .385), .135, .340, -X, .240, 'orange')
    box((3.190, .860, .185), (.330, .250, .110), 'iron', .008, .012)
    lathe((3.015, .860, .385), [(0, .128), (.030, .128), (.070, .088), (.105, .082)], 'iron', -X, 26)
    for k in range(6):
        a = k * tau / 6
        fastener((3.004, .860 + .112 * cos(a), .385 + .112 * sin(a)), -X, .012)
    box((2.850, .860, .385), (.125, .135, .165), 'metal', .010, .016)
    cyl((2.782, .860, .385), .052, .028, 'nickel', X, 20, .004)
    # Two piston accumulators in a clamp frame.
    for x in (3.560, 3.765):
        cyl((x, .900, .146), .073, .034, 'iron', Z, 16, .003)
        lathe((x, .900, .150), [(0, .050), (.012, .080), (.060, .086), (1.090, .086), (1.140, .070), (1.165, .034), (1.215, .030)], 'metal', Z, 26)
        for z in (.340, .660, 1.080):
            ring((x, .900, z), .094, .084, .036, 'black', Z, 26, .003)
        cyl((x, .900, 1.385), .020, .045, 'brass', Z, 12, .003)
        box((x, .984, .870), (.075, .008, .115), 'creamTin', .001)
        text(side, (x, .9895, .880), 'N2', .034, 'ink')
    for z in (.340, 1.080):
        box((3.662, .800, z), (.340, .030, .050), 'steel', .003)
        tube((3.662, .800, z), (3.662, .620, z), .012, 'steel', 10)
    # Valve block. Solenoids stand on top and the isolators face aft.
    box((2.590, .640, .245), (.080, .220, .230), 'iron', .005)
    box((2.590, .640, .425), (.330, .220, .130), 'nickel', .006, .010)
    for k in range(3):
        x = 2.500 + .090 * k
        box((x, .640, .512), (.066, .170, .046), 'black', .004)
        for s in (-1, 1):
            cyl((x, .640 + s * .062, .555), .024, .052, 'iron' if s < 0 else 'blue', Z, 16, .003)
        knob((x, .752, .400), .017, .022, Y, 'red' if k == 1 else 'black', 'titanium')
    for k, n in ((0, .72), (1, .55)):
        x = 2.530 + .125 * k
        tube((x, .720, .465), (x, .790, .465), .007, 'nickel', 8)
        gauge((x, .784, .465), .040, Y, n)
    # Suction, pressure and return lines. The supply leaves through the bulkhead outboard.
    hose([(2.850, .800, .310), (2.850, .660, .270), (2.980, .610, .260), (3.060, .600, .290)], .026, 'rubber', 12, 6)
    hose([(2.850, .922, .430), (2.840, 1.010, .440), (2.700, .990, .330), (2.650, .800, .300), (2.640, .735, .379)], .015, 'steel', 10, 6)
    cyl((2.850, .936, .430), .025, .033, 'brass', Y, 6, .002)
    cyl((2.640, .728, .354), .023, .032, 'brass', Z, 6, .002)
    # Armoured motor lead returns to the starter on the valve bank.
    box((2.749, .640, .525), (.061, .150, .116), 'iron', .006)
    hose([(3.190, .811, .522), (3.189, .731, .518), (3.051, .682, .502),
          (2.883, .657, .521), (2.761, .657, .531)], .013, 'rubber', 8, 4)
    for x, y, z, axis in [(3.19, .797, .522, Y), (2.786, .657, .531, X)]:
        cyl((x, y, z), .021, .032, 'nickel', axis, 8)
    for x in (3.560, 3.765):
        tube((x, .900, .170), (x, .760, .170), .012, 'nickel', 10)
    tube((3.765, .760, .170), (2.700, .760, .170), .012, 'nickel', 10)
    hose([(2.700, .760, .170), (2.665, .755, .180), (2.660, .740, .250), (2.660, .730, .370)], .012, 'nickel', 10, 4)
    lines = [(.235, .012, 'cu'), (.290, .012, 'steel'), (.345, .012, 'steel')]
    for j, (z, r, m) in enumerate(lines):
        y = .185
        hose([(2.480 + .06 * j, .535, .400), (2.480 + .06 * j, .300, .400), (2.500 + .06 * j, y, .390), (2.600 + .06 * j, y, z)], .012, m, 10, 5)
        tube((2.600 + .06 * j, y, z), (4.980, y, z), r, m, 10)
    bulkhead(lines, (2.850, 3.900, 4.600))
    lamp(3.520, 1.110)


def air(side):
    skid(2.36, 3.92, .27, 1.06)
    # Welded receiver on saddles.
    y, z, r = .560, .420, .222
    lathe((2.450, y, z), [(0, .040), (.012, .120), (.045, .185), (.095, .218), (.120, r), (1.060, r), (1.085, .218), (1.135, .185), (1.168, .120), (1.180, .040)], 'blue', X, 40)
    for x in (2.570, 3.030, 3.510):
        ring((x, y, z), r + .004, r - .004, .014, 'steel', X, 40)
    for x in (2.700, 3.370):
        box((x, y, .185), (.070, .330, .110), 'iron', .006)
        ring((x, y, z), r + .010, r - .002, .060, 'black', X, 40, .002)
    fbox((3.030, y + r, .455), .555, .112, .030, 'blue', .003, .013)
    text(side, (3.030, y + r + .016, .455), 'AIR  /  12 BAR', .055)
    cyl((2.442, y, z), .030, .030, 'brass', X, 6, .002)
    tube((2.950, y, .210), (2.950, y, .165), .012, 'brass', 10)
    # Saddle plate, two finned cylinders in a V and their crankcase.
    box((3.110, y, .655), (.720, .300, .026), 'steel', .004, .012)
    for x in (2.850, 3.370):
        box((x, y, .635), (.040, .260, .040), 'iron', .003)
    px, pz = 3.280, .800
    cyl((px, y, pz), .105, .250, 'iron', Y, 28, .010)
    box((px, y, .705), (.250, .230, .080), 'iron', .008, .014)
    for s in (-1, 1):
        with frame((px, y, pz), roll=s * 34):
            cyl((0, 0, .175), .055, .170, 'metal', Z, 22, .003)
            for k in range(7):
                cyl((0, 0, .118 + .021 * k), .079, .008, 'metal', Z, 24, .001)
            box((0, 0, .285), (.150, .140, .050), 'slate', .008, .016)
            for i in (-1, 1):
                for j in (-1, 1):
                    fastener((i * .055, j * .050, .312), Z, .011)
    tube((px - .115, y - .055, 1.035), (px + .115, y - .055, 1.035), .017, 'cu', 12)
    cyl((px, y - .045, 1.105), .062, .080, 'black', Y, 24, .006)
    tube((px, y - .045, 1.045), (px, y - .045, 1.020), .020, 'black', 10)
    motor((2.900, y, .800), .110, .270, Y, .668)
    hose([(2.900, .520, .913), (2.900, .392, .908), (3.080, .278, .819),
          (3.550, .278, .819), (3.724, .416, .819)], .013, 'rubber', 8, 4)
    for x, yy, zz in [(2.900, .507, .913), (3.716, .395, .819)]:
        cyl((x, yy, zz), .023, .035, 'nickel', Y, 8)
    # Belt drive behind an open wire guard.
    gy = y + .205
    for x, zz, q in ((2.900, .800, .055), (px, pz, .125)):
        cyl((x, gy, zz), q, .040, 'steel', Y, 30, .004)
        ring((x, gy, zz), q + .006, q - .012, .010, 'rubber', Y, 30)
        cyl((x, y + .150, zz), .018, .130, 'nickel', Y, 12)
    for s in (-1, 1):
        tube((2.900, gy, .800 + s * .057), (px, gy, pz + s * .127), .007, 'rubber', 8)
    ends = [(2.900, .800, .085), (px, pz, .155)]
    rim = [(ends[0][0] - .085 * sin(a), gy + .040, .800 + .085 * cos(a)) for a in [pi * j / 12 for j in range(13)]]
    rim += [(px + .155 * sin(a), gy + .040, pz - .155 * cos(a)) for a in [pi * j / 16 for j in range(17)]]
    for p, q in zip(rim, rim[1:] + rim[:1]):
        tube(p, q, .0065, 'safety', 8)
    for k in range(13):
        x = 2.835 + .046 * k
        t = max(0, min(1, (x - 2.900) / (px - 2.900)))
        if x < 2.900:
            h = sqrt(max(0, .085 ** 2 - (x - 2.900) ** 2))
        elif x > px:
            h = sqrt(max(0, .155 ** 2 - (x - px) ** 2))
        else:
            h = .085 + .070 * t
        if h > .02:
            tube((x, gy + .040, .800 - h), (x, gy + .040, .800 + h), .0030, 'safety', 6)
    for x, zz in ((2.900, .715), (px, .645)):
        tube((x, gy + .040, zz), (x, gy - .060, .668), .008, 'safety', 8)
    # Dryer tower and service panel at the outboard end.
    box((3.775, .600, .139), (.213, .354, .022), 'iron', .003, .023)
    fbox((3.775, .600, .720), .240, 1.160, .400, 'slate', .012, .024)
    fbox((3.775, .803, 1.060), .190, .330, .012, 'black', .002, .010)
    gauge((3.735, .808, 1.130), .040, Y, .62)
    gauge((3.825, .808, 1.130), .032, Y, .45)
    knob((3.735, .810, .985), .019, .024, Y, 'red', 'titanium')
    box((3.815, .812, .985), (.052, .006, .024), 'tealL', .001)
    text(side, (3.775, .803, .850), 'DRY AIR', .032)
    for k in range(7):
        box((3.775, .803, .345 + .036 * k), (.180, .008, .014), 'black', .001)
    for k in (0, 1):
        x = 3.725 + .100 * k
        lathe((x, .850, .620), [(0, .018), (.010, .032), (.095, .034), (.100, .038), (.135, .038), (.142, .020)], 'nickel' if k else 'brass', Z, 18)
        tube((x, .850, .740), (x, .795, .740), .010, 'nickel', 8)
    # Tyre line on its bracket. The gun hangs beside it.
    with frame((2.640, .905, 0)):
        box((0, 0, .292), (.040, .040, .324), 'iron', .004)
        box((0, .073, .450), (.060, .154, .016), 'steel', .003)
        # One helical length, leaving opposite sides of the hanger on tangents.
        coil = [(.128 * cos(k*tau/24), .028 + .022*k/24, .340 + .128 * sin(k*tau/24)) for k in range(109)]
        hose(coil, .0105, 'orange', 8, 1)
        lathe((-.128, .127, .177), [(0, .008), (.020, .012), (.060, .012), (.075, .018), (.126, .018)], 'brass', Z, 12)
        tube((-.128, .127, .294), coil[-1], .0105, 'orange', 8)
        box((-.064, .007, .238), (.149, .024, .026), 'steel', .003)
        box((-.128, .066, .238), (.036, .127, .026), 'iron', .003)
        hose([coil[0], (.137, .018, .279), (.200, -.030, .190), (.330, -.010, .150), (.700, .000, .148), (.980, -.010, .165), (1.080, -.040, .230), (1.100, -.095, .270)], .0105, 'orange', 8, 4)
        cyl((1.100, -.098, .272), .018, .030, 'brass', Y, 6, .002)
    # Delivery into the receiver, then through the dryer to the ship main.
    hose([(px + .165, y - .060, 1.030), (3.520, y - .060, 1.000), (3.545, y - .060, .860), (3.480, y - .040, .690), (3.470, y - .020, .625)], .016, 'cu', 10, 6)
    hose([(3.250, y - .110, .600), (3.250, .330, .640), (3.400, .250, .700),
          (3.650, .275, .700), (3.725, .405, .700)], .014, 'steel', 10, 5)
    for x, zz in [(3.721, .700), (3.8, .900)]:
        cyl((x, .386, zz), .026, .045, 'brass', Y, 6, .002)
    hose([(3.800, .420, .900), (3.800, .240, .900), (3.900, .185, .900), (4.050, .185, .900)], .014, 'blue', 10, 5)
    tube((4.050, .185, .900), (4.980, .185, .900), .014, 'blue', 10)
    bulkhead([(.900, .014, 'blue')], (4.180, 4.700))
    lamp(3.520, 1.110)


def machinery(side):
    (hydraulic if side < 0 else air)(side)
