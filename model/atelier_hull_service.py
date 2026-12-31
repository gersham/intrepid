"""Sealed exterior service fittings, in aft-module metres."""
from kit import *
import fuel_hatches

RESCUE_Y=SPEC['crossroads']['rescue']
RESCUE_RADIUS=SPEC['roofLift']['bore']
RESCUE_LID=SPEC['roofLift']['lid']
FUEL_U,FUEL_Y=fuel_hatches.CONFIG['loft'],module_station(fuel_hatches.CONFIG['station'])

def rescue_liner(q):
 """Cut half of the escape shaft through each half of the pressure liner."""
 part('Airframe / Pressure shell / Rescue return')
 # Use a ruled mesh. A single concave n-gon over the curved hull can
 # triangulate across the hole in the realtime export.
 rails=[(q[0],q[1])]
 for i in range(41):
  a=pi*(i/40-.5)
  x=.658*cos(a);y=RESCUE_Y+.658*sin(a)
  v=(y-q[0].y)/(q[3].y-q[0].y)
  edge=lerp(q[1],q[2],v)
  rails.append((lerp(lerp(q[0],q[3],v),edge,x/edge.x),edge))
 rails.append((q[3],q[2]))
 nodes=[p-d*Z for a,b in rails for d in (0,.10) for p in (a,b)]
 faces=[(0,2,3,1)]
 for j in range(0,len(nodes)-4,4):
  for u,v in [(0,1),(1,3),(3,2),(2,0)]:
   faces.append((j+u,j+v,j+v+4,j+u+4))
 faces.append(tuple(len(nodes)-4+i for i in (0,1,3,2)))
 geom(nodes,faces,'carbon',.003)

# One shallow plane, carried through the entire junction without a bump.
# The cutter and bore are circular in plan. Only the outer skin takes a rake.
RESCUE_RISE=(5.590-5.082)/13.
def rescue_crown(station):
    return 5.082+(station-29.)*RESCUE_RISE

def rescue():
    """Split weather doors with horizontal pressure seats under the raked roof."""
    from rooflift import half,moving
    level=rescue_crown(physical(RESCUE_Y))-RESCUE_LID
    shear=Matrix.Identity(4)
    shear[2][1]=RESCUE_RISE
    def circle(r):return [(x*r,y*r) for x,y in polar(80)]
    def disc(r,z):return [(x,y,z) for x,y in circle(r)]
    def top(r,d):return [(x,y,level+y*RESCUE_RISE+d) for x,y in circle(r)]
    with frame((0,RESCUE_Y,RESCUE_LID)):
        # Original sleeve. The 600 mm clearance is measured to the flats.
        part('Airframe / Rescue coaming')
        ring((0,0,-.184),.682,RESCUE_RADIUS/cos(pi/80),.432,'steel',n=80,bv=.006)
        # Project the fixed annular seat onto the deck while keeping the
        # axis vertical. The full inner edge clears the removable disc.
        vs=disc(.674,.032)+top(.674,-.003)+top(.620,-.003)+disc(.620,.032)
        geom(vs,[tuple((k+80*j)%320 for k in face) for j in range(4) for face in sides(80)],'iron',.0015)
        with frame((0,0,level),m=shear):
            ring((0,0,-.0019),.673,.623,.0034,'titanium',n=80,bv=.001)
            ring((0,0,-.0028),.626,.620,.004,'carbon',n=80)
            # Eight shallow split witness marks, with the heads below the
            # deck plane. Nothing overhangs the rim into the escape route.
            for i in range(8):
                with frame(turn=45*i+22.5):
                    box((0,.649,-.0006),(.108,.041,.001),'iron',.00035,.012)
                    for s in (-1,1):
                        box((s*.042,.649,-.00055),(.009,.031,.001),'mustard',.0003)
                    cyl((0,.649,-.00028),.015,.00054,'tungsten',Z,12)
                    box((0,.649,-.00009),(.019,.003,.00018),'steel')
        # Lift clear of the retaining ring, then slide port and starboard.
        for side in (-1,1):
            moving('outer',side)
            with frame(mirror=side):
                seg=half(.596)
                loft([(x,y,0.) for x,y in seg],[(x,y,level+y*RESCUE_RISE-.013) for x,y in seg],'steel',.0014)
                # Mark the underside for the rider. Keep the outer 40 mm of
                # the pressure face flat for the annular seal.
                prism(half(.55,.012),-.0028,-.0003,'navy',.0008)
                box((.035,0,-.0036),(.015,.933,.0013),'mustard')
                for j in (-1,1):
                    box((.236,.328*j,-.0036),(.292,.014,.0012),'steel')
                    box((.112,.328*j,-.0046),(.04,.014,.0012),'amberL')
                    for x in (.103,.363):
                        cyl((x,.276*j,-.0039),.014,.0025,'titanium',Z,8)
                label('UPPER' if side<0 else 'GATE',(.233,-.159,-.0038),.062,'stencil',X*side,Y,1,.11,.282)
                label('DR 01' if side<0 else 'LOCK',(.231,-.227,-.0038),.026,'mustard',X*side,Y,1,.21,.194)
                with frame((0,0,level),m=shear):
                    prism(half(.611),-.014,-.006,'titanium',.0014)
                    prism(half(.602,.004),-.006,-.0018,'navy',.002)
                    for r,d,mat in [(.588,.017,'mustard'),(.553,.005,'edge')]:
                        a=half(r,.024);b=half(r-d,.024)
                        for j in range(len(a)-1):
                            prism([a[j],a[j+1],b[j+1],b[j]],-.002,-.0009,mat)
                    box((.026,0,-.0015),(.006,.984,.0014),'edge')
                    for j in range(6):
                        y=.074*(j-2.5)
                        bar((.413,y,-.00095),(.46,y+.031,-.00095),.023,.001,'mustard')
                    for x,y in ((.089,.427),(.089,-.427),(.403,.236),(.403,-.236)):
                        cyl((x,y,-.001),.022,.0016,'black',Z,16)
                        cyl((x,y,-.00054),.014,.001,'steel',Z,6)
                    label('ROOF' if side<0 else 'LIFT',(.22,0,-.0006),.112,'stencil',-Y*side,-X,1,.098,.529)
                    label('INTREPID    /    01',(.338,0,-.0006),.033,'mustard',-Y*side,-X,1,.07,.507)
            for j in (-1,1):
                # Low-profile folded drives stay with the sliding doors.
                box((side*.118,j*.402,RESCUE_RISE*j*.402+level-.00155),(.089,.039,.0013),'iron',.0004,.008)

def fuel_port(S,side,h):
 """Recessed dry-break, bond stud and tethered bleed cap. Read from inboard."""
 part('Airframe / Ventral fuel ports / '+('Port' if side<0 else 'Starboard'))
 with S.pose(FUEL_U,FUEL_Y,h),frame(m=basis(Y*side,-X,Z)):
  fuel_hatches.carrier(side)
  # The socket fits behind the moving leaves, with its release lugs
  # fully below the track and its backing clear of the pressure wall.
  with frame((0,0,-.118),m=Matrix.Diagonal((.927,.912,.352,1))):coupling(side)

def coupling(side):
  dry=side<0
  collar='mustard' if dry else 'ice'
  box((0,0,-.067),(1.776,1.426,.111),'steel',.012,.225)
  box((0,0,-.012),(1.687,1.342,.014),'mustard',.003,.209)
  box((0,0,-.004),(1.627,1.284,.014),'navy',.003,.188)
  for s in (-1,1):
   for t in (-1,1):fastener((s*.693,t*.484,.006),Z,.028)
   box((s*.587,-.492,.005),(.049,.139,.005),'mustard')
  label('FUEL   /   '+('P 01' if side<0 else 'S 02'),(0,-.489,.014),.138,'stencil',X,-Y,1,.10,1.036)
  label('DRY CARBON' if dry else 'TORCH WATER',(0,.54,.014),.069,collar,X,-Y,1,.18,.862)
  with frame((0,.057,0)):
   # Machined seat, three indexed bayonet lugs and a spring-loaded poppet.
   cyl((0,0,.013),.386,.037,'black',n=56,bv=.007)
   ring((0,0,.036),.361,.296,.041,collar,n=56,bv=.005)
   ring((0,0,.055),.294,.212,.08,'tungsten',n=56,bv=.006)
   ring((0,0,.104),.269,.218,.063,'nickel',n=56,bv=.005)
   ring((0,0,.074),.217,.182,.1,'black',n=56,bv=.004)
   if dry:
    # Split dust gate in the wide pellet transfer bore.
    cyl((0,0,.053),.182,.065,'carbon',n=44,bv=.003)
    for sign in (-1,1):
     with frame(mirror=sign):
      arc=[(.17*cos(a*pi/24),.17*sin(a*pi/24)) for a in range(-11,12)]
      prism([(.004,-.166),*arc,(.004,.166)],.085,.101,'titanium',.002)
      box((.037,0,.106),(.043,.221,.011),'steel',.002,.014)
      for y in (-.077,.077):cyl((.037,y,.116),.013,.01,'nickel',Z,6)
   else:
    cyl((0,0,.05),.182,.051,'brass',n=48,bv=.006)
    cyl((0,0,.08),.137,.029,'steel',n=40,bv=.005)
    ring((0,0,.096),.116,.093,.012,'titanium',n=40,bv=.002)
    cyl((0,0,.103),.06,.032,'brass',n=6,bv=.004)
   for a in range(0,360,120):
    with frame(turn=a):
     # Offset master key prevents a hose seating on the wrong socket.
     master=a==(120 if dry else 240)
     box((0,.283,.097),(.193 if master else .126,.095,.077),'brass',.009,.022)
     box((0,.293,.137),(.138 if master else .077,.041,.007),collar,.001)
     if a:fastener((0,-.327,.058),Z,.023)
   prism([(-.036,-.349),(.036,-.349),(0,-.305)],.056,.06,'stencil')
  # Ground lead on the left, captive dust cap and its short safety cable
  # on the right. Both stay inside the protected depth of the main socket.
  for x,title in ((-.59,'BOND'),(.59,'BLEED')):
   label(title,(x,-.254,.013),.053,'stencil',X,-Y,1,.105,.28)
   cyl((x,.015,.024),.121,.054,'iron',n=24,bv=.007)
   ring((x,.015,.053),.105,.074,.028,'rim',n=24,bv=.003)
  cyl((-.59,.015,.074),.05,.087,'brass',n=16,bv=.004)
  cyl((-.59,.015,.119),.068,.021,'titanium',n=12,bv=.003)
  cyl((.59,.015,.069),.081,.074,'mustard',n=12,bv=.006)
  box((.59,.015,.112),(.115,.026,.02),'iron',.003)
  fastener((.698,.283,.009),Z,.038)
  hose([(.59,.085,.084),(.559,.191,.084),(.604,.279,.063),(.698,.283,.019)],.012,'titanium')
