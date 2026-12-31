"""A walkable, 6.60 m high vehicle deck, flanked by two long freight holds."""
from bayfit import *
import rover, freight, share, machinery

def warning(p,n=9,pitch=.139,w=.106,axis=0):
 with frame(p,turn=axis):
  box((0,0,0),(n*pitch+.041,w+.034,.012),'black',.003,.016)
  for j in range(n):
   x=pitch*(j-(n-1)/2)
   bar((x-.044,-w*.5,.009),(x+.044,w*.5,.009),pitch*.353,.007,'safety',.001)

def portal_end(i):
 # The edge guard, terminal and hinge jamb share the remaining shoulder.
 edge=SPEC['ramp'][0]*.5+.052
 w=W-edge
 x=(W+edge)/2
 with frame((i*x,A-.017,.0),turn=180):
  fbox((0,0,0),w+.041,5.066,.192,'iron',.027,.024)
  with frame((0,.092,0),m=basis(X,Z,Y)):
   aperture((0,0,0),w-.186,4.78,[(0,0,.293),(.084,.023,.265),(.093,.061,.222),(.042,.112,.203)],'metal')
   fillet((0,0,.046),w-.404,4.574,.06,.189,'navy')
  x0=(w*.5-.136)*i
  fillet((x0,.169,0),.192,.171,4.635,.023,'titanium',.015,4)
  for k in range(10):
   with frame((x0,.267,-1.984+k*.424),roll=24):box((0,0,0),(.144,.021,.111),'safety',.004)
  fbox((0,.195,-1.161),.814,1.158,.093,'black',.025,.117)
  monitor((0,.26,-1.093),.678,5)
  for j in [-1,1]:
   rocker((.304*j,.281,-1.527),'amberL' if j<0 else 'tealL')
   strip(.45*j,.251,-.394,1.546,'coveL',True,.028)
  label('07',(.019,.207,.888),.625,'silt',X,Z,1,.047)
  label('INTREPID',(.024,.208,.302),.112,'paint',X,Z,1,.303)
  warning((0,.356,Z0+.014),7,.159,.181)

def garage():
 part('Vehicle deck / Hold')
 roof=freight.ROOF
 freight.deck('C',-W,W,F,A)
 # High return above the viewing window and the two lateral stairheads.
 box((0,F-.073,(roof+.018+2.5)/2),(2*W,.145,roof+.018-2.5),'steel',.013)
 for i in (-1,1):
  with frame(mirror=i):
   for a,b in ((F,ACCESS-1),(ACCESS+1,A)):
    box((W,(a+b)/2,(roof+Z0)/2),(.136,b-a,roof-Z0+.01),'steel',.008)
    for z in [-2.379,2.39]:box((W-.119,(a+b)/2,z),(.236,b-a,.211),'iron',.021,.042)
   box((W,ACCESS,(roof-.404)/2),(.136,2.015,roof+.404),'steel',.01)
   for j,(a,b) in enumerate([(57.195,60.17),(60.26,62.522),(62.63,65.57),(65.68,67.795)]):
    side_locker((a+b)*.5,b-a,j,i)
   for j in range(7):
    y=F+.989+j*1.963
    with frame((W-.086,y,3.235),turn=90):
     fbox((0,.012,0),1.896,1.335,.116,'iron',.012,.094)
     fbox((0,.081,0),1.755,1.163,.053,'navy',.013,.072)
     for k in (-1,1):bar((k*.807,.116,-.514),(k*.447,.116,.491),.128,.093,'metal',.009,Y)
     if j in (1,4,6):
      strip(0,.134,-.279,.612,'coveL',False,.038)
     else:
      for k in range(4):box((0,.126,.189-.087*k),(.834,.036,.037),'steel',.003)
   for x in (.661,2.387,4.179):
    fbox((x,F+.047,3.291),min(1.263,x*1.85),1.31,.106,'navy',.015,.119)
    fbox((x,F+.112,3.306),1.01,1.025,.033,'iron',.009,.074)
   edge=SPEC['ramp'][0]*.5
   fbox(((W+edge)/2,A-.024,3.287),W-edge,1.664,.189,'iron',.015,.083)
   for k in (0,1,2):box(((W+edge)/2,A-.133,3.525-.147*k),(W-edge-.25,.044,.058),'steel',.005)
   for j in range(6):
    y=F+1.113+j*2.323
    for x in (1.151,2.961):
     box((x,y,roof-.034),(1.683,2.133,.063),'navy',.009,.101)
     box((x,y,roof-.072),(1.58,1.953,.031),'iron',.007,.079)
    if j%2==0:baylight((W-.337,y,2.933),(W-1.1,y+.231,Z0),158,c=DAY,angle=63)
    else:baylight((2.991,y,roof-.117),(2.095,y+.732,Z0),212,c=WW,angle=57)
  tunnel(i)
  portal_end(i)
 transverse()
 freight.crane('C')
 if share.WEB or freight.loadout()=='apc':rover.build()


def transverse():
 """Opposing flights in a common stairwell, below the observation glazing."""
 part('Vehicle deck / Cross stairs')
 s=SPEC['bayStairs'];a,y,b=s['fore'],s['station'],s['aft']
 top,foot,runs=s['top'],s['bottom'],s['risers']-1
 assert math.isclose(top-foot,s['going']*runs)
 assert math.isclose(s['landing'],foot*2)
 # The wheel-well return ends just aft of the station line. Keep the
 # pressure skin and its recessed seams inside the 110 mm fore reveal.
 skin=a+.012
 base=Z0-.06  # Bury the bottom edge in the welded pan below the sole plates.
 box((0,skin+.025,base*.5),(10.62,.05,-base),'iron',.007)
 for k in range(-6,7):
  x=k*.763
  fbox((x,a+.069,-1.171),.748,2.214,.018,'metal',.005,.079)
  fbox((x,a+.084,-1.17),.661,2.115,.016,'navy',.005,.061)
  if k%2:box((x,a+.095,-1.094),(.017,.008,1.797),'rim')
  for t in (-1,1):
   for z in (-.225,-2.114):fastener((x+t*.264,a+.096,z),Y,.012)
 with frame((0,a+.109,-.286)):
  # A single enamel builder's plate set into the workshop sill.
  fbox((0,-.002,0),2.146,.283,.049,'titanium',.007,.031)
  fbox((0,.023,0),2.106,.248,.013,'navy',.003,.024)
  label('INTREPID',(0,.033,0),.142,'paint',X,Z,1,.393,1.607)
  for j in (-1,1):
   box((j*.872,.031,0),(.059,.005,.057),'safety',.002)
   for z in (-.069,.069):fastener((j*.994,.031,z),Y,.009)
  strip(0,.014,.197,3.964,'warmL',False,.019)
  light('Observation sill',(0,.061,.224),(0,1.285,-1.66),33,WW,3.614,.077)
 # Continuous lower decking in the landing and both open spaces beyond it.
 flatdeck([(-5.3,skin),(5.3,skin),(5.3,b),(-5.3,b)],Z0,ceiling=None,mat='iron')
 # A concealed splice plate joins the two pans without raising the tread.
 box((0,b,base),(2*W,.116,.048),'iron',.004)
 floorfield(-foot,foot,skin,b,Z0,w=.655,l=.663,mat='nonslip')
 box((0,y,2.538),(10.62,b-a,.107),'iron',.005)
 warning((0,b+.033,Z0+.0055),8,.13,.081)
 for side in (-1,1):
  with frame(mirror=side):
   floorfield(foot,5.3,skin,b,Z0,w=.764,l=.672,mat='nonslip')
   stair_reveal(s)
   # The corridor makes a 90-degree turn onto the first tread.
   flatdeck([(top,a),(5.3,a),(5.3,b),(top,b)],0,ceiling=None,mat='carbon')
   floorfield(top,5.30,skin,b,0,w=.74,l=.75,mat='nonslip')
   box((5.31,(skin+b)/2,(base+2.515)/2),(.143,b-skin,2.515-base),'metal',.013)
   # Return the narrower stairwell into the hold wall on each side.
   # The bottom of each jamb meets the splice below the threshold.
   box(((5.30+W)/2,b-.049,(base+2.55)/2),(W-5.30,.136,2.55-base),'steel',.009)
   with frame((4.56,b-.059,0),turn=180):
    wallspan(-.754,.754,dark=True)
    # Painted stair arrows point inboard on both sides. The lock door
    # already identifies the deck, so no second panel at the landing.
    with frame(mirror=side):
     label('DOWN',(-side*.078,.113,1.394),.056,'paint',X,Z,1,.18)
    for j in (-1,1):
     for k in (0,1):
      bar((.121+.089*k,.113,1.394+j*.058),(.184+.089*k,.113,1.394),.017,.004,'safety',up=Y)
    grab(0,.142,.879,.882,'safety',False)
    strip(0,.12,2.033,1.078,'softL',False,.027)
   with frame((4.18,b-.057,-1.199)):
    fbox((0,0,0),.72,2.404,.143,'steel',.023,.085)
    fbox((0,.083,.01),.657,2.229,.049,'black',.014,.104)
    # Fixed suppression bottles sit in a foot channel, with a common
    # discharge header. Keep the middle of the pair free of pipework.
    box((0,.164,-.746),(.544,.153,.037),'iron',.005,.014)
    for h in (-.627,.496):
     box((0,.117,h),(.579,.043,.074),'steel',.005)
     for x in (-.264,.264):fastener((x,.141,h),Y,.012)
    tube((0,.096,.812),(0,.178,.812),.026,'steel',10)
    for j in [-1,1]:
     cyl((j*.133,.13,-.032),.105,1.398,'red',Z,20,.021)
     for h in [-.627,.496]:cyl((j*.133,.132,h),.117,.055,'iron',Z,20,.009)
     cyl((j*.133,.137,.718),.051,.131,'brass',Z,16)
     hose([(j*.133,.137,.774),(j*.124,.153,.804),(j*.078,.167,.812),(0,.167,.812)],.014,'nickel',8,3)
     cyl((j*.133,.191,.728),.028,.042,'steel',Y,8)
    with frame(mirror=side):label('FIRE   /   CO2',(0,.109,.926),.051,'paint',X,Z,1,.116)
    strip(0,.108,1.064,.564,'softL',False,.02)
   box((4.926,b-.052,-1.246),(.781,.133,2.505),'iron',.012)
   for x in (.65,2.35,4.38):
    box((x,y,2.414),(1.624,1.206,.158),'resin',.018,.071)
    ceilinglight(x,y,2.307,.812,.096,'warmL' if x>4 else 'whiteL',21,WW if x>4 else DAY)
   stairs(s)
   with frame((0,a,Z0)):machinery.machinery(side)
 part('Vehicle deck / Hold')

def stair_reveal(s):
 """Low wall fittings and flush drains remain visible through the flight."""
 a,b=s['fore'],s['aft'];top,foot=s['top'],s['bottom']
 with frame((0,a,Z0)):
  # Fixed bulkhead, well behind the inboard face of the flight.
  box((2.65,.069,.088),(5.3,.070,.176),'iron',.01)
  for j in (3,4,5):
   x=j*.763
   if j>3:
    fbox((x,.106,.614),.603,.442,.032,'iron',.008,.049)
    fbox((x,.124,.611),.534,.356,.018,'black',.005,.037)
    for k in range(5):
     with frame((x,.137,.49+.059*k),pitch=23):
      box((0,0,0),(.484,.036,.015),'titanium',.004)
    for i in (-1,1):fastener((x+i*.272,.124,.614),Y,.009)
   strip(x,.12,.215,.599,'coveL',False,.025)
   light('Stair skirting',(x,.186,.216),(x,.61,.012),3.2,WW,.556,.04)
  # Graze the plating from below the suspended landing.
  ceilinglight(top+.353,.702,2.349,.21,.576,'softL',0)
  light('Landing return',(top+.327,.702,2.236),(top-.453,.37,.372),22,CW,.203,.571)
 with frame(((foot+top)/2,b-.061,Z0)):
  span=top-foot-.24
  box((0,0,.001),(span,.088,.008),'metal',.003,.023)
  for j in range(16):
   box(((j-7.5)*span/16,0,.005),(.096,.039,.004),'black',.001,.008)
 # The landing edge is paint only. The clear width extends to both noses.
 for y in (a+.274,b-.216):
  box((foot-.098,y,Z0+.002),(.032,.226,.006),'safety',.001)
  box((foot-.159,y,Z0+.002),(.089,.023,.006),'safety',.001)

def stair_tread(d,r,w,end):
 """Shallow folded tray, replaceable grip insert and inset nosing light."""
 # The walking face starts exactly at the pitch line. A narrow shadow
 # joint at the heel stops at the top, where the tray laps the deck edge.
 length=d+(.006 if end=='head' else -.012)
 box(((length+.005)/2,0,-.03),(length-.005,w-.022,.044),'iron',.006,.017)
 box(((length+.019)/2,0,-.007),(length-.039,w-.202,.014),'nonslip',.004,.016)
 for j in range(3):
  box((.062+j*.048,0,-.001),(.011,w-.242,.006),'grip',.002)
 box((.015,0,-.013),(.03,w-.029,.026),'safety' if end else 'rim',.004,.009)
 box((.008,0,-.037),(.012,.417,.021),'black',.003)
 box((.0025,0,-.037),(.005,.373,.009),'goldL',.001)
 for sign in (-1,1):
  with frame((0,sign*(w/2-.123),0),m=basis(X,Z,Y*sign)):
   # A bolted cleat bears on the top flange. No vertical riser sheet.
   def bearing(x):return (x-d)*r/d-.118+.041*math.hypot(1,r/d)
   heel=d-.025
   prism([(.071,-.047),(heel,-.047),(heel,bearing(heel)),
          (.102,bearing(.102)),(.071,-.094)],-.016,.016,'metal',.005)
   box((length*.62,-.053,0),(length-.069,.017,.091),'steel',.004,.009)
   for side in (-1,1):fastener((.142,-.101,side*.021),Z*side,.017)
  edge=sign*(w/2-.0225)
  box((length/2,edge,-.027),(length-.011,.03,.047),'titanium',.005,.009)
  box((.018,sign*(w/2-.079),-.011),(.036,.108,.024),'safety',.004,.006)
  for x in (.041,length-.037):
   fastener((x,sign*(w/2-.0075),-.028),Y*sign,.011)

def stair_stringer(top,d,r):
 """A flanged beam trimmed horizontally into shoes on the two decks."""
 slope=r/d;stretch=math.hypot(1,slope)
 lo,hi=Z0+.026,-.145
 def centre(z):return top+(z+r+.118)/slope
 # Local X is transverse, Y vertical and Z faces out from the beam.
 def chord(a,b,w,mat,bv):
  dx=lambda h:h*stretch/slope
  pts=[(centre(z)-dx(h),z) for z,h in [(lo,a),(hi,a),(hi,b),(lo,b)]]
  prism(pts,-w/2,w/2,mat,bv)
 chord(-.033,.033,.044,'steel',.004)
 for h in (-.037,.037):chord(h-.006,h+.006,.076,'titanium',.003)
 for z,sign in [(lo,-1),(hi,1)]:
  x=centre(z)
  box((x,z+.015*sign,0),(.285,.037,.153),'iron',.006,.014)
  for dx in (-.111,.111):
   for dz in (-.049,.049):fastener((x+dx,z-.007*sign,dz),-Y*sign,.014)
  # The cast seat overlaps the web and meets the underside of the landing.
  box((x-sign*.031,z-sign*.032,0),(.164,.069,.093),'metal',.007,.017)
  fastener((x-sign*.04,z-sign*.033,.049),Z,.019)

def stair_guard(top,foot,d,r):
 """Five tread sockets, an intermediate rail and one bent handrail."""
 slope=r/d;angle=atan2(r,d);runs=(top-foot)/d
 inset=d*.25;radius=.062;h=.948
 def pitch(x):return (x-top)*slope
 x0,x1=foot+inset,top-inset
 # Two tangent, constant-radius elbows return into the terminal posts.
 # Profile normals rotate with the bend, including the steeper upper turn.
 rows=[];ends=[]
 for x,a,b in [(x0+radius,pi/2,angle),(x1-radius,angle,-pi/2)]:
  z=pitch(x)+h-radius/math.cos(angle)
  ends.append(z)
  steps=math.ceil(abs(a-b)/radians(12))
  for j in range(steps+1):
   t=lerp(a,b,j/steps)
   n=Z*cos(t)-X*sin(t);p=V((x,0,z))+n*radius
   rows.append([p+(Y*u+n*v)*.028 for u,v in polar(12)])
 shell(rows,'safety')
 for j,k in enumerate((.25,2.5,runs/2,runs-2.5,runs-.25)):
  x=top-k*d;deck=-math.ceil(k)*r
  head=ends[1] if j==0 else ends[0] if j==4 else pitch(x)+h
  tube((x,0,deck-.032),(x,0,head+.002),.022,'rim',16)
  cyl((x,0,deck+.043),.039,.148,'iron',Z,16,.006)
  cyl((x,0,deck+.092),.041,.026,'safety',Z,16,.003)
  cyl((x,0,deck+.126),.031,.032,'titanium',Z,16,.004)
  fastener((x,.039,deck+.039),Y,.014)
  cyl((x,0,pitch(x)+.442),.027,.071,'metal',Z,16,.005)
  cyl((x,0,head-.034),.031,.076,'black',Z,16,.006)
  cyl((x,0,head-.059),.032,.012,'nickel',Z,16,.002)
 tube((x0,0,pitch(x0)+.442),(x1,0,pitch(x1)+.442),.014,'titanium',12)
 for k in (1.42,runs-1.42):
  p=V((top-k*d,0,h-k*r));u=V((d,0,r)).normalized()
  tube(p-u*.052,p+u*.052,.0295,'black',16,bv=.002)

def stairs(s):
 """Open risers between the two fixed landings, in local ship metres."""
 n,d,w=s['risers'],s['going'],s['width'];r=-Z0/n
 top,foot,y=s['top'],s['bottom'],s['station']
 with frame((0,y,0)):
  warning((top+.096,0,.0055),8,.131,.121,90)
  box((top+.025,0,-.06),(.056,w,.11),'metal',.007,.014)
  box((top+.013,0,-.008),(.026,w-.04,.018),'safety',.003)
  # Tie the upper shoes to each other and to the underside of the
  # cantilevered landing. The open risers and walking line stay clear.
  box((top+.195,0,-.145),(.138,w-.384,.068),'steel',.006)
  box((top+.195,0,-.175),(.186,w-.405,.014),'metal',.003)
  for j in (-1,1):
   box((top+.195,j*(w/2-.208),-.153),(.207,.027,.084),'iron',.004,.012)
   for dx in (-.072,.072):fastener((top+.195+dx,j*(w/2-.208),-.196),-Z,.010)
  for k in range(1,n):
   end='head' if k==1 else 'foot' if k==n-1 else ''
   with frame((top-k*d,0,-k*r)):
    shared('Stair tray '+(end or 'standard'),lambda:stair_tread(d,r,w,end))
    if k%2:light('Step marker',(-.013,0,-.048),(-.099,0,-r),.46,WW,.36,.024)
  for sign in (-1,1):
   with frame((0,sign*(w/2-.123),0),m=basis(X,Z,Y*sign)):
    stair_stringer(top,d,r)
   with frame((0,sign*(w/2-.065),0),m=basis(X,Y*sign,Z)):
    stair_guard(top,foot,d,r)

def cargo(i):
 bay='P' if i<0 else 'S'
 part('Vehicle deck / '+('Port' if i<0 else 'Starboard')+' freight')
 x0,x1=sorted([i*W,i*OUT])
 a,b=freight.START,END
 h=SPEC['bayHeight']
 x=(x0+x1)/2
 freight.deck(bay,x0,x1,a,b)
 with frame((0,0,Z0)):
  # Both long holds are open end to end. The only interior opening is
  # at the one cross-aisle between stack positions 2 and 3.
  box((x,a+.053,h/2),(OUT-W,.089,h),'iron',.013)
  box((i*OUT,(a+b)/2,h/2),(.134,b-a,h),'iron',.013)
  for f,r in ((a,F),(A,b)):box((i*W,(f+r)/2,h/2),(.144,r-f,h),'steel',.009)
  with frame((x,a+.154,0)):
   for j in range(3):
    fbox((0,.009,1.108+j*2.146),2.743,2.108,.077,'steel',.009,.133)
    fbox((0,.064,1.108+j*2.146),2.524,1.891,.044,'navy',.008,.144)
    for k in (-1,1):
     box((k*1.105,.11,1.108+j*2.146),(.082,.081,1.652),'metal',.013,.022)
     for z in (.65,1.53):fastener((k*1.105,.16,z+j*2.146),Y,.02)
   label(bay+'   /   01',(0,.094,1.873),.184,'paint',X,Z,1,.115)
   label('ISO 20    /    FREIGHT',(0,.094,1.594),.079,'safety',X,Z,1,.156)
   strip(0,.117,2.036,1.256,'silkL',False,.041)
   light('Forward marker',(0,.31,2.023),(0,.61,.01),13,WW,1.403,.05)
  hatch=SPEC['cargoHatches']
  for s,t in ((W,hatch['inner']),(hatch['outer'],OUT)):
   box((i*(s+t)/2,b-.031,h/2),(t-s,.082,h),'iron',.012)
  pitch=(b-a)/12
  for hand in (-1,1):
   # The full load envelope stays clear of the hems, fittings and lamps.
   u=x+hand*((x1-x0)/2-.071)
   for j in range(12):
    y=a+(j+.5)*pitch
    if hand==-i and abs(y-ACCESS)<1+pitch/2:continue
    with frame((u,y,0),turn=hand*90):
     for layer in range(2):
      z=1.39+layer*2.757
      fbox((0,.008,z),pitch-.042,2.659,.042,'navy',.008,.066)
      fbox((0,.036,z),pitch-.171,2.457,.04,'iron',.007,.109)
      for t in (-1,1):
       box((t*(pitch*.5-.195),.066,z),(.038,.028,2.095),'steel',.003)
       for k in (-1,1):fastener((t*(pitch*.5-.195),.089,z+k*.893),Y,.015)
      if j%3==1:
       box((0,.063,z-.693),(pitch-.412,.014,.044),'hull.ochre',.002)
       for k in (-1,1):
        box((k*.342,.073,z-.578),(.014,.007,.254),'paint')
     fbox((0,.026,5.941),pitch-.041,.729,.058,'steel',.009,.091)
     for z in (.23,2.733,5.464):
      box((0,.077,z),(pitch-.041,.049,.072),'metal',.008,.018)
     if j%3==1:
      strip(0,.096,.428,1.051,'coveL',False,.027)
      strip(0,.095,5.266,.966,'silkL',False,.035)
     if j!=11:
      bar((pitch*.5-.026,.073,.12),(pitch*.5-.026,.073,6.471),.079,.079,'titanium',.007)
   for j in (1,5,9):
    y=a+(j+.5)*pitch
    baylight((u-hand*.106,y,5.839),(x,y+.513,.115),122,c=WW if j==9 else DAY,angle=58)
  # Control station in the cross aisle. It stays outside the suspended load.
  with frame((i*(OUT-.17),ACCESS,1.381),turn=i*90):
   sbox((0,.005,0),.592,.991,.049,'black',.061,.009)
   monitor((0,.044,.082),.456,5,small=True)
   label('LOADER   '+bay,(0,.052,.312),.041,'paint',X,Z,1,.135)
   for k in (-1,1):
    cyl((k*.122,.045,-.261),.054,.025,'rim',Y,26,.005)
    cyl((k*.122,.058,-.261),.039,.014,'safety' if k<0 else 'tealL',Y,26,.004)
  for k in range(12):
   y=a+(k+.5)*pitch
   box((x,y,h-.026),(1.511,pitch-.043,.046),'navy',.006,.062)
   for t in (-1,1):box((x+.65*t,y,h-.064),(.046,pitch-.065,.049),'steel',.005)
  for t in (-1,1):warning((x+t*.701,END-.217,.004),6,.149,.091)
 freight.crane(bay)


def build():
 freight.RIG.clear()
 garage()
 work_lights()
 for i in (-1,1):cargo(i)
