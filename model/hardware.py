"""Shared hard-surface forms for Intrepid's articulated fittings.

Everything is drawn in the caller's frame, in metres. Each helper makes one closed
body, so a fitting is assembled from a few large forms with real gaps between them.
"""
from kit import *


def sections(rows, mat, bv=0, loop=False, cap=True):
    """Skin matching closed sections. loop=True joins the last section to the first."""
    n = len(rows[0])
    assert all(len(r) == n for r in rows)
    count = len(rows) if loop else len(rows)-1
    v = [p for r in rows for p in r]
    f = [tuple((j*n+i) % len(v) for i in q) for j in range(count) for q in sides(n)]
    if cap and not loop:
        f += [tuple(reversed(range(n))), tuple(range(len(v)-n, len(v)))]
    geom(v, f, mat, bv)


def casing(w, d, c, wall, z0, z1, mat, bv=0):
    """Clipped rectangular tube with an even wall."""
    out = cut(w, d, c)
    bore = cut(w-2*wall, d-2*wall, max(.001, c-.586*wall))
    sections([[(x, y, z) for x, y in loop] for loop, z in
              ((out, z0), (out, z1), (bore, z1), (bore, z0))], mat, bv, True)


def slab(w, d, c, z0, z1, mat, bv=0, chamfer=0):
    """Clipped plate with an optional machined top chamfer."""
    rows = [[(x, y, z0) for x, y in cut(w, d, c)]]
    if chamfer:
        rows += [[(x, y, z1-chamfer) for x, y in cut(w, d, c)],
                 [(x, y, z1) for x, y in cut(w-2*chamfer, d-2*chamfer, max(.001, c-.586*chamfer))]]
    else:
        rows.append([(x, y, z1) for x, y in cut(w, d, c)])
    sections(rows, mat, bv)


def cheek(outline, x0, x1, mat, bv=0, ease=0):
    """Extrude a (y, z) side profile across x. ease draws in the outboard edge."""
    p = sh.orient_polygons(sh.Polygon(outline))
    a = list(p.exterior.coords)[:-1]
    rows = [[(x0, y, z) for y, z in a]]
    if ease:
        s = 1 if x1 > x0 else -1
        q = list(p.buffer(-ease, join_style='mitre').exterior.coords)[:-1]
        # Match the inset ring to the original corners by position.
        q = [min(q, key=lambda e: (e[0]-y)**2+(e[1]-z)**2) for y, z in a]
        rows += [[(x1-s*ease, y, z) for y, z in a], [(x1, y, z) for y, z in q]]
    else:
        rows.append([(x1, y, z) for y, z in a])
    if x1 < x0:
        rows.reverse()
    sections(rows, mat, bv)


def barrel(rows, mat, n=24, axis=Y, p=(0, 0, 0), loop=False, turn=0, bv=0):
    """Turned body. rows are (distance along axis, radius)."""
    z = V(axis).normalized()
    x = (Z if abs(z.z) < .975 else X).cross(z).normalized()
    y = z.cross(x)
    p = V(p)
    ring = [x*cos(tau*i/n+turn)+y*sin(tau*i/n+turn) for i in range(n)]
    sections([[p+z*h+a*r for a in ring] for h, r in rows], mat, bv, loop)


def seat(p, axis=Z, r=.02, mat='tungsten'):
    """Flush socket head in a dark counterbore."""
    a = V(axis)
    p = V(p)
    cyl(p, 1.36*r, .003, 'black', a, 12)
    cyl(p+a*.002, r, .004, mat, a, 12)
    cyl(p+a*.0045, .5*r, .002, 'void', a, 6)


def chain(path, w, h, mat, n=9, gap=.16, up=X):
    """Linked guide along a smooth path. Each link is a rigid clipped box."""
    pts = [V(p) for p in path]
    fine = []
    for i in range(len(pts)-1):
        a, b, c, d = pts[max(i-1, 0)], pts[i], pts[i+1], pts[min(i+2, len(pts)-1)]
        for j in range(12):
            t = j/12
            fine.append(b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a))))
    fine.append(pts[-1])
    run = [0.]
    for a, b in zip(fine, fine[1:]):
        run.append(run[-1]+(b-a).length)
    def at(s):
        for i in range(len(run)-1):
            if s <= run[i+1]:
                return fine[i].lerp(fine[i+1], (s-run[i])/max(1e-9, run[i+1]-run[i]))
        return fine[-1]
    step = run[-1]/n
    for i in range(n):
        a, b = at((i+gap/2)*step), at((i+1-gap/2)*step)
        x = (b-a).normalized()
        z = V(up)
        y = z.cross(x).normalized()
        with frame((a+b)*.5, m=basis(x, y, x.cross(y))):
            box((0, 0, 0), ((b-a).length, h, w), mat, .004, .008)
            box((0, 0, 0), ((b-a).length*.42, h+.008, w*.62), 'steel', .002)
    # A flexible core keeps the run visibly continuous between its links.
    hose([at(run[-1]*i/8) for i in range(9)], h*.3, 'black', 8, 2)


def octa(w, zb, zt, shoulder, skirt, y):
    """Transverse section with a broad roof and clipped shoulders."""
    return [(-w+skirt, y, zb), (w-skirt, y, zb), (w, y, zb+skirt), (w, y, zt-shoulder),
            (w-shoulder*1.15, y, zt), (-w+shoulder*1.15, y, zt), (-w, y, zt-shoulder), (-w, y, zb+skirt)]
