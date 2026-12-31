"""Pressure suits, docking trunks, and the two banks of stores."""
from living import *

from atelier_suit import helmet,suit
def partition(x,a,b,holes,look=1,utility=False):
 """Finish the reverse of a corridor wall without adding a second sliding leaf."""
 pos=a
 for center,w in sorted(holes)+[(b,0)]:
  hi=center-w*.5
  if hi>pos:
   with frame((x+look*.07,(pos+hi)*.5,0),turn=-90*look):
    wallspan((pos-hi)/2,(hi-pos)/2,dark=True,utility=utility,thin=True)
    for z,h in [(.159,.318),(2.359,.282)]:
     box((0,.059,z),(hi-pos,.152,h),'metal',.014)
  if w:
   with frame((x+.087*look,center,0),turn=-90*look):
    for i in [-1,1]:
     fbox((i*(w/2+.057),.01,1.047),.109,2.091,.134,'steel',.016,.052)
     strip(i*(w/2+.057),.08,1.749,.383,'amberL',True,.010)
    fbox((0,.023,2.26),w+.233,.356,.115,'metal',.027,.087)
    # Both destinations stay visible on the common frame when the door opens.
  pos=center+w*.5
def lockdoor(i):
 # A continuous circular bore through the side armour and cabin liner.
 # The plug runs on the outer side of the liner so the dogs remain fixed.
 from atelier import facing,flat,skin,rect,lathe,limb,cap
 y=SPEC['bridge']['exitStation'];bounds=SPEC['crossroads']
 a=math.degrees(math.atan(beam(y+.5)-beam(y-.5)))
 slant=1/math.cos(radians(a));middle=(bounds['split']+bounds['lockAft'])*.5
 with frame(mirror=i):
  with frame((beam(y),y,1.25),turn=90-a):
   with facing((0,.20,0)):
    hole=[(.786*cos(t*tau/64),.786*sin(t*tau/64)) for t in range(64)]
    skin(rect((middle-y)*slant-.03,0,(bounds['lockAft']-bounds['split'])*slant,2.508,.012),flat,.092,.019,'metal',.006,[hole],.23)
    ring((0,0,.078),.837,.775,.098,'rubber',Z,64,.006)
    lathe((0,0,.074),[(0,1.015),(.035,1.015),(.055,.985),(.062,.955),(.06,.935),(.04,.93),(.04,.86),(.062,.835),(.068,.79),(.052,.775),(.02,.775)],'iron',n=72,cap=False)
    ring((0,0,.118),.898,.888,.006,'amberL',Z,72)
    for j in range(12):
     with frame(turn=j*30+15):
      limb([((0,.835,.148),.10,.05,.3),((0,.90,.165),.085,.062,.3),((0,1.02,.159),.115,.07,.3)],'metal',X,steps=4,ends=.3)
      lathe((0,.99,.181),[(0,.026),(.01,.026),(.013,.022)],'steel',n=20);cap((0,.99,.194),.010)
   for s in [-1,1]:strip(.986*s,.299,-.021,1.264,'whiteL',True,.018)
   label('EXTERIOR   /   DOCK',(0,.30,1.122),.055,'sign',X*i,Z,1)

def forward_store(i):
 side='Port' if i<0 else 'Starboard'
 part('Crew deck / '+side+' stores / Bay 01')
 a=SPEC['stations'][5];b=SPEC['crossroads']['split'];y=SPEC['crossroads']['rescue']
 f=beam(a)-.16;g=beam(b)-.16
 flatdeck([(i*5.3,a),(i*f,a),(i*g,b),(i*5.3,b)],mat='carbon')
 floorfield(*sorted([i*5.3,i*f]),a,b,mat='deck')
 prism([(i*f,a),(i*g,b),(i*f,b)],-.032,-.001,'deck')
 for station,h in [(a,f),(b,g)]:
  x1,x2=sorted([i*5.3,i*h],reverse=station==b)
  wall((x1,station),(x2,station),dark=True,utility=True)
 wall(*([(f,a),(g,b)] if i>0 else [(-g,b),(-f,a)]),dark=True,utility=True)
 partition(i*5.3,a,b,[(y,1.26)],i)
 for j in range(3):
  z=a+.674+.93*j
  with frame(((beam(z)-.558)*i,z,0),turn=(90-math.degrees(math.atan((g-f)/(b-a))))*i):
   box((0,-.141,1.202),(.895,.067,2.354),'iron',.016)
   for t in (-1,1):
    box((.413*t,.081,1.19),(.043,.236,2.304),'metal',.007)
   for k in range(3):
    height=.157+.723*k
    box((0,.043,height),(.922,.370,.054),'steel',.009,.018)
    box((0,.227,height),(.88,.012,.029),'safety')
    if j==2 and k==1:continue
    crate((0,.044,height+.031),.743,.318,.546,['olive','navy','slate'][(j+k)%3],side[0]+'1-'+str(1+j*3+k))
 ceilinglight(i*5.864,(a+b)/2,2.339,.18,1.626,'softL',21,WW)
 with frame((i*6.03,b-.179,0),turn=180):
  sbox((0,0,1.543),.834,.4,.072,'black',.026,.005)
  label('STORE   '+side[0]+'1',(0,.039,1.551),.089,'paint',X,Z,1,.125,.743)
  grab(0,.038,1.138,.662,'safety',False)

def ready(i):
 side='Port' if i<0 else 'Starboard'
 c=SPEC['crossroads']
 a,b=c['split'],c['lockAft']
 y=SPEC['bridge']['exitStation'];f=beam(a)-.16;g=beam(b)-.16
 part('Crew deck / '+side+' EVA / Docking chamber')
 flatdeck([(i*5.3,a),(i*f,a),(i*g,b),(i*5.3,b)],mat='carbon')
 floorfield(*sorted([i*5.3,i*f]),a,b,mat='deck')
 prism([(i*f,a),(i*g,b),(i*f,b)],-.032,-.001,'deck')
 x1,x2=sorted([5.3*i,f*i])
 wall((x1,a),(x2,a),dark=True,utility=True)
 x1,x2=sorted([5.3*i,g*i],reverse=True)
 wall((x1,b),(x2,b),[(x1-i*c['suitX'],1.15,'EVA',True)],dark=True)
 partition(5.3*i,a,b,[(y,1.12)],i)
 lockdoor(i)
 ceilinglight(i*6.487,y,2.371,1.315,.211,'softL',24,DAY)
 runner(i*c['suitX'],y+.707,b-.115,.907,'orange')
 with frame((i*(beam(y)+5.3)*.5,y,0),turn=90*i):
  runner(0,-(beam(y)-5.3)*.5+.353,(beam(y)-5.3)*.5-.137,1.11,'orange')
 with frame((i*6.485,a+.184,0)):
  fbox((0,0,1.217),1.844,1.87,.077,'resin',.021,.057)
  monitor((0,.088,1.45),1.075,8)
  grab(0,.05,.882,1.173,'safety',False)
  for x in [-.805,.805]:strip(x,.039,1.294,1.287,'warmL',True,.012)
  label('CYCLE   /   '+('01' if i<0 else '02'),(0,.062,.577),.055,'paint',X,Z,1)
 part('Crew deck / '+side+' EVA / Suit-up')
 d=SPEC['storeStations'][1];edge=SPEC['storeEdges'][0]
 x1,x2=sorted([5.3*i,edge*i])
 roomdeck(x1,x2,b,d,'deck')
 wall((x1,b),(x2,b),[(i*c['suitX']-x1,1.15,'AIRLOCK',True)],dark=True)
 wall((x2,d),(x1,d),dark=True)
 wall(*([(edge,b),(edge,d)] if i>0 else [(-edge,d),(-edge,b)]),dark=True,utility=True,thin=True)
 partition(5.3*i,b,d,[(c['suitDoor'],1.26)],i)
 runner(i*c['suitX'],b+.17,d-.211,.794,'safety')
 for u in (1.747,4.628):
  ceilinglight(i*6.272,b+u,2.357,.155,1.603,'softL',16,DAY)
 with frame(((edge-.507)*i,b+1.25,0),turn=90*i):
  lockers(0,0,3,.565,'ARM',color='iron',keys=True)
  for j in [-1,0,1]:
   box((j*.565,.376,1.80),(.12,.004,.007),'orange')
  fbox((0,.312,2.247),1.048,.141,.098,'navy',.021,.049)
  label('WEAPON   LOCKERS',(0,.365,2.252),.048,'paint',X,Z,1)
 with frame((i*5.473,b+1.232,0),turn=-i*90):
  fbox((0,0,1.236),1.992,1.764,.119,'metal',.012,.065)
  fbox((.538,.073,1.446),.589,.301,.053,'navy',.009,.034)
  label('EVA',(.538,.103,1.493),.075,'paint',X,Z,1)
  label(side.upper(),(.538,.103,1.383),.031,'safety',X,Z,1)
  monitor((-.397,.103,1.475),.799,8)
  wallGrille(0,.086,.612,1.805,.244,6)
  grab(0,.094,.96,1.621,'rim',False)
 for j in range(4):
  y=b+3.19+j*.69;x=edge-.571
  with frame((x*i,y,0),turn=90*i):
   box((0,-.303,1.223),(.691,.146,2.24),'black',.031,.038)
   for z in [.11,2.182]:
    box((0,-.02,z),(.689,.778,.204),'iron',.023,.041)
    box((0,.355,z),(.609,.063,.117),'steel',.013,.041)
    if z<1:indicator(0,.387,z,'tealL',.10)
    else:label(side[0]+'   /   0'+str(j+1),(0,.393,z),.061,'paint',X,Z,1)
   for s in [-1,1]:
    box((s*.327,-.066,1.184),(.032,.532,2.03),'resin',.012,.01)
    box((s*.312,.2,1.156),(.007,.008,1.825),'softL')
   for z in [.521,1.078,1.562]:
    box((0,-.189,z),(.642,.086,.044),'rim',.005)
   strip(0,.194,2.053,.495,'whiteL',False,.012)
   light('Locker',(0,.294,2.019),(0,.065,1.115),7.5,WW if j==1 else CW,.333,.183)
   suit((0,.037,.216),0,j+1+(4 if i>0 else 0),paint='ember' if j==1 else 'chalk')
 with frame((i*6.23,d-.227,0),turn=180):
  sbox((0,0,1.37),1.015,1.951,.11,'metal',.081,.008)
  for h in (.622,1.121,1.619):
   trim(0,.081,h,.878,.46,'FILTER',True)
  label('CONSUMABLES',(0,.071,2.134),.056,'paint',X,Z,1,.161,.799)

def torch_access(i):
 side='Port' if i<0 else 'Starboard'
 part('Crew deck / '+side+' stores / Torch access')
 a,b=SPEC['storeStations'][-2:];edge=SPEC['storeEdges'][-1]
 x1,x2=sorted([i*5.3,i*edge])
 roomdeck(x1,x2,a,b,'metal')
 wall((x1,a),(x2,a),dark=True)
 wall((x2,b),(x1,b),dark=True,utility=True)
 partition(i*5.3,a,b,[(SPEC['engineering']['torchDoor'],1.2)],i,True)
 runner(i*6.078,a+.249,b-.277,.706,'safety')
 # The tank is split, leaving a 2.47 m transverse reach right out to the
 # inboard arc of the real casing. The fore and aft walls seal it to the hull.
 access=SPEC['torchAccess'];fore,back=access['fore'],access['aft']
 offset=SPEC['engine']['offset']
 def radius(y):return sample(access['casing'],y)
 mid=(back+fore)*.5
 with frame(mirror=i):
  for u,v in [(a,fore),(back,b)]:
   wall((edge,u),(edge,v),dark=True,utility=True)
  # Sill and ceiling end at the tangent of the circular bulkhead.
  end=offset-sqrt(radius(fore)**2-1.24**2)
  roomdeck(edge,end,fore,back,'metal')
  for y in [fore,back]:
   d=offset-sqrt(radius(y)**2-1.251**2)
   width=d-edge
   box((edge+width*.5,y,1.25),(width,.096,2.506),'iron',.009)
   for z in (.162,2.352):
    box((edge+width*.5,y,z),(width,.214,.203),'metal',.012)
  for sign in [-1,1]:
   box((8.195,mid+sign*.531,.012),(2.276,.03,.014),'safety')
   box((8.173,mid+sign*.59,.019),(2.268,.052,.036),'iron',.008)
  for j in range(7):
   bar((9.135,mid-.479+j*.143,.018),(9.396,mid-.411+j*.143,.018),.058,.008,'safety')
  # The circular bands are centred on the actual engine axis. The inboard
  # edges become the pressure flanges, with bolts and a flush inspection port.
  with frame((offset,0,1.25)):
   for y in [fore+.142,back-.142,mid-.517,mid+.517]:
    r=radius(y)
    ring((0,y,0),r+.066,r-.018,.121,'iron',Y,36,.008)
    ring((0,y,0),r+.073,r+.043,.022,'cu',Y,36,.003)
    for k in range(-4,5):
     with frame((0,y,0),roll=10*k):
      cyl((-r-.062,0,0),.024,.058,'titanium',X,8,.002)
   r=radius(mid)
   for h in (-1,1):
    for n in range(3):
     # Leads at the top and bottom hug the cylindrical jacket.
     z=h*(.784+.097*n)
     tx=lambda y:-sqrt(radius(y)**2-z*z)-.047
     tube((tx(fore),fore,z),(tx(back),back,z),.033,['cu','steel','rubber'][n],10)
   for R,x,d,mat in [(.482,.017,.179,'iron'),(.419,.114,.066,'steel'),(.38,.155,.037,'black'),(.335,.18,.027,'navy')]:
    cyl((-r-x,mid,0),R,d,mat,X,40,.006)
   ring((-r-.171,mid,0),.358,.343,.018,'safety',X,40,.003)
   for k in range(12):
    t=k*tau/12
    fastener((-r-.151,mid+.392*cos(t),.392*sin(t)),-X,.021)
  ceilinglight(8.36,mid,2.389,.203,1.216,'softL',33,WW)
  light('Torch inspection',(8.916,mid,2.187),(9.473,mid,1.249),14,CW,.274,.642)
 with frame((i*(offset-radius(mid)-.197),mid,1.25),turn=90*i):
  label('TORCH',(0,.003,.056),.090,'paint',X,Z,1,.134,.528)
  label('01   /   PORT' if i<0 else '02   /   STBD',(0,.003,-.071),.037,'sign',X,Z,1,.172,.469)
 with frame((i*8.373,fore+.019,0)):
  for k,name in enumerate(('C','H2O','H2')):
   u=(k-1)*.734*i
   with frame((u,.137,0)):
    fbox((0,0,1.216),.708,1.958,.202,'carbon',.018,.055)
    for t in (-1,1):
     x=.206*t
     cyl((x,.174,1.199),.066,1.989,'cu' if k!=1 else 'metal',Z,16)
     for h in (.484,.836,1.663,1.994):
      cyl((x,.174,h),.089,.067,'rim',Z,18,.004)
    for rad,dep,at,mat in [(.299,.231,.202,'iron'),(.261,.122,.349,'steel'),(.204,.091,.427,'black'),(.168,.044,.488,'navy')]:
     cyl((0,at,1.262),rad,dep,mat,Y,28,.006)
    ring((0,.49,1.262),.195,.182,.031,['safety','ice','burnt'][k],Y,32,.004)
    label(name,(0,.514,1.273),.082,'paint',X,Z,1,.081,.237)
    label(('PELLETS','WATER','DIRECT')[k],(0,.514,1.188),.021,'ice',X,Z,1,.15,.169)
    for r in range(8):
     theta=r*pi/4
     fastener((.225*cos(theta),.414,1.262+.225*sin(theta)),Y,.019)
    indicator(0,.168,1.837,'tealL',.129)
 with frame((8.361*i,back-.097,0),turn=180):
  with frame((0,.023,0)):
   fbox((0,0,1.303),2.158,1.906,.119,'navy',.016,.123)
   fbox((0,.081,1.457),1.839,1.108,.091,'black',.015,.057)
   monitor((0,.146,1.461),1.668,'torch'+side[0])
   for k in [-1,1]:
    grab(k*.983,.098,1.347,.941,'safety')
    trim(k*.447,.101,.632,.837,.382,'BYPASS   0'+str(1 if k<0 else 2),True)
   label(side.upper()+'   /   TORCH CONTROL',(0,.087,2.1),.046,'paint',X,Z,1,.186)
   light('Torch repeater',(0,.256,1.38),(0,1.132,1.06),8.5,COOL,1.372,.65)
 for u in (1.335,4.175):
  ceilinglight(5.982*i,a+u,2.395,.212,1.171,'softL',16,WW)
 with frame((6.178*i,b-.173,0),turn=180):
  fbox((0,.018,1.249),1.311,1.872,.103,'metal',.014,.081)
  for h in (.598,1.106,1.617):trim(0,.106,h,1.172,.42,'TOOLS    /    LOCKED',True)
  grab(0,.087,2.014,.958,'safety',False)

def stores(i):
 side='Port' if i<0 else 'Starboard'
 tubes=SPEC['tubes']
 for j in [1,2]:
  a,b=SPEC['storeStations'][j:j+2];edge=SPEC['storeEdges'][j]
  part('Crew deck / '+side+' stores / Bay 0'+str(j+1))
  x0,x1=sorted([5.3*i,edge*i]);cy=(a+b)/2
  y=tubes['ladders'][j-1];h=tubes['width']/2;end=tubes['x']+h
  # Shafts penetrate both slabs. Only the access grating spans this footprint.
  for u,v,lo in [(a,y-h,5.3),(y-h,y+h,end),(y+h,b,5.3)]:
   roomdeck(*sorted((lo*i,edge*i)),u,v,'deck')
  wall((x0,a),(x1,a),dark=True,utility=True)
  wall((x1,b),(x0,b),dark=True,utility=True)
  wall(*([(edge,a),(edge,b)] if i>0 else [(-edge,b),(-edge,a)]),dark=True,thin=True)
  for u,v in [(a,y-h),(y+h,b)]:
   partition(i*5.3,u,v,[(cy,1.2)] if u<cy<v else [],i,True)
  ceilinglight(6.12*i,cy,2.298,.178,1.634,'softL',23,DAY)
  stop=b if j==1 else y-h
  with frame(((edge-.474)*i,(a+stop)/2,0),turn=i*90):
   length=stop-a-.446
   count=6 if j==1 else 4
   for k in range(count+1):
    x=length*(k-count/2)/count
    for y in [-.318,.32]:box((x,y,1.178),(.061,.06,2.278),'iron',.009)
   for z in [.176,.886,1.596,2.309]:
    box((0,0,z),(length,.677,.076),'metal',.015,.041)
    box((0,.337,z),(length,.03,.05),'steel',.008);box((0,.3535,z),(length-.08,.003,.007),'safety')
   for k in range(count):
    x=length*(k-(count-1)/2)/count
    for t in range(3):
     if (t*11+k*7+j)%9==3:continue
     mat=['olive','iron','tile','navy','orange'][(k+t*2+j)%5]
     if j==0 and t<=1 or k%3==0:
      crate((x,0,.223+.71*t),.702,.516,.51,mat,side[0]+str(j+1)+str(k+1))
     else:
      fillet((x,0,.471+.71*t),.687,.536,.494,.03,mat,.010)
      box((x,.262,.62+.71*t),(.25,.02,.07),'black',.006);bar((x-.09,.281,.63+.71*t),(x+.09,.281,.63+.71*t),.012,.018,'steel',.004)
      box((x,.2685,.36+.71*t),(.16,.003,.05),'creamTin');label(side[0]+str(j+1)+str(k+1)+str(t),(x,.2705,.36+.71*t),.026,'ink',X,Z,1)
      for q in (-1,1):box((x+q*.29,.266,.471+.71*t),(.018,.012,.40),mat,.004)
  if edge>7.58:
   for y in [b-.749]:
    with frame((6.026*i,y,0),turn=0 if y<cy else 180):
     for k in range(2):crate((0,0,.04+.806*k),.841,.974,.757,'navy' if k else 'olive2','LOG')
def build():
 for i in [-1,1]:forward_store(i);ready(i);stores(i);torch_access(i)
