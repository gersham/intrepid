"""Mission hardware in assembled metres. The only cuts in chart space are
made in atelier_hull_skins and hull, before the exterior is lofted.
"""
from kit import *
from share import shared
from atelier import fillet
import mechanisms as rig
import hatches
from hatches import access_lid
import numpy as np

Q=SHIP['atmospheric']
DECK='Airframe / Overhaul deck'
TRAY='Airframe / Atmospheric rack'
ACCESS=SHIP['overhauls']
# One plane climbs from the seam ahead of the jump drive hatch, under all
# three access lids, to the level deck that carries the mission packs.
(FOOT,LOW),(HEAD,LEVEL)=SHIP['overhaulDeck']
GRADE=(LEVEL-LOW)/(HEAD-FOOT)
RAKE=Matrix.Identity(4);RAKE[2][1]=GRADE
def slope(y):return LOW+GRADE*(y-FOOT)

def contour(x,y,w,d,c):
    return [(u+x,v+y) for u,v in cut(w,d,c)]

def sheet(outer,holes,top,base,material='shell',edge='iron'):
    """Two faces and returns around every opening. No tessellated lid across a hole."""
    q=sh.orient_polygons(sh.Polygon(outer,holes))
    assert q.is_valid
    v=[];f=[]
    for triangle in sh.constrained_delaunay_triangles(q).geoms:
        i=len(v)
        v.extend([(x,y,top) for x,y in list(sh.orient_polygons(triangle).exterior.coords)[:-1]])
        f.append((i,i+1,i+2))
    geom(v,f,material)
    geom([(x,y,base) for x,y,z in v],[face[::-1] for face in f],edge)
    for loop in (q.exterior,*q.interiors):
        pts=list(loop.coords)[:-1]
        loft([(x,y,base) for x,y in pts],[(x,y,top) for x,y in pts],edge,0,False)

def traced(w,d,c,z,mat='rim',width=.018):
    a=cut(w,d,c)
    b=cut(w-2*width,d-2*width,c-.57*width)
    geom([(x,y,z) for x,y in a+b],sides(len(a)),mat)

def machinery():
    part(DECK)
    # Underlap between the last nose panel and the foot of the plane.
    box((0,FOOT,LOW-.129),(7.95,.29,.081),'iron',.01)
    holes=[]
    for p in ACCESS:
        hole=sh.Polygon(contour(p['x'],p['station']-FOOT,p['width'],p['length'],.245))
        # Notch the deck round each hinge so the barrels turn freely.
        side=-1 if p['x']<=0 else 1
        for j in (-1,1):
            u=p['x']+side*(p['width']/2+.015);v=p['station']-FOOT+j*p['length']*.3
            hole=hole.union(sh.box(u-.035,v-.19,u+.035,v+.19))
        holes.append(list(hole.exterior.coords)[:-1])
    run=HEAD-FOOT;edge=4.05
    # Everything fixed to this deck is drawn flat, then raked with it.
    with frame((0,FOOT,LOW),m=RAKE):
        sheet([(-edge,0),(edge,0),(edge,run),(-edge,run)],holes,0,-.144,'shell')
        for p in ACCESS:
            with frame((p['x'],p['station']-FOOT,0)):hatches.throat(p['width'],p['length'])
        for i in (-1,1):
            box((i*3.694,run/2,.001),(.045,run,.002),'mustard')
            box((i*3.83,run/2,.0008),(.016,run,.002),'iron')
        # Recessed inspection panels in the fixed cheeks alongside the drive.
        for s in (-1,1):
            with frame((s*2.68,46.135-FOOT,0),mirror=s):
                traced(1.312,3.523,.208,.002,'iron',.019)
                label('LIFT   /   02',(0,-.98,.004),.097,'stencil',s*X,-Y,1,.113)
        # The letters are read from the engine side, with the bow up.
        label('INTREPID    /    ENGINEERING',(0,48.4-FOOT,.003),.106,'primer',X,-Y,1,.215,3.07)
        label('SC    07',(0,51.55-FOOT,.003),.178,'stencil',-Y,-X,1,.14,1.07)
    for p,code in zip(ACCESS,('JD','R1','R2')):
        x,y,w,d=[p[k] for k in ('x','station','width','length')]
        access_lid(x,y,slope(y),w,d,.245,p['id'],p['title'],code,-1 if x<=0 else 1,DECK,slope=GRADE)
    box((0,HEAD,LEVEL-.2),(8.,.24,.09),'iron',.006)

def shoulders():
    """One flat deck from rail to rail, with the cartridges let in flush."""
    part('Airframe / Mission sills')
    m=SHIP['magazine']
    fore,stern=55.4,SHIP['stations'][-1]
    # The small trial cassette uses one shorter hole and an aft blank.
    centres=[m['station']] if m['perDoor']==4 else [slot['station'] for slot in SHIP['missionBays']]
    # The coaming bears on a hidden bed. The upper reveal clears the barrels
    # as the covers tip past vertical.
    width,bed=3.05,5.512+SHIP['missionBays'][0]['rise']
    sheet([(-width,fore),(width,fore),(width,stern),(-width,stern)],
          [contour(0,y,m['width']+.09,m['length']+.09,0) for y in centres],bed,bed-.221,'iron')
    # Adjacent openings leave exactly one metre of deck between them.
    w,d=m['width']+.20,m['length']+.08
    # The edges tuck under the inboard face of each side rail.
    edge=4.05
    sheet([(-edge,HEAD),(edge,HEAD),(edge,stern),(-edge,stern)],
          [contour(0,y,w,d,.082) for y in centres],LEVEL,LEVEL-.067)
    for y in centres:
        with frame((0,y,LEVEL)):traced(w+.069,d+.069,.104,.001,'iron',.028)
    # Two edge lines are the only other marks on the deck.
    for s in (-1,1):
        for x,breadth,mat in ((3.694,.045,'mustard'),(3.83,.016,'iron')):
            box((s*x,(HEAD+stern)*.5,LEVEL+.001),(breadth,stern-HEAD,.002),mat)
    for y,code in zip(centres,'ABC'):
        label(code,(0,y-m['length']*.5-.24,LEVEL+.002),.2,'stencil',X,-Y,1)
    # Box girders carry the sockets without moving the workshop ceiling.
    hold=SHIP['stations'][-2]
    for x in (-m['width']*.5-.093,m['width']*.5+.093):
        for lo,hi,bottom in ((fore,hold,2.956),(hold,stern,4.35)):
            box((x,(lo+hi)*.5,(bottom+LEVEL-.16)*.5),(.082,hi-lo,LEVEL-.16-bottom),'steel',.011)
    for y in (fore+.102,stern-.124):
        box((0,y,LEVEL-1.376),(m['width']+.27,.092,2.471),'iron',.016)
    # Shallow headers bridge the gaps. Tanks A23 and A24 lie across the ship
    # beneath them, between the socket tubs.
    for p,q in zip(centres,centres[1:]):
        box((0,(p+q)*.5,LEVEL-.412),(m['width']+.27,.092,.543),'iron',.016)

def photograph(name):
    pose={'podHatch':float(name=='rescueopen'),'separate':float(name in ('eject','capsule'))}
    if name=='overhaulopen':pose.update({p['id']:1. for p in ACCESS})
    if name in ('orbitalout','orbitalprobe','orbitalpair','orbitalmid'):
        # Odd bays open to port. Keep the opposite side sealed in the single-bank views.
        bank=range(1,7) if name=='orbitalpair' else (2,4,6) if name=='orbitalprobe' else (1,3,5)
        pose.update({f'orb{i}':.567 if name=='orbitalmid' else 1. for i in bank})
    if name in ('quadout','quadflight'):pose['quad']=1.
    if name=='probeclose':pose['orb2']=1.
    if name in ('guardtop','guardlow','guarddetail'):pose['guard']=1.
    return pose

def orbital():
    import probe_bays
    probe_bays.build()

def chart_window(S,x,y,w,d,corner=.08):
    """An aperture specified in physical XYZ. Solve U at every assembly
    station so tray edges stay straight through tapered hull sections."""
    us=np.linspace(0,S.n-1,1537)
    def chart(xx,yy):
        v=module_station(yy)
        xs=S.at(np.c_[us,np.full_like(us,v)])[:,0]
        assert xs.min()<=xx<=xs.max()
        return float(np.interp(xx,xs,us)),v
    ring=sh.segmentize(sh.Polygon(contour(x,y,w,d,corner)),.16).exterior
    return sh.Polygon([chart(a,b) for a,b in list(ring.coords)[:-1]]).simplify(.000002)

def atmosphere_hole(S):
    return chart_window(S,0,Q['station'],Q['width']+.082,Q['length']+.047,.147)

def atmosphere():
    import probes
    from atelier_hull_skins import DECK as S
    y=Q['station'];x=0.;w=Q['width'];d=Q['length']
    def centre(v):return S.at([[1.5,module_station(v)]])[0,2]
    z=centre(y)
    slope=(centre(y+d*.5)-centre(y-d*.5))/d
    base=Q['base']
    part(TRAY)
    # Thin, level charging floor below a single raked weather hatch.
    tray=cut(w+.012,d+.017,.155)
    inside=cut(w-.011,d-.011,.14)
    shear=Matrix.Identity(4);shear[2][1]=slope
    with frame((0,y,z),m=shear):
        sheet(cut(w+.173,d+.133,.162),[cut(w-.036,d-.036,.141)],-.041,-.106,'iron')
    with frame((0,y,0)):
        box((0,0,base-.031),(w,d,.061),'iron',.008,.147)
        for wall,rev in [(inside,True),(tray,False)]:
            pts=wall[::-1] if rev else wall
            loft([(a,b,base-.044) for a,b in pts],[(a,b,z+b*slope-.111) for a,b in pts],'metal',.002,False)
        hatches.rack(w,d,base,Q['pitch'])
    access_lid(x,y,z,w,d,.144,'quad','Atmosphere','UAV',-1,TRAY,.388,slope)
    for row in range(Q['rows']):
        for column in range(Q['columns']):
            i=row*Q['columns']+column
            u=column-.5;v=row-1.5
            a,b=u*Q['pitch'],y+v*Q['pitch']
            with frame((a,b,base)):
                part(TRAY)
                hatches.dock(i+1)
                rig.moving(f'Airframe / Atmospheric drone {i+1:02d}','quad',
                           rig.slide(.333+.04*row,.779+.015*row,(0,0,2.965+.105*row)),
                           rig.slide(.84,1,(u*1.917,v*.728,.213*column+.314*row)))
                shared('Survey quad',probes.quad)
                label(str(i+1),(.007,.012,.2995),.03,'stencil',X,-Y,1,.06,.023)
