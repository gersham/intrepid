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
CROWN=SHIP['overhaulDeck']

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
    # The access deck continues aft from the reactor pair to the far
    # edge of the forward cartridge. The step up to B starts beyond it.
    plate([(-4,43.45,5.59),(4,43.45,5.59),(4,44.04,CROWN),(-4,44.04,CROWN)],'tile',.097,.005,Z)
    # Underlap between the last nose panel and the toe of the deck ramp.
    box((0,43.45,5.461),(7.95,.29,.081),'iron',.01)
    for i in (-1,1):
        bar((i*3.696,43.45,5.592),(i*3.696,44.04,CROWN+.002),.043,.007,'mustard')
    for y0,y1,ids in ((44.04,48.394,[0]),(48.394,55.4,[1,2])):
        holes=[]
        for idx in ids:
            p=ACCESS[idx]
            holes.append(contour(p['x'],p['station'],p['width'],p['length'],.245))
        sheet([(-4.,y0),(4.,y0),(4.,y1),(-4.,y1)],holes,CROWN,CROWN-.144,'shell')
        for idx in ids:
            p=ACCESS[idx];x,y,w,d=[p[k] for k in ('x','station','width','length')]
            with frame((x,y,CROWN)):
                hatches.throat(w,d)
            access_lid(x,y,CROWN,w,d,.245,p['id'],p['title'],['JD','R1','R2'][idx],-1 if x<=0 else 1,DECK)
        for i in (-1,1):
            box((i*3.694,(y1+y0)/2,CROWN+.001),(.045,y1-y0,.002),'mustard')
            box((i*3.83,(y1+y0)/2,CROWN+.0008),(.016,y1-y0,.002),'iron')
            for y in np.arange(y0+.27,y1,.606):
                cyl((i*3.887,y,CROWN+.001),.021,.003,'metal',Z,10)
    # Recessed inspection panels in the fixed cheeks alongside the drive.
    for s in (-1,1):
        with frame((s*2.68,46.135,CROWN),mirror=s):
            traced(1.312,3.523,.208,.002,'iron',.019)
            traced(1.235,3.447,.19,.003,'steel',.009)
            for t in (-1,1):
                for k in range(5):
                    cyl((t*.559,.703*(k-2),.003),.029,.004,'tungsten',Z,10)
                box((0,1.484*t,.002),(.658,.061,.005),'steel',.001)
            label('LIFT   /   02',(0,-.98,.004),.097,'stencil',s*X,-Y,1,.113)
    box((0,48.394,CROWN+.001),(8,.032,.003),'iron')
    for y in (47.593,49.135,53.489):
        box((0,y,CROWN+.002),(1.285,.037,.004),'metal')
    # The letters are read from the engine side, with the bow up.
    label('INTREPID    /    ENGINEERING',(0,48.003,CROWN+.003),.106,'primer',X,-Y,1,.215,3.07)
    for t in (-1,1):
        box((t*.633,51.639,CROWN+.001),(.019,3.964,.003),'iron')
    label('SC    07',(0,51.584,CROWN+.005),.178,'stencil',-Y,-X,1,.14,1.07)

def shoulders():
    """Two independent sockets in the continuous backbone above the vehicle deck."""
    part('Airframe / Mission sills')
    m=SHIP['magazine']
    a,b=(slot['station'] for slot in SHIP['missionBays'])
    fore,stern=55.4,SHIP['stations'][-1]
    # The small trial cassette uses one shorter hole and an aft blank.
    compact=m['perDoor']==4
    centres=[m['station']] if compact else [a,b]
    holes=[contour(0,y,m['width']+.09,m['length']+.09,0) for y in centres]
    step=a+2.62
    rise=SHIP['missionBays'][1]['rise']
    slope=step+1.52
    width=2.794
    def crown(y):return lerp(CROWN,5.512+rise,min(1,max(0,(y-step)/(slope-step))))
    # The upper reveal clears the barrels as the covers tip past vertical.
    # Underneath, the coaming still bears on all four sides of the socket.
    w,d=m['width']+.20,m['length']+.07
    y=centres[0]
    bed=5.512+SHIP['missionBays'][0]['rise']
    sheet([(-width,fore),(width,fore),(width,step),(-width,step)],holes[:1],bed,bed-.221,'iron')
    sheet([(-4,fore),(4,fore),(4,step),(-4,step)],[contour(0,y,w,d,.082)],CROWN,CROWN-.067)
    with frame((0,y,CROWN)):
        traced(w+.069,d+.069,.104,.001,'iron',.028)
    for s in (-1,1):
        # The rail begins to climb over the high bay before the deck
        # does. Bridge that short recess behind its inboard flange.
        box((s*4.077,step-.75,CROWN+.01),(.19,4.60,.474),'iron',.008)
        for x,breadth,mat in [(3.694,.045,'mustard'),(3.83,.016,'iron'),(2.413,.031,'iron')]:
            box((s*x,(fore+step)*.5,CROWN+.001),(breadth,step-fore,.002),mat)
        for t in np.arange(fore+.27,step,.606):
            cyl((s*3.887,t,CROWN+.001),.021,.003,'metal',Z,10)
    sheet([(-width,slope),(width,slope),(width,stern),(-width,stern)],holes[1:],crown(stern),crown(stern)-.221,'iron')
    plate([(-width,step,crown(step)),(width,step,crown(step)),(width,slope,crown(slope)),
           (-width,slope,crown(slope))],'tile',.14,.009,Z)
    # The cut corners of both cheeks share a continuous backing strip
    # under the foot of the slope, including the gap beside each socket.
    box((0,step,CROWN-.088),(7.95,.189,.107),'iron',.006)
    # Box girders carry the sockets without moving the workshop ceiling.
    for i in (-1,1):
        x=i*2.083
        for lo,hi,bottom in [(fore,step,2.956),(step,slope,4.35),(slope,stern,4.35)]:
            v=[(u,y,z) for u in (x-.041,x+.041) for y,z in
               [(lo,bottom),(hi,bottom),(hi,crown(hi)-.16),(lo,crown(lo)-.16)]]
            geom(v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(2,3,7,6),(3,0,4,7),(1,2,6,5)],'steel',.011)
            if lo>=step:
                bar((i*2.413,lo,crown(lo)+(.002 if lo==step else .033)),(i*2.413,hi,crown(hi)+.033),.091,.061,'iron',.012)
        for j in range(4):
            y=step+.211+j*.354
            bar((i*1.96,y,crown(y)+.014),(i*2.12,y,crown(y)+.014),.058,.014,'mustard')
    for y in (fore+.102,a+2.434,b-2.434,stern-.124):
        h=crown(y)-.14
        box((0,y,h-1.236),(5.471,.092,2.471),'iron',.016)
    first,last=slope+.024,b-2.625
    mid=(first+last)/2
    for s in (-1,1):
        with frame((0,mid,crown(mid)),mirror=s):
            for start,stop,mat in [(first-mid,-.019,'shell'),(.019,last-mid,'tile')]:
                span=stop-start
                with frame((1.496,(start+stop)*.5,0)):
                    plate([(x,y,.072) for x,y in cut(1.683,span,.17)],mat,.091,.012,Z)
                    for sign in (-1,1):
                        for edge in (-1,1):fastener((sign*.604,edge*(span*.5-.21),.076),Z,.024)
                    box((.658,0,.076),(.031,span-.84,.009),'iron',.002)
            for y in (first-mid+.461,last-mid-.461):
                for k in range(3):
                    x=1.206+.199*k
                    bar((x,y-.145,.08),(x+.116,y+.146,.08),.068,.009,'mustard',.002)
    for y,code in [(first+.78,'A'),(last-.78,'B')]:
        with frame((0,y,crown(y))):
            plate([(u,v,.104) for u,v in cut(1.207,1.541,.125)],'silt',.139,.009,Z)
            traced(1.04,1.336,.071,.11,'iron',.017)
            label(code,(0,0,.111),.359,'primer',X,-Y,1)
            for s in (-1,1):box((s*.422,0,.111),(.035,.547,.012),'mustard',.002)
    with frame((0,mid,crown(mid))):
        run=last-first-3.162
        plate([(x,y,.063) for x,y in cut(1.212,run,.091)],'shell',.089,.012,Z)
        for s in (-1,1):
            box((s*.43,0,.069),(.024,run-.27,.009),'mustard',.002)
            box((0,s*(run*.5-.314),.069),(.497,.021,.009),'silt',.002)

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
    access_lid(x,y,z,w,d,.144,'quad','Atmosphere','UAV',-1,TRAY,.388,.154,slope)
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
