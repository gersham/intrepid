"""Engineering island, exchangeable thruster cartridge, hangar-facing glazing."""
from living import *
from eva import partition
from command import switches
from crashseat import crashseat
from atelier import lathe,limb,knob
import robots
def _outline(pts):
 """Painted shadow behind a hung tool."""
 plate([(x,.0022,z) for x,z in pts],'safety',0,0,Y)
def _driver(x,z,l,c):
 _outline([(x-.017,z-.012),(x+.017,z-.012),(x+.017,z+.098),(x+.010,z+l+.012),(x-.010,z+l+.012),(x-.017,z+.098)])
 box((x,.015,z+.076),(.028,.032,.015),'iron',.002)
 lathe((x,.028,z),[(0,.009),(.004,.0125),(.030,.0135),(.062,.0125),(.080,.0085),(.088,.0085)],c,Z,14)
 tube((x,.028,z+.086),(x,.028,z+l),.0038,'nickel',8);ring((x,.028,z+.020),.0140,.0125,.008,'black',Z,14)
def _spanner(x,z,l,k=1.):
 _outline([(x-.024*k,z-.030*k),(x+.024*k,z-.030*k),(x+.030*k,z+l+.034*k),(x-.030*k,z+l+.034*k)])
 cyl((x,.017,z+.0125*k-.005),.0055,.035,'steel',Y,8)
 cyl((x,.035,z+.0125*k-.005),.008,.006,'iron',Y,8)
 plate([(x+a,.026,z+b) for a,b in ((-.0085*k,.012),(.0085*k,.012),(.0065*k,l*.5),(.0095*k,l-.012),(-.0095*k,l-.012),(-.0065*k,l*.5))],'rim',.009,.002,Y)
 ring((x,.0215,z),.0215*k,.0125*k,.013,'nickel',Y,14,.002)
 with frame((x,.0215,z+l),roll=16):
  plate([(a*k,.0062,b*k) for a,b in ((-.026,.008),(-.022,.024),(-.013,.029),(-.013,.006),(0,-.002),(.013,.006),(.013,.029),(.022,.024),(.026,.008),(.020,-.013),(0,-.021),(-.020,-.013))],'nickel',.0125,.002,Y)
def _pliers(x,z,c,nose=.055):
 _outline([(x-.034,z-.004),(x+.034,z-.004),(x+.026,z+.120),(x+.012,z+.134+nose),(x-.012,z+.134+nose),(x-.026,z+.120)])
 box((x,.010,z+.116),(.030,.020,.026),'iron',.003)
 for s in (-1,1):
  limb([((x+s*.024,.024,z),.011,.014,.4),((x+s*.027,.024,z+.055),.012,.014,.4),((x+s*.010,.024,z+.112),.011,.013,.4)],c,X,steps=3,seg=2)
  limb([((x+s*.008,.024,z+.108),.015,.012,.3),((x+s*.007,.024,z+.140),.014,.011,.3),((x+s*.0035,.024,z+.130+nose),.006,.007,.3)],'steel',X,steps=2,seg=2,ends=.2)
 cyl((x,.031,z+.116),.0085,.007,'nickel',Y,12)
def _hammer(x,z):
 _outline([(x-.022,z-.012),(x+.022,z-.012),(x+.022,z+.225),(x+.070,z+.225),(x+.070,z+.285),(x-.078,z+.285),(x-.078,z+.225),(x-.022,z+.225)])
 for i in (-1,1):box((x+.021*i,.020,z+.228),(.012,.04,.014),'iron',.002)
 limb([((x,.030,z),.026,.021,.45),((x,.030,z+.090),.029,.023,.45),((x,.030,z+.150),.018,.016,.45),((x,.030,z+.255),.017,.016,.45)],'wood',X,steps=3,seg=3)
 box((x,.030,z+.250),(.050,.032,.034),'steel',.004,.008);cyl((x+.044,.030,z+.250),.019,.036,'rim',X,16,.003)
 plate([(x-.024,.044,z+.266),(x-.024,.044,z+.234),(x-.070,.044,z+.246),(x-.070,.044,z+.254)],'steel',.028,.003,Y)
def shadowboard():
 """Every tool has a painted outline. One hook is empty: that tool is on the bench."""
 with frame((0,-.153,0)):
  fbox((0,.0005,1.545),.842,.690,.002,'slate',0,.02)
  for z in (1.215,1.545,1.875):
   for k in range(27):
    cyl((-.390+k*.030,.0016,z-.012),.0032,.002,'void',Y,6)
  for j,(l,k) in enumerate(((.215,1.25),(.195,1.12),(.175,1.),(.155,.9),(.138,.8))):_spanner(-.372+.062*j,1.625,l,k)
  _hammer(.005,1.600)
  # The missing one.
  _outline([(.098,1.600),(.142,1.600),(.142,1.850),(.098,1.850)]);cyl((.12,.018,1.862),.0045,.036,'nickel',Y,8)
  for j,c in enumerate(('orange','blue','red')):_pliers(.202+.082*j,1.630,c,(.055,.082,.030)[j])
  for j,(l,c) in enumerate(((.225,'orange'),(.205,'orange'),(.190,'navy'),(.172,'navy'),(.158,'red'),(.142,'red'))):_driver(-.380+.046*j,1.290,l,c)
  # Hex keys in a block, a folding saw, and a coil of test lead.
  fbox((-.040,.016,1.330),.130,.040,.030,'iron',.003,.008)
  for j in range(6):
   x=-.090+.020*j;l=.115-.011*j
   hose([(x,.024,1.335),(x,.024,1.335+l*.8),(x,.026,1.335+l),(x,.040,1.342+l),(x,.040+l*.32,1.343+l)],.0036-.0003*j,'nickel',6,2)
  _outline([(.070,1.300),(.230,1.300),(.230,1.440),(.070,1.440)])
  box((.11,.011,1.328),(.043,.022,.025),'iron',.002)
  limb([((.090,.026,1.330),.022,.030,.4),((.130,.026,1.325),.022,.034,.4),((.165,.026,1.345),.020,.028,.4)],'orange',Y,steps=3,seg=2)
  plate([(.150,.028,1.338),(.222,.028,1.420),(.212,.028,1.430),(.138,.028,1.352)],'rim',.003,0,Y)
  for r,c in ((.061,'black'),(.050,'red')):
   line=[(.330-r*cos(pi*k/10),.012+.00056*k,1.375+r*sin(pi*k/10)) for k in range(51)]
   hose(line,.0045,c,6,1)
   for x,y,z in (line[0],line[-1]):
    cyl((x,y,z-.028),.0055,.059,c,Z,8)
    cyl((x,y,z-.065),.003,.018,'nickel',Z,8)
  cyl((.330,.022,1.416),.0055,.048,'nickel',Y,8)
  cyl((.330,.045,1.426),.005,.030,'steel',Z,8)
def vise(x,y,z,turn=0,c='navy'):
 with frame((x,y,z),turn=turn):
  lathe((0,0,0),[(0,.078),(.006,.082),(.018,.082),(.022,.074),(.030,.050),(.044,.046)],'iron',Z,28)
  for k in range(3):
   a=k*tau/3+.4;fastener((.066*cos(a),.066*sin(a),.022),Z,.009)
  limb([((0,-.085,.082),.096,.070,.3),((0,0,.082),.090,.074,.3),((0,.040,.086),.100,.080,.3)],c,X,steps=3,seg=3,ends=.2)
  box((0,.030,.140),(.128,.034,.056),c,.006,.008);box((0,.050,.156),(.124,.008,.026),'nickel',.001)
  box((0,.094,.140),(.128,.034,.056),c,.006,.008);box((0,.074,.156),(.124,.008,.026),'nickel',.001)
  box((0,.110,.092),(.052,.150,.042),'steel',.004,.008)
  cyl((0,.200,.092),.012,.060,'nickel',Y,14);cyl((0,.226,.092),.019,.024,'steel',Y,14,.003)
  tube((-.074,.226,.080),(.074,.226,.104),.0055,'rim',8)
  for s in (-1,1):orb((s*.076,.226,.092+s*.0123),(.010,.010,.010),'black',10,6)
def bins(x,y,z,n=3,turn=0):
 """Open-front bins with loose fasteners."""
 r=random.Random(n*17+round(x*50))
 with frame((x,y,z),turn=turn):
  for k in range(n):
   u=(k-(n-1)/2)*.112;c=('blue','orange','slate','ember')[k%4]
   box((u,0,.004),(.102,.165,.008),c,.001)
   for s in (-1,1):plate([(u+s*.051,-.082,0),(u+s*.051,.082,0),(u+s*.051,.082,.034),(u+s*.051,.030,.078),(u+s*.051,-.082,.078)],c,.005,.001,X*s)
   box((u,-.080,.039),(.102,.005,.078),c,.001);box((u,.080,.017),(.102,.005,.034),c,.001)
   box((u,.0835,.018),(.062,.002,.018),'creamTin')
   for j in range(15):
    p=V((u+r.uniform(-.038,.038),r.uniform(-.065,.065),.013+r.uniform(0,.018)));a=V((r.uniform(-1,1),r.uniform(-1,1),r.uniform(-.3,.6))).normalized()
    cyl(p,.0075,.007,'brass' if k==1 else 'nickel',a,6)
    if k!=1:cyl(p+a*.012,.0036,.020,'rim',a,6)
def gauge(p,r,axis=Y,needle=.6):
 lathe(p,[(0,r),(.016,r),(.021,r*.94),(.021,r*.86),(.017,r*.84),(.017,r*.1)],'steel',axis,24)
 with frame(p):
  cyl((0,.0165,0),r*.84,.002,'milk',Y,24)
  for k in range(9):
   a=radians(-130+k*32.5);bar((r*.62*sin(a),.0185,r*.62*cos(a)),(r*.76*sin(a),.0185,r*.76*cos(a)),.0022,.0008,'ink' if k<7 else 'red',0,Y)
  a=radians(-130+260*needle);bar((0,.0195,0),(r*.66*sin(a),.0195,r*.66*cos(a)),.0026,.0008,'red',0,Y);cyl((0,.0200,0),r*.10,.004,'black',Y,10)
def fabricator():
 """Enclosed bench printer, part way through a bracket."""
 w,d,h=.620,.440,.560
 box((0,0,.029),(w,d,.062),'black',.008,.03);box((0,0,h-.035),(w,d,.070),'iron',.012,.03);box((0,-d/2+.020,h/2),(w-.02,.030,h-.08),'iron',.004)
 for s in (-1,1):
  box((s*(w/2-.020),0,h/2),(.036,d-.02,h-.10),'slate',.006,.010)
  cyl((s*.225,.010,h/2),.008,h-.12,'nickel',Z,12)
  box((s*(w/2-.034),.05,h/2),(.004,.180,h-.20),'softL')
 box((0,d/2-.012,h/2+.004),(w-.075,.006,h-.150),'glass')
 for z in (.072,h-.078):box((0,d/2-.010,z),(w-.060,.014,.016),'rim',.003)
 grab_y=d/2+.004;hose([(.222,grab_y,.200),(.222,grab_y+.028,.212),(.222,grab_y+.028,.348),(.222,grab_y,.360)],.007,'steel',8,3)
 for z in (.200,.360):cyl((.222,.218,z),.012,.021,'iron',Y,8)
 # Bed, half-built part, gantry and print head.
 box((0,.010,.070),(.360,.250,.026),'iron',.003,.01)
 box((0,.010,.088),(.430,.320,.014),'steel',.003,.01);box((0,.010,.0965),(.390,.290,.003),'cu',0,.01)
 for k in range(9):
  z=.098+k*.0075;q=.090-.0032*k
  ring((-.020,.010,z+.00375),q,q-.018,.0075,'orange',Z,24)
  for a in (0,1,2):
   with frame((-.020,.010,z+.00375),turn=a*120+20):box((0,q*.5,0),(.014,q,.0075),'orange')
 for y in (-.012,.034):cyl((0,y,.236),.0065,.450,'nickel',X,12)
 for s in (-1,1):box((s*.225,.011,.236),(.029,.073,.039),'steel',.004)
 box((.039,.011,.236),(.066,.084,.060),'black',.006,.010);box((.039,.054,.244),(.046,.004,.028),'safety',.001);lathe((.039,.011,.166),[(0,.002),(.010,.009),(.022,.010),(.042,.010)],'brass',Z,12)
 # The feed tube follows the print head back to the roof ferrule.
 hose([(.039,.011,.264),(.039,.011,.360),(-.051,.066,.434),(-.130,.116,.472),(-.130,.116,.515)],.0055,'milk',8,4)
 cyl((-.130,.116,h),.014,.026,'steel',Z,10)
 hose([(-.130,.116,h+.006),(-.130,.113,h+.071),(-.130,.086,h+.125),(-.130,.039,h+.154),(-.130,.006,h+.168)],.003,'chalk',6,3)
 light('Inspection',(0,.090,.455),(0,.010,.120),3.2,DAY,.300,.120)
 fbox((-.170,d/2+.001,h-.036),.180,.042,.006,'void',.001,.006)
 for k in range(6):box((-.236+k*.022,d/2+.0052,h-.036),(.016,.0016,.010),'tealL' if k<4 else 'dim')
 cyl((.215,d/2+.004,h-.036),.013,.012,'red',Y,16,.002)
 cyl((0,-.020,h+.106),.014,.454,'steel',X,12)
 for s in (-1,1):
  box((s*.209,-.020,h+.060),(.022,.070,.124),'iron',.004,.009)
  cyl((s*.130,-.020,h+.106),.033,.074,'black',X,16,.004)
  for q in (-1,1):ring((s*.130+q*.030,-.020,h+.106),.092,.030,.004,'slate',X,24)
  cyl((s*.130,-.020,h+.106),.070,.057,'orange' if s>0 else 'chalk',X,24)
def torque_case():
 with frame((-.165,-.020,0)):
  for z,h in ((.052,.100),(.142,.064)):box((0,0,z),(.360,.300,h),'orange',.014,.03)
  box((0,0,.106),(.366,.306,.010),'black',.002,.03)
  for x in (-.115,.115):
   box((x,.155,.108),(.040,.014,.062),'black',.004);box((x,.163,.118),(.028,.005,.026),'nickel',.002)
   for s in (-1,1):box((x*1.32,s*.120,.176),(.040,.040,.008),'black',.003)
  hose([(-.060,.150,.082),(-.056,.186,.086),(.056,.186,.086),(.060,.150,.082)],.009,'black',8,3)
  label('TORQUE  /  40-400 NM',(0,.1512,.040),.019,'ink',X,Z,1)
  box((0,0,.1755),(.200,.110,.003),'creamTin')
 bins(.190,.050,0,3)
def lamp(x,y,z,reach,turn=0,lit=True):
 """Balanced arm lamp with a ring magnifier."""
 with frame((x,y,z),turn=turn):
  lathe((0,0,0),[(0,.040),(.010,.042),(.022,.036),(.030,.018),(.062,.016)],'iron',Z,20)
  a,b,c=V((0,0,.075)),V((-.10,-.06,.470)),V((reach*.74,0,.600));e=V((reach,0,.520))
  for p,q in ((a,b),(b,c)):
   for s in (-1,1):tube(p+Y*s*.011,q+Y*s*.011,.0055,'steel',8)
   m=p.lerp(q,.16);n=p.lerp(q,.60)
   d=(n-m).normalized();u=Y.cross(d).normalized()
   hose([m.lerp(n,j/40)+(u*cos(j*2.2)+Y*sin(j*2.2))*.0062 for j in range(41)],.0016,'rim',5,1)
  for p in (a,b,c):cyl(p,.017,.040,'black',Y,16,.003);cyl(p,.007,.046,'rim',Y,8)
  tube(c,e-X*.081+Z*.010,.007,'steel',8)
  cyl(e-X*.081+Z*.010,.012,.032,'iron',Y,10)
  ring(e,.092,.068,.026,'black',Z,36,.005);ring(e-Z*.014,.087,.073,.004,'whiteL',Z,36);cyl(e,.067,.006,'glass',Z,32)
  if lit:light('Inspection',e-Z*.022,e-Z*.6,9,DAY,.160)
def reel(x,y,z,i):
 """Through-hub air supply and a single coiled hose between two cheeks."""
 with frame((i*x,y,z),turn=i*90):
  fbox((0,-.055,0),.460,.460,.022,'iron',.005,.05)
  cyl((0,.005,0),.150,.091,'iron',Y,24)
  coil=[(.162*cos(k*tau/28),.039+k*.023/28,-.162*sin(k*tau/28)) for k in range(-84,1)]
  hose([(.138,-.031,.036),*coil],.0115,'orange',8,1)
  for q in (-.043,.055):ring((0,q,0),.192,.050,.008,'black',Y,36,.002)
  cyl((0,.010,0),.052,.120,'steel',Y,24,.004);knob((0,.072,0),.022,.018,Y,'black','titanium')
  hose([coil[-1],(.172,.038,-.120),(.150,.024,-.260),(.110,.024,-.330)],.0115,'orange',8,5)
  box((.110,-.017,-.340),(.045,.085,.023),'iron',.003)
  lathe((.110,.024,-.385),[(0,.007),(.030,.009),(.034,.014),(.062,.014)],'brass',Z,12)
def cartridge_hoist():
 # Trolley under the canopy, a short chain and a two-leg spreader on the lifting lugs.
 y=53.303
 box((0,y,2.106),(.260,.170,.030),'steel',.005,.02);box((0,y,2.058),(.150,.110,.075),'safety',.010,.018);label('250 KG',(0,y+.0565,2.058),.022,'ink',X,Z,1)
 for k in range(6):torus((0,y,2.008-k*.0215),.0135,.0040,'nickel',X if k%2 else Y,14,6)
 lathe((0,y,1.858),[(0,.010),(.006,.018),(.031,.018),(.040,.010)],'iron',Z,16)
 bar((-.300,y,1.846),(.300,y,1.846),.034,.030,'safety',.005)
 for s in (-1,1):
  hose([(s*.285,y,1.836),(s*.300,y,1.780),(s*.318,y,1.725)],.0075,'steel',8,3)
  torus((s*.318,y,1.712),.017,.0055,'nickel',Y,16,8);box((s*.318,y,1.681),(.070,.060,.037),'steel',.004,.01)
def job():
 """Work in hand on the island: an H6 forearm, its fasteners and the instruments."""
 z=.8935;y=53.32
 with frame((0,y,z)):
  # Self-healing mat with a printed grid.
  box((-.560,.735,.003),(.800,.400,.006),'navy',.001,.015)
  for k in range(15):box((-.560+(k-7)*.05,.735,.0064),(.0012,.370,.0006),'tile')
  for k in range(7):box((-.560,.735+(k-3)*.05,.0064),(.770,.0012,.0006),'tile')
  for x in (-.715,-.500):
   box((x,.735,.022),(.030,.130,.032),'black',.003);
   for s in (-1,1):bar((x,.735+s*.052,.034),(x,.735+s*.072,.082),.028,.012,'grip',.002,X)
  with frame((-.830,.735,.096),m=basis(Y,-Z,-X)):robots.forearm(1)
  # Its cover, gasket and screws are laid out in the order they came off.
  with frame((-.560,.900,.010),turn=4):
   fillet((0,0,.004),.170,.062,.007,.012,'porcelain',.002,3)
   for q in (-1,1):fastener((q*.068,0,.0078),Z,.005)
  for k in range(6):cyl((-.410+.022*k,.905,.011),.0048,.009,'nickel',Z,6);cyl((-.410+.022*k,.905,.0185),.0072,.006,'steel',Z,12)
  # The driver missing from the shadow board.
  with frame((-.228,.597,.021),turn=82):
   lathe((0,0,0),[(0,.010),(.005,.0140),(.034,.0150),(.070,.0140),(.090,.0095),(.099,.0095)],'orange',X,14);tube((.098,0,0),(.250,0,0),.0042,'nickel',8)
  # Foam tray of sockets.
  box((-.010,.735,.012),(.220,.300,.024),'black',.004,.014);box((-.010,.735,.0245),(.200,.280,.004),'orange',0,.01)
  for a in range(3):
   for b in range(5):
    q=.0095+.0016*b+.0012*a;h=.030+.006*a
    cyl((-.078+.068*a,.625+.054*b,.026+h/2),q,h,'nickel',Z,14,.0015);cyl((-.078+.068*a,.625+.054*b,.0265+h),q*.62,.002,'void',Z,6)
  lamp(-1.040,.560,0,.480,18)
  mug(.965,.640,0,'chalk')
  # Fore side: vise, bins, bench supply, scope and an iron in its stand.
  vise(-.905,-.800,0,180)
  bins(-.480,-.830,0,3,180)
  with frame((.060,-.800,0),turn=180):
   box((0,0,.095),(.300,.200,.190),'slate',.010,.02);monitor((-.050,.116,.105),.160,10,small=True)
   for k in range(2):knob((.092,.102,.140-.062*k),.017,.020,Y,'black','titanium')
   for k,c in enumerate(('red','black','safety')):cyl((-.100+.05*k,.106,.030),.0085,.018,c,Y,12)
   for j,col in enumerate(('red','black')):
    x=-.100+.050*j;u=-.300-.035*j
    hose([(x,.110,.030),(x,.170+.018*j,.030),(-.150,.200+.026*j,.012),
          (u+.036,.164+.025*j,.004),(u,.063,.008)],.0034,col,6,4)
    cyl((u,.010,.008),.008,.112,col,Y,10)
    tube((u,-.045,.008),(u,-.084,.008),.004,'nickel',8,.001)
  with frame((.500,-.820,0),turn=180):
   box((0,0,.045),(.130,.130,.090),'iron',.008,.015);fbox((0,.066,.056),.080,.030,.004,'void',0,.004)
   for k in range(3):box((-.018+.018*k,.0690,.056),(.012,.001,.016),'amberL')
   cyl((-.125,.020,.010),.045,.020,'black',Z,24,.003)
   hose([(-.125+.026*cos(k*.9),.020+.026*sin(k*.9),.022+.0042*k) for k in range(26)],.0026,'steel',6,1)
   with frame((-.125,.020,.075),pitch=-32):
    tube((0,0,-.030),(0,0,.050),.0050,'nickel',8);lathe((0,0,.045),[(0,.008),(.006,.013),(.060,.011),(.090,.009),(.110,.006)],'blue',Z,14)
   hose([(-.125,.106,.196),(-.110,.150,.200),(-.050,.130,.120),(-.010,.075,.050)],.0040,'black',7,5)
  for k,c in enumerate(('cu','rim','cu')):
   cyl((.760+.062*k,-.840+.03*(k%2),.028),.022,.044,c,Z,20);
   for q in (.004,.052):cyl((.760+.062*k,-.840+.03*(k%2),q),.030,.006,'black',Z,20,.001)
def roller(x,y,z,angle=0):
 with frame((x,y,z),turn=angle):
  box((0,0,.077),(.672,.496,.154),'black',.017,.044)
  fillet((0,0,.496),.772,.511,.757,.04,'iron',.012)
  for j in range(6):
   sbox((0,.258,.229+j*.112),.72,.103,.036,'ember' if j in (1,4) else 'slate',.010,.004)
   sbox((0,.278,.262+j*.112),.60,.018,.012,'steel',.005,.003);box((-.27,.2765,.215+j*.112),(.08,.002,.022),'creamTin')
  box((0,0,.904),(.834,.563,.061),'rim',.013,.059)
  box((0,0,.941),(.766,.52,.028),'black',.009,.041)
  with frame((.395,0,.81),turn=-90):grab(0,0,0,.224,'metal',False)
def toolwall(kind):
 # Shallow forward bench. The drawer trolley and hose station sit on
 # the opposite side of the doorway, clear of the swing of the seat.
 cabinet(0,0,.931,None,2,.903,'steel')
 fbox((0,-.239,1.498),.955,1.214,.112,'iron',.026,.069)
 fbox((0,-.175,1.467),.87,1.054,.042,'black',.014,.052)
 box((0,-.136,2.009),(.935,.379,.132),'metal',.022,.042)
 strip(0,.004,1.937,.794,'warmL',False,.013)
 light('Bench',(0,.017,1.918),(0,.132,.861),8,DAY,.825,.084)
 if kind:
  monitor((0,-.104,1.551),.78,10)
  for j in [-1,0,1]:
   x=j*.231
   cyl((x,-.067,1.099),.064,.329,'titanium',Z,24,.009)
   for t in (-1,1):cyl((x,-.067,1.1+t*.118),.074,.032,'iron' if j else 'ember',Z,24,.004)
  # A common mounting tray holds the bottles and the valve block down.
  box((0,-.025,.919),(.665,.250,.033),'iron',.004,.022)
  for j in (-1,0,1):
   cyl((j*.231,-.067,1.282),.025,.051,'brass',Z,8,.002)
   cyl((j*.231,-.037,1.300),.015,.063,'steel',Y,10)
   gauge((j*.231,-.010,1.300),.036,Y,.35+.2*j)
   hose([(j*.231,-.040,1.270),(j*.231+.030,.020,1.235),(j*.200+.040,.030,1.010),(j*.120,.060,.965)],.0070,'steel',8,5)
  box((0,.070,.945),(.360,.060,.050),'steel',.006,.012)
  for j in range(4):knob((-.120+.08*j,.102,.948),.015,.020,Y,'ember' if j==2 else 'black','titanium')
  tablet((.047,.215,.906),.36,3,-5)
  light('Inspection',(0,.330,1.960),(0,-.100,1.250),10,DAY,.720,.060)
 else:
  shadowboard()
  vise(.300,.060,.903,0,'ember')
  light('Inspection',(0,.330,1.960),(0,-.120,1.500),11,DAY,.720,.060)
  bins(-.255,.150,.903,2)
  for j in range(2):bottle(.052+.074*j,-.020,.903,'navy' if j else 'orange',.210,.030)
def island():
 with frame((0,53.32,0),m=Matrix.Diagonal((1,.885,1,1))):
  box((0,0,.102),(2.152,2.253,.204),'black',.037,.216)
  box((0,0,.421),(2.256,2.311,.627),'resin',.043,.172)
  for k in range(4):
   with frame(turn=k*90):
    for j in [-1,1]:
     trim(.473*j,1.154,.451,.893,.509,'',True)
     sbox((j*1.0,1.14,.436),.09,.571,.10,'steel',.02,.008);box((j*1.0,1.1915,.436),(.005,.002,.46),'orange')
    strip(0,1.149,.179,1.85,'warmL',False,.010)
  box((0,0,.742),(2.618,2.691,.177),'steel',.037,.217)
  box((0,0,.837),(2.549,2.622,.083),'rim',.024,.196)
  box((0,0,.864),(2.331,2.392,.058),'grip',.015,.121)
  for i in [-1,1]:
   for j in [-1,1]:
    for k in range(5):cyl((i*(.914-.129*k),j*1.082,.891),.014,.012,'black',Z,10)
    fastener((i*1.093,j*1.081,.896),Z,.027)
   for k in range(15):box((i*1.206,(k-7)*.132,.882),(.063,.024,.013),'gold' if k%4==0 else 'steel')
   box((i*.672,-.031,.962),(.223,.823,.164),'metal',.017,.037)
   box((i*.672,-.031,1.047),(.241,.585,.127),'rubber',.02,.045);box((i*.672,-.031,1.075),(.244,.50,.008),'safety',.002)
  # A removed drive cartridge in the bench cradle, open end facing the port door.
  for i in [-1,1]:
   for k in (-1,1):
    bar((i*.560,k*.330,.900),(i*.560,k*.250,1.120),.110,.050,'safety',.010,X);box((i*.560,k*.345,.905),(.160,.120,.026),'iron',.005,.02);fastener((i*.560+.055,k*.385,.920),Z,.012)
  with frame((0,-.019,1.366)):
   cyl((0,0,0),.305,1.468,'iron',X,56,.021)
   for i in [-1,1]:
    cyl((i*.658,0,0),.387,.184,'metal',X,56,.023)
    ring((i*.756,0,0),.364,.287,.063,'rim',X,56,.009)
    cyl((i*.774,0,0),.281,.023,'black',X,24,.004)
    ring((i*.79,0,0),.229,.219,.026,'cyanL',X,56)
    cyl((i*.811,0,0),.148,.095,'metal',X,12,.012)
    cyl((i*.855,0,0),.062,.029,'void',X,16)
    for k in range(16):
     with frame(pitch=k*22.5):
      fastener((i*.783,.331,0),i*X,.017)
      box((i*.375,.295,0),(.291,.037,.06),'titanium',.008)
   for k in range(9):ring((-.526+k*.132,0,0),.334,.301,.06,'cu' if k%3 else 'black',X,48,.011)
   for k in range(6):
    with frame(pitch=k*60+24):
     bar((-.718,.335,0),(.718,.335,0),.077,.088,'steel',.018)
     box((0,.383,0),(.30,.006,.030),'orange',.002)
     hose([(-.57,.351,.031),(-.417,.405,.099),(-.031,.411,.102),(.461,.411,.093),(.582,.356,.042)],.018,'rubber',10)
  tablet((.500,.835,.896),.500,11,-6)
  for j in [-1,1]:
   with frame((j*1.13,0,0),turn=90 if j<0 else -90):
    bar((0,-.101,.81),(0,.171,1.054),.071,.084,'metal',.014)
    monitor((0,.158,1.112),.644,10 if j<0 else 11,tilt=47)
def windows():
 # The sill and sealed observation glazing share a datum with the stairs.
 with frame((0,SPEC['bayStairs']['fore']-57,0)):_glazing()

def _glazing():
 # A continuous, fixed sill. The engineering level is never a vehicle bay entrance.
 r=SPEC['engineering'];centers=r['windowCenters'];w=r['windowWidth']
 for x in centers:
  box((x,57,1.411),(w,.044,1.214),'glass')
  for i in [-1,1]:
   box((x+i*(w/2-.027),57,1.411),(.068,.198,1.283),'rim',.011)
   box((x,57,1.411+i*.584),(w,.206,.072),'rim',.013)
   box((x+i*(w/2-.086),57.022,1.411),(.042,.106,1.153),'black',.007)
   box((x,57.021,1.411+i*.528),(w-.131,.096,.047),'black',.004)
 for x,w0 in [(-3.086,1.421),(-.825,.199),(.825,.199),(3.086,1.421)]:
  box((x,57,1.381),(w0,.227,1.433),'iron',.028,.044)
  if w0>1:
   for t in [1]:
    with frame((x,57+t*.125,1.417),turn=180 if t<0 else 0):
     wallGrille(0,0,0,1.027,.947,17)
     strip(0,.011,.551,.977,'softL',False)
 for z,h in [(.389,.862),(2.266,.559)]:box((0,57,z),(7.526,.264,h),'metal',.019)
 box((0,56.836,.783),(5.237,.284,.097),'steel',.012,.056)
 for k in range(6):
  x=(k-2.5)*.853
  with frame((x,56.852,0),turn=180):
   trim(0,0,.41,.842,.599,'',True)
   box((0,.029,2.319),(.553,.093,.037),'softL',.007)
 with frame((0,56.764,0),turn=180):
  fbox((0,0,2.221),1.31,.164,.147,'navy',.012,.026)
  label('VEHICLE   /   DECK  02',(0,.077,2.22),.058,'paint',X,Z,1)
  for x in [-1.979,1.979]:
   monitor((x,.129,.985),.487,5,tilt=26,small=True)
def workshop():
 part('Crew deck / Workshop')
 aft=SPEC['bayStairs']['fore'];fore=SPEC['stations'][10]
 roomdeck(-3.8,3.8,fore,aft,'deck',True)
 wall((-3.8,fore),(3.8,fore),dark=True,utility=True)
 with frame((0,fore-.061,0),turn=180):
  fbox((0,0,1.196),2.36,1.896,.09,'iron',.021,.089)
  fbox((0,.042,1.38),1.109,.319,.066,'navy',.023,.067)
  label('WORKSHOP   /   AFT',(0,.079,1.428),.071,'paint',X,Z,1)
  label('ACCESS   VIA   SIDE   PASSAGES',(0,.079,1.309),.036,'safety',X,Z,1)
  strip(0,.036,1.965,1.718,'warmL',False)
 for i in [-1,1]:
  partition(3.8*i,fore,aft,[(SPEC['engineering']['door'],1.14)],-i,True)
  for j,y in enumerate([51.52]):
   with frame((i*3.05,y,0),turn=i*90):toolwall(j+(1 if i==1 else 0))
   for k in range(3):cyl((3.487*i,y,2.126+k*.104),.051,.986,'metal' if k else 'cu',Y,12)
   for dy in (-.465,.465):box((3.565*i,y+dy,2.230),(.254,.062,.352),'iron',.007,.022)
  with frame((i*2.145,51.139,0)):
   fbox((0,0,1.373),1.309,1.887,.254,'iron',.029,.134)
   for k in range(3):
    x=(k-1)*.348
    cyl((x,.159,1.193),.134,1.536,'cu' if k==1 else 'titanium',Z,36,.015)
    for z in [.647,1.83]:
     cyl((x,.159,z),.148,.173,'black',Z,36,.007)
     ring((x,.159,z),.1495,.144,.008,'amberL',n=40)
    hose([(x,.159,1.941),(x,.107,2.188),(x,.0,2.331),(x,-.257,2.32)],.053,'rubber',10)
   label('COOLANT',(0,.134,2.10),.045,'paint',X,Z,1)
  for y in [51.873,54.471]:
   box((i*.931,y+.143,.013),(1.73,.010,.012),'safety')
  box((i*1.523,53.32,.017),(.010,2.597,.012),'safety')
  box((i*2.168,53.20,2.357),(.293,4.572,.222),'steel',.038,.046)
  box((i*2.168,53.20,2.229),(.354,4.516,.073),'steel',.022);box((i*(2.168-.178),53.20,2.229),(.004,4.428,.016),'safety')
  for j in range(4):
   y=51.486+j*1.132
   box((i*2.172,y,2.149),(.441,.251,.144),'iron',.023,.064)
   ceilinglight(i*1.773,y,2.383,.173,1.02,'warmL',14,WW if j%3 else DAY)
  for k in range(4):
   x=i*(2.656+k*.148)
   tube((x,50.922,2.339),(x,55.487,2.339),.063,'rubber' if k%2 else 'rim',12)
  for y in (50.957,52.052,54.316,55.458):
   box((i*2.878,y,2.404),(.664,.078,.202),'iron',.006,.016)
   box((i*2.878,y,2.282),(.664,.054,.049),'steel',.004)
  for y in [51.116,53.726,54.983]:
   bar((3.596*i,y,1.741),(2.838*i,y,2.4),.171,.213,'metal',.023)
   bar((3.621*i,y,1.612),(2.631*i,y,2.391),.125,.055,'rim',.013)
  roller(3.158*i,54.044,0,i*90)
 fbox((0,51.095,1.36),2.723,1.846,.216,'black',.048,.124)
 monitor((0,51.287,1.384),2.159,10)
 label('ENGINEERING',(0,51.207,2.155),.051,'paint',X,Z,1,tracking=.28)
 for i in [-1,1]:
  strip(i*1.248,51.211,1.361,1.474,'whiteL',True,.031)
  box((i*.634,53.189,2.393),(.857,4.593,.184),'metal',.033,.089)
  for j in range(8):
   box((i*.634,51.184+j*.566,2.307),(.663,.535,.063),'resin',.017,.104)
 # One bundle on the centreline, common to the two overhead banks.
 for k in range(4):
  x=(k-1.5)*.11
  cyl((x,53.182,2.374),.049,4.654,'cu' if k==1 else 'steel',Y,12)
 for y in (50.897,55.472):box((0,y,2.393),(.484,.085,.225),'iron',.007)
 box((0,53.318,2.221),(2.939,2.49,.156),'black',.034,.206)
 box((0,53.318,2.146),(2.646,2.247,.053),'iron',.022,.155)
 for i in [-1,1]:
  ceilinglight(i*1.116,53.32,2.137,.129,1.974,'whiteL',19,CW)
  ceilinglight(0,53.319+.928*i,2.137,1.791,.09,'softL',9,DAY)
 light('Telemetry',(0,51.402,1.424),(0,53.313,1.732),34,COOL,2.106,1.064)
 box((0,51.277,.481),(2.368,.417,.716),'metal',.028,.062)
 box((0,51.250,.070),(2.152,.330,.140),'black',.012,.053)
 for i in range(4):trim((i-1.5)*.558,51.489,.489,.549,.548,'',True)
 island()
 cartridge_hoist();job()
 light('Inspection',(0,54.420,2.120),(0,53.900,.900),20,DAY,1.700,.080)
 light('Inspection',(0,52.230,2.120),(0,52.640,.900),16,WW,1.700,.080)
 for i in (-1,1):
  # Aft of the trolley, clear of the passage door.
  reel(3.640,54.740,1.330,i)
  box((i*3.640,54.044,1.985),(.180,.960,.070),'iron',.014,.03);box((i*3.575,54.044,1.946),(.040,.860,.010),'warmL')
  light('Bench',(i*3.520,54.044,1.930),(i*3.060,54.044,1.000),14,DAY,.820,.080)
 # Torque tools and loose stock travel on the port trolley. The other carries the printer.
 with frame((-3.158,54.044,.955),turn=-90):torque_case()
 with frame((3.158,54.044,.957),turn=90):fabricator()
 windows()
 for side in [-1,1]:
  with frame((3.071*side,aft-.155,0),turn=180):
   fbox((0,0,1.217),1.171,2.333,.099,'navy',.022,.071)
   for s in [-1,1]:
    box((s*.527,.073,1.124),(.041,.052,1.947),'rim',.006,.01)
    box((s*.527,.102,1.59),(.013,.007,.531),'safety',.001)
    cyl((s*.527,.075,.782),.029,.19,'steel',Z,14)
   strip(0,.045,2.174,.943,'warmL',False,.026)
   light('Strap in',(0,.351,2.122),(0,.419,.761),11,WW,.688,.096)
   with frame((0,.056,0)):crashseat(5 if side<0 else 6)
   label('AUX  /  0'+str(1 if side<0 else 2),(0,.062,2.033),.059,'paint',X,Z,1,.218)
