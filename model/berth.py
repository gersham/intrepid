"""Small-scale detail for caldera 09. All deck heights here are measured from the concrete."""
from kit import *
from press import *
from interior import fbox,strip,indicator,grab,wallGrille
from shellwork import panel
from living import pad

def tanks():
 part('Outpost / Condensate station')
 # Pressure drums sit in saddles. The sight glasses, pipe collars and walkway
 # link them to a common outboard header.
 for j in range(6):
  x=32+j*7.8
  with frame((x,70,-5)):
   cyl((0,0,.39),3.575,.78,'iron',Z,28,.07)
   cyl((0,0,.77),3.623,.31,'carbon',Z,36,.056)
   for k in range(12):
    with frame(turn=k*30):
     box((0,-3.448,.56),(.425,.652,1.11),'iron',.052,.076)
     bar((0,-3.381,1.26),(0,-3.811,.39),.235,.143,'metal',.014)
   cyl((0,0,5.92),3.42,9.82,'silt' if j%3 else 'joinery',Z,64,.211)
   orb((0,0,10.62),(3.396,3.396,1.74),'silt' if j%3 else 'joinery',48,24)
   for h in [1.07,3.54,7.9,10.46]:
    cyl((0,0,h),3.487,.081,'steel',Z,48,.014)
    cyl((0,0,h+.151),3.458,.06,'rim',Z,48,.012)
   for z,h in [(8.74,.533),(9.287,.098)]:
    cyl((0,0,z),3.431,h,'orange' if j%3 else 'navy',Z,64,.016)
   for z,r,h,m in [(12.17,1.59,.173,'black'),(12.44,1.293,.486,'steel'),(12.71,1.37,.13,'rim'),(12.86,.882,.192,'orange')]:
    cyl((0,0,z),r,h,m,Z,36,.032)
   for a in [0,90,180,270]:
    with frame(turn=a):
     box((0,-3.423,6.127),(2.146,.133,2.239),'blueblk',.046,.029)
     label(str(18+j),(0,-3.494,6.37),1.076,'paint',-X,Z,1,.063)
     label(['CARBON','H2O   /   JET','H2O   /   FW'][j%3],(0,-3.503,5.525),.222,'safety',-X,Z,1,.146)
     bar((-.821,-3.513,7.347),(.821,-3.513,7.347),.113,.102,'steel',.012)
     strip(.001,-3.601,7.318,.92,'softL',False,.063)
     for s in [-1,1]:
      box((s*1.455,-3.15,6.137),(.123,.268,2.426),'rim',.019)
   with frame(turn=(j%2)*16+33):
    for n in range(2):
     dx=.338*n-.169
     rr=.096 if n else .139
     hose([(dx,-1.088,12.681),(dx,-2.945,11.93),(dx,-3.596,11.18),(dx,-3.617,8.93),
           (dx,-3.617,3.66),(dx,-3.675,2.19),(dx,-4.183,1.674),(dx,-5.111,1.674)],rr,'steel' if n else 'rim',12,6)
     for h in [2.82,4.42,7.118,10.21]:cyl((dx,-3.617,h),rr+.051,.122,'safety' if h==4.42 else 'iron',Z,16,.014)
    for h in [3.04,5.915,9.858]:
     box((0,-3.387,h),(.927,.32,.138),'iron',.025,.048)
   for y in [-3.731,-4.624]:
    box((0,y,9.834),(7.84,.149,.309),'steel',.033)
    for h in [10.469,10.973]:cyl((0,y,h),.033,7.875,'safety',X,10)
    for q in range(5):cyl((-3.881+q*1.56,y,10.39),.042,1.161,'iron',Z,10)
   box((0,-4.17,9.943),(7.798,1.141,.122),'iron',.01)
   for side in [-1,1]:
    bar((side*1.47,-3.212,8.811),(side*1.47,-4.62,9.8),.136,.171,'iron',.013)
    for y in [-5.04,-5.559]:
     with frame((side*2.66,y,1.17)):
      box((0,0,0),(.189,.159,2.336),'metal',.021)
      box((0,0,-.96),(.594,.772,.449),'iron',.026)
   for k in range(3):
    z=.939+.623*k
    cyl((0,-5.291,z),.204,7.802,'metal' if k%2 else 'navy',X,20)
    for x in [-3.5,-2.378,1.27,3.29]:cyl((x,-5.291,z),.261,.125,'safety' if k==0 else 'steel',X,16,.018)
   with frame((3.919,-2.44,0)):
    for x in [-.381,.381]:tube((x,0,.367),(x,0,11.1),.069,'iron')
    for k in range(35):cyl((0,0,.471+.301*k),.031,.743,'rim',X,10)
    for k in range(6):ring((0,-.211,4.175+1.15*k),.468,.429,.05,'safety',Z,14)
    if j%2:
     cyl((.071,.011,11.882),.055,2.64,'iron')
     orb((.071,.011,13.163),(.079,.079,.121),'redL',12,8)

def threshold():
 # Curb lights and drain grates establish a true horizon beyond the apron.
 part('Outpost / Perimeter')
 for i in [-1,1]:
  for j in range(13):
   with frame((i*64.,10.49*j-26,-5),turn=90*i):
    box((0,0,-.083),(10.217,1.22,.256),'iron',.036,.18)
    for y in [-.157,.157]:box((0,y,.139),(9.996,.173,.24),'silt',.037,.065)
    for x in [-4.5,0,4.5]:
     box((x,0,.381),(.466,.533,.762),'steel',.031,.106)
     box((x,0,.625),(.487,.562,.067),'safety',.009)
     box((x,0,.81),(.412,.391,.106),'softL',.022)
    for z in [.4,.53]:cyl((0,0,z),.043,10.48,'metal',X,10)
 for i in [-1,1]:
  for k in range(13):
   x=i*(1.34+k*4.8)
   for y in (-29,112.5):
    with frame((x,y,-5)):
     box((.92,0,.091),(4.776,.59,.247),'steel',.036)
     bar((-1.114,-.287,.179),(2.976,-.287,.179),.054,.081,'safety',.01)
     box((0,0,.38),(.733,.797,.62),'iron',.036,.158)
     box((0,0,.714),(.486,.574,.13),'warmL' if k%3 else 'redL',.032)
 # Low loading-lane lamps cast glancing light over the surface.
 for s in [-1,1]:
  for y in [17,43,66,78]:
   light('Curb light',(s*25.79,y,-4.76),(s*23.1,y+.57,-4.991),14,(.76,.836,1),1.623,.14)
   with frame((s*25.787,y,-4.906)):
    fillet((0,0,0),.413,2.012,.156,.142,'iron',.032)
    fillet((0,0,.068),.337,1.897,.116,.101,'carbon',.024)
    for k in range(3):
     fillet((0,(k-1)*.537,.132),.171,.466,.055,.029,'softL',.018)
 for s in [-1,1]:
  for j in [6,26,46,76,96]:
   for x in [8.23,15.68]:
    with frame((x*s,j,-5)):
     fillet((0,0,0),.375,1.047,.018,.041,'metal',.005)
     fillet((0,0,.007),.304,.966,.013,.026,'black',.003)
     for k in range(13):box((0,(k-6)*.073,.015),(.315,.035,.012),'steel',.002)
     for k in [-1,1]:fastener((0,.508*k,.009),Z,.009)


def terminals():
 # The two ends of the apron serve different traffic. The personnel entrance
 # faces the lift and the wider freight shutters line up with the ramp.
 for side,y in [(-1,-37),(1,120)]:
  part('Outpost / Arrivals' if side<0 else 'Outpost / Freight')
  with frame((0,y,-5),turn=0 if side<0 else 180):
   w=4.9 if side<0 else 7.4
   h=4.2 if side<0 else 7.5
   box((0,-5,h*.5+.84),(2*w+7.2,10,h+1.68),'iron',.08,.54)
   box((0,.1,h*.5),(w*2+.49,.34,h+.29),'black',.02,.12)
   for s in (-1,1):
    with frame((s*w*.5,0,0)):
     # Thick speed doors with inset rails, dark kick plates and a pair of vision slits.
     box((0,.244,h*.5),(w-.083,.179,h-.05),'silt',.031,.17)
     box((0,.347,h*.296),(w-.49,.08,h*.55),'steel',.02,.12)
     box((0,.411,.32),(w-.36,.132,.42),'iron',.025,.068)
     for k in range(1,4):
      box((0,.394,.52+k*h*.102),(w-.72,.054,.058),'iron')
     box((0,.347,h*.709),(w-.23,.075,h*.19),'carbon',.03,.197)
     for j in (-1,1):
      box((j*w*.215,.407,h*.707),(w*.38,.074,h*.12),'sensor',.016,.109)
      box((j*w*.215,.457,h*.757),(w*.355,.025,.036),'warmL')
     box((-s*(w*.5-.127),.387,h*.5),(.138,.056,h-.37),'safety',.012)
    with frame((s*(w+1.72),.23,0)):
     box((0,0,h*.5),(2.96,1.97,h+.38),'metal',.094,.38)
     box((0,.82,h*.49),(2.34,.613,h*.938),'orange',.049,.29)
     box((0,1.14,h*.602),(1.96,.188,h*.33),'iron',.024,.16)
     label('09',(0,1.242,h*.6),min(1.05,h*.229),'paint',X,Z,1,.045)
     for k in (-1,1):
      cyl((.83*k,1.234,h*.234),.077,h*.409,'iron',Z,12)
      box((1.18*k,1.035,h*.79),(.131,.12,h*.27),'softL',.012)
     for z in [.19,.77,1.06]:box((0,1.311,z),(2.148,.21,.11),'metal',.02)
    # Raised conduits go around the jambs, keeping the centreline free.
    for k in range(3):
     x=s*(w+3.54+.33*k)
     tube((x,1.079,.124),(x,1.079,h+1.4-k*.37),.121,'steel' if k==1 else 'orange',12)
     tube((x,1.079,h+1.4-k*.37),(s*17,1.079,h+1.4-k*.37),.121,'iron',12)
     for r in range(4):cyl((x,1.079,.52+r*.92),.154,.113,'metal',Z,12)
   box((0,.458,h+.996),(w*2+6.47,1.28,1.402),'metal',.042,.254)
   box((0,1.183,h+.991),(w*2+5.98,.222,1.086),'black',.026,.218)
   label('SURFACE OPERATIONS' if side<0 else 'VEHICLE TRANSFER',(0,1.306,h+.986),.552,'softL',X,Z,1,.17)
   box((0,1.19,h+1.724),(w*2+6.964,3.69,.234),'rim',.058,.27)
   for s in [-1,1]:
    box((s*(w+1.1),1.301,h+1.006),(1.914,.057,.152),'safety')
    box((s*(w*.67),2.72,h+1.526),(w*.62,.28,.14),'warmL',.019)
    bar((s*(w+2.14),1.178,h+.211),(s*(w+2.14),2.733,h+1.633),.17,.16,'iron',.018)
   # Overhead observation gallery offset to one side of the shutter.
   with frame((3.17*side,-1.968,h+1.875)):
    box((0,0,1.233),(12.52,5.352,2.48),'iron',.042,.45)
    box((0,0,2.56),(13.21,6.144,.32),'chalk',.053,.36)
    box((0,2.588,1.434),(11.68,.41,1.45),'sensor',.018,.14)
    for j in range(-4,5):
     box((j*1.24,2.83,1.431),(.086,.136,1.649),'steel',.006)
     if j<4:
      box((j*1.24+.62,2.808,1.884),(.976,.034,.164 if j%3 else .314),'warmL' if j%4 else 'softL',.01)
    for s in [-1,1]:
     box((s*6.24,.046,1.08),(.39,4.02,2.27),'orange',.027)
     cyl((s*5.98,2.114,3.394),.04,1.453,'iron')
     cyl((s*5.98,2.114,4.16),.081,.14,'redL')
   # Stepped side wings. Every third bay is a ribbed air-handling intake.
   for s in [-1,1]:
    for k in range(7):
     offset=((k*5+3*s+side)%7)/7
     b=4.355+offset*3.764+(1 if k==0 else 0)
     with frame((s*(w+7.18+k*7.194),-4.6*(k%2)-.46,0)):
      box((0,-3.79,b/2),(7.157,7.66,b),'steel' if k%2 else 'silt',.085,.391)
      box((0,-.376,b-.073),(7.168,1.269,.354),'metal',.033,.081)
      box((0,.061,b*.577),(6.39,.219,b*.38),'black',.031,.19)
      if k%3==0:
       for j in range(10):
        with frame((0,.252,b*.408+j*b*.0352),pitch=-18):
         box((0,0,0),(6.211,.23,.09),'iron',.011)
       for j in (-1,1):box((j*2,.387,b*.567),(.064,.139,b*.423),'steel')
      else:
       for j in range(-3,4):
        box((j*.888,.232,b*.57),(.797,.153,b*.277),'sensor',.024,.036)
        if (j+k)%5!=2:box((j*.888,.322,b*.647),(.568,.041,.126),'softL' if j%3==0 else 'warmL')
      for j in [-1,1]:
       box((j*3.233,.325,b/2),(.29,.671,b*.977),'iron',.056,.067)
       box((j*3.233,.667,.872),(.29,.047,.214),'safety')
      if k%3==1:
       for j in [-1,0,1]:box((1.793*j,-2.6,b+.528),(1.547,2.62,1.19),'iron',.039,.09)

