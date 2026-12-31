"""Intrepid's open treatment cradle. Local +Y is towards the foot and +X is the aisle.

All the large radii, returns and shadow lines are actual contours. The portable
mesh has the same silhouette as the Cycles version, including the guide slots.
"""
from math import sin, cos, pi, degrees, atan2
import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator

import kit
from kit import (X, Y, Z, V, basis, frame, tube, ring, cyl, hose, bar, light,
                 label, part, lerp)
from press import shell, corners, spun, aperture
from atelier import (fillet, lathe, limb, cushion, rounded, skin, rect, flat,
                     facing, cap, screen, slot, drape, ease, offset)


def cross(x, y, z, size, mat='red'):
    """One continuous inlay in the face plane, with no overlapping bars."""
    r = size / 6
    poly = [(x+r*a, y+r*b) for a,b in
            [(-1,-3),(1,-3),(1,-1),(3,-1),(3,1),(1,1),
             (1,3),(-1,3),(-1,1),(-3,1),(-3,-1),(-1,-1)]]
    kit.prism(rounded(poly, r*.19, 2, hold=0), z-.003, z, mat)


def pedestal():
    """Low deck shoe and two telescoping stages. The plinth rolls under the foot."""
    spun((0,.018,0), .704,1.371,
         [(0,.022,.151),(.012,.005,.165),(.024,0,.17),(.045,0,.17),
          (.053,.004,.168),(.060,.012,.16),(.061,.021,.152)], 'rubber',8)
    spun((0,.018,0), .674,1.339,
         [(.046,.018,.14),(.058,.002,.157),(.071,0,.159),(.083,.005,.154),
          (.099,.037,.127),(.102,.076,.101),(.103,.092,.092)], 'titanium',8)
    aperture((0,.018,.059),.693,1.356,
             [(-.007,.006,.156),(-.004,0,.162),(-.001,.0005,.161),(.001,.008,.154)],'silkL',8)
    # A splayed keel carries the ram. The aft face is undercut for feet.
    def lift_shell(sections,mat):
        # Horizontal tooling stations keep the broad flanges level as the
        # centre of the casting moves aft and the column narrows.
        shell([[(x, y+v, z) for x,y in corners(w,d,w*.393,6)]
               for z,v,w,d in sections],mat)
    lift_shell([(.077,.012,.51,1.09),(.102,.015,.505,1.078),
                (.124,.016,.48,.965),(.188,.007,.389,.69),
                (.223,-.005,.355,.598),(.27,-.03,.34,.538),
                (.305,-.048,.337,.508)],'slate')
    spun((0,-.048,.288),.363,.53,
         [(0,.008,.116),(.013,0,.125),(.028,.003,.122),(.035,.011,.112)],'steel')
    spun((0,-.048,.304),.306,.463,
         [(0,.01,.097),(.024,0,.106),(.196,0,.106),(.205,.01,.096)],'rim')
    for k in range(5):
        spun((0,-.048,.322+k*.024),.327,.484,
             [(0,.009,.11),(.006,0,.116),(.012,0,.116),(.020,.01,.109)],'grip',4)
    lift_shell([(.423,-.047,.332,.487),(.431,-.047,.341,.502),
                (.468,-.049,.385,.606),(.511,-.061,.48,.929),
                (.539,-.074,.58,1.352),(.55,-.075,.6,1.422),
                (.564,-.076,.615,1.45),(.602,-.076,.615,1.447)],'iron')
    for s in (-1,1):
        for v in (-.485,.521):
            cap((s*.221,v,.1025),.012,Z,'steel')
        # The hand release is below the sliding rail, protected by the pan.
        limb([((s*.244,-.233,.527),.029,.036),
              ((s*.253,-.069,.473),.034,.044),
              ((s*.253,.14,.461),.033,.043),
              ((s*.244,.287,.538),.028,.035)],'metal',X,ends=.2)
        limb([((s*.253,-.055,.477),.035,.044),
              ((s*.253,.038,.461),.038,.046),
              ((s*.253,.128,.459),.035,.044)],'rubber',X,ends=.29)


# Centre line, side rise and half width of the mould. Cross sections share this
# datum with the cushion patterns so the upholstery follows the relieved seat.
_STATIONS = [-1.118,-1.089,-1.015,-.876,-.637,-.357,-.174,.072,.405,.685,.916,1.007,1.083,1.111]
_LEVEL = PchipInterpolator(_STATIONS,[1.042,1.034,1.005,.939,.819,.704,.673,.672,.717,.692,.671,.669,.669,.668])
_RISE = PchipInterpolator(_STATIONS,[.012,.040,.057,.076,.077,.063,.052,.043,.041,.044,.047,.045,.027,.015])
_EDGE = PchipInterpolator(_STATIONS,[.242,.323,.374,.397,.415,.419,.415,.407,.399,.397,.389,.365,.305,.242])


def bed(u,v):
    """Working surface of the continuous bucket, in upholstery coordinates."""
    return np.stack([u,v,_LEVEL(v)+_RISE(v)*(u/_EDGE(v))**2],-1)


def pan():
    # Rolled cross sections, including the heel and neck returns. Orient the
    # cross section's second axis downwards so X cross -Z follows the station.
    sections = np.unique(np.r_[_STATIONS,np.linspace(-1.08,1.08,38),-1.115,-1.106,1.100,1.108])
    rows, liner, keel = [], [], []
    for v in sections:
        w, h, rise = float(_EDGE(v)),float(_LEVEL(v)),float(_RISE(v))
        end = float(ease((1.115-abs(v))/.045))
        t = .033 + end*(.052+.03*(1-min(1,abs(v))**2))
        def contour(width,thick,top,curve,r):
            # Sample the span between corner tangencies as well as the corners.
            shape = corners(2*width,thick,r,5)
            out = []
            for i,(a,b) in enumerate(shape):
                x1,b1 = shape[(i+1)%len(shape)]
                for j in range(11 if abs(x1-a)>.23 else 1):
                    x=lerp(a,x1,j/11)
                    out.append((x,v,top-thick*.5-b+curve*(x/width)**2))
            return out
        rows.append(contour(w,t,h-.017*(1-end),rise,.031))
        liner.append(contour(w-.018,.023,h+.009-.023*(1-end),rise*.93,.010))
        # The structural undertray dives below the raised head and meets both guides.
        drop = .09+.245*float(ease((-v-.29)/.70))
        keel.append(contour(w-.041,drop*end+.022,h-t+.021,.64*rise,.044))
    shell(keel,'black')
    shell(rows,'chalk')
    shell(liner,'rubber')


def upholstery():
    # Wide centre panels, darts at each change in slope, separate side rolls.
    sections = [
        ([(-.216,-1.062),(.216,-1.062),(.265,-.927),(.288,-.661),
          (.265,-.325),(-.265,-.325),(-.288,-.661),(-.265,-.927)],
         [-.652,-.485],.075),
        ([(-.264,-.314),(.264,-.314),(.277,-.124),(.277,.188),
          (.258,.337),(-.258,.337),(-.277,.188),(-.277,-.124)],[-.102,.140],.071),
        ([(-.259,.348),(.259,.348),(.269,.632),(.257,.934),
          (.207,1.024),(-.207,1.024),(-.257,.934),(-.269,.632)],[.518,.792],.070)]
    for outline, transverse, t in sections:
        seams=[[(-.293,y-.023),(-.171,y),(0,y+.009),(.171,y),(.293,y-.023)] for y in transverse]
        cushion(rounded(outline,.064,5),bed,t,'cushion',.034,.014,seams,
                .012,.014,.018,welt='strapwelt',base=.002)
    for s in (-1,1):
        for poly,t in [
            ([(.229,-1.053),(.315,-1.008),(.365,-.849),(.377,-.563),
              (.365,-.336),(.277,-.329),(.3,-.659),(.277,-.937)],.084),
            ([(.277,-.317),(.365,-.32),(.367,-.069),(.352,.338),
              (.269,.337),(.289,.16),(.289,-.116)],.076),
            ([(.27,.35),(.351,.355),(.348,.755),(.321,.948),
              (.234,1.022),(.267,.934),(.281,.626)],.061)]:
            cushion(rounded([(s*u,v) for u,v in poly],.034,4),bed,t,'bedding',
                    .030,.009,step=.02,welt='bolster',base=.001)
    # The pillow is eased into the head panel, with a hollow for the nape.
    def pillow(u,v):
        p = drape(bed,u,v,.071+.014*(u/.21)**2)
        p[...,2] += .021*(u/.21)**2-.012*np.exp(-((v+.889)/.076)**2)
        return p
    pad=rounded([(-.218,-1.032),(.218,-1.032),(.231,-.83),
                 (.172,-.726),(-.172,-.726),(-.231,-.83)],.084,6)
    cushion(pad,pillow,.068,'cloth',.047,.014,
            [[(.156*s,-1.04),(.139*s,-.9),(.171*s,-.736)] for s in (-1,1)],
            .008,.011,.016,welt='stitch',base=-.012)


def rail():
    """One recessed slideway in the starboard sill. Port is its handed pair."""
    # Structural webs carry the reclining back above the straight track.
    with facing((.308,0,0),Y,Z,X):
        web=rounded([(-.921,.836),(-.441,.659),(.621,.637),(.786,.577),
                     (.688,.516),(-.59,.512),(-.819,.572)],.055,5)
        skin(web,flat,.057,-.092,'slate',.013,step=.32,edge='steel')
    with facing((.399,0,.607),Y,Z,X):
        fillet((.034,0,0),1.701,.162,.102,.075,'steel',.017,6)
        fillet((.028,.008,.05),1.652,.094,.014,.046,'void',.005,5)
        for dz in (-.022,.022):
            tube((-.752,.009+dz,.057),(.808,.009+dz,.057),.007,'titanium',12)
        # The cut-out exposes the guide rods. End faces and opening are integral.
        bezel = rounded([(-.895,.093),(-.732,.133),(-.421,.111),(-.196,.079),
                          (.809,.072),(.911,.036),(.889,-.056),(.726,-.098),
                          (-.625,-.105),(-.768,-.069),(-.842,.009)],.056,5)
        skin(bezel,flat,.066,-.028,'porcelain',.009,
             [rect(.033,.010,1.583,.070,.034,5)],.40,edge='black')
        for j in range(17):
            v=.001+j*.04
            bar((v,-.047,.0666),(v,-.064 if j%4==0 else -.055,.0666),
                .003,.002,'steel',0,Z)
        for v,w in [(-.803,.043),(.858,.002)]:
            cap((v,w,.0665),.01,Z,'metal')
        # One short banking strip, inset into the lower return.
        fillet((-.036,-.075,.066),.406,.016,.005,.007,'black',.001,3)
        fillet((-.058,-.075,.069),.325,.006,.003,.003,'carSurface',.001,3)
        # A carriage with two roller hubs and a positive lock on the slide.
        fillet((-.423,.05,.079),.408,.204,.073,.062,'iron',.015,5)
        shoe=rounded([(-.62,.046),(-.56,.196),(-.295,.196),(-.223,.072),
                      (-.25,-.029),(-.568,-.029)],.049,5)
        skin(shoe,flat,.124,.076,'slate',.012,step=.32,edge='steel')
        for v in (-.552,-.302):
            lathe((v,.027,.121),[(0,.041),(.006,.043),(.012,.041),(.014,.037),
                                  (.014,.033),(.009,.03)],'titanium',n=28,cap=False)
            cyl((v,.027,.129),.03,.009,'black',Z,24)
            cap((v,.027,.134),.011)
        fillet((-.422,.015,.124),.101,.018,.006,.008,'black',.002,3)
        fillet((-.433,.015,.128),.059,.006,.003,.002,'tealL',.0008,3)
    # A low moulded handhold on the calf end. Midship is left open for transfer.
    controls = np.array([(.409,.285,.648,.067,.086),(.42,.338,.784,.052,.057),
                         (.414,.432,.839,.043,.038),(.407,.656,.83,.043,.036),
                         (.397,.747,.782,.052,.052),(.393,.805,.639,.065,.079)])
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(controls[:,:3],axis=0),axis=1))]
    handle=CubicSpline(d,controls,bc_type='natural')
    # Use adjacent sections of one spline for the grip and the two supports.
    # The rubber sleeve replaces the casting along this span, never covering it.
    spans=[0.,d[2]-.021,d[2]-.013,d[3]+.013,d[3]+.021,d[-1]]
    for i,m in enumerate(('porcelain','titanium','grip','titanium','porcelain')):
        rows=[]
        for t in np.linspace(spans[i],spans[i+1],(14,2,12,2,14)[i]):
            x,y,z,w,h=handle(t)
            n=V(handle(t,1)[:3]).normalized()
            a=(X-X.dot(n)*n).normalized()
            b=n.cross(a)
            swell=.0025*max(0,sin(pi*(t-spans[2])/(spans[3]-spans[2]))) if i==2 else 0.
            rows.append([V((x,y,z))+a*u+b*v for u,v in corners(w+swell,h+swell,.435*min(w,h),4)])
        shell(rows,m,False)
    for v in (.297,.794):
        lathe((.438,v,.691),[(0,.025),(.005,.024),(.007,.021)],'steel',X,22)
        cap((.445,v,.691),.008,X)


def foot_console():
    """Inset biometric glass in a rolled, tilted foot end. Operator side faces aft."""
    with frame((0,1.059,.711),pitch=21):
        with facing((0,0,0)):
            outer=rounded([(-.393,.058),(-.313,.122),(.313,.122),(.393,.058),
                           (.36,-.058),(.255,-.127),(-.255,-.127),(-.36,-.058)],.065,6)
            # The back is a closed counter-form, not a plate hanging off the end.
            fillet((0,.002,-.034),.669,.216,.142,.094,'steel',.036,7)
            fillet((0,.015,.035),.605,.196,.062,.068,'black',.016,6)
            opening=rect(.01,.009,.407,.180,.032,6)
            skin(outer,flat,.081,.045,'chalk',.017,[opening],step=.5,edge='chalk')
            # A rolled metal return wraps back into the pan. The elastomer
            # reveal is a real step in the section and stays visible in glTF.
            def wrap(profile,mat):
                shell([[(u,v,z) for u,v in offset(outer[::-1],inset)]
                       for z,inset in profile],mat,False)
            wrap([(-.074,.037),(-.07,.024),(-.061,.014),(-.05,.007),
                  (-.04,.004),(-.009,.002),(.018,.002),(.026,.004)],'iron')
            wrap([(.026,.004),(.029,.006),(.038,.006),(.041,.004)],'rubber')
            wrap([(.041,.004),(.043,.001),(.045,0)],'titanium')
            fillet((.01,.009,.056),.42,.191,.029,.036,'blueblk',.009,6)
            with frame((.01,.009,.070)):
                screen(.346,.145,9,glass=.005,uv=(.016,.121,.976,.899))
            cross(-.287,.026,.083,.079)
            with frame(m=basis(X,Z,Y)):
                label('AUTODOC',(-.286,.083,-.039),.012,'ink',X,Z,1,.12)
            with frame((.283,.024,.081)):
                # The collet seats below the face. Each step enters the next,
                # so dropping small bevels cannot reveal overlapping end caps.
                lathe((0,0,0),[(-.003,.037),(.001,.039),(.004,.038),
                               (.006,.034),(.006,.031)],'steel',n=32)
                shell([[(u*r*(1 if i%2 else .925),v*r*(1 if i%2 else .925),h)
                        for i,(u,v) in enumerate(kit.polar(44))]
                       for h,r in [(.004,.029),(.007,.032),(.023,.031),(.026,.027)]],
                      'grip',smooth=False)
                lathe((0,0,0),[(.024,.024),(.0268,.024),(.0278,.022),
                              (.028,.020),(.028,.011)],'titanium',n=32)
                with frame(turn=63):
                    bar((.008,0,.0285),(.021,0,.0285),.0038,.0018,'paint')
            for i in range(13):
                a=pi*(1.12-i*.104)
                d=V((cos(a),sin(a),0))
                p=V((.283,.024,.082))
                bar(p+d*.043,p+d*(.052 if i%3==0 else .048),.0028,.0024,'steel')
            fillet((.28,-.036,.081),.075,.017,.007,.008,'ink',.002,3)
            for i,col in enumerate(('tealL','tealL','metal')):
                fillet((.26+.02*i,-.036,.085),.014,.005,.003,.002,col,.0008,2)
            for x in (-.356,.356):
                cap((x,.041,.0815),.005,Z,'steel')
            # A tactile bumper arcs around the lower lip.
            limb([((-.334,-.054,.032),.022,.02),
                  ((-.24,-.118,.027),.025,.021),
                  ((0,-.128,.02),.024,.023),
                  ((.24,-.118,.027),.025,.021),
                  ((.334,-.054,.032),.022,.02)],'rubber',Z,steps=5)


# Section through the sliding bow, from its trailing edge around the inside.
# Each band finishes on the exact contour used to start the next. Both the
# opal lamps and the glass are let into the casting, not decals over the skin.
_PROFILE = [
    ('steel', [(-.103,-.033),(-.102,-.043),(-.096,-.053),(-.086,-.059),(-.076,-.06)]),
    ('silkL',[(-.076,-.06),(-.061,-.06)]),
    ('black',[(-.061,-.06),(-.055,-.059),(-.051,-.055),(-.048,-.052)]),
    ('sensor',[(-.048,-.052),(-.039,-.053),(.024,-.053),(.031,-.052)]),
    ('steel',[(.031,-.052),(.037,-.058),(.044,-.061),(.049,-.061)]),
    ('softL',[(.049,-.061),(.071,-.061)]),
    ('black',[(.071,-.061),(.082,-.06),(.091,-.057),(.097,-.052),
              (.101,-.045),(.102,-.037),(.102,-.029)]),
    ('carSurface',[(.102,-.029),(.102,-.020)]),
    ('steel',[(.102,-.020),(.102,-.015),(.098,-.011),(.096,-.010)]),
    ('chalk',[(.096,-.010),(.103,-.009),(.108,-.006),(.111,-.001),
              (.112,.004),(.112,.032),(.111,.041),(.106,.052),
              (.096,.061),(.084,.065),(.070,.066),(-.032,.066),
              (-.044,.065),(-.052,.062),(-.056,.058)]),
    ('rubber',[(-.056,.058),(-.059,.054),(-.068,.054),(-.070,.057)]),
    ('linen',[(-.070,.057),(-.074,.060),(-.085,.058),(-.096,.053),
              (-.101,.044),(-.103,.034),(-.103,-.033)])]

# The bow sits back 10 degrees on the truck. Its tangent and normal determine
# the positions of the scanning windows as well as the ceramic outer return.
_HALF = [(.463,-.025),(.478,.174),(.491,.380),(.493,.579),(.477,.757),
         (.438,.902),(.354,1.019),(.235,1.092),(.105,1.121)]
_PATH = np.array([(-x,h) for x,h in _HALF]+[(0,1.126)]+_HALF[::-1])
_ARC = np.r_[0,np.cumsum(np.linalg.norm(np.diff(_PATH,axis=0),axis=1))]
_BOW = CubicSpline(_ARC,_PATH,bc_type='natural')
_LENGTH = _ARC[-1]


def arch_frame(t):
    x,h=_BOW(t)
    dx,dh=_BOW(t,1)
    n=V((-dh,0,dx)).normalized()
    return V((x,0,h)),n,Y.cross(n)


def arch():
    from atelier import band
    with frame((0,-.423,.689),pitch=10):
        # Three castings with recessed flexible gaskets at the quarter seams.
        breaks = [.241,.922,1.272]
        breaks += [_LENGTH-q for q in breaks[::-1]]
        cuts = [0.] + [v for q in breaks for v in (q-.005,q-.0027,q+.0027,q+.005)] + [_LENGTH]
        for i,(a,b) in enumerate(zip(cuts,cuts[1:])):
            seam = i%4==2
            levels=[]
            for t in np.linspace(a,b,max(2,int((b-a)/.028)+2)):
                p,n,_=arch_frame(t)
                bulge=1+.34*float(ease((.3-p.z)/.27))+.095*float(ease((p.z-.78)/.29))
                # Ease the ceramic down into its own expansion joint.
                q=min(t,_LENGTH-t)
                bevel=max(0,1-min(abs(q-j) for j in breaks)/.005)
                levels.append((p,n,bulge,bevel))
            for mat,points in _PROFILE:
                rows=[]
                for p,n,d,k in levels:
                    relief=1.-k*.059
                    rows.append([p+(Y*v*d+n*r)*relief for v,r in points])
                band(rows,'rubber' if seam and mat in ('chalk','linen') else mat)
        # Light traps and small scanning cells in the continuously recessed window.
        for s in (-1,1):
            for k in (.355,.50,.65,.797,1.044,1.185):
                p,n,t=arch_frame(k if s<0 else _LENGTH-k)
                with frame(p-n*.053-Y*.009,m=basis(t,Y,-n)):
                    fillet((0,0,.001),.101,.064,.008,.026,'black',.002,4)
                    for u,m in ((-.025,'titanium'),(.025,'steel')):
                        optical((u,0,.004),.017,m,'dim' if k==.65 else 'sensor')
            for t in (.301,.849,1.191,1.34):
                p,n,tan=arch_frame(t if s<0 else _LENGTH-t)
                d=1+.095*float(ease((p.z-.78)/.29))
                cap(p+Y*(.112*d)+n*.02,.0058,Y,'steel')
        brow()
        # The task lamps are fitted on the inside of the arch, below the optics.
        light('Diagnostic',(0,.025,.995),(0,.32,.022),10.2,(.84,.946,1),.47,.118)
        light('Headrest pool',(0,-.075,.943),(0,-.24,.24),2.9,(1,.79,.58),.32,.11)


def optical(pos,r,barrel='titanium',coating='dim'):
    """Recessed glass objective and narrow annular stop, normal to the face."""
    # The small units in the light channel are only 34 mm in diameter.
    n = 14 if r < .02 else 24
    with frame(pos):
        lathe((0,0,0),[(-r*.08,.92*r),(.1*r,r),(.21*r,.97*r),(.27*r,.88*r),
                       (.27*r,.76*r),(.13*r,.69*r)],barrel,n=n,cap=False)
        cyl((0,0,r*.095),r*.74,r*.15,'void',Z,n)
        ring((0,0,r*.19),.61*r,.53*r,.05*r,coating,Z,n)
        kit.orb((0,0,.166*r),(.493*r,.493*r,.143*r),'visor',n,6 if n==14 else 10)


def brow():
    """The central optical head bridges the two curved lighting blades."""
    with frame((0,.069,1.093),pitch=-25):
        with facing((0,0,0)):
            fillet((0,.005,.008),.397,.144,.139,.069,'chalk',.03,7)
            fillet((0,.0,.073),.358,.111,.034,.055,'steel',.009,6)
            fillet((0,.0,.091),.337,.092,.010,.045,'panelglass',.004,6)
            for x in (-.107,.107):
                optical((x,0,.096),.023,'metal','dim')
            optical((0,0,.096),.038,'titanium','carSurface')
            for s in (-1,1):
                fillet((s*.063,.0,.0972),.018,.006,.004,.003,'softL',.001,3)
                cap((s*.149,0,.096),.004,Z,'rim')


def bearing(p,r,side,phase):
    """Capped rotary bearing with a fixed witness mark. Axis is along the deck beam."""
    with frame(p,m=basis(Y,Z,X*side)):
        lathe((0,0,0),[(-.76*r,.74*r),(-.68*r,.935*r),(-.51*r,r),
                       (.44*r,r),(.54*r,.96*r),(.601*r,.87*r)],'steel',n=30)
        for f in (-1,1):
            with frame(m=basis(X,Y,Z*f)):
                lathe((0,0,.57*r),[(0,.836*r),(.11*r,.871*r),
                        (.178*r,.833*r),(.207*r,.755*r),(.21*r,.67*r)],'porcelain',n=28)
                ring((0,0,.79*r),.65*r,.535*r,.055*r,'titanium',Z,28)
                cyl((0,0,.783*r),.528*r,.05*r,'slate',Z,28)
                cap((0,0,.814*r),.158*r,Z,'metal')
                with frame(turn=phase):
                    fillet((r*.567,0,r*.817),r*.37,.006,.003,.002,'carSurface',.001,3)


def link(a,b,size,reverse=False):
    """Twin saddle ends, recessed encoder strip and a separate return linkage."""
    a,b=V(a),V(b)
    length=(b-a).length
    d=(b-a).normalized()
    across=(X-X.dot(d)*d).normalized()
    out=d.cross(across)*(-1 if reverse else 1)
    with frame(a,m=basis(across,out,d)):
        # The web widens into each journal. Its centre is exposed on the back.
        def section(t,w,h,offset=0):
            return [(x,y+offset*size,t*length) for x,y in
                    corners(w*size,h*size,min(w,h)*size*.32,4)]
        shell([section(*row) for row in [
            (.029,.75,.81),(.12,.85,1.03),(.165,.83,.99),(.32,.65,.79,-.05),
            (.69,.59,.70,-.04),(.83,.69,.83),(.88,.74,.91),(.975,.69,.73)]],'steel')
        # A tapered ceramic half-shell folds around the drive. A flat land on
        # the forward side takes the recessed inspection glass.
        stations=[(.151,.69,.76),(.16,.81,.87),(.181,.92,1.02),
                  (.226,.944,1.052),(.38,.891,.997),(.667,.756,.839),
                  (.77,.733,.819),(.787,.709,.8),(.805,.653,.731)]
        shell([section(t,w,h,.594-.5*h) for t,w,h in stations],'chalk')
        span=.455*length
        with facing((0,.591*size,.464*length)):
            fillet((0,0,.0008),size*.331,span,.006,.012,'steel',.002,4)
            fillet((0,0,.004),size*.229,span-.009,.004,.009,'sensor',.0013,3)
            for k in range(3):
                fillet((0,span*.5-.019-.01*k,.006),.011,.004,.0024,.0018,
                       'carSurface' if k==0 else 'titanium',.0008,2)
            cap((0,-span*.5+.014,.0063),.004,Z,'titanium')
        # A sliding rod with clevises and a braided feed sit behind the shell.
        y=-.712*size
        for t in (.155,.858):
            limb([((0,-.23*size,t*length),.028,.025),
                  ((0,y,t*length),.025,.022)],'metal',X,ends=.2,steps=2)
            cyl((0,y,t*length),.014,.037,'titanium',X,16)
        tube((0,y,.155*length),(0,y,.595*length),.011,'slate',14)
        tube((0,y,.564*length),(0,y,.596*length),.013,'rim',14)
        tube((0,y,.58*length),(0,y,.858*length),.0065,'nickel',12)
        hose([(.01,0,.055*length),(.018,y+.004,.164*length),
              (.021,y-.008,.25*length),(.022,y-.01,.56*length),
              (.019,y-.008,.77*length),(.016,y,.858*length),(.012,0,.959*length)],
             .0055,'rubber',8,4)


def hand(p,axis,scanner):
    """A wide contact shoe or a lighted inspection paddle on a short swivel."""
    n=V(axis).normalized()
    a=Y.cross(n).normalized()
    b=n.cross(a)
    with frame(p,m=basis(a,b,n)):
        lathe((0,0,0),[(.0,.024),(.032,.026),(.042,.03),(.058,.03),
                       (.061,.029),(.073,.031)],'titanium',n=24)
        for k in range(3):
            ring((0,0,.04+k*.008),.032,.025,.0045,'rubber',Z,24)
        if scanner:
            # A scalloped lens paddle places the travelling optics just below
            # the gimbal. The side windows remain visible in the parked pose.
            spun((0,0,.059),.179,.129,
                 [(0,.039,.021),(.007,.026,.032),(.019,.008,.049),
                  (.026,.001,.052),(.039,0,.054),(.046,.003,.052),(.051,.009,.046)],'porcelain',6)
            aperture((0,0,.103),.18,.13,
                     [(-.009,.006,.05),(-.005,0,.055),(.003,.001,.054),(.004,.006,.05)],'steel',6)
            aperture((0,0,.108),.173,.123,
                     [(-.005,.003,.05),(-.003,0,.053),(.001,0,.053),(.002,.004,.05)],'carSurface',6)
            fillet((0,0,.117),.174,.125,.016,.053,'rubber',.006,5)
            fillet((0,0,.124),.156,.11,.008,.051,'panelglass',.003,6)
            optical((0,0,.128),.039,'metal','tealL')
            for s in (-1,1):
                fillet((s*.055,.0,.129),.014,.046,.005,.007,'softL',.001,4)
        else:
            # The contact head pivots across the cradle on two separated shoes.
            # A shallow shell lets the two spring carriers show under the lip.
            fillet((0,0,.077),.173,.094,.045,.043,'porcelain',.013,6)
            fillet((0,0,.098),.164,.084,.019,.037,'steel',.006,5)
            for s in (-1,1):
                lathe((s*.042,0,.103),[(0,.025),(.008,.026),(.019,.023)],'rim',n=20)
                fillet((s*.042,0,.124),.078,.087,.02,.03,'rubber',.007,5)
                fillet((s*.042,0,.135),.066,.076,.009,.025,'ceramic',.003,4)
                for k in (-1,0,1):
                    fillet((s*.042,k*.017,.14),.046,.007,.002,.003,'titanium',.0008,3)
            with facing((0,.046,.079)):
                fillet((0,0,.001),.086,.018,.006,.008,'black',.002,4)
                fillet((0,0,.004),.058,.006,.003,.002,'silkL',.001,3)


def arms():
    # Both mechanisms fold back against the carriage. Offset elbows keep a
    # broad, uninterrupted opening on the transfer side and above the chest.
    for s,shoulder,elbow,wrist,axis in [
          (-1,(-.49,-.321,1.263),(-.449,.041,1.521),(-.341,.313,1.339),(.30,.38,-.875)),
          ( 1,( .49,-.298,1.13),(.467,.097,1.383),(.391,-.117,1.175),(-.255,.542,-.8))]:
        a,b,c=V(shoulder),V(elbow),V(wrist)
        # Shoulder spindle enters the deep channel on the leading face of the bow.
        spindle=kit.rot(10,'X').to_3x3() @ Y
        lathe(a-spindle*.105,[(0,.04),(.014,.047),(.020,.053),(.033,.053),
                          (.039,.048),(.051,.041)],'steel',spindle,28)
        ring(a-spindle*.083,.054,.041,.007,'titanium',spindle,28)
        link(a,b,.081)
        link(b,c,.066,True)
        bearing(a,.069,s,40)
        bearing(b,.060,s,-37)
        bearing(c,.045,s,-26)
        hand(c,axis,s<0)


def service_rack():
    """A shallow cartridge dock on the tapered wall, clear of the arm's parked elbow."""
    # Set it off the same hull segment as sideRoom, normal to the panelling.
    station=6.546
    edge=kit.world_beam(station)-.22
    angle=degrees(atan2(-6,kit.world_beam(10)-kit.world_beam(4)))
    with frame((-edge,station,1.358),turn=angle):
        with facing((0,.112,0)):
            fillet((0,0,.008),.636,.538,.05,.069,'iron',.014,5)
            fillet((0,.022,.032),.594,.419,.021,.041,'navy',.009,5)
            # An opal lamp is recessed under the hood, above three keyed seats.
            fillet((0,.244,.087),.615,.048,.169,.024,'linen',.011,5)
            fillet((0,.219,.143),.544,.012,.039,.006,'silkL',.002,4)
            for j in range(3):
                x=(j-1)*.17
                fillet((x,.014,.043),.147,.351,.027,.045,'black',.008,5)
                fillet((x,.01,.056),.119,.313,.013,.037,'steel',.005,4)
                fillet((x,-.216,.035),.087,.019,.006,.009,'void',.002,3)
                fillet((x-.013,-.216,.039),.043,.005,.003,.002,
                       'carSurface' if j!=1 else 'metal',.001,3)
                with frame((x,.006,.094),m=basis(X,Z,Y)):
                    for s in (-1,1):
                        fillet((0,0,s*.139),.13,.119,.048,.04,'rubber',.009,5)
                        ring((0,0,s*.116),.049,.035,.014,'titanium',Z,24)
                    if j==1:
                        cyl((0,-.033,0),.025,.009,'metal',Y,24)
                        cap((0,-.028,0),.01,Y,'steel')
                        continue
                    lathe((0,0,0),[(-.127,.029),(-.106,.041),(-.096,.045),
                                   (.067,.045),(.078,.041),(.091,.036),(.121,.035)],'porcelain',n=24)
                    cyl((0,0,-.055),.046,.061,'sensor',Z,24)
                    ring((0,0,.052),.047,.043,.014,'teal' if j==0 else 'creamTin',Z,24)
                    cyl((0,0,.095),.042,.029,'titanium',Z,24)
                    fillet((0,.046,.003),.017,.006,.038,.003,'iron',.0015,3)
            for s in (-1,1):
                cap((s*.279,-.221,.0335),.006,Z,'rim')
        light('Cartridge pool',(0,.29,.196),(0,.218,-.14),.68,(1,.805,.605),.515,.022)


def headwall():
    """Shallow sealed supply fronts and indirect task lighting over the old counter."""
    service_rack()
    # The port end of the counter is under the hull sensor longeron.
    # Keep the upper bank inboard of it and align the two starboard edges.
    with facing((-1.836,4.200,1.754)):
        fillet((0,0,.011),1.292,.798,.236,.075,'slate',.021,6)
        for i in (-1,0,1):
            x=i*.414
            skin(rect(x,0,.406,.744,.042,5),flat,.154,.121,'linen',.009,
                 [slot(x,-.292,.192,.027)],step=.55,edge='black')
            fillet((x,-.292,.134),.205,.041,.014,.016,'black',.004,4)
            for k in (-1,1):
                cap((x+.162*k,.325,.1545),.005,Z,'titanium')
        cross(.414,.094,.157,.119)
        fillet((0,-.396,.092),1.147,.022,.056,.01,'silkL',.005,4)
    light('Medical counter pool',(-1.836,4.302,1.308),(-1.836,4.466,.883),
          4.48,(1,.727,.491),1.122,.068)

    # A baffled blade on the underside of the existing inboard header.
    # Its spill gives the ivory casting an edge against the grey pressure wall.
    with frame((-.978,5.807,2.223),turn=90):
        fillet((0,.009,0),1.917,.114,.073,.045,'iron',.014,5)
        fillet((0,.023,-.037),1.846,.068,.021,.024,'black',.006,4)
        fillet((0,.035,-.047),1.761,.024,.006,.011,'silkL',.002,4)
        light('Cradle pool',(0,.044,-.066),(.354,1.14,-1.41),
              12.3,(.916,.951,1.),1.71,.095)


def build():
    """One removable assembly in the existing medical compartment."""
    parent=kit.PART
    part(parent+' / Autodoctor')
    try:
        pedestal()
        fillet((0,.576,.516),.315,.094,.055,.029,'steel',.008,4)
        fillet((0,.576,.487),.27,.03,.006,.014,'silkL',.002,4)
        light('Deck pool',(0,.576,.466),(0,.715,.0),.92,(1,.784,.574),.266,.048)
        pan()
        upholstery()
        for s in (-1,1):
            with frame(mirror=s):
                rail()
        foot_console()
        arch()
        arms()
    finally:
        part(parent)
