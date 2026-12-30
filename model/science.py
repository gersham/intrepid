"""Clinical equipment, survey instruments and the forward ground lift."""
from living import *
import numpy as np
from atelier import limb,cushion,skin,spun,rounded,rect,flat,facing,cap,knob,ease,slot,aperture
def screen_(w,h,key):
 from atelier import screen
 screen(w,h,key,.004,glass=.004,uv=(0,.30,1,.80))
def medcross(p,s=.318,mat='red'):
 x,y,z=p
 for j in range(2):box((x,y+j*.003,z),((s/3 if j else s),.017,(s if j else s/3)),mat,.005)
def pendant(p):
 """Two-joint surgical lamp on slender cast arms."""
 with frame(p):
  lathe((0,0,2.30),[(0,.07),(.03,.085),(.12,.12),(.19,.13)],'iron',n=40)
  for a,b,z in [((0,0),(.54,.216),2.262),((.54,.216),(.78,-.238),2.222)]:
   limb([((*a,z),.085,.05,.45),((*lerp(V(a),V(b),.5),z+.006),.058,.042,.45),((*b,z),.08,.05,.45)],'wall',Z if False else X,steps=6,ends=.4)
   lathe((*b,z-.045),[(0,.034),(.006,.040),(.084,.040),(.09,.034)],'steel',n=30)
  tube((.78,-.238,2.0),(.78,-.238,2.2),.017,'steel',20)
  with frame((.78,-.238,1.975),pitch=24,roll=-7):
   lathe((0,0,-.06),[(0,.325),(.010,.337),(.03,.338),(.055,.30),(.075,.20),(.086,.08)],'porcelain',n=56)
   cyl((0,0,-.0605),.318,.003,'black',Z,56);ring((0,0,-.0625),.309,.304,.002,'softL',Z,56)
   for j in range(7):
    with frame(turn=j*360/7):
     lathe((.185,0,-.063),[(0,.066),(-.004,.066),(-.006,.062),(-.001,.057)],'steel',n=32,cap=False);cyl((.185,0,-.0645),.054,.003,'whiteL',Z,28)
   tube((0,0,-.06),(0,0,-.17),.017,'rubber',20,.021)
   light('Diagnostic',(0,0,-.136),(0,0,-1),14,DAY,.454)
def treatment_bed():
 """Powered treatment couch: one articulated cushion sheet on a single waisted column."""
 spun((0,.05,0),.66,1.34,[(0,.012,.13),(.02,.0,.14),(.055,.0,.14),(.085,.02,.13),(.10,.07,.10)],'iron',8)
 limb([((0,.05,.08),.40,.62,.35),((0,.05,.20),.24,.40,.42),((0,.05,.42),.22,.36,.42),((0,.05,.60),.42,.80,.3),((0,.05,.66),.52,1.2,.25)],'slate',X,steps=6,ends=.03,seg=5)
 back=lambda v:.40*np.maximum(0,-(v+.32))**1.25*(1-np.exp(-np.maximum(0,-(v+.32))/.12))
 base=lambda u,v:np.stack([u,v,.735+back(v)-.012*np.exp(-(u/.2)**2)],-1)
 o=rounded([(-.36,-1.10),(.36,-1.10),(.43,-.95),(.43,1.0),(.36,1.12),(-.36,1.12),(-.43,1.0),(-.43,-.95)],.07,5)
 skin(o,base,.0,-.055,'porcelain',.012,step=.05,edge='slate')
 for a,b,r in [(-1.07,-.335,.05),(-.325,.36,.03),(.37,1.09,.05)]:
  m=.355;w=[(-m,a),(m,a),(m,b),(-m,b)];cushion(rounded(w,r),base,.062,'cushion',.03,.008,[[(-m,lerp(a,b,.5)),(m,lerp(a,b,.5))]],.008,.010,.028,welt='strapwelt')
 with frame((0,-.86,1.04),pitch=-19):pad((0,0,0),.50,.30,.10,'cloth',.55,.006,40,18)
 for k in range(2):fillet((0,.80,.822+.028*k),.56-.02*k,.34,.026,.012,'bedding' if k else 'cloth',.011,3)
 for s in (-1,1):
  # Folding side rails, one per section.
  for a,b in ((-.62,-.06),(.08,.62)):
   hose([(s*.445,a+.05,.70),(s*.452,a,.80),(s*.452,a+.03,.965),(s*.452,a+.10,.985),(s*.452,b-.10,.985),(s*.452,b-.03,.965),(s*.452,b,.80),(s*.445,b-.05,.70)],.0125,'steel',12,5)
   bar((s*.452,a+.02,.88),(s*.452,b-.02,.88),.010,.012,'steel',.004)
  bar((s*.4345,-.30,.705),(s*.4345,.95,.705),.003,.005,'tealL')
  for y in (-.3,.35,.9):cap((s*.431,y,.688),.007,X*s)
 with frame((0,1.135,.80)):
  sbox((0,0,0),.80,.21,.034,'porcelain',.05,.012)
  sbox((0,.018,.0),.24,.055,.004,'slate',.012,.001)
  label('MED   01',(.012,.0206,0),.024,'paint',X,Z,1,.2);medcross((-.083,.0205,0),.026)
 with frame((.10,1.14,.93)):bar((-.42,0,0),(.22,0,0),.020,.022,'steel',.008)
def medical():
 sideRoom(-1,4,10,'Medical',(7.5,1.06),'teal','tile')
 overhead(-1.952,6.893,1.934,5.631,True)
 for x in [-1.221,-3.005]:box((x,7.33,.007),(.008,3.802,.008),'teal')
 cabinet(-1.928,4.468,1.497,'',3,.882)
 monitor((-1.942,4.302,1.599),1.263,9)
 medcross((-1.96,4.227,2.13),.10)
 for i in [-1,1]:strip(-1.947+i*.787,4.224,1.54,1.126,'whiteL',True,.031)
 with frame((-2.278,6.111,0)):
  treatment_bed()
  limb([((.40,.40,.66),.05,.045,.4),((.56,.44,.72),.04,.036,.45),((.62,.47,.92),.034,.032,.45),((.632,.482,1.10),.04,.036,.45)],'steel',Y,steps=6)
  with frame((.628,.485,1.147),turn=-16):
   monitor((0,0,0),.452,9,tilt=31,small=True)
 pendant((-2.986,5.847,0))
 with frame((-3.24,7.817,0),turn=-79.3):
  box((0,0,.918),(1.423,.369,1.714),'wall',.033,.075)
  for j in range(4):trim(0,.182,.297+.186*j,1.267,.18,'')
  fbox((0,.172,1.337),1.304,.814,.092,'navy',.024,.057)
  monitor((-.157,.249,1.396),.825,9)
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
