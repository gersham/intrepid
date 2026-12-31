"""Clinical equipment, survey instruments and the forward ground lift."""
from living import *
from atelier import skin,rect,flat,facing,knob
def screen_(w,h,key):
 from atelier import screen
 screen(w,h,key,.004,glass=.004,uv=(0,.30,1,.80))
def medcross(p,s=.318,mat='red'):
 x,y,z=p
 for j in range(2):box((x,y+j*.003,z),((s/3 if j else s),.017,(s if j else s/3)),mat,.005)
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
  box((0,0,.918),(1.423,.369,1.714),'wall',.033,.075)
  for j in range(4):trim(0,.182,.297+.186*j,1.267,.18,'')
  fbox((0,.172,1.337),1.304,.814,.092,'navy',.024,.057)
  monitor((-.157,.249,1.396),.825,9)
  light('Biometrics screen',(-.157,.304,1.396),(.738,.836,.729),5.4,(.413,.729,1),.785,.414)
  medcross((.47,.226,1.64),.07,'paint')
  strip(0,.22,1.016,1.07,'softL',False,.029)
  box((0,.287,.922),(1.363,.351,.073),'metal',.013,.046)
  for j in range(4):bottle(.412-j*.102,.297,.962,'milk' if j%2 else 'teal',.15,.032)
 with frame((-2.45,9.492,0),turn=180):
  lockers(0,0,4,.57,'MED',color='wall')
  medcross((-.852,.376,1.66),.06)
 with frame((-1.004,5.861,0),turn=90):
  sbox((0,.03,1.465),1.20,.34,.09,'slate',.05,.012)
  medcross((-.46,.078,1.465),.09,'paint')
  label('MEDICAL',(.06,.0765,1.49),.075,'paint',X,Z,1,.2);label('TREATMENT  /  RECOVERY',(.06,.0765,1.40),.026,'sign',X,Z,1,.2);box((.06,.076,1.345),(.72,.002,.005),'tealL')
  grab(0,.015,.923,.997,'rim',False)
def analyser(p,k):
 with frame(p):
  cyl((0,0,.054),.167,.104,'iron',Z,40,.018)
  cyl((0,0,.122),.142,.068,'rim',Z,40,.016)
  ring((0,0,.158),.130,.126,.004,'tealL' if k!=1 else 'amberL',n=48)
  cyl((0,0,.347),.125,.389,'glass',Z,28)
  for i in range(3):
   with frame(turn=i*120):
    cyl((.13,0,.343),.009,.398,'nickel',Z,10)
  with frame((0,0,.267),roll=k*61):
   orb((.002,-.003,0),(.062,.081,.092),'rock' if k<2 else 'gold',9,6)
   orb((.022,-.019,.043),(.067,.055,.066),'dust',7,6)
  cyl((0,0,.546),.144,.067,'metal',Z,40,.008)
  cyl((0,0,.593),.101,.047,'black',Z,40,.007)
  indicator(0,.168,.066,'tealL',.084)
def lab():
 sideRoom(1,4,10,'Survey laboratory',(7.5,1.06),'blue','walk')
 overhead(1.926,6.924,1.925,5.66,True)
 cabinet(1.996,4.539,1.55,'',3,.904)
 sink(1.978,4.56,.904,.862)
 trim(1.672,4.274,1.895,.751,.674,'',True)
 trim(2.45,4.274,1.895,.752,.674,'',True)
 strip(1.959,4.344,1.527,1.336,'whiteL',False)
 for j in range(3):bottle(1.359,4.332+.116*j,.909,'milk' if j==1 else 'teal',.164+.031*j,.038)
 with frame((2.679,6.868,0),turn=90):
  cabinet(0,0,3.475,None,7,.876,'rim')
  box((0,-.281,1.597),(3.441,.172,1.36),'resin',.021,.083)
  for j in range(3):
   x=-1.294+j*.506
   analyser((x,.035,.875),j)
   fbox((x,-.166,1.725),.477,.29,.173,'metal',.015,.056)
   label('SMP  0'+str(j+1),(x,-.066,1.727),.030,'paint',X,Z,1)
   cyl((x,-.036,1.521),.067,.124,'nickel',Z,40,.01)
   hose([(x,-.215,1.954),(x+.038,.096,1.981),(x+.051,.095,1.813)],.018,'rubber')
  for i in range(2):
   x=.467+.736*i
   monitor((x,-.133,1.787),.656,6 if not i else 11)
   fbox((x,-.137,1.256),.716,.479,.13,'metal',.024,.048)
   with facing((x,-.0715,1.256)):
    # Instrument module: paired readouts over one keypad and a row of encoders.
    skin(rect(0,0,.66,.42,.03,4),flat,.006,-.01,'slate',.003,step=.5)
    with frame((0,.085,.006)):fillet((0,0,0),.60,.19,.008,.012,'black',.002,3);screen_(.57,.16,8 if i else 3)
    from atelier import keyboard
    keyboard(-.13,-.10,12,4,.0235,.0235,{(1,0):'tealL',(8,0):'amberL',(10,3):'led'},.006,i+3)
    for k in range(3):knob((.10+k*.075,-.085,.006),.017,.018,turn=k*1.4)
    for k in range(3):plane((.10+k*.075,-.125,.0068),X,Y,.03,.0025,'sign')
  box((.856,.016,.905),(1.366,.476,.062),'black',.011,.054)
  for i in range(4):
   for j in range(4):
    x=.379+i*.314;y=-.143+j*.101
    cyl((x,y,.957),.047,.068,'steel',Z,40,.007)
    if i==1 and j>1:continue
    cyl((x,y,1.039),.03,.157,'glass',Z,40)
    cyl((x,y,1.018),.027,.121,'cu' if j%2 else 'teal',Z,40)
    cyl((x,y,1.126),.037,.024,'milk',Z,40,.004)
  box((0,-.018,2.211),(3.51,.716,.157),'iron',.03,.106)
  strip(0,.318,2.23,3.07,'softL',False)
  light('Specimens',(0,.273,2.082),(0,0,.888),14,COOL,2.976,.229)
 with frame((2.363,9.45,0),turn=180):
  cabinet(0,0,2.299,'',4,.866,'wall2')
  monitor((.457,-.037,1.546),1.011,6)
  tablet((.413,.193,.878),.447,11,-8)
  for j in range(2):
   x=-.826+.489*j
   cyl((x,0,1.056),.197,.367,'metal',Z,40,.021)
   cyl((x,0,1.235),.184,.11,'black',Z,40,.017)
   ring((x,0,1.2915),.146,.141,.006,'cyanL',n=48)
   fbox((x,.192,1.069),.286,.183,.036,'resin',.012,.028)
   label('C-'+str(19+j),(x,.219,1.072),.038,'paint',X,Z,1)
  trim(-.559,-.145,1.882,1.062,.684,'CRYO',True)
 with frame((1.001,5.664,0),turn=-90):
  sbox((0,.03,1.49),1.40,.36,.09,'slate',.05,.012)
  label('SURVEY',(0,.0765,1.53),.09,'paint',X,Z,1,.2)
  label('FIELD   /   SCIENCES',(0,.0765,1.425),.03,'sign',X,Z,1,.2);box((0,.076,1.37),(1.1,.002,.005),'blueL')
  grab(0,.023,.816,1.113,'rim',False)
def lift():
 import drop
 drop.build()
