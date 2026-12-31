"""Moulded cores and the covers wrapped around them, shared by the robots and the suits.

form() lofts a superellipse through a few sections. surf() is the skin of the same loft as
a sheet, with u as arc length from the face and v as height, so panel() can lay a cover over
the core with an even gap and a dark return. Everything is smooth shaded with support loops.
The browser copy uses fewer steps.
"""
from interior import *
import kit, share, atelier
from atelier import fillet, skin, shell, rounded, offset, np, PchipInterpolator

__all__ = ('tube', 'cyl', 'fbox', 'form', 'surf', 'panel', 'on', 'decal', 'bolt', 'casting', 'shield',
           'fillet', 'lathe', 'limb', 'skin', 'shell', 'sheet')

def limb(rows, mat, up=X, r=.35, steps=6, ends=.45, seg=3, power=None, roll=(.0, .06, .2, .45, .75)):
    if share.WEB:
        steps, seg, roll = max(1, steps//2), min(seg, 2), (0, .15, .55) if len(roll) > 3 else roll
    atelier.limb(rows, mat, up, r, steps, ends, seg, power, roll)


def lathe(p, profile, mat, axis=Z, n=28, cap=True):
    atelier.lathe(p, profile, mat, axis, max(10, round(n*.62)) if share.WEB else n, cap)


def sheet(m):
    """Finer curvature is only worth its triangles in Cycles."""
    return m*1.8 if share.WEB else m


# Turned parts and mouldings carry support loops, so they stay round and crisp
# in the web export, which drops every small bevel modifier.
def tube(a, b, r, mat='metal', n=12, r2=None, bv=0, cap=True):
    a, b = V(a), V(b)
    d = b - a
    q = r if r2 is None else r2
    if n <= 8 or min(r, q) < .009 or d.length < .003:
        return kit.tube(a, b, r, mat, n, r2, bv, cap)
    e = min(.0025, .14*min(r, q), .3*d.length)
    k = e*.35
    lathe(a, [(0, r-e), (e, r), (e+k, r), (d.length-e-k, q), (d.length-e, q), (d.length, q-e),
              (d.length, q-e-k)], mat, d, round(n*(1. if share.WEB else 1.5)))


def cyl(p, r, h, mat, axis=Z, n=24, bv=0):
    d = V(axis).normalized()*(.5*h)
    tube(V(p)-d, V(p)+d, r, mat, n, bv=bv)


def fbox(p, w, h, d, mat, bv=.014, c=.035):
    if min(w, h, d) < .009:
        return box(p, (w, d, h), mat)
    with frame(p, pitch=-90):
        fillet((0, 0, 0), w, h, d, min(c*.8, .46*min(w, h)), mat, min(.005, d*.3), 4 if c > .02 else 2)


def _rows(rows):
    """Interpolate (height, x, y, breadth, depth) sections without overshoot."""
    q = np.array([r[:5] for r in rows], float)
    return PchipInterpolator(q[:, 0], q[:, 1:]), q[0, 0], q[-1, 0]


def _radius(a, w, d, p):
    return ((np.abs(np.sin(a))*2/w)**p + (np.abs(np.cos(a))*2/d)**p)**(-1/p)


def form(mat, *rows, n=28, p=2.7, steps=3, roll=.010):
    """Moulded core. The section is a superellipse and both ends are rolled over."""
    if share.WEB:
        n, steps = max(14, round(n*.62)), max(1, steps//2)
    f, lo, hi = _rows(rows)
    roll = min(roll, .3*(hi-lo))
    hs = [r[0] for r in rows]
    z = {round(float(v), 5) for a, b in zip(hs, hs[1:]) for v in np.linspace(a, b, steps+1)}
    z = sorted(v for v in z if lo+roll*1.05 < v < hi-roll*1.05)
    bend = [(1-cos(t), 1-sin(t)) for t in ((0, .7, pi/2) if share.WEB else (0, .55, 1.05, pi/2))]
    ends = [(lo+roll*u, roll*v) for u, v in bend]
    tops = [(hi-roll*u, roll*v) for u, v in bend[::-1]]
    a = np.linspace(0, tau, n, endpoint=False)
    out = []
    for h, inset in [(lo, roll*1.5), *ends, *((v, 0) for v in z), *tops, (hi, roll*1.5)]:
        cx, cy, w, d = f(h)
        r = _radius(a, max(w-2*inset, .004), max(d-2*inset, .004), p)
        # Counterclockwise in plan, starting on the centre of the face.
        out.append([(cx-t*sin(q), cy+t*cos(q), h) for t, q in zip(r, a)])
    shell(out, mat)


def surf(*rows, p=2.7):
    """The skin of a form as a sheet: u is arc length from the face, v is height."""
    f, lo, hi = _rows(rows)
    size = f(np.linspace(lo, hi, 9))
    scale = float(size[:, 2:].mean()/2)

    def pos(u, v):
        u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float))
        k = f(np.clip(v, lo, hi))
        a = u/scale
        r = _radius(a, k[..., 2], k[..., 3], p)
        return np.stack([k[..., 0]+r*np.sin(a), k[..., 1]+r*np.cos(a), v], -1)
    return pos


def panel(pos, path, mat, cap=.007, r=.012, holes=(), step=.022, base=-.003, bevel=.003):
    """Formed cover standing off the core, with a dark return at every edge."""
    if share.WEB:
        step *= 1.8
    skin(rounded(path, r, 2 if share.WEB else 3), pos, cap, base, mat, bevel, holes, step, True, 'black', None, True)


def on(pos, u, v, h=0.):
    """A point above the sheet, with its reading axes and outward normal."""
    e = .002
    a, b, c = (V(pos(np.array(x), np.array(y))) for x, y in ((u, v), (u+e, v), (u, v+e)))
    x, y = (b-a).normalized(), (c-a).normalized()
    n = y.cross(x).normalized()
    return a + n*h, x, y, n


def decal(text, pos, u, v, h, size, mat='ink', side=1):
    p, x, y, n = on(pos, u, v, h)
    label(text, p, size, mat, x*side, y, 1, .105)


def bolt(pos, u, v, h, r=.0045):
    p, x, y, n = on(pos, u, v, h)
    kit.cyl(p, r, .004, 'steel', n, 8)
    kit.cyl(p + n*.002, r*.5, .002, 'void', n, 6)


def casting(mat, *sections, **k):
    """Height, centre of section, breadth, depth. The corner cut sets the squareness."""
    c = sum(s[5]/min(s[3], s[4]) for s in sections)/len(sections)
    size = min(min(s[3], s[4]) for s in sections)
    form(mat, *sections, p=max(2.3, 4.4-6*c), roll=min(.009, .12*size),
          n=k.get('n', 24 if size > .06 else 18), steps=2)


def shield(mat, back, face, path, lip=.003):
    """Front cladding with rounded corners and a shallow rolled edge."""
    if sum(x*v - u*z for (x, z), (u, v) in zip(path, path[1:] + path[:1])) < 0:
        path = path[::-1]
    size = min(max(q[i] for q in path)-min(q[i] for q in path) for i in (0, 1))
    path = rounded(path, min(.010, .16*size), 2)
    lip = max(lip, .0012)
    out = []
    for y, inset in ((back, 0), (face-lip, 0), (face-.35*lip, .28*lip), (face, lip), (face, 1.3*lip)):
        out.append([(x, y, z) for x, z in np.asarray(path if not inset else offset(path, inset))][::-1])
    shell(out, mat)
