"""Ruled exterior plates and machined flats on the Intrepid.

The plate cutter keeps its (u, local station) chart. Main profiles are
specified in assembled metres. The emitter casing has its own datum.
"""
from math import radians, tan
import numpy as np
from scipy.interpolate import make_interp_spline
from atelier_hull import Loft
from stations import SHIP, local, physical
from radome import FORE_EDGE, brow
from atelier_hull_service import rescue_crown

RISE = SHIP['freight']['crownRise']
CANT = SHIP['stabilizers']['cant']
CHAMFER = tan(radians(CANT))  # rise/run on a shallow 32 degree face
STEEP = 1 / CHAMFER           # 32 degrees from vertical on the return


def interp_rows(stations, profiles, v):
    """Add a fabrication station without bending the assembled line."""
    i = np.searchsorted(stations,v)
    t = (v-stations[i-1])/(stations[i]-stations[i-1])
    return profiles[i-1]*(1-t)+profiles[i]*t


class Folded(Loft):
    """Straight section rails with a real narrow flat on a sharp break.

    Lift offsets use the mitre of the two adjacent faces at each vertex.
    Offsetting these rows *before* interpolation keeps a lap, coat of paint
    or recessed access cover parallel to the actual plate across a fold.
    """
    def __init__(self, rows, *, sign=1, station=True, edge=.021, pitch=1.1):
        y = np.array([r[0] for r in rows],dtype=float)
        p = np.array([r[1] for r in rows],dtype=float)
        assert np.all(np.diff(y)>0)
        if station:
            for v in [SHIP['extension']['fore'], SHIP['extension']['aft']]:
                if y[0]<v<y[-1] and not np.any(y==v):
                    i = np.searchsorted(y,v)
                    p = np.insert(p, i, interp_rows(y,p,v), axis=0)
                    y = np.insert(y, i, v)
            y = np.array([local(v) for v in y])
        self.p=p
        self.y=y
        self.vlines=y[1:-1]
        self.v0,self.v1=y[0],y[-1]
        self.pitch=pitch
        self.n=p.shape[1]
        self.sign=sign
        self.f=make_interp_spline(y,p,k=1,axis=0)
        self.roll=np.full(self.n,.021)
        # Straight bevels, fixed in millimetres, independent of panel taper.
        pts=[p[:,0]]
        keys=[0.]
        for k in range(1,self.n-1):
            centre=p[:,k]
            prev=p[:,k-1]-centre
            after=p[:,k+1]-centre
            a=np.linalg.norm(prev,axis=1,keepdims=True)
            b=np.linalg.norm(after,axis=1,keepdims=True)
            cut=np.minimum(edge, .08*np.minimum(a,b))
            pts.extend((centre+prev*cut/a, centre+after*cut/b))
            keys.extend((k-.021,k+.021))
        pts.append(p[:,-1])
        keys.append(self.n-1.)
        self.keys=np.asarray(keys)
        self.ulines=self.keys[1:-1]
        self.stations=np.stack(pts,axis=1)
        tangent=np.diff(self.stations,axis=1)
        n=np.stack((-tangent[:,:,1],tangent[:,:,0]),axis=2)*sign
        n/=np.linalg.norm(n,axis=2,keepdims=True)
        mitre=n[:,1:]+n[:,:-1]
        mitre/=np.maximum(.28,np.sum(mitre*n[:,1:],axis=2,keepdims=True))
        self.mitres=np.concatenate((n[:,:1],mitre,n[:,-1:]),axis=1)

    def sample(self, q, h):
        q=np.asarray(q,dtype=float).reshape(-1,2)
        u=np.clip(q[:,0],0,self.n-1)
        v=np.clip(q[:,1],self.v0,self.v1)
        i=np.clip(np.searchsorted(self.keys,u,side='right')-1,0,len(self.keys)-2)
        j=np.clip(np.searchsorted(self.y,v,side='right')-1,0,len(self.y)-2)
        s=((u-self.keys[i])/(self.keys[i+1]-self.keys[i]))[:,None]
        t=((v-self.y[j])/(self.y[j+1]-self.y[j]))[:,None]
        def bilinear(array):
            return ((1-t)*((1-s)*array[j,i]+s*array[j,i+1]) +
                    t*((1-s)*array[j+1,i]+s*array[j+1,i+1]))
        xz=bilinear(self.stations)
        if np.any(h):
            xz+=bilinear(self.mitres)*np.asarray(h).reshape(-1,1)
        return np.column_stack((xz[:,0],v,xz[:,1]))

    def at(self, q):
        return self.sample(q,0.)

    def lift(self,q,h=0.):
        return self.sample(q,h)


def mantle():
    rows=[(FORE_EDGE,brow())]
    # Four main faces fore of the delta break. The outer lip continues to
    # meet the top of the existing side armour. The crease between the last
    # two faces is the intersection of the 32 and 58 degree planes.
    for y,x,h,lip,run in (
            (0.,.75,4.080,2.34,1.065),
            (2.,.85,4.16,SHIP['orbital']['shoulder'][0][1],1.18),
            (16.,1.52,4.66,SHIP['orbital']['shoulder'][1][1],1.94),
            (29.,2.02,4.96,7.097,2.24),
            (42.,3.71,5.62,9.56,2.43)):
        x3=lip-run
        drop=.066
        z3=h-(x3-x)*drop
        d=(z3-2.62-CHAMFER*run)/(STEEP-CHAMFER)
        x5=lip-d
        z5=2.62+STEEP*d
        assert x<x3<x5<lip
        rows.append((y,[(0,h+.02),(x,h),((x+x3)*.5,(h+z3)*.5),
                        (x3,z3),((x3+x5)*.5,(z3+z5)*.5),(x5,z5),(lip,2.62)]))
    # The shoulder changes direction once at the wing root. Carry the inner
    # chine alongside the removable coolant run. Keep the stock airfoil
    # treatment beyond x=14.42 m, and keep the scoop seat at both ends.
    rows.extend([
      (45.,[(0,5.6),(4.2,5.65),(6.73,5.35),(8.27,4.82),(9.62,4.05),(10.78,3.29),(11.28,2.50)]),
      (51.5,[(0,5.6),(4.4,5.59),(6.80,5.10),(8.58,4.38),(11.88,3.62),(14.23,2.92),(15.01,2.18)]),
      (55.,[(0,5.52),(4.35,5.52),(6.73,5.02),(8.29,4.25),(12.91,3.50),(15.99,2.83),(17.03,2.01)]),
      (61.,[(0,5.45),(4.3,5.45),(6.6,4.84),(7.92,4.14),(14.52,3.38),(18.81,2.73),(20.45,2.0)]),
      (65.,[(0,5.4),(4.2,5.4),(6.5,4.76),(7.77,4.06),(15.48,3.27),(19.82,2.61),(22.45,2.0)]),
      (70.8,[(0,5.4),(4.2,5.4),(6.5,4.70),(7.60,4.0),(14.50,3.23),(18.48,2.60),(21.79,2.0)]),
      (73.42,[(0,5.4),(4.2,5.4),(6.5,4.65),(7.60,3.95),(12.9,3.24),(16.50,2.52),(18.6,2.0)])])
    # The outer chine follows the new freight return and then drops to
    # the outboard wing at the same seam as before.
    rows.insert(-4,(59.4,[(0,5.46),(4.3,5.46),(6.62,4.86),(8.,4.16),(14.13,3.41),(18.2,2.74),(19.8,2.)]))
    for y,row in rows:
        if y<59:continue
        for j in (1,2,3):
            x,z=row[j]
            row[j]=(x+(1.04 if j==3 else 0),z+RISE+(.62 if j==3 else .28 if j==2 else 0))
    surface=Folded(rows,edge=.022,pitch=.56)
    # Keep the stock assembled wing thickness transform sampled closely
    # under the decals, especially at the 14.42 metre change of section.
    surface.airfoil=True
    surface.ulines=np.unique(np.r_[surface.ulines,np.linspace(3.05,5.95,59)])
    return surface


def relieve(row, amount):
    """Stop the buried returns short of the existing service lattice.

    Cut along each lower face so the upper chines, slope and crown stay put.
    The opposite edge gets the same relief, with the part still symmetric.
    """
    row=np.array(row,dtype=float)
    row[[0,-1]]+=(row[[1,-2]]-row[[0,-1]])*amount
    return row


LANDING=(84.0,4.72,.62)  # Station, offset and half-width where the ridge meets the roof.


def longeron():
    # A flat cap and opposite chamfers. Two straight climbs, one level run
    # into the fin shoes, then one descending return past the trailing spar.
    from hull import roof_height
    rows=[]
    for y,x,w,low,high in (
            (1.,1.12,.14,3.20,3.44),
            (6.2,1.65,.44,3.96,4.40),
            (19.6,2.41,.75,4.39,4.98),
            (43.8,5.31,1.40,4.9,6.65),
            (53.95,5.51,1.57,4.66,6.65),
            # Climb beside the mission deck at the same angle as its slope.
            (56.08,5.552,1.612,3.622,6.65),
            (59.6,5.62,1.68,4.55,6.65),
            (70.5,5.62,1.68,4.32,6.65),
            (77.4,5.62,1.68,4.32-.02*6.9/11.9,6.65-1.39*6.9/11.9),
            # Behind the fin the ridge runs down into the roof and vanishes.
            (*LANDING,roof_height(LANDING[1],local(LANDING[0]))-RISE-.45,
             roof_height(LANDING[1],local(LANDING[0]))-RISE+.05)):
        if y>=56.:
            low+=RISE
            high+=RISE
        # Leave a flat landing for the after access lid between fin shoe and ramp.
        cap=.51+.13*max(0.,min(1.,(y-60.)/10.5))
        rows.append((y,[(x-w,low),(x-.92*w,high-.42*w*STEEP),
                        (x-.50*w,high),(x+cap*w,high),
                        (x+.89*w,high-(.89-cap)*w*STEEP),(x+w,low)]))
    # The first transverse deck brace sits at 4.036 m.
    rows=[(y,relieve(section,.67) if y<7. else section) for y,section in rows]
    return Folded(rows,edge=.018)


def bonnet():
    # The pair of torch fairings share a ten metre table. One entry ramp
    # and a common frame for the taper down to the exhaust lip.
    rows=[]
    for y,x,w,lo,hi in (
            (49.20,11.0,.50,3.2,3.62),
            (55.2,11.18,2.14,2.8,3.62 + (5.445-3.62)*6.0/10.4),
            (59.6,11.30,2.60,2.7,5.445),
            (69.6,11.30,2.67,2.5,5.445)):
        x+=SHIP['engine']['offset']-11.3
        shoulder=min(w*.36,(hi-lo)*.79/STEEP)
        rows.append((y,[(x-w,lo),(x-.94*w,hi-shoulder*STEEP),
                        (x-.94*w+shoulder,hi),(x-.245*w,hi),(x+.305*w,hi),
                        (x+.94*w-shoulder,hi),(x+.94*w,hi-shoulder*STEEP),(x+w,lo)]))
    return Folded(rows,edge=.024)


def heat_shield():
    rows=[]
    # A low spine carries the bay deck level to the break in the roof, then
    # follows the roof down to the transom.
    aft=SHIP['stations'][-1]
    for y,w,lo,hi in [(aft,2.51,5.05+RISE,5.512+RISE),(81.24,2.42,4.75+RISE,5.512+RISE),
                      (86.,1.86,4.93,5.695)]:
        cut=(hi-lo)*.79*CHAMFER
        rows.append((y,[(-w,lo),(-.93*w,hi-.79*(hi-lo)),(-.93*w+cut,hi),
                       (-.21*w,hi),(.21*w,hi),(.93*w-cut,hi),
                       (.93*w,hi-.79*(hi-lo)),(w,lo)]))
    return Folded(rows,edge=.018)


def flank():
    rows=[(0.,[(2.35,2.59),(2.363,2.24),(2.363,1.34),(2.363,.42),(2.35,.09)])]
    from kit import world_beam
    for y in (12.35,16.,29.,42.,51.,60.2):
        b=world_beam(y)
        # Straight slabs between the shoulder and the keel return.
        # The root transition is cut at the intake, outside the sliding port.
        narrow=y>42.
        rows.append((y,[(b+.16,2.1 if narrow else 2.58),
                        (b+.46,1.84 if narrow else 2.24),
                        (b+.46,1.34),(b+.46,.86 if narrow else .42),
                        (b+.08,.5 if narrow else -.2)]))
    return Folded(rows,edge=.016)


def deck(S, end):
    rows=[]
    # At the junction only the outer centre flat changes height. Keep
    # the hatch underside, pressure collar and ladder exactly on station.
    for y in (FORE_EDGE,0.,2.,16.,20.,29.,35.2,38.,42.,physical(end)):
        p=S.f(local(y))
        x,z=p[1]
        if y>=38.:x=min(x,2.44)
        flat=x*(.65 if y>=29. else .55)
        h=p[0,1]+.045 if y<29 else min(5.590,rescue_crown(y))
        z=min(z,h)
        rows.append((y,[(-x,z),(-flat,h),(flat,h),(x,z)]))
    return Folded(rows,edge=.012)


def trough(tail):
    """Support the overhaul deck and clear the two mission cartridge coamings."""
    top=SHIP['overhaulDeck']
    # One slope ahead of the packs, then a level deck to the fixed stern.
    head=local(SHIP['missionBays'][0]['station']-2.65)
    sections=[
        (30.4,[(1.9,5.05),(2.0,5.2),(2.7,5.26),(3.1,5.05)]),(34,[(2.05,5.15),(2.2,5.75),(3.45,5.84),(4.0,5.2)]),
        (39.45,[(2.05,5.22),(2.25,5.6),(4.,5.6),(4.58,5.35)]),
        (40.04,[(2.05,5.25),(2.25,top),(4.,top),(4.6,5.3)]),
        (49.95,[(2.15,5.25),(2.42,top),(4.,top),(4.68,5.21)]),
        (head,[(2.2,5.15),(2.45,5.512),(4.,5.512),(4.6,5.2)]),
        (71,[(2.3,5.1),(2.6,5.512),(4.,5.512),(4.6,5.2)]),
        (71+tail,[(2.3,4.9),(2.6,5.512),(3.9,5.512),(4.5,5.0)])
    ]
    rows=[]
    for station,points in sections:
        p=np.array(points,dtype=float)
        if station>=head:
            p[:,1]+=RISE
        p[1:3,1]=max(p[1:3,1])
        rows.append((physical(station),p))
    return Folded(rows,edge=.016)


class TipShroud(Folded):
    """The tip has its own rigid section. Fit it around the optical bench."""
    def __init__(self):
        # Keep the assembled tooling plane, including 4.5 mm fastener heads.
        limit = 22.80723 - SHIP["tip"]["offset"] - .0045
        rows=[]
        for v,xi,xo,t,b in [(-.75,-.923,1.012,.828,.702),
                            (.38,-1.02,1.17,.91,.80),
                            (4.52,-1.09,limit,1.247,1.095),
                            (5.55,-1.09,limit,1.247,1.095),
                            (6.72,-1.09,limit,.998,.879),
                            (10.1,-.86,1.42,.27865,.255)]:
            # Inside corners echo the fins. The two outer facets repeat the
            # shallow shoulder angle and terminate on a vertical side plate.
            rows.append((v,[(xi,-.34*b),(xi,.36*t),(xi+.64*t*CHAMFER,t),
                         (xo-.41*t*STEEP,t),(xo,.59*t),(xo,-.54*b),
                         (xo-.46*b*STEEP,-b),(xi+.66*b*CHAMFER,-b),(xi,-.34*b)]))
        super().__init__(rows,station=False,edge=.015,pitch=.65)

    def prepare_casing(self):
        """Cancel the wing taper on this bolt-on part only.

        The existing assembly applies a final chord-dependent scale to every
        outboard vertex. Author the casing and its fittings in finished metres
        and invert that scale before handing them to the normal assembly.
        Internal baffles, optics and the wing itself keep the original transform.
        """
        import kit
        z0=kit.wing.Z0
        for (tag,*_), (verts,_,_) in kit.data.items():
            if tag!=kit.PART:continue
            for i,(x,y,z) in enumerate(verts):
                scale=kit.wing.profile(x,physical(-y),z0+1.)-z0
                verts[i]=(x,y,z0+(z-z0)/scale)

    def rim(self, center, width, height, profile, material):
        """Machined octagonal escutcheons at the original aperture seats.

        Preserve every step and inset and keep the lens and optical axis fixed.
        Scale only the unoccupied corners outside the glass.
        """
        from press import shell
        from kit import frame
        with frame(center):
            rows=[]
            for z,inset,r in profile:
                x=width*.5-inset
                y=height*.5-inset
                a=min(.795*r,.465*x,.93*y*STEEP)
                b=a*CHAMFER
                rows.append([(x,y-b,z),(x-a,y,z),(-x+a,y,z),(-x,y-b,z),
                             (-x,-y+b,z),(-x+a,-y,z),(x-a,-y,z),(x,-y+b,z)])
            shell(rows+[rows[0]],material,False,False)
