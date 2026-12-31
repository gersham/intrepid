"""Flush lids, their open throats and the drone docks. Used by mission.py.

A shut lid shows a seam, one inset panel, two latches and a small code. The
structure is kept for the inside face, which is what a crew sees when it is open.
"""
from kit import *
from hardware import sections, slab
import mechanisms as rig

def outline(w,d,c,z,width,mat):
    """Narrow scribed line following a clipped rectangle."""
    a=cut(w,d,c);b=cut(w-2*width,d-2*width,c-.586*width)
    geom([(x,y,z) for x,y in a+b],sides(len(a)),mat)

def beam(a,b,w,drop,z,mat):
    """Pressed top-hat stiffener under the lid, from a to b in plan."""
    a=V((*a,0));b=V((*b,0));t=(b-a).normalized();n=V((-t.y,t.x,0))
    rows=[]
    for p in (a,b):
        rows.append([p+n*u+Z*(z+h) for u,h in ((-w*.5,0),(-w*.32,-drop),(w*.32,-drop),(w*.5,0))][::-1])
    sections(rows,mat,.002)

def access_lid(x,y,z,w,d,c,key,title,code,side,stationary,opening=1.,slope=0):
    """A flush plug that swings on two pinned hinges and stays on them, open or shut."""
    from mission import sheet
    # Angled forward covers pivot about their actual raked hinge line.
    p=(x+side*(w/2+.018),y,z)
    face=stationary+' / '+code
    part(stationary)
    m=Matrix.Identity(4);m[2][1]=slope
    with frame((x,y,z),m=m):
        sheet(cut(w+.01,d+.01,c),[cut(w-.132,d-.132,c-.052)],-.114,-.161,'black','steel')
        # Two knuckles of each hinge belong to the rim, the middle one to the lid.
        hinge=side*(w/2+.018)
        for j in (-1,1):
            box((hinge+side*.0225,j*d*.3,-.072),(.105,.42,.03),'black',.002)
            for e in (-1,1):
                cyl((hinge,j*d*.3+e*.131,0),.026,.1,'steel',Y,20,.002)
                box((hinge,j*d*.3+e*.131,-.03),(.036,.1,.044),'iron',.002)
        # The pin line is the pivot. The lid never leaves it.
        rig.moving(face,key,rig.turn(.03*opening,opening,(0,1,slope),side*101.),pivot=p)
        for j in (-1,1):
            cyl((hinge,j*d*.3,0),.026,.138,'tungsten',Y,20,.002)
            box((side*(w/2-.055),j*d*.3,.007),(.15,.138,.014),'tungsten',.002)
            for e in (-1,1):fastener((side*(w/2-.095),j*d*.3+e*.045,.015),Z,.014)
        coat='tile' if key!='driveHatch' else 'shell'
        box((0,0,-.064),(w-.055,d-.055,.079),'iron',.013,c-.007)
        box((0,0,-.03),(w-.041,d-.041,.059),coat,.011,c)
        # One inset field, offset toward the hinge, leaves a working edge for the latches.
        fw,fd=w-.50,d-.36;fx=side*.075
        with frame((fx,0,0)):
            geom([(a,b,.0006) for a,b in cut(fw,fd,.17)],[tuple(range(8))],'shell' if coat=='tile' else 'tile')
            outline(fw+.024,fd+.024,.177,.0009,.012,'black')
        for j in (-1,1):
            # Paired flush latches on the free edge.
            with frame((-side*(w*.5-.127),j*d*.27,0)):
                box((0,0,.0006),(.108,.31,.0016),'black',0,.024)
                box((0,0,.0016),(.078,.274,.0016),'tungsten',0,.016)
                box((0,j*.052,.0025),(.04,.115,.001),'void',0,.012)
        box((-side*(w*.5-.127),0,.0008),(.03,.2,.0016),'mustard')
        size=.15 if w>1.95 else .13
        # Code over title, set small in the free aft corner.
        with frame((fx-side*(fw*.5-.34),fd*.5-.27,0)):
            label(code,(0,0,.0024),size,'stencil',X,-Y,1,.02,.46)
            label(title.upper(),(0,size*.92,.0024),size*.33,'stencil',X,-Y,1,.02,.46)
        # Inner structure: a bright pressed skin, two long beams and short cross members.
        slab(w-.194,d-.199,c-.02,-.112,-.1,'metal',.003)
        bay=(d-.42)/3
        for i in (-1,1):
            beam((i*w*.235,-d*.5+.17),(i*w*.235,d*.5-.17),.15,.026,-.112,'navy')
        for i in range(4):
            v=-d*.5+.21+i*bay
            beam((-w*.5+.17,v),(w*.5-.17,v),.11,.019,-.112,'navy')
        # Shallow swage in each centre bay, and a lamp on the free side.
        for i in range(3):
            v=-d*.5+.21+(i+.5)*bay
            box((0,v,-.1145),(w*.24,bay*.42,.007),'tile',.002,.05)
        for j in (-1,1):
            box((-side*(w*.5-.15),j*d*.17,-.117),(.05,.3,.012),'black',.002,.012)
            box((-side*(w*.5-.15),j*d*.17,-.1235),(.016,.25,.003),'warmL')
            # Closing pads that meet the latches.
            box((-side*(w*.5-.16),j*d*.3+j*.02,-.12),(.07,.16,.02),'steel',.003,.014)
    part(stationary)

def throat(w,d):
    """Finished return round an overhaul opening, drawn at the deck surface."""
    from mission import sheet,traced
    traced(w+.15,d+.15,.3,.001,'steel',.02)
    sheet(cut(w+.042,d+.042,.265),[cut(w-.091,d-.091,.202)],-.169,-.398,'titanium')
    a=cut(w-.091,d-.091,.202)
    # A dark seal land, then a machined kick strip round the bore.
    b=cut(w-.115,d-.115,.188)
    sections([[(x,y,z) for x,y in q] for q,z in ((a,-.232),(a,-.2),(b,-.2),(b,-.232))],'black',.002,True)
    sections([[(x,y,z) for x,y in q] for q,z in ((a,-.39),(a,-.352),(b,-.352),(b,-.39))],'steel',.002,True)
    for j in (-1,1):
        for i in (-1,1):
            box((i*w*.2,j*(d/2-.056),-.294),(w*.25,.024,.05),'black',.003,.012)
            box((i*w*.2,j*(d/2-.0695),-.294),(w*.21,.003,.014),'warmL')

def dock(n):
    """Charge dock for one drone, in the drone's own frame. Its top is the parking plane."""
    slab(.60,.66,.13,-.02,-.004,'tile',.003)
    for j in (-1,1):
        box((.111*j,0,-.0065),(.05,.33,.009),'black',.001,.01)
        for i in (-1,1):box((.111*j,.112*i,-.004),(.03,.08,.005),'brass',.0008,.006)
        # Raked guides bring the runners on to their contacts.
        for i in (-1,1):
            sections([[(j*a,i*.112+b,z) for a,b in ((.128+t,-.03),(.146,-.03),(.146,.03),(.128+t,.03))][::j]
                      for z,t in ((-.004,0),(.026,.011))],'mustard',.001)
    label(str(n),(0,.262,-.0032),.06,'stencil',X,-Y,1,.05,.1)

def rack(w,d,base,pitch):
    """Floor beams and shielded lamps between the docks."""
    box((0,0,base+.018),(.05,d-.13,.044),'steel',.006,.014)
    for row in (-1,0,1):
        box((0,row*pitch,base+.018),(w-.22,.05,.05),'navy',.006,.014)
        for i in (-1,1):
            box((i*(w*.5-.062),row*pitch,base+.13),(.05,.3,.05),'navy',.005,.012)
            box((i*(w*.5-.088),row*pitch,base+.126),(.003,.24,.014),'warmL')
    for i in (-1,1):
        box((i*(w*.5-.08),0,base+.036),(.05,d-.49,.07),'steel',.006,.016)
