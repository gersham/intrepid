"""Intrepid's tank register. The liner loft drives the drawing and inventory.

All dimensions are in assembled metres. Run "python model/tankage.py" for
the per-bank report or use --json for the drawing and --csv for a manifest.
No scene, Python packages or Blender installation are needed for the ledger.
"""
from dataclasses import dataclass
import csv
import json
import math
import sys

from tank_frames import FRAMES

from stations import SHIP

# Each propulsion vessel contains a screened graphite basket and a liquid
# sump. Water in the bed counts towards water stock, never as extra capacity.
# The remaining volume is margin for the basket, transfer gear and headspace.
STORAGE = SHIP['fuel']['storage']
BED = STORAGE['bedFraction']
PACKING, WATER_FILL = STORAGE['packing'], STORAGE['waterFill']
PELLET, WATER = STORAGE['pelletKgM3'], STORAGE['waterKgM3']
SERVICE = dict(combined='Flooded bed', fresh='Crew water')
BANK = dict(W='Fresh water', K='Lower hull', A='Upper hull', F='Wings', T='Fixed tail')
ZONE = dict(W='belly', K='belly', A='attic', F='wing', T='attic')


@dataclass(frozen=True)
class Tank:
    key: str
    fore: float
    aft: float
    left: float
    right: float
    end_left: float
    end_right: float
    bottom: float
    bx: float
    by: float
    top: float
    tx: float
    ty: float

    @property
    def bank(self):
        return self.key[0]

    @property
    def fresh(self):
        return self.bank == 'W'

    @property
    def kind(self):
        return 'fresh' if self.fresh else 'combined'

    @property
    def sides(self):
        return (0,) if self.left < 0 else (-1, 1)

    @property
    def wall(self):
        # Combined allowance for shell, spacing, insulation and inner liner.
        return .04 if self.fresh else .08

    @property
    def length(self):
        return self.aft - self.fore

    def height(self, x, y, top):
        level, dx, dy = (self.top, self.tx, self.ty) if top else (self.bottom, self.bx, self.by)
        return level + dx * (x - self.left) + dy * (y - self.fore)

    def edges(self, y, inset=0.):
        # Offset each side along its normal, including a swept planform.
        def pos(a, b, offset):
            slope = (b-a) / self.length
            return a + slope * (y-self.fore) + offset * math.hypot(1, slope)
        return pos(self.left, self.end_left, inset), pos(self.right, self.end_right, -inset)

    @property
    def radius(self):
        dims = []
        for y in (self.fore, self.aft):
            a, b = self.edges(y)
            dims.append(b-a)
            dims.extend(self.height(x,y,True)-self.height(x,y,False) for x in (a,b))
        return min(.215, .185 * min(dims))

    def section(self, y, inset=0.):
        """A clockwise octagon in XZ with clipped corners at each chine."""
        l, r = self.edges(y, inset)
        c = self.radius - .35 * max(inset, 0.)
        bottom = lambda x: self.height(x,y,False) + inset * math.hypot(1,self.bx,self.by)
        top = lambda x: self.height(x,y,True) - inset * math.hypot(1,self.tx,self.ty)
        assert c > 0 and l + 2*c < r and all(top(x)-bottom(x) > 2*c for x in (l,r)), self.key
        return [(l,y,bottom(l)+c), (l,y,top(l)-c), (l+c,y,top(l+c)), (r-c,y,top(r-c)),
                (r,y,top(r)-c), (r,y,bottom(r)+c), (r-c,y,bottom(r-c)), (l+c,y,bottom(l+c))]

    def loft(self, inside=False):
        """Same four frames for the shaped jacket and the actual storage cavity."""
        wall = self.wall if inside else 0.
        nose = min(.086, self.radius*.5)
        a, b = self.fore + wall, self.aft - wall
        return [self.section(y, wall+lip) for y, lip in
                ((a,nose), (a+nose,0.), (b-nose,0.), (b,nose))]

    def volume(self, inside=True):
        # All corresponding edges are parallel. Each segment has a quadratic
        # section area. Integrate exactly through both tapered end closures.
        def area(ring):
            return .5 * math.fsum(p[2]*q[0] - q[2]*p[0] for p,q in zip(ring,ring[1:]+ring[:1]))
        frames = self.loft(inside)
        total = 0.
        for a,b in zip(frames, frames[1:]):
            mid = [tuple((x+y)*.5 for x,y in zip(p,q)) for p,q in zip(a,b)]
            total += (b[0][1]-a[0][1]) * (area(a)+4*area(mid)+area(b))/6
        return total

    def record(self, side):
        pts = [(self.left,self.fore), (self.right,self.fore),
               (self.end_right,self.aft), (self.end_left,self.aft)]
        if side < 0:
            pts = [(-x,y) for x,y in reversed(pts)]
        levels = [p[2] for frame in self.loft() for p in frame]
        volume = self.volume()
        return dict(id=self.key + ('P' if side<0 else 'S' if side else 'C'),
                    kind=self.kind, zone=ZONE[self.bank], bank=BANK[self.bank],
                    polygon=pts, low=min(levels), high=max(levels), volume=volume,
                    **contents(volume, self.fresh))


TANKS = tuple(Tank(*row) for row in FRAMES)


def contents(volume, fresh=False, fraction=BED):
    # Equal nominal pellet-bed and liquid allowances. Flood the interstices
    # first. Only the remaining water requires its own volume outside the bed.
    bed = 0. if fresh else volume*fraction
    solid = bed*PACKING
    pores = bed-solid
    water = (volume if fresh else bed)*WATER_FILL
    free = water-pores
    occupied = solid+water
    if not (0 < volume and 0 <= free and 0 < occupied <= volume):
        raise ValueError('Invalid loading for this liner')
    return dict(bed=bed, solid=solid, pores=pores, water=water, freeWater=free,
                occupied=occupied, margin=volume-occupied, carbonKg=solid*PELLET,
                waterKg=water*WATER, massKg=solid*PELLET+water*WATER)


def register():
    assert STORAGE['layout']=='floodedPelletBed' and STORAGE['potableIsolated']
    assert 0 < PACKING < 1 and 0 < WATER_FILL < 1 and PELLET > 0 and WATER > 0
    cells = [t.record(s) for t in TANKS for s in t.sides]
    assert len({c['id'] for c in cells}) == len(cells)
    return dict(packing=PACKING, waterFill=WATER_FILL, pelletKgM3=PELLET,
                waterKgM3=WATER, bedFraction=BED, cells=cells)


def report():
    cells = register()['cells']
    def row(title, items):
        total = lambda key: math.fsum(c[key] for c in items)
        print(f"{title:17s}{len(items):5d}{total('volume'):13,.3f}{total('carbonKg')/1000:12,.3f}"
              f"{total('water'):12,.3f}{total('waterKg')/1000:12,.3f}{total('massKg')/1000:12,.3f}")
    print('Bank             Count  Interior m³    Carbon t    Water m³     Water t     Total t')
    for key, title in BANK.items():
        row(title, [c for c in cells if c['id'][0] == key])
    print('–' * 83)
    fuel = [c for c in cells if c['kind']=='combined']
    row('All propellant', fuel)
    row('Crew water', [c for c in cells if c['kind']=='fresh'])
    row('All stores', cells)
    v = math.fsum(c['volume'] for c in fuel)
    c = contents(v)
    print(f"Reference bed {c['bed']:,.3f} m³ = {c['solid']:,.3f} m³ carbon + {c['pores']:,.3f} m³ water.")
    print(f"Outside bed: {c['freeWater']:,.3f} m³ water and {c['margin']:,.3f} m³ margin.")
    bound = contents(v, fraction=1/(1+PACKING))
    print(f"Same-ratio packing illustration {bound['massKg']/1000:,.3f} t before hardware. No structural rating implied.")


def manifest(stream):
    w = csv.writer(stream)
    fields = ('volume','bed','solid','pores','freeWater','water','margin','carbonKg','waterKg','massKg')
    w.writerow(('id','service','zone','bank','fore_m','aft_m','bottom_m','top_m',
                'internal_m3','bed_m3','solid_carbon_m3','pore_water_m3','free_water_m3',
                'total_water_m3','margin_m3','carbon_kg','water_kg','total_kg'))
    for c in register()['cells']:
        ys = [p[1] for p in c['polygon']]
        w.writerow((c['id'], SERVICE[c['kind']], c['zone'], c['bank'], min(ys), max(ys),
                    round(c['low'],4), round(c['high'],4), *(round(c[k],8) for k in fields)))


if __name__ == '__main__':
    if sys.argv[1:] == ['--json']:
        print(json.dumps(register(), separators=(',',':'), allow_nan=False))
    elif sys.argv[1:] == ['--csv']:
        manifest(sys.stdout)
    elif not sys.argv[1:]:
        report()
    else:
        raise SystemExit('Usage: python model/tankage.py [--json | --csv]')
