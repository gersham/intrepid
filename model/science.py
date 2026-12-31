"""Clinical equipment, survey instruments and the forward ground lift."""
from living import *
from atelier import skin,rect,flat,facing,knob,screen,spun,slot
def medcross(p,s=.318,mat='red'):
 from autodoctor import cross
 with facing(p):cross(0,0,0,s,mat)
def treatment_bed():
 """The scanner travels with the instruments on the cradle rails."""
 from autodoctor import build
 build()
def medical():
 sideRoom(-1,4,10,'Medical',(7.5,1.06),'teal','tile')
 overhead(-1.952,6.893,1.934,5.631,False)
 for x in [-1.221,-3.005]:box((x,7.33,.007),(.008,3.802,.008),'teal')
 cabinet(-1.928,4.468,1.497,'',3,.882)
 from autodoctor import headwall
 headwall()
 with frame((-2.278,6.111,0)):
  treatment_bed()
 with frame((-3.24,7.817,0),turn=-79.3):
  box((0,-.02,.053),(1.31,.305,.106),'black',.008,.037)
  box((0,0,.918),(1.423,.369,1.714),'wall',.033,.075)
  for j in range(4):trim(0,.182,.297+.186*j,1.267,.18,'')
  fbox((0,.172,1.337),1.304,.814,.092,'navy',.024,.057)
  monitor((-.157,.249,1.396),.825,9)
  light('Biometrics screen',(-.157,.304,1.396),(.738,.836,.729),5.4,(.413,.729,1),.785,.414)
  medcross((.47,.220,1.64),.07,'paint')
  strip(0,.22,1.016,1.07,'softL',False,.029)
  box((0,.287,.922),(1.363,.351,.073),'metal',.013,.046)
  for j in range(4):
   x=.412-j*.102
   ring((x,.297,.966),.038,.033,.019,'metal',Z,18,.002)
   bottle(x,.297,.9585,'milk' if j%2 else 'teal',.15,.032)
 with frame((-2.45,9.492,0),turn=180):
  lockers(0,0,4,.57,'MED',color='wall')
  medcross((-.855,.290,1.66),.06)
 with frame((-1.004,5.861,0),turn=90):
  fbox((0,-.05,1.465),1.1,.27,.09,'black',.005,.04)
  sbox((0,.03,1.465),1.20,.34,.09,'slate',.05,.012)
  medcross((-.46,.077,1.465),.09,'paint')
  label('MEDICAL',(.06,.0765,1.49),.075,'paint',X,Z,1,.2);label('TREATMENT  /  RECOVERY',(.06,.0765,1.40),.026,'sign',X,Z,1,.2);box((.06,.076,1.345),(.72,.002,.005),'tealL')
  grab(0,-.003,.923,.997,'rim',False)
def analyser(p,k):
 with frame(p):
  cyl((0,0,.053),.167,.106,'iron',Z,32,.018)
  cyl((0,0,.122),.142,.068,'rim',Z,32,.016)
  status='amberL' if k==1 else 'tealL'
  ring((0,0,.157),.130,.126,.006,status,n=32)
  cyl((0,0,.347),.125,.389,'glass',Z,28)
  for i in range(3):
   with frame(turn=i*120):
    cyl((.13,0,.343),.009,.398,'nickel',Z,10)
  # The three specimens have different bearing faces. Set each into a
  # dished support inside the illuminated ring.
  lathe((0,0,.154),[(0,.069),(.011,.069),(.022,.062),(.025,.047),(.017,.035)],'iron',n=20)
  with frame((0,0,(.258,.236,.275)[k]),roll=k*61):
   orb((.002,-.003,0),(.062,.081,.092),'rock' if k<2 else 'gold',9,6)
   orb((.022,-.019,.043),(.067,.055,.066),'dust',7,6)
  cyl((0,0,.546),.144,.067,'metal',Z,32,.008)
  cyl((0,0,.593),.101,.047,'black',Z,28,.007)
  indicator(0,.168,.066,status,.084)
def lab():
 sideRoom(1,4,10,'Survey laboratory',(7.5,1.06),'blue','walk')
 overhead(1.926,6.924,1.925,5.66,True)
 cabinet(1.996,4.539,1.55,'',3,.904,basin=(-.018,.021,.862,.43))
 fbox((2.06,4.177,1.875),1.464,.72,.22,'slate',.012,.046)
 trim(1.672,4.274,1.895,.751,.674,'',True)
 trim(2.45,4.274,1.895,.752,.674,'',True)
 strip(2.06,4.293,1.527,1.336,'whiteL',False)
 for j in range(3):bottle(1.359,4.332+.116*j,.904,'milk' if j==1 else 'teal',.164+.031*j,.038)
 with frame((2.679,6.868,0),turn=90):
  cabinet(0,0,3.475,None,7,.876,'rim')
  box((0,-.281,1.597),(3.441,.172,1.36),'resin',.021,.083)
  for j in range(3):
   x=-1.294+j*.506
   analyser((x,.035,.876),j)
   # The ram and the cell share a centreline. Roll the casing over the
   # top of the ram and terminate the feed in a ferrule on the shoulder.
   with facing((x,-.217,1.725)):
    spun((0,0,0),.477,.29,[(0,.012,.048),(.032,0,.056),(.24,0,.056),
         (.297,.008,.048),(.318,.022,.041),(.322,.029,.034)],'metal',4)
    fillet((0,0,.323),.349,.115,.009,.021,'iron',.003,3)
    label('SMP  0'+str(j+1),(-.03,0,.329),.030,'paint',X,Y,1)
    plane((.12,0,.329),X,Y,.046,.006,'amberL' if j==1 else 'tealL')
   lathe((x,.035,1.484),[(0,.063),(.008,.073),(.02,.073),(.025,.059),
         (.085,.059),(.09,.075),(.111,.075)],'nickel',n=24)
   cyl((x,-.002,1.879),.033,.029,'rim',Z,16,.003)
   hose([(x,-.207,1.978),(x,-.08,1.978),(x,-.013,1.952),(x,-.002,1.881)],.018,'rubber')
  for i in range(2):
   x=.467+.736*i
   # The bottom row of keys sits just above the highest sample cap.
   monitor((x,-.133,1.81),.656,6 if not i else 11)
   fbox((x,-.137,1.32),.716,.479,.13,'metal',.024,.048)
   with facing((x,-.0715,1.32)):
    # Keep the full 16:9 readouts, including the header and soft keys.
    skin(rect(0,0,.66,.42,.03,4),flat,.006,-.01,'slate',.003,
         [slot(s*.278,.054,.18,.014,pi/2) for s in (-1,1)],.5)
    with frame((0,.056,.006)):
     fillet((0,0,0),.483,.282,.008,.016,'black',.002,3)
     screen(.448,.252,8 if i else 3,.004,glass=.004)
    from atelier import keyboard
    keyboard(-.13,-.142,12,4,.0235,.0235,{(1,0):'tealL',(8,0):'amberL',(10,3):'led'},.006,i+3)
    for k in range(3):knob((.10+k*.075,-.13,.006),.017,.018,turn=k*1.4)
    for k in range(3):plane((.10+k*.075,-.17,.0068),X,Y,.03,.0025,'sign')
  # All four rows clear the instrument faces. Two empty sockets show
  # the same retaining lip as the occupied ones.
  box((.856,.135,.905),(1.366,.392,.062),'black',.011,.054)
  for i in range(4):
   for j in range(4):
    x=.379+i*.314;y=.021+j*.087
    ring((x,y,.957),.042,.031,.068,'steel',Z,20,.003)
    if i==1 and j>1:continue
    cyl((x,y,1.026),.03,.183,'glass',Z,20)
    cyl((x,y,1.011),.027,.135,'cu' if j%2 else 'teal',Z,20)
    cyl((x,y,1.126),.037,.024,'milk',Z,20,.004)
  box((0,-.018,2.211),(3.51,.716,.157),'iron',.03,.106)
  strip(0,.318,2.23,3.07,'softL',False)
  light('Specimens',(0,.273,2.082),(0,0,.888),14,COOL,2.976,.229)
 with frame((2.363,9.45,0),turn=180):
  cabinet(0,0,2.299,'',4,.866,'wall2')
  fbox((.457,-.272,1.536),.69,.421,.384,'slate',.012,.045)
  monitor((.457,-.037,1.546),1.011,6)
  tablet((.413,.144,.8685),.447,11,-8)
  for j in range(2):
   x=-.826+.489*j
   cyl((x,0,1.052),.197,.372,'metal',Z,40,.021)
   cyl((x,0,1.235),.184,.11,'black',Z,40,.017)
   ring((x,0,1.2915),.146,.141,.006,'cyanL',n=48)
   fbox((x,.192,1.069),.286,.183,.036,'resin',.012,.028)
   label('C-'+str(19+j),(x,.212,1.072),.038,'paint',X,Z,1)
  fbox((-.559,-.308,1.882),.978,.6,.316,'black',.009,.042)
  trim(-.559,-.145,1.882,1.062,.684,'CRYO',True)
 with frame((1.001,5.664,0),turn=-90):
  fbox((0,-.05,1.49),1.30,.29,.09,'black',.005,.04)
  sbox((0,.03,1.49),1.40,.36,.09,'slate',.05,.012)
  label('SURVEY',(0,.0765,1.53),.09,'paint',X,Z,1,.2)
  label('FIELD   /   SCIENCES',(0,.0765,1.425),.03,'sign',X,Z,1,.2);box((0,.076,1.37),(1.1,.002,.005),'blueL')
  grab(0,-.003,.816,1.113,'rim',False)
def lift():
 import drop
 drop.build()
