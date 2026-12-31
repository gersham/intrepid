"""Four retractable, landed-display-only fittings for the wing panels.

The leaf and the adjacent wing are cut on the same chart. The unit below it
is a decorative prop. No weapon simulation or targeting is attached.

Each fitting reads as one assembly: a framed opening, a lift carriage that
carries both covers, a pair of folding arms and a low cradle-mounted head. The
wing's own livery runs over the covers, so a stowed post leaves only its seams.
"""
from kit import *
from mission import chart_window, contour, sheet
from hardware import sections, casing, slab, cheek, barrel, seat, octa
import mechanisms as rig
import numpy as np

D=SHIP['sentries']
X0=D['offset']
W=D['width']
L=D['length']
PATH='Airframe / Watch posts'
TRAVEL=1.35
MAST=.248      # head axis, aft of the well centre
ARM=.75        # both links, joint to joint
FOOT=.135      # fixed lower joint above the tray
WRIST=.165     # joint under the stowed head
LIVERY=True    # run the wing's recognition band across the dorsal covers

def station(up):
    return D['upper' if up>0 else 'lower']

def code(side,up):
    return ('D' if up>0 else 'V')+('P' if side<0 else 'S')

def aperture(S,up):
    return chart_window(S,X0,station(up),W+.088,L+.086,.156)

def lifted(up):
    return rig.slide(0,.152,(0,0,.284*up))

def parked(up,sign,share=1.):
    """Both slide stages take an equal share of the leaf's run and rake."""
    return rig.slide(.143,.47,(0,sign*1.126*share,-sign*.077*share if up<0 else 0))

def fold():
    """Angle of the folding arms over the unchanged vertical stroke of the head.

    Equal links hold the head on one vertical line. The angle is an arcsine of
    the height, so it is fitted once with overlapping strokes of the shared rig.
    Both outer joints are exact. The residual is the vertical error at the elbow.
    """
    t=np.linspace(.476,1,401)
    ease=lambda q:(lambda v:v*v*(3-2*v))(np.clip(q,0,1))
    height=WRIST-FOOT+TRAVEL*ease((t-.476)/.524)
    want=np.degrees(np.arcsin(height/(2*ARM)))
    n=12;w=.524/n*2.2
    starts=np.linspace(.476,1-w,n)
    strokes=[(float(a),float(a+w)) for a in starts]
    A=np.array([ease((t-a)/(b-a)) for a,b in strokes]).T
    total=want[-1]-want[0]
    # The strokes must add up exactly at the upper stop.
    M=np.block([[A.T@A,np.ones((n,1))],[np.ones((1,n)),np.zeros((1,1))]])
    share=np.linalg.solve(M,np.r_[A.T@(want-want[0]),total])[:n]
    error=abs(2*ARM*np.sin(np.radians(want[0]+A@share))-height).max()
    assert error<.002,('elbow leaves its pin',error)
    return float(want[0]),[(a,b,float(q)) for (a,b),q in zip(strokes,share)]

REST,STROKES=fold()

def leaves(S,side,up):
    import kit
    from atelier_hull import Plate,film,rect,text,polys
    import copy
    label=kit.PART
    y=station(up);ref=code(side,up)
    # The wing is planar here. Shade the covers flat, so a narrow triangle at a
    # clipped corner cannot bend the highlight that crosses the seam.
    S=copy.copy(S);S.airfoil=False
    slot=module_station(y)
    part(PATH+' / Sill')
    # A narrow machined frame closes the step between wing and cover.
    border=chart_window(S,X0,y,W+.149,L+.142,.178)
    # Allow for the outboard shift of the socket's inner edge on the
    # sloping wing as the cover unseats vertically. Relieve the return
    # under the rim as well so the four guide blocks clear the lip.
    film(S,border.difference(chart_window(S,X0,y,W-.108,L-.158,.149)),-.117,'iron')
    rim=chart_window(S,X0,y,W+.12,L+.118,.168).difference(chart_window(S,X0,y,W+.041,L+.021,.142))
    coat='shell' if up>0 else 'tile'
    Plate(S,rim,0,coat,.1,.006,0,0)
    bands=[]
    if up>0 and LIVERY:
        from atelier_hull import sweep
        from atelier_hull_skins import WINGBAND
        bands=[sweep(S,.681,a,b,3.13,5.95) for a,b in WINGBAND]
    def window(by,corner=.14):
        # Exact inset outlines. Offsetting short chart segments could fold a corner.
        return chart_window(S,X0,y,W-2*by,L-2*by,max(.01,corner-.586*by))
    def livery(region):
        # Carry the wing's recognition band to the machined edge.
        for band in bands:
            for g in polys(region.intersection(band)):film(S,g,.003,'mustard')
    livery(window(-.053,.168).difference(window(-.025,.142)))
    # Even the changing sweep and camber are carried onto the two leaves.
    # Each leaf first unseats and then parks ahead of or behind its mate.
    for sign,suffix in [(-1,'Fore'),(1,'Aft')]:
        rig.moving(f'{PATH} / {ref} {suffix}','guard',lifted(up),parked(up,sign))
        def half(by):
            edge=slot+sign*(.002+by)
            return sh.orient_polygons(window(by).intersection(rect(0,min(edge,edge+sign*2),6,max(edge,edge+sign*2))))
        leaf=half(0).simplify(.0001)
        film(S,half(.05),-.088,'iron')
        face=Plate(S,leaf,0,coat,.091,.008,.006,.0)
        livery(half(.024))
        # A split interlock straddles the seam. It is the only fitting on the cover.
        face.paint(chart_window(S,X0,y+sign*.052,.236,.104,.028),'black',.0042)
        face.paint(chart_window(S,X0,y+sign*.047,.204,.077,.02),'titanium',.0055)
        for j in (-1,1):face.paint(chart_window(S,X0+.06*j,y+sign*.06,.04,.012,.003),'void',.0068)
        if sign>0:
            c=chart_window(S,X0-.47,y+.86,.05,.05,.004).centroid
            text(S,c.x,c.y,ref,.088,'stencil',.006,side*up,reading='out')
    part(label)

def liner(q,a,b,up):
    """Retain the pressure sheet on all four sides of a through aperture."""
    from hull import patch
    y=module_station(station(up));start=y-L*.5-.119;end=y+L*.5+.119
    if b<=start or a>=end:return False
    part('Airframe / Wing pocket return')
    if a<start:plate(patch(a,start,4,up),'iron',.08,.005,Z*up)
    if b>end:plate(patch(end,b,4,up),'iron',.08,.005,Z*up)
    r=patch(max(a,start),min(b,end),4,up)
    for edge,s in [(X0-W*.5-.132,-1),(X0+W*.5+.132,1)]:
        e,f=[lerp(p,t,(edge-p.x)/(t.x-p.x)) for p,t in ((r[0],r[1]),(r[3],r[2]))]
        assert r[0].x<e.x<r[1].x and r[3].x<f.x<r[2].x
        plate([r[0],e,f,r[3]] if s<0 else [e,r[1],r[2],f],'iron',.082,.004,Z*up)
    return True

def display(ref,up):
    """An inert head: cradle, two-piece armoured body, sensor pod and three open barrels."""
    # Body. A dark core joins the mantlet and the rear cassette across a real gap.
    sections([octa(.196,.382,.738,.08,.045,y) for y in (-.16,.2)],'black',.002)
    sections([octa(*q) for q in ((.142,.42,.636,.05,.04,-.345),(.188,.39,.706,.07,.045,-.252),
                                 (.208,.372,.751,.083,.05,-.118))],'tile',.009)
    sections([octa(*q) for q in ((.208,.372,.751,.083,.05,-.104),(.208,.372,.751,.083,.05,.262),
                                 (.187,.394,.722,.075,.045,.352),(.158,.428,.675,.06,.04,.392))],'shell',.009)
    # One flush service cover on the roof.
    prism([(x,y+.083) for x,y in cut(.204,.296,.03)],.745,.7565,'navy',.004)
    box((0,.083,.7567),(.116,.012,.002),'black')
    for x,y in ((-.079,-.037),(.079,.203)):seat((x,y,.7565),Z,.011)
    label(ref,(0,.146,.7572),.06,'stencil',X*up,-Y,1,.09,.15)
    # Rear cassette closure and its two over-centre latches.
    box((0,.397,.55),(.214,.026,.15),'iron',.006)
    for s in (-1,1):
        box((s*.071,.415,.55),(.03,.018,.104),'steel',.004)
        box((s*.071,.424,.522),(.02,.01,.036),'black',.002)

    # Cradle. Two cast arms carry the body on a visible elevation axis.
    arm=[(-.238,.336),(.284,.336),(.284,.386),(.168,.506),(.156,.598),(.102,.652),
         (-.034,.652),(-.094,.6),(-.112,.508),(-.238,.402)]
    face=[(-.186,.366),(.224,.366),(.224,.383),(.126,.489),(.114,.585),(.083,.617),
          (-.016,.617),(-.053,.583),(-.07,.49),(-.186,.394)]
    for s in (-1,1):
        cheek(arm,s*.222,s*.304,'navy',.006,.014)
        cheek(face,s*.302,s*.313,'tile',.003)
        cyl((s*.216,.032,.548),.081,.03,'steel',X,24,.003)
        cyl((s*.313,.032,.548),.062,.02,'steel',X,24,.004)
        cyl((s*.3225,.032,.548),.043,.006,'black',X,24)
        cyl((s*.3245,.032,.548),.034,.007,'tungsten',X,6,.002)
        bar((s*.3145,-.164,.379),(s*.3145,.2,.379),.013,.004,'mustard',0,X*s)
    # Transverse tie under the body closes the U.
    box((0,.02,.347),(.46,.3,.036),'iron',.007,.05)

    # The optic pod is part of the starboard arm. Its windows sit below a brow.
    pod=[(-.232,.448),(.112,.448),(.138,.476),(.138,.592),(.098,.622),(-.198,.622),(-.232,.603)]
    cheek(pod,.314,.446,'shell',.007,.02)
    cheek([(-.214,.614),(.078,.614),(.056,.64),(-.246,.64),(-.258,.63),(-.258,.614)],.326,.432,'navy',.004)
    box((.38,-.233,.53),(.102,.012,.126),'black',.003,)
    box((.38,-.2405,.53),(.082,.006,.09),'tungsten',.002)
    box((.38,-.2445,.53),(.068,.004,.076),'visor',.001)
    box((.447,.068,.53),(.004,.05,.05),'black',.001)
    box((.4485,.068,.53),(.004,.03,.03),'amberL')

    # Three long open barrels, after the slim rotary cannon of a Cobra gunship.
    # Exterior form only: solid rods, with a shallow dark dish at each end.
    with frame((0,0,.527)):
        barrel([(-.418,.128),(-.4,.146),(-.322,.146)],'black',40,bv=.003)
        barrel([(-.53,.088),(-.512,.108),(-.448,.121),(-.41,.121)],'navy',40,bv=.003)
        barrel([(-.446,.1235),(-.43,.1235)],'mustard',40)
        barrel([(-.556,.074),(-.548,.082),(-.526,.082)],'steel',32)
        R3=.0535
        axes=[(R3*sin(tau*i/3),R3*cos(tau*i/3)) for i in range(3)]
        def web(r):
            # The outline of three eyes, joined by straight tangents.
            q=sh.MultiPoint(axes).convex_hull.buffer(r,quad_segs=5)
            return list(sh.orient_polygons(q).exterior.coords)[:-1]
        def clamp(y0,y1,r,mat):
            c=.004
            sections([[(x,y,z) for x,z in web(q)] for y,q in ((y0,r-c),(y0+c,r),(y1-c,r),(y1,r-c))],mat)
        for x,z in axes:
            with frame((x,0,z)):
                barrel([(-1.206,.0215),(-.73,.0235),(-.7,.0285),(-.54,.0295)],'tungsten',20)
                barrel([(-1.18,.021),(-1.186,.0265),(-1.226,.0265),(-1.23,.024),(-1.23,.0185),(-1.2075,.017)],'steel',20,loop=True)
                cyl((0,-1.2075,0),.0175,.002,'void',Y,20)
        clamp(-.835,-.799,.037,'steel')
        clamp(-1.128,-1.1,.034,'steel')
        barrel([(-.81,.017),(-.54,.017)],'tungsten',12)
        cyl((0,-.8365,0),.019,.006,'black',Y,6)

def runners(S,side,up,ref,x,y,base):
    """A rigid lift carriage. Fixed wall guides hold four square posts. The posts
    carry a side beam, and two channel stages on that beam carry each leaf."""
    us=np.linspace(3.5,5.8,300)
    def skin_height(u,b):
        q=module_station(y+b)
        p=S.at(np.c_[us,np.full_like(us,q)])
        return up*(np.interp(abs(x+u),p[:,0],p[:,2])-base)
    for s in (-1,1):
        for sign in (-1,1):
            z=skin_height(s*.516,sign*.43)-.15
            part(PATH+' / Sill')
            for b in (.202,.689):
                # Guide block with a wear collar at each end.
                box((s*.6775,sign*b,.31),(.052,.142,.42),'iron',.007,.016)
                for h in (.152,.468):
                    with frame((s*.612,sign*b,0)):casing(.07,.112,.012,.0105,h-.036,h+.036,'steel',.003)
            for j,finish in enumerate(('iron','steel','tungsten')):
                name='Lifter' if not j else ('Guide' if j==1 else 'Carriage')+(' A' if sign<0 else ' B')
                rig.moving(f'{PATH} / {ref} {name}','guard',lifted(up),*([parked(up,sign,j/2)] if j else []))
                if not j:
                    for b in (.202,.689):
                        box((s*.612,sign*b,(z+.03)*.5),(.044,.084,z-.03),'steel',.005,.012)
                        box((s*.612,sign*b,z-.083),(.05,.128,.05),'iron',.005,.018)
                u=s*(.612-.041*j)
                with frame((u,sign*.43,z),m=basis(X,Y*sign,Z)):
                    with frame(pitch=sign*(.4 if up>0 else 3.55)):
                        # Channel section: web and two flanges facing the next stage.
                        box((s*.008,0,0),(.016,.705,.05),finish,.003)
                        for h in (-.0205,.0205):box((-s*.004,0,h),(.024,.705,.009),finish,.002)
                        if j<2:box((-s*.0165,.327,0),(.004,.03,.022),'mustard')
                    if j==2:
                        box((0,-.04,.041),(.03,.21,.098),'iron',.005,.012)

def forging(x0,x1,sign):
    """One arm along -Y from the origin to (0,-ARM). A tapered web between two eyes."""
    top=[(.075,0),(.052,.056),(0,.079),(-.06,.074),(-ARM*.5,.062),(-ARM+.07,.054),(-ARM,.066),(-ARM-.047,.047),(-ARM-.066,0)]
    outline=top+[(y,-z) for y,z in reversed(top[1:-1])]
    cheek(outline,x0,x1,'navy',.007,.01)
    # A long milled pocket leaves two flanges on the outboard face.
    face=x1+(.0012 if x1>x0 else -.0012)
    pocket=[(-.115,.036),(-ARM+.12,.03),(-ARM+.095,0),(-ARM+.12,-.03),(-.115,-.036),(-.088,0)]
    cheek(pocket,x1-(face-x1),face,'tungsten',0)
    for y,r in ((0,.052),(-ARM,.043)):
        cyl((x1,y,0),r,.018,'steel',X,24,.003)
        cyl((x1+(.0095 if x1>x0 else -.0095),y,0),r*.6,.004,'black',X,6)

def links(ref,x,y,base,up):
    """Two folding arms in place of a mast. The six carrier groups keep their names:
    1 and 2 lower arms, 3 and 4 upper arms, 5 lower tie, 6 upper tie and elbow."""
    part(PATH+' / Sill')
    slab(.94,.42,.09,0,.034,'iron',.006,.01)
    for s in (-1,1):
        cheek([(-.15,.03),(.14,.03),(.14,.06),(.07,FOOT+.06),(.03,FOOT+.078),(-.03,FOOT+.078),(-.07,FOOT+.06),(-.15,.06)],
              s*.335,s*.392,'navy',.006,.01)
        cyl((s*.393,0,FOOT),.05,.016,'steel',X,24,.003)
        cyl((s*.402,0,FOOT),.03,.004,'black',X,6)
        for b in (-.165,.165):seat((s*.42,b*.95,.034),Z,.015)
    # Joints carry a few millimetres of running clearance between their eyes.
    def swing(sign):
        return [rig.turn(a,b,X,sign*q) for a,b,q in STROKES]
    foot=(x,y,base+up*FOOT);wrist_=(x,y,base+up*WRIST)
    # Elevation about +X lifts the forward end when the rotation is negative.
    for n in (1,2,5):
        rig.moving(f'{PATH} / {ref} Sleeve {n}','guard',*swing(-up),pivot=foot)
        with frame((0,0,FOOT),pitch=-REST):
            if n<5:
                s=1 if n==2 else -1
                forging(s*.25,s*.319,s)
            else:
                # Torque plate under the pair, clear of the nested upper arms.
                slab_=[(-.27,-.13),(.27,-.13),(.27,-.2),(.2,-.29),(.2,-.45),(.27,-.54),(.27,-.61),(-.27,-.61),(-.27,-.54),(-.2,-.45),(-.2,-.29),(-.27,-.2)]
                prism(slab_,-.096,-.083,'iron',.003)
                for s in (-1,1):
                    for b in (-.165,-.575):box((s*.285,b,-.074),(.05,.06,.045),'iron',.004,.01)
    for n in (3,4,6):
        rig.moving(f'{PATH} / {ref} Sleeve {n}','guard',rig.slide(.476,1,(0,0,up*TRAVEL)),*swing(up),pivot=wrist_)
        with frame((0,0,WRIST),pitch=REST):
            if n<6:
                s=1 if n==4 else -1
                forging(s*.168,s*.236,s)
            else:
                cyl((0,-ARM,0),.04,.35,'steel',X,24,.003)
                box((0,-.37,0),(.35,.4,.05),'navy',.007,.05)
                for s in (-1,1):box((s*.062,-.37,.027),(.026,.29,.012),'navy',.004,.01)
                for s in (-1,1):box((s*.06,-.37,-.03),(.03,.36,.024),'black',.004)

def wrist():
    """Fixed underside of the head: one centre lug between the upper arms."""
    cheek([(-.11,.262),(.11,.262),(.08,WRIST-.02),(.045,WRIST-.066),(-.045,WRIST-.066),(-.08,WRIST-.02)],-.13,.13,'steel',.005)
    cyl((0,0,WRIST),.045,.325,'tungsten',X,24,.002)

def magazine(ref,up):
    """A closed drum on the well floor, forward of the folding arms and under the
    stowed barrels. A rigid duct runs along the wall to the lower arm joint, so
    nothing hangs outside the head. Exterior form only; it does not move."""
    y0,z0,r=-.8,.232,.163
    # Saddle: two end frames on a common sole.
    with frame((0,y0,0)):
        slab(1.02,.32,.03,0,.036,'iron',.005,.008)
        for s in (-1,1):
            cheek([(-.15,.034),(.15,.034),(.15,.07),(.105,.16),(.105,.262),(.06,.31),(-.06,.31),(-.105,.262),(-.105,.16),(-.15,.07)],
                  s*.462,s*.5,'navy',.005,.009)
            cyl((s*.503,0,z0),.052,.014,'steel',X,24,.003)
            cyl((s*.511,0,z0),.03,.005,'black',X,6)
    # One turned shell. Two broad waists carry the retaining straps.
    k=.007;w=[(-.452,r-.03),(-.43,r),(-.262,r),(-.257,r-k),(-.193,r-k),(-.188,r),
       (.188,r),(.193,r-k),(.257,r-k),(.262,r),(.43,r),(.452,r-.03)]
    barrel(w,'titanium',48,X,(0,y0,z0),bv=.002)
    for s in (-1,1):
        barrel([(s*.225-.024,r-k-.002),(s*.225-.024,r+.004),(s*.225+.024,r+.004),(s*.225+.024,r-k-.002)],'steel',48,X,(0,y0,z0),loop=True)
        box((s*.225,y0+r+.006,z0-.01),(.056,.024,.07),'black',.004,.008)
    barrel([(.33,r-.002),(.33,r+.0012),(.352,r+.0012),(.352,r-.002)],'mustard',48,X,(0,y0,z0),loop=True)
    # Flat loading door on the crown, with its code and one recessed pull.
    box((0,y0,z0+r-.002),(.3,.15,.022),'navy',.005,.02)
    box((0,y0-.045,z0+r+.0095),(.09,.018,.002),'black')
    label(ref,(0,y0+.022,z0+r+.0098),.05,'stencil',X*up,-Y,1,.09,.15)
    # Outlet and square duct along the port wall, below the lift rails.
    prism([(-.55,y0+.09),(-.55,-.52),(-.43,-.52),(-.36,-.6),(-.36,y0+.09)],.05,.17,'navy',.006)
    box((-.49,-.17,.105),(.1,.74,.1),'iron',.006,.014)
    for b in (-.5,-.17,.13):box((-.49,b,.105),(.112,.032,.112),'steel',.003,.016)
    # Rotary housing on the axis of the lower joint. The run continues inside the arm.
    barrel([(-.548,.07),(-.54,.082),(-.425,.082),(-.417,.074)],'navy',32,X,(0,MAST,FOOT),bv=.003)
    cyl((-.55,MAST,FOOT),.045,.006,'steel',X,24,.002)

def mount(side,up):
    y=station(up);x=X0*side;ref=code(side,up)
    base=2.059 if up>0 else .699
    part(PATH+' / Sill')
    with frame((x,y,base),m=basis(X,Y,up*Z)):
        # The tray ends above or below the wing cell. It does not cut through a tank.
        box((0,0,-.037),(W+.046,L+.065,.069),'navy',.009,.146)
        # Four return plates meet the sloping skins.
        from atelier_hull_skins import MANTLE
        from atelier_hull_belly import BELLY
        S=MANTLE if up>0 else BELLY
        runners(S,side,up,ref,x,y,base)
        part(PATH+' / Sill')
        for i,rev in [(0,False),(.041,True)]:
            edge=contour(0,0,W+.028-2*i,L+.025-2*i,.138-i*.45)
            if rev:edge=edge[::-1]
            top=[]
            for a,b in edge:
                q=module_station(y+b)
                us=np.linspace(3.5,5.8,336)
                u=np.interp(abs(x+a),S.at(np.c_[us,np.full_like(us,q)])[:,0],us)
                h=S.at([(u,q)])[0,2]
                top.append((a,b,up*(h-base)-.117))
            loft([(a,b,0) for a,b in edge],top,'steel' if not rev else 'iron',.003,False)
        # Stiffened wall panels on the bays between the lift guides.
        for s in (-1,1):
            for b,w in ((0,.24),(-.446,.3),(.446,.3)):
                box((s*.704,b,.37),(.02,w,.5),'shell',.005,.03)
            # Hooded work lamp over the magazine, one on each side.
            box((s*.66,-.446,.4),(.07,.23,.05),'navy',.006,.012)
            box((s*.6235,-.446,.394),(.004,.19,.022),'warmL')
        # One pressed panel closes each end. Two straight swages stiffen it.
        for s in (-1,1):
            box((0,s*1.034,.35),(1.08,.02,.5),'shell',.005)
            for h in (.23,.47):box((0,s*1.02,h),(.98,.016,.07),'navy',.005)
        magazine(ref,up)
        with frame((0,MAST,0)):
            links(ref,x,y+MAST,base,up)
            rig.moving(f'{PATH} / {ref} Head','guard',rig.slide(.476,1,(0,0,up*TRAVEL)))
            wrist()
            # Traverse bearing, toothed ring and the clipped deck the cradle stands on.
            barrel([(.268,.262),(.294,.262)],'black',32,Z)
            teeth=[]
            for i in range(144):
                r=.349 if i%4 in (1,2) else .336
                teeth.append((r*cos(tau*i/144),r*sin(tau*i/144)))
            sections([[(a,b,z) for a,b in teeth] for z in (.282,.305)],'tungsten')
            slab(.752,.752,.215,.307,.337,'iron',.005,.008)
            box((0,-.3375,.3376),(.05,.05,.002),'mustard')
            display(ref,up)

def build():
    for side in (-1,1):
        for up in (-1,1):mount(side,up)
