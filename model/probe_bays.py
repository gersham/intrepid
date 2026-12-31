"""Six flush lateral hatches in the sloping bow above the pressure deck.

Use the shoulder's existing plane. The chart axes are longitudinal distance
and height, so the aperture stays square to a horizontal launch even though
the face is both swept and canted. All dimensions are assembled metres.
"""
from kit import *
from share import shared
import mechanisms as rig
import probes
from mission import sheet, contour, traced

O=SHIP['orbital']
W,H=O['well']
HEIGHT=O['height']
T=O['stations']
(a,x),(b,d)=O['shoulder']
RAKE=(d-x)/(b-a)
CANT=math.tan(radians(SHIP['stabilizers']['cant']))
STRIP=(3.72,b)
CREASE=4.742
UPPER=5.021
RACK='Airframe / Orbital rack'
TRAY=RACK+' / Pressure trays'

def skin_x(y,z=HEIGHT):
    return sample(O['shoulder'],y)-(z-O['lip'])*CANT

def origin(side,y):
    return V((side*skin_x(y),y,HEIGHT))

def stow(side,y):
    return origin(side,y)-X*(side*O['setback'])

# On its back, the survey craft's lens looks up. X by Y by Z in the
# fabrication model becomes width by height by length in the tray.
BED=basis(-X,-Z,-Y)

def build():
    for side in (-1,1):
        shoulder(side)
        for row,y in enumerate(T):
            index=2*row+(1 if side<0 else 2)
            key=f'orb{index}'
            cradle(side,y)
            hatch_drive(side,y)
            shutter(side,y,index,key)
            p=stow(side,y)
            # The optic banks outboard only once the vehicle has cleared
            # the hull. Its centre never changes station or altitude.
            rig.moving(f'Airframe / Orbital drone {index:02d}',key,
                       rig.slide(.402+.031*row,1.,X*(side*O['travel'])),
                       rig.turn(.817,1.,Y,side*O['tilt']),pivot=p)
            with frame(p+Y*(O['envelope'][2]/2),m=BED):
                shared('Orbital craft',probes.orbital)
                with frame((0,.019,1.46),pitch=12):
                    label(f'D{index}',(.091,-.054,.075),.087,'ink',X,-Y,1,.065,.196)
    part(RACK)

def plane_axes(side):
    return basis(Y+X*(side*RAKE),Z-X*(side*CANT),X*side)

def shoulder(side):
    from atelier_hull_skins import MANTLE
    part(RACK)
    start,end=STRIP
    # The crease tapers slowly towards the bridge. Take both corners
    # directly from the original loft, down to its rolled edge.
    # Turn the inner lining back horizontally at the aperture. A full
    # thickness normal to the steep plate would clip the upper runner.
    returns=[MANTLE.at([(u,t) for t in STRIP]) for u in (CREASE,4.979,UPPER)]
    for row,following,mat in zip(returns,returns[1:],('shell','metal')):
        points=[V((x*side,y,z)) for x,y,z in [*row,*reversed(following)]]
        loft([v-X*(side*.058) for v in points],points,mat,.002)
    ends=returns[-1]
    for (x,y,z) in ends:assert abs(skin_x(y,z)-x)<.00001
    p=origin(side,T[1])
    with frame(p,m=plane_axes(side)):
        lo,hi=start-T[1],end-T[1]
        z=O['lip']-HEIGHT
        rim=[(lo,z),(hi,z),(hi,ends[1,2]-HEIGHT),(lo,ends[0,2]-HEIGHT)]
        holes=[contour(t-T[1],0,W,H,.079) for t in T]
        sheet(rim,holes,0,-.088,'shell','iron')
        for t in T:
            with frame((t-T[1],0,0)):
                # Narrow flush ways at the edges of the plug opening.
                # There is no external fairing, guide box or cheek blister.
                for sign in (-1,1):
                    box((.901,sign*.556,.001),(3.347,.023,.004),'black',.001,.008)
                    box((.901,sign*.558,.003),(3.255,.005,.003),'steel',.0006)
                # Lapped panel aft of the slider. The two break lines
                # follow the existing chine without changing the silhouette.
                with frame((O['slide'],0,.001)):
                    plate([(i,j,0) for i,j in cut(1.716,.967,.085)],'tile',0,0,Z)
                    traced(1.725,.982,.093,.001,'blueblk',.013)
                    for sign in (-1,1):
                        box((-.041,sign*.384,.002),(1.363,.012,.003),'iron',.001)
                        for u in (-.732,.732):fastener((u,sign*.355,.003),Z,.015)
                    for j in range(3):
                        u=-.714+.094*j
                        plate([(u+f,g,.004) for f,g in ((0,-.051),(.046,-.051),(.109,.046),(.063,.046))],
                              'mustard' if j==0 else 'metal',0,0,Z)
                    box((.499,-.232,.004),(.247,.053,.005),'steel',.001,.013)
                    box((.499,-.232,.007),(.17,.016,.002),'black',.0006)

def cradle(side,y):
    # Columns of both rings align in Y and Z. The longer bottom lip
    # takes up the full distance to the bevel, enclosing each cell.
    part(TRAY)
    with frame(origin(side,y),m=basis(Y,Z,X*side)):
        lip=cut(W+.001,H+.001,.079)
        reach=O['setback']+O['envelope'][0]/2+.14
        outer=[(u,v,RAKE*u-CANT*v-.086) for u,v in lip]
        back=[(u,v,-reach) for u,v in lip]
        loft(back,outer,'iron',0,False)
        prism(lip,-reach-.024,-reach,'black')
        for sign in (-1,1):
            for z in (-.723,-1.369):
                edge=sign*(W/2-.023)
                box((edge,0,z),(.043,.716,.281),'metal',.009,.034)
                box((edge-sign*.023,0,z),(.016,.584,.176),'blueblk',.003)
            box((sign*.863,-.165,-1.404),(.048,.047,1.245),'tungsten',.008,.009)
            # Thin runners beneath the docking frame, clear of the optics.
            box((sign*.518,-.531,-1.021),(.129,.019,2.053),'steel',.003,.012)
            box((sign*.518,-.519,-1.021),(.065,.008,1.94),'tungsten',.002)
            box((sign*.651,.529,-.635),(.213,.018,.059),'amberL',.002,.009)
            # Lighting is recessed in the cell. The closed cover masks it.
            box((sign*.882,.084,-.488),(.019,.345,.062),'iron',.004,.017)
            box((sign*.868,.088,-.488),(.009,.262,.022),'warmL',.002)
            point((sign*.787,.164,-.592),1.91,(1.,.651,.356),.074)
        for radius,w,mat in ((.365,.049,'steel'),(.271,.014,'tungsten'),(.225,.009,'mustard')):
            ring((0,0,-reach+.018),radius,radius-w,.033,mat,Z,40,.002)
        for sign in (-1,1):
            box((sign*.491,0,-reach+.031),(.085,.685,.058),'metal',.007,.021)
            for h in (-.259,.259):fastener((sign*.491,h,-reach+.064),Z,.024)
        box((0,0,-reach+.021),(.319,.167,.042),'iron',.006,.028)
        # Bolted feet spread the tray load across the roof. The pair of
        # service plugs on the back are accessible from the central run.
        for d in (-1,1):
            box((d*.723,-.554,-1.196),(.22,.036,1.782),'metal',.008,.026)
            box((d*.897,-.414,-1.648),(.093,.31,.73),'tungsten',.011,.032)
            for z in (-1.968,-1.757,-1.524,-1.319):
                box((d*.943,-.471,z),(.032,.171,.062),'steel',.004)
        box((0,-.248,-reach-.053),(.947,.405,.058),'iron',.007,.044)
        for u in (-.365,.365):
            cyl((u,-.214,-reach-.102),.086,.057,'tungsten',Z,10,.005)
            ring((u,-.214,-reach-.136),.079,.052,.014,'rim',Z,12,.002)
    # Connect the two rear sockets to the cable trays. Bend the two
    # harnesses in opposite directions to leave the catch accessible.
    with frame(mirror=side):
        wall=skin_x(y)-reach
        spine=(.631,.931,1.474)[T.index(y)]
        for d in (-1,1):
            h=HEIGHT-.214
            hose([(wall-.11,y+.365*d,h),(wall-.176,y+.365*d,h),
                  (lerp(spine,wall,.48),y+.297*d,h-.066),
                  (spine+.03,y+.224*d,2.802),(spine,y+.224*d,2.78)],
                  .039,'titanium' if d>0 else 'cu',10,6)
            box((spine,y+.224*d,2.785),(.096,.139,.138),'tungsten',.014,.022)
        box((spine,y,2.704),(.16,.821,.056),'steel',.007,.026)
        for d in (-1,1):
            box((spine,y+.279*d,2.648),(.142,.217,.058),'iron',.006,.022)
            box((spine,y+.279*d,2.637),(.19,.263,.036),'metal',.005,.034)
            fastener((spine,y+.362*d,2.735),Z,.017)

def hatch_drive(side,y):
    # The folded edge over the rear half of each cell encloses the drive.
    # It stays on the fixed shoulder while the external plug runs past it.
    # The slotted bed and the two feet sit on the same deck as the trays.
    c=y+O['slide']
    face=skin_x(c)
    part(TRAY)
    with frame((side*(face-1.08),c,2.619),mirror=side):
        box((.049,0,.042),(1.045,1.634,.084),'iron',.012,.121)
        for h in (-.624,.624):
            box((.047,h,.105),(1.016,.167,.091),'steel',.012,.045)
            for x in (-.389,.491):fastener((x,h,.154),Z,.026)
        # Side rail, clevis and the return end of the slide.
        box((.421,0,.186),(.116,1.638,.074),'metal',.006,.019)
        box((.42,0,.229),(.072,1.583,.018),'tungsten',.004)
        for h in (-.681,.681):
            box((.415,h,.277),(.183,.11,.172),'iron',.009,.027)
            box((.415,h,.379),(.117,.114,.055),'metal',.006,.025)
            tube((.415,h,.346),(.764+RAKE*h,h,.504),.044,'titanium',10)
            box((.757+RAKE*h,h,.506),(.137,.143,.157),'tungsten',.009,.027)
            cyl((.838+RAKE*h,h,.506),.057,.199,'metal',X,12,.003)
            cyl((.936+RAKE*h,h,.506),.084,.077,'iron',X,12,.006)
        tube((.415,-.679,.313),(.415,.685,.313),.042,'rim',12)
        box((.409,-.177,.314),(.156,.253,.148),'navy',.011,.028)
        # A narrow inspection cover can be lifted clear of the axial motor.
        cyl((.12,-.128,.295),.142,1.039,'tungsten',Y,16,.009)
        for h in (-.529,.226):
            ring((.12,h,.295),.161,.121,.066,'steel',Y,16,.004)
            box((.117,h,.162),(.288,.059,.134),'iron',.008)
        cap=[(-.365,-.587),(-.239,-.747),(.042,-.747),(.077,-.702),(.077,.176),
             (.256,.324),(.256,.619),(.147,.733),(-.298,.733),(-.365,.674)]
        prism(cap,.136,.397,'blueblk',.012)
        prism(cap,.398,.439,'metal',.008)
        box((-.145,-.083,.438),(.316,.638,.032),'tungsten',.006,.037)
        box((-.145,-.083,.461),(.274,.595,.026),'navy',.006,.035)
        box((-.146,-.276,.475),(.186,.045,.006),'mustard',.002,.009)
        for x0,y0 in ((-.244,-.638),(-.284,.623),(.142,.579)):
            fastener((x0,y0,.442),Z,.019)
        # Service disconnect at the tail of the linear drive.
        cyl((.044,.512,.478),.108,.084,'iron',Z,12,.007)
        ring((.044,.512,.526),.096,.071,.025,'steel',Z,12,.003)
        cyl((.044,.512,.516),.067,.02,'black',Z,12)
        box((.044,.512,.532),(.086,.026,.014),'rim',.002)
        for n,x0 in enumerate((-.206,-.028)):
            hose([(x0,-.656,.234),(x0,-.772,.234),(.017+n*.14,-.815,.232),
                  (.134+n*.099,-.79,.239),(.134+n*.099,-.643,.265)],
                  .021,'cu' if not n else 'titanium',8)

def shutter(side,y,index,key):
    # Short outboard plug stroke, followed by translation exactly parallel
    # to the shoulder. Adjacent hatches can cycle in any order.
    slide=(Y+X*(side*RAKE))*O['slide']
    with frame(origin(side,y),m=plane_axes(side)):
        rig.moving(RACK+f' / D{index}',key,rig.slide(0,.103,X*(side*.096)),rig.slide(.105,.381,slide))
        box((0,0,-.036),(W-.033,H-.034,.056),'tungsten',.005,.078)
        box((0,0,-.018),(W-.036,H-.037,.036),'tile',.009,.082)
        traced(W-.099,H-.096,.073,.001,'steel',.011)
        # Restrained recognition marking at the forward end of each panel.
        plate([(-.803,-.317,.002),(-.757,-.341,.002),(-.757,.151,.002),(-.803,.185,.002)],'mustard',0,0,Z)
        for k in range(3):
            h=.18+k*.049
            plate([(-.803,h+.056,.002),(-.757,h+.021,.002),(-.757,h+.045,.002),(-.803,h+.081,.002)],'mustard',0,0,Z)
        label(f'0{index}',(-.016,.024,.002),.194,'mustard',-X*side,Y,1,.083,.532)
        label('SURVEY',(-.016,-.155,.002),.052,'stencil',-X*side,Y,1,.273,.516)
        for h in (-.403,.403):
            for u in (-.69,.69):
                fastener((u,h,.002),Z,.017)
                box((u*.795,h,.002),(.129,.024,.004),'navy',.001,.009)
            box((0,h,-.073),(1.316,.069,.018),'metal',.005,.016)
        for d in (-1,1):
            for x in (-.487,.487):
                box((x,d*.498,.002),(.121,.062,.026),'iron',.003,.013)
                box((x,d*.52,-.025),(.086,.021,.087),'metal',.003)
        rig.moving(RACK+f' / Carriage D{index}',key,rig.slide(.105,.381,slide))
        for d in (-1,1):
            for x in (-.487,.487):
                box((x,d*.555,.02),(.172,.026,.029),'steel',.003,.008)
                box((x,d*.555,.039),(.098,.016,.014),'tungsten',.002)
                for e in (-1,1):
                    box((x+e*.072,d*.54,.051),(.022,.025,.087),'metal',.003)
        part(RACK)
