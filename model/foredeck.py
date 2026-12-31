"""Low-profile twin rail mount. Physical ship stations, independent of the hull loft."""
from kit import *
from press import fillet
from atelier_hull_facets import CHAMFER

MOUNT='Airframe / Foredeck turret'
STATION=17.93
BASE=4.79
# The ring sits in the flat between the longerons aft of the bow number.
def saddle():
    part(MOUNT+' / Bearing')
    tub=[(-1.11,-1.94),(1.11,-1.94),(1.47,-1.44),(1.64,.82),(1.53,1.68),(1.1,2.07),(-1.1,2.07),(-1.53,1.68),(-1.64,.82),(-1.47,-1.44)]
    loft([(x,y,-.26) for x,y in tub],[(x*.93,y*.91,.144) for x,y in tub],'tile',.045)
    cyl((0,0,.119),1.697,.177,'iron',n=72,bv=.022)
    ring((0,0,.208),1.65,1.51,.092,'tungsten',n=72,bv=.014)
    ring((0,0,.221),1.535,1.375,.055,'black',n=72,bv=.01)
    cyl((0,0,.278),1.38,.138,'steel',n=72,bv=.019)
    ring((0,0,.289),1.405,1.36,.026,'patinated',n=72,bv=.004)
    for i in range(32):
        with frame(turn=360*i/32):
            fastener((0,1.575,.258),Z,.027)
            if i in (0,1,7,9,15,16,17,23,25,31):box((0,1.623,.257),(.086,.037,.005),'mustard')
    for s in (-1,1):
        with frame(mirror=s):
            for y in (-1.6,1.68):
                fillet((.933,y,.158),.21,.18,.045,.04,'metal')
                fastener((.935,y,.18),Z,.046)
            for i in range(3):
                with frame((.61+i*.136,-1.655,.151),turn=-29):box((0,0,0),(.065,.207,.008),'ochre',.001)


# Local fore-aft coordinate, inside edge, outside edge, chine, top surface.
# The top and side stay flat across the two largest removable plate fields.
# The outside edges and crown each climb on a single ruled plane from
# the point of the fairing to the wide, straight middle. Two of these
# stations are plate breaks only. They do not change the slope.
CHEEK=[
    (-2.585,.935,1.306,.363,.646),
    (-1.365,1.003,1.761,.363,.9609),
    (-.493,1.037,2.086,.363,1.186),
    (.568,.903,2.086,.363,1.186),
    (1.166,.796,1.870,.363,1.014),
    (1.938,.688,1.591,.363,.792)
]
def cheek_section(y,inner,outer,floor,roof):
    # The two faces of the outer corner repeat the main shoulder angle.
    w=outer-inner
    a=outer-min(.408,w*.375,(roof-floor)*.492)
    c=roof-(outer-a)*CHAMFER
    return [(inner,y,floor+.066),(inner,y,roof-.067),(inner+.071,y,roof),
            (a,y,roof),(outer,y,c),(outer,y,floor+.072),
            (outer-min(.087,w*.235),y,floor),(inner+.088,y,floor)]

def cheek(side):
    rows=[cheek_section(*r) for r in CHEEK]
    n=len(rows[0])
    walls=[tuple(j*n+i for i in side) for j in range(len(rows)-1) for side in sides(n)]
    geom(sum(rows,[]),walls+[tuple(reversed(range(n))),tuple(range(n*(len(rows)-1),n*len(rows)))],'iron',.012)
    # Separate top, chamfer and side plates with true reveals. Leave the
    # sight glass, three index marks and the paired fin-colour bands.
    for j,(a,b) in enumerate(zip(rows,rows[1:])):
        for k in (2,3,4):
            def at(u,v):
                u=.024+u*.952
                v=.016+v*.968
                return lerp(lerp(V(a[k]),V(a[k+1]),u),lerp(V(b[k]),V(b[k+1]),u),v)
            p=[at(0,0),at(1,0),at(1,1),at(0,1)]
            nor=(p[1]-p[0]).cross(p[2]-p[0]).normalized()
            def patch(coords,material,lift=.025,depth=.035,bevel=.006):
                plate([at(u,v)+nor*lift for u,v in coords],material,depth,bevel,nor)
            paint='shell' if k==2 else 'porcelain' if k==3 else 'tile'
            patch([(0,0),(1,0),(1,1),(0,1)],paint)
            if j==2 and k<4:
                for v0,size in ((.144,.228),(.443,.056)):
                    def trim(u,v):return (u,v+.159*(k-2+u))
                    patch([trim(0,v0),trim(1,v0),trim(1,v0+size),trim(0,v0+size)],
                          'mustard',.028,.004,.0008)
            if k==2 or (k==4 and j in (0,1,4)):
                for u in (.128,.868):
                    for v in (.112,.888):
                        fastener(at(u,v)+nor*.025,nor,.014)
            if k==4 and j==1:
                for t in (.524,.587,.650):
                    patch([(.394,t),(.682,t+.038),(.682,t+.080),(.394,t+.042)],
                          'mustard',.030,.006,.001)
            if k==4 and j==3:
                patch([(.33,.185),(.61,.232),(.61,.816),(.33,.763)],'iron',.028,.004,.001)
                patch([(.419,.216),(.486,.226),(.486,.725),(.419,.718)],'metal',.032,.005,.001)
    # The inspection cap now sits within the long side flat. A slim
    # upper rim and the stencil keep the original overall width.
    with frame((2.086,-.029,.698),roll=90):
        box((0,0,.022),(.440,.834,.026),'iron',.005,.095)
        box((0,0,.035),(.408,.795,.008),'metal',.002,.083)
        box((0,0,.042),(.390,.779,.008),'blueblk',.002,.079)
        box((0,0,.050),(.367,.746,.010),'tile',.002,.071)
        label('07',(0,0,.058),.138,'stencil',-side*Y,-X,1)
        for a in (-1,1):
            for b in (-1,1):fastener((a*.123,b*.298,.0505),Z,.012)
    # Narrow sight tucked into the chisel at the end of the rake.
    with frame((1.119,-2.585,.479),pitch=90):
        box((0,0,.004),(.270,.106,.024),'black',.004,.027)
        box((0,0,.016),(.228,.078,.006),'sensor',.002,.021)
        box((0,.005,.020),(.137,.011,.003),'cyanL',.001)

def centre():
    # Two recessed plinths meet the round bearing under the cheek fairings.
    box((0,.11,.419),(3.26,2.90,.145),'black',.008,.51)
    # Narrow seal under the overhanging cheek, one continuous break above
    # the fixed deck saddle. The original bearing still supports the centre.
    land=[(1.14,-2.5),(2.036,-.52),(2.036,.533),(1.493,1.90)]
    edge=land+[(-x,y) for x,y in reversed(land)]
    loft([(x*.978,y*.962,.351) for x,y in edge],[(x,y,.449) for x,y in edge],'carbon',.007)
    box((0,.118,.526),(2.93,3.33,.274),'tile',.011,.46)
    # Straight edges around a two-plane front and an inclined rear return.
    # The two forward shoulders are long enough to tuck below the cheek cut.
    def loop(y0,y1,w,c,z):
        return [(x,y+(y0+y1)/2,z) for x,y in cut(2*w,y1-y0,c)]
    base=loop(-.814,1.959,1.318,.338,.513)
    waist=loop(-.842,1.932,1.287,.329,.77)
    cap=loop(-.390,.708,1.074,.183,1.177)
    loft(base,waist,'carbon',.012)
    loft(waist,cap,'iron',.014)
    # The armoured bridge between the collars is now a flat, folded strap.
    for j,(a,b,c,d) in enumerate(zip(waist,waist[1:]+waist[:1],cap,cap[1:]+cap[:1])):
        if j not in (0,4):continue
        def interp(u,v):
            return lerp(lerp(V(a),V(b),u),lerp(V(c),V(d),u),v)
        n=(V(b)-V(a)).cross(V(c)-V(a)).normalized()
        for i in range(3):
            u0,u1=i/3+.009,(i+1)/3-.009
            q=[interp(u,v)+n*.016 for u,v in ((u0,.03),(u1,.03),(u1,.96),(u0,.96))]
            plate(q,'tile' if i!=1 else 'silt',.022,.004,n)
            for v in (.135,.854):
                for u in (u0+.029,u1-.029):fastener(interp(u,v)+n*.017,n,.012)
    box((0,.144,1.17),(2.07,1.062,.048),'iron',.009,.15)
    box((0,.178,1.196),(1.921,.989,.047),'shell',.008,.16)
    label('SC  07',(0,.19,1.221),.204,'stencil',X,Y,1)
    # Flush pull on the shallow rear return.
    for x in (-.752,.752):
        for y in (-.178,.519):fastener((x,y,1.219),Z,.02)
    for x in (-.986,.986):
        box((x,.164,1.19),(.045,.85,.036),'titanium',.004,.009)
    with frame((0,1.305,.997),pitch=-18.4):
        box((0,0,.009),(1.21,.479,.026),'steel',.004,.086)
        box((0,0,.024),(1.156,.429,.009),'silt',.002,.071)
        box((0,.05,.030),(.471,.052,.006),'carbon',.001,.017)

# Split visual silhouettes for the two original axes. All dimensions are
# decorative exterior meshes. No projectile, mechanism, effects or animation.
# In the resting pose the flats run parallel to the slope of the foredeck.
# The two hinge centres, transverse axes and forward extent stay fixed.
PITCH=92.0
ORIGINAL_NOSE=12.757270812988281
TIP_Y=.188
END=(STATION-.17-ORIGINAL_NOSE+cos(radians(PITCH))*TIP_Y)/sin(radians(PITCH))

def outline(z,x,lo,hi,cut=.052):
    # Eight clipped corners in the mount frame, with straight top surfaces.
    b=min(cut*CHAMFER,(hi-lo)*.395)
    return [(-x+cut,lo,z),(x-cut,lo,z),(x,lo+b,z),(x,hi-b,z),
            (x-cut,hi,z),(-x+cut,hi,z),(-x,hi-b,z),(-x,lo+b,z)]

def sleeve(z0,z1,x,h,mat,b=.006,c=.108):
    loft(outline(z0,x,-h,h,c),outline(z1,x,-h,h,c),mat,b)

def strake():
    # One of a mirrored pair. The inside flats stay apart all the way
    # through the chisel end. A deep slot remains visible from the side.
    def piece(z0,z1,x,lo,hi,coat,c=.052,bev=.005):
        loft(outline(z0,x,lo,hi,c),outline(z1,x,lo,hi,c),coat,bev)
    piece(1.08,4.75,.283,.070,.206,'carbon',.037)
    piece(1.42,4.832,.244,.056,.092,'tungsten',.033,.003)
    piece(1.41,3.12,.313,.107,.277,'silt',.066,.009)
    piece(3.14,3.394,.324,.097,.287,'iron',.079,.007)
    piece(3.183,3.289,.326,.095,.291,'mustard',.079,.003)
    piece(3.33,3.354,.326,.095,.291,'mustard',.079,.002)
    piece(3.405,4.36,.295,.088,.248,'tile',.063,.006)
    # Keep the replaceable strips on the exposed flat. Their first ends
    # and screw heads clear the taper of the cuff, which ends at 2.014.
    box((0,.277,2.526),(.307,.018,.932),'iron',.003,.046)
    box((0,.287,2.526),(.232,.009,.828),'blueblk',.002,.034)
    for i in (-1,0,1):
        box((0,.292,2.526+i*.268),(.196,.009,.222),'steel',.002,.031)
    for s in (-1,1):
        x=s*.206
        for z in (2.134,2.968):fastener((x,.279,z),Y,.016)
        box((s*.313,.182,2.485),(.009,.071,.856),'iron',.002,.026)
        box((s*.318,.182,2.485),(.006,.023,.750),'metal',.002,.011)
        box((s*.24,.071,3.073),(.014,.019,2.983),'cyanL',.001,.004)
        # Narrow breaks in the inner light and a dark chamfered end stop.
        for z in (1.74,2.14,2.54,2.94,3.28,3.65,4.02,4.39):
            box((s*.241,.073,z),(.022,.039,.026),'iron',.002,.004)
    box((0,.249,3.877),(.328,.012,.812),'iron',.003,.053)
    box((0,.256,3.877),(.265,.006,.72),'metal',.001,.051)
    box((0,.260,3.877),(.061,.005,.68),'carbon',.001,.022)
    # Raked upper and side faces terminate on a flat, clipped nose.
    piece(4.365,4.565,.304,.086,.256,'titanium',.063,.005)
    loft(outline(4.571,.298,.078,.249,.057),outline(END-.046,.267,.072,.196,.048),'silt',.006)
    loft(outline(END-.046,.267,.072,.196,.048),outline(END,.256,.071,TIP_Y,.048),'metal',.003)
    piece(END-.001,END+.0006,.201,.097,.146,'black',.020,.0002)
    box((0,.071,4.862),(.42,.014,.265),'steel',.002,.017)
    box((0,.066,4.943),(.295,.007,.049),'cyanL',.001,.008)

def rails():
    with frame((.572,-.17,.884),pitch=PITCH):
        # Low polygonal cuffs replace the old stack of circular collars.
        # The cuffs grow out of the shoulders. A single continuous slope
        # replaces the transverse ribs and exposed blunt step.
        sleeve(.161,.530,.467,.318,'carbon',.009,.138)
        # Dark inner sleeve behind both transverse joints of the cuff.
        loft(outline(1.249,.389,-.294,.292,.108),outline(1.989,.335,-.274,.270,.082),'carbon')
        loft(outline(.307,.484,-.345,.344,.141),outline(1.284,.409,-.32,.314,.116),'silt',.007)
        loft(outline(1.295,.408,-.319,.314,.116),outline(1.959,.351,-.297,.292,.086),'tile',.007)
        loft(outline(1.965,.348,-.294,.292,.086),outline(2.014,.341,-.292,.289,.084),'metal',.004)
        for a in (-1,1):
            with frame((0.,a*.331,.793),pitch=a*1.75):
                box((0,0,.005),(.431,.014,.748),'iron',.003,.041)
                box((0,a*.007,.005),(.331,.006,.645),'steel',.002,.031)
        # The inset spine ends short of the tips. The tips are visibly split.
        box((0,0,2.716),(.365,.138,2.583),'blueblk',.006,.032)
        for s in (-1,1):
            with frame(m=Matrix.Diagonal((1,s,1,1))):strake()

def coaming():
    """Fixed, shallow horseshoe between the original tub and the moving cover.

    The top lip clears the fixed race. Its underside stays open around the
    original fasteners. Only the lower hem lands on the foredeck. The two
    shallow planes ahead of the race take up the step under the split rails.
    """
    part(MOUNT+' / Fairing')
    def both(vertices):
        return vertices+[(-x,y,z) for x,y,z in reversed(vertices)]
    # Corners correspond along the edge of the cap, chine and lower hem.
    # Overhangs outboard of the deck centre are cropped inside the longerons.
    crown=both([(.607,-1.782,.307),(1.166,-1.386,.307),
                (1.741,-.602,.307),(1.741,.602,.307),
                (1.222,1.401,.307),(.647,1.802,.307)])
    chine=both([(.754,-3.617,-.064),(1.445,-1.669,.216),
                (1.812,-.697,.135),(1.812,.745,.145),
                (1.404,1.602,.219),(.797,1.951,.219)])
    # Lap the hem under the raked deck all the way around. Flare the two
    # rear corners around the wider foot of the fixed bearing tub.
    hem=both([(.774,-3.653,-.145),(1.504,-1.742,-.151),
              (1.739,-.724,-.139),(1.739,.77,-.102),
              (1.537,1.735,-.054),(1.090,2.036,-.002)])
    def spans(r):
        return zip(r,r[1:]+r[:1])
    # Keep the outside polygonal and the opening concentric with the bearing.
    # Increasing the number of rim segments does not change the outer planes.
    rows=[]
    for (t,u),(a,b),(c,d) in zip(spans(crown),spans(chine),spans(hem)):
        for i in range(8):
            top=lerp(V(t),V(u),i/8.)
            outside=lerp(V(a),V(b),i/8.)
            low=lerp(V(c),V(d),i/8.)
            n=V((top.x,top.y,0.)).normalized()
            def ringpoint(r,z):return (n.x*r,n.y*r,z)
            # Turn the underside back under the lip, with a deep notch
            # on the leading side for the saddle and the old index marks.
            support=V((low.x,low.y,0.))
            r=support.length
            if low.y< -1.08:
                relief=support.normalized()*min(2.183,r-.036)
                relief.z=.197
            elif low.y>.83:
                relief=support.normalized()*min(2.096,r-.041)
                relief.z=.196
            else:
                relief=support.normalized()*min(1.717,r-.008)
                relief.z=.176
            rows.append([low,outside,top,ringpoint(1.438,.307),
                         ringpoint(1.438,.271),ringpoint(1.712,.266),
                         ringpoint(1.714,.198),relief])
    n=len(rows[0])
    for k,material in enumerate(('tile','iron','silt','carbon','carbon','carbon','carbon','carbon')):
        faces=[]
        for i in range(len(rows)):
            j=(i+1)%len(rows)
            v=(k+1)%n
            faces.append((n*i+k,n*j+k,n*j+v,n*i+v))
        geom(sum(rows,[]),faces,material)
    # Panels across the shoulder are inset on each edge. The long centre
    # reveal lines up with the existing joint under the number on the bow.
    for i,((t,u),(a,b)) in enumerate(zip(spans(crown),spans(chine))):
        steps=[(0.,1.)] if i!=11 else [(0.,.5),(.5,1.)]
        for x0,x1 in steps:
            def point(x,y):
                l=lerp(x0,x1,x*.974+.013)
                return lerp(lerp(V(a),V(b),l),lerp(V(t),V(u),l),.018+y*.964)
            normal=(point(1,0)-point(0,0)).cross(point(0,1)-point(0,0)).normalized()
            p=[point(x,y)+normal*.011 for x,y in ((0,0),(1,0),(1,1),(0,1))]
            plate(p,'shell' if i in (0,10,11) else 'tile',.018,.003,normal)
            if i in (0,10,11):
                for x in (.118,.882):
                    for y in (.071,.921):fastener(point(x,y)+normal*.011,normal,.013)


def build():
    with frame((0,STATION,BASE)):
        saddle()
        coaming()
        part(MOUNT+' / Mantlet')
        centre()
        for s in (-1,1):
            with frame(mirror=s):
                cheek(s)
                rails()
