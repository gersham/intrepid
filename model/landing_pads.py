"""Landing shoes in metres. The same joints drive the assembly, viewer and clearance tests.

A main stay slides along the edge spar, seats in the axle fork and pins
through the fork. It parks flat before the saddle turns. No leg extends.
X runs outboard on the mains and aft on the nose, Z points up.
"""
import math
from dataclasses import dataclass

HINGE = .702
ROW = 1.561
LOW = .483
SEAT = (.651, 1.057)
DEPLOYED = 2.488
PARK_TIP = 1.628
LENGTH = math.hypot(DEPLOYED-SEAT[0], SEAT[1]-LOW)
ANGLE = math.atan2(SEAT[1]-LOW, DEPLOYED-SEAT[0])
JOINT = .171
BEAM = .302
TRAVEL = .072
LIMIT = math.radians(4.5)
SIDES = ((-1,' inboard'), (1,' outboard'))
PREFIX = 'Airframe / Landing gear / '
DOGS = ((-1,' forward dog'),(1,' aft dog'))


def dog(t):
    f = min(1., max(0., (t-.96)/.04))
    return .247 - .168*f*f*(3-2*f)


def stay(t):
    """Position of the slide from the leg centre and elevation above the rail."""
    r = max(0., min(1., (t-.80)/.16))
    q = r*r*(3-2*r)
    angle = q*ANGLE
    return PARK_TIP + (SEAT[0]-PARK_TIP)*q + LENGTH*math.cos(angle), angle


@dataclass(frozen=True)
class Cell:
    index: int
    x: float
    y: float
    width: float
    length: float
    trim: tuple

    def part(self, group, spring=False):
        return '%s / %s %02d' % (group, 'Mount' if spring else 'Tread', self.index)


def cells(d, side=0):
    """Clip the outer corners, keep the inboard root clear of the turning saddle."""
    nose = 'hingeOffset' not in d
    w = d['halfPad'] if nose else d['hingeOffset']
    l = d['halfLength']
    if nose:
        start,end,nx,ny = -w,w,4,4
    elif side:
        start = d['hingeHeight']+.024 if side<0 else .037
        end,nx,ny = d['halfPad']-w,2,3
    else:
        start,end,nx,ny = .152-w,w-.038,1,3
    dx,dy = (end-start)/nx, 2*l/ny
    for i in range(nx):
        for j in range(ny):
            left = i==0 and nose
            right = i==nx-1 and (nose or side)
            edge = .565 if nose else (.705 if side>0 else .507)
            cuts = tuple(edge if c else .102 for c in
                         (left and j==0,right and j==0,right and j==ny-1,left and j==ny-1))
            yield Cell(1+i*ny+j,start+(i+.5)*dx,(j+.5)*dy-l,dx-.042,dy-.042,cuts)


def groups(spec):
    """Return flat-ground centres and plan axes for all 46 carriers."""
    for k,(x,y) in enumerate(spec['landingGear']):
        name = PREFIX+('Nose','Port','Starboard')[k]
        if k==0:
            for cell in cells(spec['noseGear']):
                yield name+' shoe',cell,(x-cell.y,y+cell.x),((0,1),(-1,0))
        else:
            sign = 1 if x>0 else -1
            d = spec['mainGear']
            for side,label in ((0,' strut'), *SIDES):
                for cell in cells(d,side):
                    u = sign*(side or 1)
                    at = x+u*(cell.x+(d['hingeOffset'] if side else 0))
                    yield name+label,cell,(at,y+cell.y),((u,0),(0,1))


def add_arms(arms,spec):
    """Stowed and extended poses in Three.js coordinates, including stay slides."""
    d = spec['mainGear']
    assert d['hingeOffset']==HINGE
    base = spec['groundElevation']
    for x,y in spec['landingGear'][1:]:
        group = PREFIX+('Port' if x<0 else 'Starboard')
        for k,label in DOGS:
            arms[group+label] = dict(**arms[group+' strut'],delta=[0,0,k*(dog(1)-dog(0))])
        for side,label in SIDES:
            s = side*(-1 if x<0 else 1)
            hx,hz,_ = arms[group+label]['pivot']
            px,pz = hx+s*(stay(0)[0]-HINGE), hz+LOW-d['hingeHeight']
            motion = dict(pivot=[px,pz,y],delta=[x+s*DEPLOYED-px,base+LOW-pz,0])
            arms[group+label+' stay'] = dict(**motion,axis='z',angle=-s*ANGLE)
            arms[group+label+' slide'] = motion
    for group,cell,(x,y),axes in groups(spec):
        for spring in (False,True):
            # Pivot is the parent hinge in flight. The extra position is
            # the spherical seat on the deployed tread or its upper stop.
            arms[cell.part(group,spring)] = dict(**arms[group],
                contact=[x,base+(BEAM if spring else JOINT),y],spring=spring,
                skid=group[len(PREFIX):].split()[0])
