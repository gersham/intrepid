"""Compact sanitary cells with a common wet floor, recirculating shower
and vacuum toilet. Fixtures are mounted from the room side of each liner.
"""
from living import *
from atelier import limb,spun,skin,flat,facing,rounded,rect,cap,slot,aperture,knob
from atelier_mess import cham
from share import shared
import numpy as np

def toilet():
 # Cantilevered bowl, rolled ceramic lip and a low-service plinth.
 sbox((0,-.014,1.10),.656,2.148,.155,'porcelain',.081,.021)
 sbox((0,.068,1.249),.49,.42,.042,'slate',.031,.009)
 monitor((0,.103,1.291),.294,8,small=True)
 with facing((0,.089,.956)):
  skin(rect(0,0,.348,.146,.032,4),flat,.006,-.029,'slate',.004,step=.4)
  for k in (-1,1):fillet((k*.079,.013,.007),.116,.064,.008,.026,'steel',.003,5)
  plane((0,.056,.0067),X,Y,.228,.003,'tealL')
 limb([((0,.052,.296),.241,.323,.40),((0,.197,.291),.238,.296,.46),
       ((0,.372,.300),.208,.235,.48),((0,.539,.36),.171,.136,.55),
       ((0,.624,.399),.093,.061,.57)],'porcelain',X,steps=7,ends=.29,seg=7)
 seat=[(.192*x,.39+(.222 if y>0 else .184)*y) for x,y in polar(40)]
 hole=[(.114*x,.396+(.154 if y>0 else .124)*y) for x,y in polar(40)]
 def lip(u,v):return np.stack([u,v,np.full_like(u,.451)],-1)
 skin(seat,lip,.016,-.028,'milk',.007,[hole],.046,edge='milk')
 skin(hole,lip,.0,-.018,'void',.002,step=.1)
 for s in [-1,1]:
  box((s*.284,.065,1.678),(.007,.011,.557),'softL')
  cap((s*.277,.086,.778),.012)
 wallGrille(0,.055,1.877,.345,.135,6)

def rose():
 # Twin-tap temperature mixer, sliding rail and a milled shower rose.
 sbox((0,0,1.197),.737,2.174,.058,'resin',.048,.008)
 sbox((0,.038,1.33),.325,1.753,.032,'slate',.035,.006)
 for k in (-1,1):
  strip(k*.319,.033,1.388,1.803,'softL',True,.013)
  knob((k*.085,.072,1.136),.037,.042,Y,'steel','nickel','paint',24,k*.83)
  box((k*.085,.115,1.181),(.026,.005,.004),'cyanL' if k<0 else 'amberL')
 grab(.227,.102,1.39,.606,'nickel')
 limb([((0,.057,2.224),.039,.041,.45),((0,.233,2.25),.026,.024,.53),((0,.445,2.197),.043,.041,.52)],'nickel',X,steps=6)
 lathe((0,.445,2.167),[(0,.131),(.005,.139),(.015,.139),(.024,.112),(.039,.03)],'nickel',n=40)
 ring((0,.445,2.166),.129,.122,.003,'softL',Z,40)
 for rad,count in ((.045,8),(.093,16)):
  for u,v in polar(count):cyl((u*rad,.445+v*rad,2.166),.004,.004,'black',Z,6)
 sbox((0,.061,.963),.157,.069,.015,'black',.013,.002)
 indicator(0,.068,.964,'tealL',.086)

def tray(w,d):
 fillet((0,0,.014),w,d,.029,.069,'slate',.008)
 fillet((0,0,.029),w-.037,d-.037,.013,.056,'iron',.004)
 for i in range(8):
  x=(i-3.5)*(w-.11)/8
  fillet((x,0,.041),(w-.11)/8-.009,d-.125,.018,.023,'wall2',.005,3)
 x,y=w*.298,d*.286
 cyl((x,y,.052),.068,.008,'steel',Z,24,.002)
 ring((x,y,.056),.067,.06,.004,'nickel',Z,24)
 for k in range(-2,3):box((x,y+.016*k,.057),(.088-.008*abs(k),.008,.003),'black',.001)

def vanity(w=.487):
 # Compact basin on a shallow marine cabinet. The mirror and diffused cove
 # are part of the same installation and remain clear of the door pocket.
 sbox((0,.111,.56),w,.549,.236,'joinery',.042,.014)
 fillet((0,.149,.849),w+.023,.319,.059,.047,'porcelain',.015)
 sink(0,.158,.875,w-.114,.229)
 sbox((0,.015,1.596),w-.01,.855,.079,'slate',.066,.014)
 sbox((0,.059,1.595),w-.054,.811,.017,'mirror',.051,.005)
 for q in (-1,1):strip(q*(w/2-.034),.061,1.597,.665,'whiteL',True,.011)
 box((0,.238,.697),(.155,.017,.017),'slate',.003)
 for j in range(4):box((0,.23,.375+j*.026),(w*.54,.009,.011),'iron',.003)
 light('Vanity',(0,.21,1.742),(0,.395,.836),4.2,DAY,w*.81,.068)

def private(room):
 # Local +Y points aft. The shower occupies the inboard fore corner.
 side=room['side'];x0,a,x1,b=room['ensuite'];w=x1-x0;d=b-a;centre=(x0+x1)/2
 with frame((centre*side,a,0)):
  outer=(w/2-.041)*side
  with frame((outer,d*.5,0),turn=90*side):
   sbox((0,0,1.219),d-.033,2.438,.098,'linen',.036,.007)
   sbox((0,-.053,1.23),d-.141,2.374,.023,'joinery',.043,.004)
   for s in (-1,1):box((s*(d*.5-.127),-.067,1.22),(.006,.007,1.841),'brass')
   with frame((-.541*side,.049,0)):vanity(.469)
  # Two pocket leaves sit behind the jambs when the cabin is occupied.
  cx=(1.77-centre)*side
  for s in (-1,1):
   span=w/2-.41-s*cx
   x=cx+s*(.41+span/2)
   sbox((x,d-.028,1.211),span,2.422,.094,'linen',.039,.009)
   sbox((x,d+.022,1.222),span-.025,2.24,.018,'joinery',.03,.005)
   sbox((x,d+.038,1.593),span-.094,1.216,.021,'linen',.04,.005)
   box((cx+s*.423,d-.029,1.05),(.026,.144,2.10),'rim',.005)
   box((cx+s*.445,d+.048,1.493),(.009,.009,.761),'silkL')
   box((x,d+.033,.26),(span-.055,.017,.219),'slate',.008,.016)
   for k in range(5):box((x,d+.046,.198+.03*k),(span-.119,.009,.013),'ink',.003)
   if s*side>0:
    rocker((x,d+.045,1.229),'tealL')
    grab(x+s*.069,d+.087,.852,.304,'nickel')
  sbox((cx,d-.023,2.24),.898,.353,.119,'linen',.027,.007)
  sbox((cx,d+.038,2.21),.768,.156,.024,'aniline',.019,.004)
  # The doorway carries separate cabin and shower names via gates.seal.
  box((cx,d, .019),(.822,.163,.035),'rim',.004,.012)
  # A thin return along the shower keeps spray off the WC.
  x=-.329*side
  with frame((x,.167,0)):shared('Shower mixer',rose)
  with frame((x,.687,0)):tray(.826,.993)
  with frame((.455*side,.18,0)):shared('Sanitary unit',toilet)
  box((.091*side,.408,1.191),(.021,.51,2.087),'glass',.005)
  box((.091*side,.661,1.188),(.026,.029,2.079),'nickel',.005)
  with frame((-.724*side,1.516,0),turn=-side*90):
   grab(0,.045,.973,.301,'titanium',False)
   for j in range(2):box((-.039+j*.035,.159,.832),(.211,.029,.368),'cloth',.008,.013)
  fillet((0,d/2,2.412),w-.05,d-.05,.083,.032,'slate',.006)
  ceilinglight(0,1.182,2.344,1.127,.066,'softL',13,DAY)
  light('Shower',(x,.917,2.267),(x,.597,.92),12,CW,.322,.176)

def common():
 r=SHIP['accommodation']['wc'];a,b,c=r['fore'],r['aft'],r['edge']
 sideRoom(1,a,b,'Head',(r['door'],r['clear']),deck='nonslip',outer=c)
 overhead(2.115,(a+b)/2,2.362,1.919,True)
 with frame((1.55,a+.188,0)):shared('Sanitary unit',toilet)
 with frame((1.521,b-.168,0),turn=180):
  vanity(.998)
  for j in range(2):bottle(-.413+j*.076,.229,.883,['teal','milk'][j],.151-.02*j)
 with frame((c-.172,(a+b)/2,0),turn=90):shared('Shower mixer',rose)
 with frame((c-.642,(a+b)/2,0),turn=90):tray(1.768,.943)
 for t in (-1,1):
  y=(a+b)/2+t*.688
  box((2.245,y,1.154),(.021,.488,2.188),'glass',.006,.01)
  for q in (-1,1):box((2.245,y+q*.238,1.151),(.036,.031,2.207),'nickel',.005)
  box((2.215,y-t*.233,1.27),(.006,.007,1.764),'cyanL')
  box((2.245,y,2.277),(.072,.572,.091),'iron',.013,.018)
 strip(2.791,a+.132,1.408,1.578,'whiteL',True,.018)
 light('Wash bay',(2.786,27.86,2.31),(2.693,27.967,.123),26,CW,.51,.51)
 # Service volume for bathroom utilities behind the shared head.
 part('Machinery / Water recovery')
 for j in range(3):
  x=4.044+.895*j
  for q in (-1,1):
   y=(a+b)/2+.433*q
   cyl((x,y,1.134),.364,2.073,'rim' if j else 'resin',Z,20,.041)
   for z in [.46,1.76]:ring((x,y,z),.378,.32,.093,'metal',Z,20,.006)
   cyl((x,y,2.222),.111,.106,'steel',Z,20,.009)
   hose([(x,y,2.274),(x,y,2.332),(x-.272,y,2.37),(x-.352,(a+b)/2,2.371)],.043,'cu')
  box((x,(a+b)/2,.092),(.814,1.658,.174),'iron',.023,.06)
  box((x,(a+b)/2,2.29),(.834,.093,.13),'metal',.009)
