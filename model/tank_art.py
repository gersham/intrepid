"""Fabrication of the conformal cells. Coordinates are AFTER the hull loft."""
from kit import V, X, Y, Z, box, cyl, plate, frame, part, basis, geom, label
from tankage import TANKS, BANK

ROOT = 'Machinery / Tanks / '
# Combined cells have two feed fittings and paired amber / teal markings.
# The separate potable-water jackets have white cinches and a cross cap.
FINISH = dict(combined=('iron','safety','C / H2O'), fresh=('blue','paint','FW'))


def wrap(rings, material, bevel=0., ends=False, omit=()):
    """Ruled surfaces on the actual tank section, including pitched chines."""
    sides = [(j,(j+1)%8,8+(j+1)%8,j+8) for j in range(8) if j not in omit]
    faces = [tuple(i+8*k for i in face) for k in range(len(rings)-1) for face in sides]
    if ends:
        faces.extend((tuple(reversed(range(8))), tuple(range(8*(len(rings)-1),8*len(rings)))))
    geom([p for row in rings for p in row],faces,material,bevel)


def strap(t,y,width,centre):
    # Two folded edges and an inlaid load stripe. Sleeve faces have no internal disks.
    a,b = y-width*.5, y+width*.5
    wrap([t.section(a,.002),t.section(a+.013,-.021),t.section(b-.013,-.021),t.section(b,.002)],'steel')
    for c,w,mat in [(y,width*.49,centre),(a+.018,.008,'nickel')]:
        wrap([t.section(c-w/2,-.023), t.section(c+w/2,-.023)],mat)


def supports(t, d, straps):
    """Clamping shoes and runners folded around the swept sides of the cell.

    The chamfers and strap seats follow the section schedule. A flat plate
    placed on the bounding box would miss both the chines of a wing tank.
    """
    left,right = t.fore+d*.48,t.aft-d*.48
    for j in (1,3,5,7):
        # Dark edge rails end shy of the raised welds. The tension straps
        # pass over both rail lips and continue around the underside.
        def channel(y,lo,hi,h):
            r = t.section(y,-h)
            a,b=V(r[j]),V(r[j+1 if j<7 else 0])
            return [a.lerp(b,lo),a.lerp(b,hi)]
        for lo,hi,offset,mat in [(.015,.985,.008,'steel'),(.16,.84,.012,'iron'),
                                  (.223,.319,.014,'rim')]:
            a,b=channel(left,lo,hi,offset)
            f,e=channel(right,lo,hi,offset)
            plate((a,b,e,f),mat,.009 if mat=='steel' else 0,.002)
    top = t.bank != 'K'
    normal = V((-t.tx,-t.ty,1.) if top else (t.bx,t.by,-1.)).normalized()
    axis = V((1,0,t.tx if top else t.bx)).normalized()
    plane = basis(axis,normal.cross(axis),normal)
    def span(y):
        a,b=t.edges(y)
        return a+t.radius,b-t.radius
    a,b=span(left)
    u,v=span(right)
    maxwidth=min(b-a,v-u)
    for sign in (-1,1):
        # Keep the channels close enough to the edge for the centre cap
        # to remain accessible even on very narrow, tapered tanks.
        def rail(y,fraction,depth):
            l,r=span(y)
            w=min(.194,(r-l)*.065)
            x=l+fraction*w if sign<0 else r-fraction*w
            return V((x,y,t.height(x,y,top)))+depth*normal
        if maxwidth>.43:
            for lo,hi,h,mat in [(.035,.97,.009,'metal'),(.22,.74,.011,'blueblk')]:
                plate([rail(left,lo,h),rail(left,hi,h),rail(right,hi,h),rail(right,lo,h)],
                      mat,.012 if h<.01 else 0,.002,normal)
        for y,w in straps:
            l,r=span(y)
            if r-l<.39:continue
            x=(l+r)*.5 + sign*((r-l)*.5-min(.159,(r-l)*.19))
            with frame((x,y,t.height(x,y,top)),m=plane):
                # Two captive bolts through a transverse buckle, dark
                # isolation pad and a stainless witness stripe.
                b=min(.136,.16*(r-l),w*1.2)
                box((0,0,.018),(b*1.52,w*1.223,.026),'carbon',.003,b*.193)
                box((0,0,.032),(b*1.34,w*.942,.012),'metal',.002,b*.174)
                box((0,0,.039),(b*.234,w*.91,.004),'rim',.001)
                for s in (-1,1):
                    cyl((s*b*.426,0,.04),min(b,w)*.137,.007,'nickel',Z,6)


def cap(t,main):
    # The distribution block lies on the forward end closure. Its short blind
    # spigots occupy the service gap rather than the cell's calculated volume.
    points = t.loft()[0]
    x = .5*(points[0][0]+points[4][0])
    z = .5*(t.height(x,t.fore,True)+t.height(x,t.fore,False))
    w = min(.5, (points[4][0]-points[0][0])*.59,
            (min(points[1][2],points[4][2])-max(points[0][2],points[5][2]))*.97)
    if w<.141:
        return
    with frame((x,t.fore,z)):
        box((0,-.008,0),(w,.018,.56*w),'black',.004,.014)
        if not t.fresh:
            # Screened basket discharge at left, independent water pickup at
            # right. Both quick disconnects fit behind the same faceplate.
            box((-.203*w,-.023,0),(.47*w,.013,.447*w),'brass',.002,.019)
            box((-.203*w,-.031,0),(.368*w,.006,.314*w),'void',.001)
            for sign in (-1,1):
                box(((-.203+sign*.139)*w,-.035,0),(.041*w,.004,.281*w),main,.001)
            for r,depth,mat in ((.227,-.020,'teal'),(.165,-.028,'rim'),(.106,-.034,'void')):
                cyl((.256*w,depth,0),w*r,.008,mat,Y,12)
            return
        for side,coat in [(-1,main),(1,'rim')]:
            cyl((side*w*.213,-.019,0),w*.188,.012,coat,Y,10,.002)
            cyl((side*w*.213,-.028,0),w*.125,.011,'steel',Y,8)
            cyl((side*w*.213,-.035,0),w*.07,.004,'void',Y,8)


def platework(t,side,accent):
    # Size the service cap and stencil on the actual mid-plane, never on the AABB.
    top = t.bank!='K'
    n = V((-t.tx,-t.ty,1.) if top else (t.bx,t.by,-1.)).normalized()
    right = V((1,0,t.tx if top else t.bx)).normalized()
    up = n.cross(right)
    y = (t.fore+t.aft)/2
    l,r = t.edges(y)
    centre = .5*(l+r)
    width = min((r-l)-2*t.radius, .53*t.length)
    if width<.19:return
    rad = min(.18,.165*width)
    p = V((centre,y,t.height(centre,y,top)))
    matrix = basis(right,up,n)
    with frame(p,m=matrix):
        # Each combined unit has an inboard slide lock and an outboard
        # water cap. The freshwater filling head uses the full pad.
        if not t.fresh:
            rad = min(.142,.105*width)
            x = -.331*width
            box((x,0,.006),(2*rad,1.89*rad,.015),'carbon',.002,.036)
            box((x,0,.016),(1.78*rad,1.7*rad,.011),'brass',.002,.022)
            for j in (-1,0,1):
                box((x+j*rad*.444,0,.024),(rad*.29,1.21*rad,.007),
                    accent if j==0 else 'steel',.001,.007)
        x = (-.208 if t.fresh else .331)*width
        cyl((x,0,.006),rad,.015,'carbon',Z,16,.003)
        cyl((x,0,.016),rad*.87,.012,'rim' if t.fresh else 'teal',Z,16,.002)
        cyl((x,0,.024),rad*.677,.007,'navy',Z,12,.001)
        box((x,.002,.03),(rad*.97,rad*.195,.008),'paint' if t.fresh else 'ice',.002)
        if t.fresh:
            box((x,.002,.03),(rad*.195,rad*.97,.008),accent,.002)
        # Offset the stencil towards the open part of the panel.
        tag = t.key + ('P' if side<0 else 'S' if side else 'C')
        h = min(.125,.086*width)
        x = width*.19 if t.fresh else 0.
        box((x,0,.004),((.508 if t.fresh else .415)*width,.219*width,.008),'navy',.002,.019)
        box((x,-.094*width,.009),((.452 if t.fresh else .379)*width,.012*width,.002),accent)
        # Cancel the port reflection on the glyphs alone. On a top face,
        # the camera sees +X to the right and the bow (-Y) above the tag.
        s = side or 1
        with frame(mirror=s):
            label(tag,(s*x,-.033*width,.011),h,'paint',X,-Y,1,.11,.383*width)
            label(FINISH[t.kind][2],(s*x,.056*width,.011),.052*width,
                  accent,X,-Y,1,.166,.325*width)


def vessel(t,side):
    material,accent,_ = FINISH[t.kind]
    wrap(t.loft(),material,.009,True)
    d = min(.24,t.length*.158)
    if not t.fresh:
        # Identification jackets belong to the two services, not to separate
        # vessels. The inlaid edges stop short of the lock and release pads.
        span=t.length-2*d
        for end,coat in ((-1,'brass'),(1,'teal')):
            y=t.fore+d if end<0 else t.aft-d
            a,b=sorted((y,y-end*min(.69,.224*span)))
            wrap([t.section(a,-.002),t.section(b,-.002)],coat,omit=(1,3,5,7))
            y=y-end*min(.74,.248*span)
            w=min(.017,span*.008)
            wrap([t.section(y-w,-.003),t.section(y+w,-.003)],'safety' if end<0 else 'ice',omit=(1,3,5,7))
    w=min(.179,d*.78)
    straps=[(t.fore+d,w),(t.aft-d,w)]
    if t.length>3.48:
        straps += [(t.fore+t.length*k,.115 if t.length>5 else .082) for k in (.297,.703)]
    for i,(y,width) in enumerate(straps):
        strap(t,y,width,accent if i==0 or (t.fresh and i==1) else 'ice' if i==1 else 'metal')
    supports(t,d,straps)
    cap(t,accent)
    platework(t,side,accent)


def build(banks=BANK):
    for t in TANKS:
        if t.bank not in banks:
            continue
        part(ROOT+BANK[t.bank])
        for side in t.sides:
            with frame(mirror=side or 1):
                vessel(t,side)
