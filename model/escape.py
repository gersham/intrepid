"""Six places below the bridge. A deck seal stays aboard and the second
hatch, pressure can, couches and outer keel plate depart as one assembly.
All datum values here are in assembled ship coordinates unless noted.
"""
from kit import *
from atelier import fillet,skin,flat,cushion,rect,rounded
import mechanisms as rig
from hardware import sections, slab, casing, barrel
import numpy as np

P=SHIP['escapePod']
Y0=P['station']
R=P['hatch']/2
TOP=P['top']
BASE=P['base']
W,L=P['width']/2,P['length']/2
XW,XL=W+.079,L+.064
FLOOR=BASE+.173
BRIDGE='Crew deck / Command / Escape trunk'
SOCKET='Machinery / Escape dock'
OUTER='Airframe / Escape pod'
LIFEBOAT='Machinery / Escape pod'
PATCH=.68

def flight_part(name):
    rig.moving(name,'separate',rig.slide(0,1,(0,0,-P['release'])))

def circle(r,n=80):
    return [(x*r,y*r) for x,y in polar(n)]

def sandwich(outer,opening,base,top,face,inside):
    # The underside is a proper face seen from the evacuated socket.
    skin(outer,flat,top,base,face,.003,[opening],.123)
    with frame((0,0,base),m=basis(X,Y,-Z)):
        skin(outer,flat,0,-.006,inside,.002,[opening],.137)

def seal(name,side,depth,ship):
    # Two independent discs. The large one first drops through its bore
    # then runs under the deck. The traveller stays inside the pod roof.
    import kit
    previous=kit.PART
    r=R-.011
    path=[(.006,-r+.009)]+[(r*cos(a),r*sin(a)) for a in np.linspace(-1.529,1.529,40)]+[(.006,r-.009)]
    down=.152 if ship else .053
    with frame((0,0,depth),mirror=side):
        rig.moving(name,'podHatch',rig.slide(0,.31,(0,0,-down)),rig.slide(.31,1,(side*(R+.045),0,0)),
                   host=None if ship else 'separate')
        prism(path,-.046 if ship else -.034,-.003,'iron',.004)
        prism(list(sh.Polygon(path).buffer(-.011,join_style='bevel').exterior.coords)[:-1],
              -.006,.001,'nonslip' if ship else 'tile',.002)
        for y in (-.093,.093) if ship else (.093,):
            box((.262,y,.001),(.38,.012,.003),'safety' if ship else 'mustard')
        for j in (-1,1) if ship else ():
            bar((.3,j*.179,.002),(.388,j*.244,.002),.022,.003,'safety')
            bar((.3,j*.307,.002),(.388,j*.244,.002),.022,.003,'safety')
        if ship:
            label('ESCAPE' if side<0 else 'POD  06',(.261,.0,.0028),.079,'paint',side*X,-Y,1,.056,.388)
            fillet((.126,.262,.002),.148,.062,.012,.018,'steel',.003,3)
            box((.126,.262,.009),(.113,.03,.004),'void',.001,.006)
            box((.126,.264,.012),(.084,.016,.008),'orange',.003)
            for k in (-1,1):
                for y in (-.385,.385):fastener((.163+.08*k,y,.002),Z,.015)
        else:
            label('POD' if side<0 else '06',(.263,0,.0025),.074,'mustard',side*X,-Y,1,.13,.367)
            label('PULL' if side<0 else 'OPEN',(.263,0,-.035),.057,'paint',side*X,Y,1,.1)

    part(previous)

def threshold():
    # Called in the same frame as the crew floor, ahead of the dais.
    import kit
    old=kit.PART
    with frame((0,module_station(Y0),0)):
        part(BRIDGE)
        sandwich(cut(2*PATCH,2*PATCH,0),circle(R),-.115,.004,'steel','carbon')
        for a,b,z,h,m in [(.66,.612,.006,.013,'carbon'),(.641,.629,.013,.005,'metal'),
                           (.612,.58,.007,.012,'safety'),(.575,.537,.005,.009,'rim'),
                           (.551,.532,-.079,.069,'iron')]:
            ring((0,0,z),a,b,h,m,n=80,bv=.001)
        for k in range(24):
            with frame(turn=k*15):
                if k%3:
                    box((.598,0,.014),(.036,.025,.003),'ink')
                else:
                    fastener((.633,0,.012),Z,.016)
                if k%6==0:
                    fillet((.595,0,.015),.016,.072,.003,.006,'amberL',.001,3)
        for side in (-1,1):
            for j in (-1,1):
                box((side*.565,j*.548,.003),(.159,.207,.01),'iron',.003,.036)
                for i in (-1,0,1):
                    box((side*.565,j*.55+i*.037,.009),(.123,.019,.005),'rubber',.001)
            seal(BRIDGE+(' / Port seal' if side<0 else ' / Stbd seal'),side,.004,True)
    part(old)

def aperture(S,allowance=.078):
    # Half of the external opening on the belly chart. The width is
    # constant in metres as the curvature changes from station to station.
    a,b=module_station(Y0-XL-allowance),module_station(Y0+XL+allowance)
    u=np.linspace(0,1.25,426)
    rail=[]
    for y in np.linspace(a,b,17):
        q=S.at(np.c_[u,np.full_like(u,y)])
        rail.append((float(np.interp(XW+allowance,q[:,0],u)),y))
    return sh.Polygon([(-1,a),*rail,(-1,b)])

def keel(S):
    # Fabricated with the surrounding belly. The ablative base travels
    # with the capsule, so there is no second set of exposed doors.
    from atelier_hull import Skin,film,rect as chart
    area=aperture(S,.045)
    _,a,u,b=area.bounds
    tile=area.intersection(chart(0,a,u,b))
    flight_part(OUTER+' / Belly shield')
    # Keep the outer corners clipped clear of the armoured rim. Both
    # halves of the backing must meet squarely on the centreline.
    from atelier_hull import chamfer
    backing=chamfer(S,sh.orient_polygons(tile),.158)
    film(S,backing.union(chart(0,a,.35,b)),-.109,'iron')
    panel=Skin(S,tile,[], 'shell',lift=0,name='lifeboat shield',th=.112,lip=.02,gap=.027,corner=.117)
    panel.scribe([(.12,a+.19),(.766,a+.19),(.833,a+.3),(.833,b-.26),(.687,b-.178),(.12,b-.178)],.014)
    panel.paint(chart(.30,b-.35,.58,b-.33),'mustard',.002)
    panel.studs(.565,.077,r=.019)

def liner(q,a,b):
    # Hull patch crossing the ejection opening. Both pressure returns are
    # real cut edges. The socket has its own watertight roof and walls.
    from hull import patch
    y0=module_station(Y0-XL);y1=module_station(Y0+XL)
    start=max(a,SPEC['noseGear']['wellAft'])
    if start<y0:plate(patch(start,y0,0,-1),'iron',.094,.005,-Z)
    if b>y1:plate(patch(y1,b,0,-1),'iron',.094,.005,-Z)
    p=patch(max(y0,a),min(y1,b),0,-1)
    x0=lerp(p[0],p[1],XW/p[1].x)
    x1=lerp(p[3],p[2],XW/p[2].x)
    plate([x0,p[1],p[2],x1],'iron',.094,.004,-Z)
    # Triangular returns close the exposed corners on the fixed side of
    # the joint. The capsule and its shield drop clear of these flanges.
    for corner,edge,sign in ((x0,y0,1),(x1,y1,-1)):
        if abs(corner.y-edge)<.0001:
            heel=corner+X*.014-Y*(sign*.014)+Z*.006
            plate([heel,heel-X*.112,heel+Y*(sign*.112)],'iron',.042,.003,-Z)

def couch(serial):
    # Local forward is -Y. Deep side shells and split shoulder straps.
    import cabin
    box((0,.054,.191),(.475,.565,.357),'steel',.029,.085)
    box((0,-.221,.209),(.389,.038,.202),'iron',.014,.031)
    for x in (-.169,.169):
        bar((x,-.016,.026),(x,.264,.739),.091,.085,'metal',.012)
    fillet((0,-.061,.351),.654,.758,.112,.113,'resin',.02)
    fillet((0,-.063,.425),.527,.596,.095,.082,'aniline',.03)
    for j in range(3):
        fillet((0,-.273+j*.189,.474),.481,.178,.032,.035,'bolster',.012,3)
    with frame((0,.251,.385),pitch=-7.5):
        fillet((0,.014,.517),.607,.132,1.043,.053,'blueblk',.02)
        fillet((0,-.064,.427),.512,.087,.781,.04,'aniline',.017)
        for j in range(4):
            fillet((0,-.11,.139+j*.157),.417+j*.019,.072,.139,.025,'bolster',.018,3)
        fillet((0,-.082,.928),.393,.179,.264,.048,'strap',.041)
        label(str(serial).zfill(2),(0,-.174,.955),.054,'stitch',-X,Z,1)
        for i in (-1,1):
            fillet((i*.259,-.092,.423),.093,.242,.607,.043,'leather',.024,4)
            fillet((i*.222,-.1,.895),.054,.228,.214,.017,'resin',.013)
            box((i*.165,-.139,.733),(.11,.055,.055),'iron',.01,.019)
    for i in (-1,1):
        fillet((i*.297,-.072,.479),.087,.603,.231,.031,'leather',.023)
        box((i*.311,-.099,.552),(.112,.411,.066),'resin',.014,.036)
        cyl((i*.31,-.222,.587),.031,.018,'metal',Z,12,.004)
        path=[(i*.151,.221,1.13),(i*.149,.159,1.055),(i*.096,.069,.739),(i*.074,-.061,.549),(i*.028,-.161,.525)]
        cabin.webbing(path,.059,.008,serial*5+i)
        cabin.webbing([(i*.311,-.12,.481),(i*.181,-.092,.528),(i*.02,-.166,.522)],.049,.007,serial+i)
    cyl((0,-.169,.531),.064,.037,'metal',Z,12,.005)
    cyl((0,-.169,.551),.046,.014,'ember',Z,12,.004)
    fillet((0,-.544,.064),.435,.229,.053,.023,'metal',.006)
    for y in (-.594,-.548,-.501):box((0,y,.093),(.402,.018,.006),'rubber')

def field(w,h,c,z,mat):
    """Painted inset: one flat face, so its shading stays even."""
    geom([(x,y,z) for x,y in cut(w,h,c)],[tuple(range(8))],mat)

def viewport(w,h):
    """Clipped window in a machined collar. Local X right, Y up, Z out of the armour."""
    def ring(e,z,c=.1):return [(x,y,z) for x,y in cut(w-2*e,h-2*e,c-.586*e)]
    sections([ring(-.05,-.004),ring(-.05,.006),ring(-.038,.018),ring(-.008,.018),ring(.014,.0),ring(.014,-.004)],'steel',.0015,True)
    field(w-.026,h-.026,.09,.0012,'visor')
    # Pressure retainer: short clamps on the flats only.
    for s in (-1,1):
        box((s*(w*.5+.023),0,.0195),(.018,h*.3,.005),'black',.0015,.004)
        box((0,s*(h*.5+.023),.0195),(w*.3,.018,.005),'black',.0015,.004)

def armour(w,h,c,mat,z1=.036,ch=.015):
    """Thick panel on a dark standoff, with one broad lit chamfer."""
    slab(w-.05,h-.05,c-.01,-.01,.016,'black')
    slab(w,h,c,.014,z1,mat,.002,ch)

def rail(length):
    """Grab rail on two feet, along local X."""
    for s in (-1,1):box((s*(length*.5-.03),0,.006),(.06,.05,.012),'iron',.004,.01)
    bar((-length*.5+.03,0,.014),(length*.5-.03,0,.014),.024,.01,'mustard',.005)

def shell():
    """Outer armour. Every face is composed from a few broad panels and one datum line."""
    casing(2*W+.012,2*L+.012,.367,.03,-.742,-.716,'mustard')
    # A dark plinth and a dark cornice frame the panels.
    casing(2*W+.05,2*L+.05,.38,.05,-2.15,-2.07,'navy',.006)
    mid=-1.40
    for s in (-1,1):
        with frame((s*W,0,mid),m=basis(-s*Y,Z,s*X)):
            # Long flank: three viewports, one beside each pair of couches.
            with frame((0,.27,0)):
                armour(2.27,.72,.13,'shell')
                for k in (-1,0,1):
                    with frame((k*.70,.0,.036)):viewport(.40,.34)
            for k in (-1,1):
                with frame((k*.575,-.36,0)):
                    armour(1.12,.48,.1,'tile')
                    with frame((0,.1,.035)):rail(.72)
                    box((0,-.12,.0365),(.72,.022,.003),'black')
            label('RESCUE  06',(-.575,-.445,.039),.08,'stencil',X,Y,1,.06,.72)
    for j in (-1,1):
        with frame((0,j*L,mid),m=basis(j*X,Z,j*Y)):
            with frame((0,.03,0)):
                armour(1.62,1.2,.19,'shell')
                # An inset field gives the lettering a quiet ground.
                field(1.36,.94,.13,.0372,'tile')
                label('RESCUE',(0,.14,.039),.25,'stencil',X,Y,1,.07,1.14)
                box((0,-.06,.0385),(1.14,.018,.003),'mustard')
                label('INTREPID   /   SIX PLACES',(0,-.2,.039),.07,'stencil',X,Y,1,.09,1.14)
            for s in (-1,1):
                with frame((s*1.165,.27,0)):
                    armour(.62,.72,.11,'tile')
                    with frame((0,.0,.036)):viewport(.38,.46)
                with frame((s*1.165,-.36,0)):
                    armour(.62,.48,.1,'navy')
                    with frame((0,.08,.035)):rail(.42)
                    box((0,-.1,.0365),(.3,.022,.003),'black')
    # De-orbit packs on the four clipped corners.
    for s in (-1,1):
        for j in (-1,1):
            q=sqrt(.5)
            with frame((s*(W-.1825),j*(L-.1825),mid),m=basis(V((j*q,-s*q,0)),Z,V((s*q,j*q,0)))):
                slab(.45,1.3,.09,-.01,.03,'navy',.004,.012)
                with frame((0,-.27,0)):
                    slab(.38,.60,.08,.028,.085,'iron',.004,.02)
                    for k in (-1,1):
                        with frame((0,k*.14,0)):
                            barrel([(.07,.112),(.098,.112),(.104,.102),(.104,.094),(.05,.052),(.05,.03)],'titanium',32,Z,loop=True)
                            cyl((0,0,.053),.056,.006,'void',Z,24)
                with frame((0,.26,0)):
                    # Lifting eye in a pocket, under the position lamp.
                    field(.26,.3,.05,.0312,'black')
                    cyl((0,0,.07),.028,.2,'steel',X,16,.004)
                    for k in (-1,1):box((k*.1,0,.052),(.035,.1,.05),'tungsten',.005,.014)
                box((0,.52,.036),(.24,.07,.02),'black',.004,.014)
                box((0,.52,.0475),(.19,.026,.005),'amberL' if j<0 else 'redL')

def body():
    # Tapered shoulders and a continuous pressure tub. The large coloured
    # panels and the rescue stencil are legible in the separation preview.
    flight_part(OUTER+' / Pressure can')
    outline=cut(2*W,2*L,.365)
    inner=cut(2*W-.239,2*L-.239,.307)
    zs=[(BASE,.223),(BASE+.119,.031),(BASE+.196,0),
        (TOP-.382,0),(TOP-.229,.071),(TOP-.114,.183)]
    rings=[[(x,y,z) for x,y in cut(2*(W-r),2*(L-r),.365)] for z,r in zs]
    for i,(a,b) in enumerate(zip(rings,rings[1:])):
        loft(a,b,('steel','titanium','tile','shell','tile')[i],.009,False)
    prism(outline,BASE+.172,BASE+.182,'deck',.003)
    prism(cut(2*W-.12,2*L-.12,.351),BASE+.094,FLOOR,'steel',.012)
    prism(cut(2*W-.435,2*L-.435,.29),BASE,BASE+.116,'iron',.02)
    shell()
    # A stepped ablative cradle follows the rake of the detachable belly
    # tile. The return webs rise into the pressure tub without an air gap.
    def pan(w,l,c,d):
        return [(x,y,-2.694-.056*y+.023*abs(x)+d) for x,y in cut(w,l,c)]
    def sill(w,l,c,z):
        return [(x,y,z) for x,y in cut(w,l,c)]
    loft(pan(3.79,3.034,.345,0),pan(3.79,3.034,.345,.077),'titanium',.008)
    loft(pan(3.704,2.949,.335,.051),sill(3.261,2.595,.285,-2.329),'carbon',.009)
    loft(sill(3.374,2.692,.321,-2.383),sill(3.409,2.716,.33,-2.271),'metal',.008)
    # Short struts carry the tub on its cradle.
    for s in (-1,1):
        for j in (-1,1):
            bar((s*1.523,j*1.298,-2.35),(s*1.695,j*1.351,-2.546-.065*j),.124,.124,'tungsten',.008)
            bar((s*.70,j*1.294,-2.35),(s*.70,j*1.423,-2.537-.076*j),.15,.079,'tile',.005)
            bar((s*1.633,j*.62,-2.343),(s*1.8,j*.68,-2.55-.036*j),.146,.137,'tile',.011)
    flight_part(LIFEBOAT+' / Interior')
    for i in (-1,1):
        with frame(mirror=i):
            box((1.823,0,-1.361),(.117,2.489,1.56),'iron',.035,.048)
            for row in (-1,0,1):
                y=row*.873
                fillet((1.735,y,-1.271),.131,.821,1.394,.053,'slate',.017,3)
                for t in (-1,1):
                    bar((1.706,y+.364*t,-2.11),(1.651,y+.364*t,-.612),.049,.072,'metal',.005)
                box((1.356,y,-.612),(.098,.704,.024),'coveL',.005,.018)
            box((.681,0,-2.14),(.047,2.585,.089),'silt',.011,.015)
            box((.677,0,-2.092),(.016,2.48,.008),'coveL',.002)
        for j in (-1,1):
            bar((i*.769,j*1.335,-2.143),(i*.769,j*1.335,-.518),.05,.064,'titanium',.006)
            box((i*1.167,j*1.452,-1.28),(.815,.098,1.417),'resin',.015,.052)
            box((i*1.146,j*1.396,-1.16),(.524,.058,.257),'panelglass',.012,.026)
    for j in (-1,1):
        box((0,j*1.456,-1.363),(1.406,.142,1.586),'steel',.032,.06)
        box((0,j*1.373,-1.222),(1.129,.074,.723),'iron',.016,.024)
        box((0,j*1.327,-1.186),(.897,.028,.521),'panelglass',.006,.01)
        label('POD  06',(0,j*1.309,-1.089),.141,'paint',-j*X,Z,1,.083,.84)
        label('EMERGENCY   /   SIX PLACES',(0,j*1.308,-1.272),.036,'paint',-j*X,Z,1,.148,.81)
        for s in (-1,1):
            box((s*.66,j*1.383,-1.328),(.018,.071,.9),'silkL',.004,.008)
        for i in (-1,0,1):box((i*.382,1.34*j,-1.839),(.337,.079,.325),'basaltMat',.009,.033)
    for j in range(3):
        for s in (-1,1):
            serial=j*2+(2 if s==1 else 1)
            flight_part(LIFEBOAT+f' / Couch {serial:02d}')
            with frame((s*1.186,(j-1)*.871,FLOOR+.011),turn=-s*90):couch(serial)
    flight_part(LIFEBOAT+' / Interior')
    for j in (-1,0,1):box((0,j*.847,-2.136),(1.275,.819,.046),'nonslip',.009,.061)
    for i in (-1,1):
        light('Lifeboat cove',(i*.76,0,-.545),(0,0,-2.079),31.7,(1.,.766,.507),.094,1.97)
    # Split crown with the pocket for its own sliding lid.
    flight_part(OUTER+' / Crown')
    sandwich(cut(3.465,2.795,.338),circle(R),TOP-.047,TOP,'tile','steel')
    sandwich(cut(3.48,2.823,.36),circle(R),TOP-.175,TOP-.114,'steel','resin')
    ring((0,0,TOP+.004),.666,.537,.018,'tungsten',n=64,bv=.003)
    ring((0,0,TOP+.015),.60,.588,.011,'mustard',n=64,bv=.003)
    for s in (-1,1):
        box((s*1.465,0,TOP-.081),(.317,2.442,.093),'iron',.017,.055)
        box((0,s*1.172,TOP-.078),(2.801,.397,.117),'navy',.019,.084)
        box((0,s*1.13,TOP+.004),(2.2,.045,.016),'tungsten',.004,.014)
        with frame((s*1.18,0,TOP)):
            field(.72,1.72,.13,.0022,'shell')
            box((-s*.27,0,.0045),(.018,1.1,.002),'mustard')
        box((0,s*.797,TOP-.18),(1.782,.047,.022),'silkL',.006)
        seal(OUTER+(' / Port lid' if s<0 else ' / Stbd lid'),s,TOP,False)

def build():
    with frame((0,Y0,0)):
        # The deep bearing walls stop flush with the detachable shield.
        part(SOCKET)
        sandwich(cut(4.13,3.35,0),circle(R),-.276,-.237,'carbon','steel')
        ring((0,0,-.29),.632,.543,.027,'iron',n=64,bv=.004)
        for s in (-1,1):
            box((s*(XW+.043),0,-1.339),(.074,2*XL,2.185),'steel',.006)
            box((0,s*(XL+.044),-1.332),(2*XW+.135,.074,2.16),'iron',.006)
            for j in (-1,0,1):
                box((s*(XW+.004),j*.939,-1.363),(.014,.094,1.983),'metal',.003)
                box((j*1.268,s*(XL+.004),-1.328),(.065,.011,1.796),'silt',.002)
        body()
