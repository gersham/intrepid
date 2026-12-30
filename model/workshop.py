"""Engineering island, exchangeable thruster cartridge, hangar-facing glazing."""
from living import *
from eva import partition
from command import switches
from crashseat import crashseat
def roller(x,y,z,angle=0):
 with frame((x,y,z),turn=angle):
  box((0,0,.078),(.672,.496,.154),'black',.017,.044)
  fillet((0,0,.496),.772,.511,.757,.04,'iron',.012)
  for j in range(6):
   sbox((0,.258,.229+j*.112),.72,.103,.036,'ember' if j in (1,4) else 'slate',.010,.004)
   sbox((0,.278,.262+j*.112),.60,.018,.012,'steel',.005,.003);box((-.27,.2765,.215+j*.112),(.08,.002,.022),'creamTin')
  box((0,0,.904),(.834,.563,.061),'rim',.013,.059)
  box((0,0,.941),(.766,.52,.028),'black',.009,.041)
  grab(.416,.036,.81,.176,'metal',False)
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
  tablet((.047,.139,.906),.45,3,-5)
 else:
  for z in [1.33,1.647]:box((0,-.138,z),(.847,.054,.048),'metal',.009)
  for j in range(5):
   x=-.322+j*.161
   box((x,-.09,1.501),(.042,.035,.331+.041*j),'steel',.008)
   for i in [-1,1]:
    ring((x,-.088,1.501+i*(.167+.0205*j)),.053+j*.004,.033+j*.002,.039,'rim',Y,12,.004)
   box((x,-.065,1.574),(.074,.015,.042),'iron',.006)
  for j in range(2):bottle(.23+.112*j,.103,.903,'navy' if j else 'orange',.273)
  box((-.19,.022,.952),(.308,.264,.139),'metal',.022,.049)
  for j in [-1,1]:
   box((-.195+.118*j,.039,1.067),(.068,.26,.138),'blue',.017)
   box((-.195+.118*j,.039,1.139),(.076,.26,.042),'rim',.007)
  cyl((-.188,.044,1.005),.026,.52,'rim',X,16)
  cyl((.041,.046,.996),.014,.19,'steel',Z,14)
def island():
 with frame((0,53.32,0),m=Matrix.Diagonal((1,.885,1,1))):
  box((0,0,.107),(2.152,2.253,.196),'black',.037,.216)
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
  tablet((.538,.772,.896),.576,11,-6)
  for j in range(3):
   x=-.739+j*.142
   ring((x,.761,.949),.064,.029,.108,'titanium',n=12,bv=.005)
  mug(-.881,-.892,.895,'orange',True)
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
  fbox((0,0,2.221),2.269,.254,.147,'black',.017,.043)
  label('VEHICLE   /   DECK  02',(0,.081,2.22),.103,'sign',X,Z,1)
  for x in [-1.979,1.979]:
   monitor((x,.129,.985),.487,5,tilt=26,small=True)
def workshop():
 part('Crew deck / Workshop')
 aft=SPEC['bayStairs']['fore'];fore=SPEC['stations'][10]
 roomdeck(-3.8,3.8,fore,aft,'deck',True)
 wall((-3.8,fore),(3.8,fore),dark=True,utility=True)
 with frame((0,fore-.061,0),turn=180):
  fbox((0,0,1.196),2.36,1.896,.09,'iron',.021,.089)
  fbox((0,.042,1.38),1.513,.621,.066,'black',.023,.067)
  label('WORKSHOP   /   AFT',(0,.083,1.441),.131,'paint',X,Z,1)
  label('ACCESS   VIA   SIDE   PASSAGES',(0,.083,1.248),.062,'safety',X,Z,1)
  strip(0,.036,1.965,1.718,'warmL',False)
 for i in [-1,1]:
  partition(3.8*i,fore,aft,[(SPEC['engineering']['door'],1.14)],-i,True)
  for j,y in enumerate([51.52]):
   with frame((i*3.05,y,0),turn=i*90):toolwall(j+(1 if i==1 else 0))
   for k in range(3):cyl((3.487*i,y,2.126+k*.104),.051,.986,'metal' if k else 'cu',Y,12)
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
    tube((i*(2.656+k*.148),y-.564,2.339),(i*(2.656+k*.148),y+.564,2.339),.063,'rubber' if k%2 else 'rim',12)
  for y in [51.116,53.726,54.983]:
   bar((3.596*i,y,1.741),(2.838*i,y,2.4),.171,.213,'metal',.023)
   bar((3.621*i,y,1.612),(2.631*i,y,2.391),.125,.055,'rim',.013)
  roller(3.158*i,54.044,0,i*90)
 fbox((0,51.095,1.36),2.723,1.846,.216,'black',.048,.124)
 monitor((0,51.287,1.384),2.159,10)
 label('ENGINEERING',(0,51.219,2.155),.065,'paint',X,Z,1,tracking=.28)
 for i in [-1,1]:
  strip(i*1.248,51.211,1.361,1.474,'whiteL',True,.031)
  box((i*.634,53.189,2.393),(.857,4.593,.184),'metal',.033,.089)
  for j in range(8):
   box((i*.634,51.184+j*.566,2.307),(.663,.535,.063),'resin',.017,.104)
  for k in range(4):
   x=-.202+.11*k
   cyl((x,53.182,2.374),.049,4.654,'cu' if k==1 else 'steel',Y,12)
 box((0,53.318,2.221),(2.939,2.49,.156),'black',.034,.206)
 box((0,53.318,2.146),(2.646,2.247,.053),'iron',.022,.155)
 for i in [-1,1]:
  ceilinglight(i*1.116,53.32,2.137,.129,1.974,'whiteL',19,CW)
  ceilinglight(0,53.319+.928*i,2.137,1.791,.09,'softL',9,DAY)
 light('Telemetry',(0,51.402,1.424),(0,53.313,1.732),34,COOL,2.106,1.064)
 box((0,51.277,.481),(2.368,.417,.716),'metal',.028,.062)
 for i in range(4):trim((i-1.5)*.558,51.489,.489,.549,.548,'',True)
 island()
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
