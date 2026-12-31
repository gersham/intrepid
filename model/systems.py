"""Data processing, jump coil and two vertical field-induced matter converters."""
from eva import partition
from interior import *
from command import switches
from share import shared

def rack(num):
 """Data node: slim sleds behind a flush frame, with one full-width panel at eye level."""
 def slot(x,y,z,w,h):
  # Opaque punched slots. Only the dark face is visible on a closed sled.
  plate([(x-w/2,y,z-h/2),(x+w/2,y,z-h/2),(x+w/2,y,z+h/2),(x-w/2,y,z+h/2)],'void',0,normal=Y)
 box((0,-.02,1.181),(.967,.80,2.248),'carbon',.02,.03)
 for i in [-1,1]:
  sbox((.458*i,.40,1.189),.052,2.268,.10,'metal',.014,.006)
  box((.4555*i,.4515,1.19),(.004,.003,1.95),'steel')
 for z,h in [(.125,.17),(2.17,.17)]:
  sbox((0,.405,z),.86,h,.085,'iron',.018,.006)
 label('NODE  '+str(num).zfill(2),(-.30,.4495,2.17),.045,'paint',X,Z,1)
 indicator(.27,.4425,2.17,'tealL' if num%5 else 'amberL',.10)
 # Only the slots above the common toe rail are exposed.
 for k in range(4):slot(0,.450,.149+.0125*k,.62,.005)
 rng=Random(num*7)
 z=.235
 while z<2.06:
  if abs(z-1.0)<.02:
   monitor((0,.424,1.248),.80,[6,3,8,2,7,10][num%6],small=True);z=1.5;continue
  h=.088
  if z+h>1.0-.001 and z<1.0:z=1.0;continue
  c=z+h/2;kind=rng.randrange(4)
  fbox((0,.412,c),.85,h-.008,.055,['resin','iron','resin','steel'][kind],.003,.007)
  for s in (-1,1):
   box((s*.392,.4445,c),(.014,.014,.056),'black',.003);fastener((s*.418,.4405,c),Y,.0045)
  if kind<2:
   # Ventilated sled: slotted face, activity lamps no bigger than they need to be.
   for j in range(18):slot(-.333+j*.0215,.4412,c,.0095,.05)
  elif kind==2:
   for j in range(4):
    x=-.298+j*.098
    fbox((x,.4405,c),.089,.058,.006,'black',.0015,.004)
    box((x,.444,c-.018),(.05,.0012,.003),'steel')
  else:
   for j in range(12):slot(-.337+j*.033,.4412,c-.012,.022,.018)
  # Sixteen independent data buses. Stagger the pulses between adjacent
  # sockets. A solid link lamp keeps dark sleds legible between bursts.
  fbox((.231,.443,c),.291,.062,.008,'void',.001,.005)
  for j in range(10):
   m='busLed'+str((num*7+j*5+kind+int(c*119)+rng.randrange(3))%16)
   x=.111+j*.0264
   box((x,.448,c+.012),(.014,.003,.011),m)
   if j%3!=2:box((x,.448,c-.012),(.014,.003,.008),'dim' if j%3 else 'busLed'+str(rng.randrange(16)))
  box((.07,.443,c),(.019,.009,.039),'tealL' if kind!=1 else 'amberL')
  z+=.0915
 # Individually dressed leads enter the roof through one strain relief.
 box((-.298,-.291,2.419),(.332,.120,.176),'iron',.005,.017)
 for j in range(4):
  x=.239-.08*j
  hose([(x,.32,2.238),(x,.40,2.373),(x-.13,.36,2.412),(x-.374,.085,2.423),
        (x-.417,-.248,2.420)],.0165,'cu' if j==0 else 'black',8,3)
  cyl((x-.417,-.224,2.420),.026,.032,'steel',Y,8)
def avionics():
 part('Crew deck / Avionics')
 roomdeck(-3.8,3.8,34.4,38,'deck',True)
 wall((-3.8,34.4),(3.8,34.4),dark=True,thin=True)
 wall((3.8,38),(-3.8,38),dark=True,thin=True)
 for i in [-1,1]:partition(i*3.8,34.4,38,[(36.2,1.15)],-i)
 for j in range(2):
  with frame((0,35.019+2.364*j,0),turn=180*j):
   for k in range(6):
    with frame((-2.775+k*1.1,0,0)):rack(j*6+k+1)
   # Extend the lower extrusion to the deck. Keep the illuminated trim
   # and the upper bearing surface at their existing heights.
   for z,centre,h in [(.077,.0675,.135),(2.284,2.284,.116)]:
    box((0,.025,centre),(6.72,.961,h),'steel',.023,.072)
    box((0,.5075,z),(6.361,.006,.007),'cyanL' if z<1 else 'softL')
   for k in range(3):
    x=(k-1)*2.18
    ceilinglight(x,.722,2.301,1.658,.106,'softL',11,CW if j else COOL)
 # Both banks share the same cable tray. Lay the lines on one pitch so
 # the innermost pipes of the opposing racks cannot interpenetrate.
 for i in range(6):
  y=36.2+(i-2.5)*.125
  cyl((0,y,2.392),.05,7.15,'steel' if i%2 else 'cu',X,12)
 for x in (-3.548,0,3.548):
  box((x,36.2,2.418),(.096,.847,.174),'iron',.006,.019)
 for z in [34.773,37.644]:box((0,z,.011),(7.12,.012,.009),'orange')
 box((0,36.2,.013),(7.5,.866,.021),'grip',.008,.048)
 for i in [-1,1]:box((0,36.2+.402*i,.026),(7.444,.023,.01),'rim',.003)
 for k in range(7):
  x=(k-3)*1.087
  box((x,36.2,2.267),(.115,1.518,.106),'iron',.017,.029)
  if k%2:
   hose([(x-.368,36.1375,2.391),(x-.218,36.226,2.209),(x+.304,36.161,2.171),
         (x+.575,35.954,2.226),(x+.626,35.8875,2.386)],.028,'rubber')
   for dx,y in ((-.368,36.1375),(.626,35.8875)):
    box((x+dx,y,2.345),(.104,.109,.111),'steel',.006,.013)
def manifold(r,z,heat=False):
 cyl((0,0,z),r,.336,'iron',Z,32,.026)
 ring((0,0,z),r+.061,r-.072,.103,'amberL' if heat else 'cyanL',Z,40,.013)
 for j in range(16):
  with frame(turn=j*22.5):
   box((r,0,z),(.252,.151,.355),'metal',.022,.031)
   box((r+.135,0,z),(.061,.079,.193),'titanium',.009)
def coil(jump):
 r=1.311 if not jump else 2.222
 floor=SPEC['machinerySpan']['bottom'];top=SPEC['machinerySpan']['top']
 # Keep the full-depth end bells inside the pressure skin. The central
 # contact is the deepest piece, 246 mm either side of its mounting plane.
 # Leave a clear transfer pocket beneath both plants for the diamond cartridges.
 for z in [floor+.461,top-.257]:
  cyl((0,0,z),r*.989,.243,'metal',Z,32,.025)
  ring((0,0,z),r*.92,r*.727,.329,'steel',n=32,bv=.019)
  cyl((0,0,z),r*.531,.434,'iron',Z,24,.019)
  ring((0,0,z),r*.416,r*.341,.475,'cu',n=32,bv=.016)
  cyl((0,0,z),r*.309,.492,'black',Z,16,.013)
 cyl((0,0,1.25),r*.789,7.906,'steel',Z,32,.029)
 for j in range(16):
  with frame(turn=j*22.5):
   box((r*.76,0,1.25),(.229,.157,7.611),'led' if jump else 'goldL',.022,.048)
   if not j%2:box((r*.78,.197,1.25),(.144,.146,7.34),'titanium',.029,.039)
 for j in range(5):
  z=-2.127+j*1.686
  with frame((0,0,z)):shared('Jump manifold' if jump else 'Reactor manifold',lambda:manifold(r,0,not jump))
  for k in [-1,1]:
   ring((0,0,z+k*.314),r*.95,r*.842,.126,'cu' if jump else 'ceramic2',Z,40,.017)
   ring((0,0,z+k*.472),r*.95,r*.842,.074,'titanium',Z,40,.012)
  if j<4:
   for t in range(12):
    with frame(turn=30*t):
     with frame((r*.96,0,z+.841),pitch=19*(-1)**j):
      box((0,0,0),(.149,r*.234,.733),'metal',.039,.05)
      box((.071,0,0),(.09,r*.136,.554),'black',.019,.032)
      box((.122,0,0),(.023,r*.069,.427),'dim' if jump else 'amberL',.006)
 for j in range(12):
  with frame(turn=j*30):
   cyl((r+.104,0,1.25),.08,7.937,'metal',Z,12)
   for z in [4.784,-2.358]:
    bar((r+.104,0,z),(r-.274,0,z+.3),.149,.124,'metal',.018)
def shroud(w,n,heat=False):
 for j in range(n):
  x=w*((j+.5)/n-.5);u=w/n
  for h in range(3):
   z=-1.402+h*2.655
   fbox((x,0,z),u-.031,2.528,.138,'iron',.021,.098)
   fbox((x,.068,z),u-.096,2.139,.109,'metal',.021,.062)
   fbox((x,.124,z),u-.203,1.798,.033,'black',.009,.075)
   m=9 if h!=1 else 25;q=1.6/m
   for k in range(m):
    with frame((x,.128,z-.8+(k+.5)*q),pitch=34):
     box((0,0,0),(u-.255,.050 if h==1 else .093,.012 if h==1 else .08),'silt' if h!=1 else 'steel',.0025 if h==1 else .013)
   if h==1:
    # Eye level: a rolled frame around the vanes and captive quarter-turn fixings.
    for a,b,c,d in ((0,.86,u-.21,.05),(0,-.86,u-.21,.05)):sbox((x+a,.139,z+b),c,d,.03,'metal',.012,.004)
    for a in (-1,1):
     sbox((x+a*(u*.5-.125),.139,z),.036,1.76,.03,'metal',.012,.004)
     for b in (-.86,0,.86):fastener((x+a*(u*.5-.125),.156,z+b),Y,.009)
   for k in [-1,1]:
    box((x+(u*.5-.064)*k,.117,z),(.018,.034,1.876),'brass' if heat else 'steel',.005)
    box((x,.105,z+1.149*k),(u*.57,.066,.007),'goldL' if heat else 'cyanL')
def console(key,x,w=.973):
 # The cabinet fits behind the plane of the existing raised shroud rails.
 # Controls and glass share a sealed face instead of narrowing the service run.
 with frame((x,.164,1.426)):
  h=w*9/16
  fbox((0,0,0),w+.125,h+.266,.054,'navy',.012,.043)
  monitor((0,.055,.041),w,key,small=True)
  y=-h*.5-.046
  for j in range(4):
   sbox((-.365*w+.149*j,.046,y),.115,.067,.03,'black',.011,.003)
   box((-.365*w+.149*j,.062,y+.017),(.062,.004,.009),'tealL' if j==0 else 'steel')
  label('TEST   /   '+('FIELD' if key=='jump' else 'OUTPUT'),(.302*w,.031,y),.027,'paint',X,Z,1,.139,.29)
  for i in (-1,1):
   for j in (-1,1):screw(i*(w*.5+.043),.03,j*(h*.5+.097),.009)
  light('Instrument hood',(0,.083,.091),(0,.357,-.116),1.61,COOL,w*.77,h*.66)

def major():
 # The extra fore crossing leaves the full-height machinery blocks intact.
 with frame((0,SPEC['stations'][9]-44,0)):_power_train()

def _power_train():
 part('Machinery / Jump drive')
 with frame((0,40.6,0)):
  coil(True)
  for i in [-1,1]:
   with frame((i*3.29,0,0),turn=i*-90):
    # Stop the outboard shroud inside the rising ventral chine.
    box((0,0,1.354),(4.969,.731,7.846),'black',.105,.16)
    for j in range(6):
     x=(j-2.5)*.795
     cyl((x,-.364,1.335),.191,7.807,'cu',Z,12,.015)
     for k in range(7):
      box((x,-.36,-2.151+k*1.124),(.649,.469,.249),'iron',.03,.061)
   with frame((0,i*2.331,0),turn=180 if i<0 else 0):
    shared('Jump shroud',lambda:shroud(7.354,8))
    for z in [-2.586,-.032,2.618,5.136]:
     box((0,0,z),(7.459,.47,.161),'steel',.026,.026)
    if i<0:console('jump',0,1.234)
    if i>0:
     console('jump',-2.136,1.026)
     fbox((0,.196,1.416),2.949,.709,.118,'black',.019,.069)
     label("JUMP    /    %d C"%SPEC['systems']['jump']['ratingC'],(-.0,.257,1.487),.105,'paint',X,Z,1)
     label('GRAVITY  INTERLOCK',(0,.257,1.33),.036,'safety',X,Z,1)
     for j in [-1,1]:strip(1.55*j,.19,1.421,.56,'cyanL',True,.012)
 for i in [-1,1]:
  part('Machinery / Power plant '+('01' if i<0 else '02'))
  with frame((i*2.1,46.6,0)):
   shared('Reactor coil',lambda:coil(False))
   for j in [-1,1]:
    with frame((0,2.328*j,0),turn=0 if j>0 else 180):
     box((0,-.099,1.25),(2.5,.428,8.178),'iron',.071,.151)
     shared('Reactor shroud',lambda:shroud(2.576,3,True))
     console('plant'+('P' if i<0 else 'S'),0,1.064)
     for k in [-1,1]:
      for z in range(-2,5,2):
       hose([(1.171*k,-.174,z),(1.364*k,-.628,z),(1.35*k,-1.206,z+.34),
             (1.092*k,-1.496,z+.683),(.764*k,-1.716,z+.736)],.092,'cu',10,3)
   with frame((-1.471*i,0,0),turn=i*90):
    for j in range(4):
     x=(j-1.5)*1.247
     box((x,0,1.245),(1.177,.153,7.976),'iron',.063,.073)
     for k in (-1,1):
      cyl((x+k*.471,.096,1.245),.069,7.91,'cu' if k>0 else 'metal',Z,12)
     for z in [-1.356,1.24,3.891]:
      for k in [-1,1]:
       for l in [-1,1]:cyl((x+.471*k,.096,z+l*.732),.087,.084,'black',Z,12)
      fbox((x,.068,z),.779,2.314,.109,'navy',.021,.107)
      for k in [-1,1]:wallGrille(x,.127,z+.687*k,.579,.543,8)
      if z==1.24:
       if j==1:monitor((x,.159,z),.572,'plant'+('P' if i<0 else 'S'),small=True)
       else:
        label('P'+str(1 if i<0 else 2)+'  /  '+str(1+j),(x,.131,z+.097),.062,'paint',X,Z,1)
        indicator(x,.141,z-.083,'amberL',.12)
      box((x,.12,z-1.108),(.618,.03,.008),'amberL')
   part('Machinery / Power plant '+('01' if i<0 else '02')+' / Side casing')
   for j in [-1,1]:
    x=1.487*i
    # Keep the upper lip at the overhaul deck, with a shorter skirt
    # over the sloping pressure wall outside each reactor.
    box((x,j*1.252,1.456),(.292,2.469,7.925),'carbon',.052,.097)
 part('Crew deck / Service runs')
 import grating
 grating.service_floor()
 for y in (37.6,43.6,49.6):
  for x in [-2.644,0,2.644]:
   ceilinglight(x,y,2.369,.823,.127,'softL',17,COOL if y<44 else WW)
 for i in [-1,1]:
  for k in range(3):tube((i*(.127+.104*k),43.758,2.376),(i*(.127+.104*k),49.443,2.376),.043,'metal' if k else 'cu',12)
  for y in (43.813,49.388):box((i*.231,y,2.412),(.321,.117,.185),'iron',.006,.018)
 for j in range(4):
  ceilinglight(0,44.623+j*1.286,2.231,.086,.714,'softL',9,WW if j%2 else CW)
  box((0,44.623+j*1.286,2.344),(.843,1.131,.122),'iron',.01,.066)

