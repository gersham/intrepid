"""Three private en-suite cabins, a convertible office and a shared washroom."""
from living import *
import numpy as np
import atelier_cabins as fit
from atelier import limb,spun,skin,flat,facing,rounded,rect,cap,slot,aperture,knob,shell

def coverlet(width,mat):
 # Four lofted folds, tucked down at the edges. Sample the stitch lines
 # directly so a long, flat duvet doesn't need a dense upholstery grid.
 rows=[]
 for y in [-.426,-.416,-.39,-.33,*[v+off for v in (-.139,.147,.433,.719)
                                 for off in (-.097,-.037,-.012,0,.012,.037,.097)],.946,1.012,1.048,1.06]:
  end=max(0,1-min(y+.426,1.06-y)/.059)
  half=width*.5-.026*end**2
  fold=min(abs(y-v) for v in (-.139,.147,.433,.719))
  loft=.254+.014*min(1,fold/.098)-.012*max(0,1-fold/.019)-.058*end**2
  row=[]
  for u in (-1,-.986,-.954,-.891,-.776,-.58,-.33,0,.33,.58,.776,.891,.954,.986,1):
   ripple=.004*sin(u*8+5*y)+.005*sin(17*y+u*13)*u**4
   row.append((u*half,y+.006*sin(5*u+3*y),loft-(.068-.021*end)*u**14+ripple))
  row.extend([(half*.99,y,.123),(half*.93,y,.112),(-half*.93,y,.112),(-half*.99,y,.123)])
  rows.append(row)
 shell(rows,mat)

def mattress(x,y,z,w,capt=False,n=0):
 with frame((x,y,z)):
  box((0,0,-.064),(w,2.20,.132),'joinery',.02,.05)
  w-=.139
  pad((0,0,.093),w,2.115,.188,'cloth',.28,.004)
  coverlet(w+.038,'bedding' if capt else 'cushion')
  pad((0,-.314,.265),w+.034,.242,.068,'bedding',.36,.009,44,14)
  pad((0,.816,.273),w+.047,.398,.066,'strapwelt' if n%2==0 else 'aniline',.36,.008,48,14)
  pillows=2 if capt else 1
  for k in range(pillows):
   with frame(((k-.5*(pillows-1))*.63,-.729,.247),turn=(-1)**(k+n)*5,pitch=-9):
    pad((0,0,0),.603 if capt else .674,.447,.158,'cloth',.51,.012,40,18)
    pad((0,0,-.021),.622 if capt else .691,.455,.054,'bedding',.42,.007,32,10)

from atelier import cushion,screen,lathe
from atelier_mess import down,cham,counter_front,plate_tag
from share import shared
import wetroom, folding

def berth(x,y,j):
 # A low single bed cantilevered from the hull, with a lined back,
 # recessed storage behind the kickboard and light tucked below the eave.
 with frame((x,y,0)):
  fillet((0,0,.098),.951,2.124,.196,.057,'aniline',.012)
  fillet((0,0,.31),1.048,2.245,.403,.059,'joinery',.014)
  fillet((0,0,.478),1.095,2.276,.064,.064,'wood',.012)
  with frame((-.519,0,0),turn=90):
   box((0,.007,.117),(2.042,.019,.011),'coveL')
   with facing((0,.006,0)):
    counter_front(2.117,.172,.433,2,'','joinery','BB')
  mattress(0,0,.545,1.082,n=j)
  # Rounded head bulkhead, panel returns and 10 mm stitched flutes.
  with facing((0,-1.111,1.322)):
   fillet((0,0,0),1.122,1.978,.056,.058,'wood',.012)
   paths=[[(k*.138,-.571),(k*.138,.584)] for k in range(-3,4)]
   cushion(rect(0,.082,1.058,1.104,.074,5),flat,.073,'cushion' if j==1 else 'moss',.038,.016,paths,.021,.011,.035,welt='strapwelt')
   with frame((-.317,.329,.070)):
    lathe((0,0,0),[(0,.047),(.024,.047),(.03,.022)],'brass',n=18)
    limb([((0,0,.016),.017,.018),((0,0,.18),.011,.013),((.033,-.055,.261),.017,.016)],'brass',X)
    lathe((.034,-.05,.225),[(0,.019),(.043,.052),(.076,.054),(.076,.046),(.05,.039)],'aniline',(.2,-.68,.76),24)
    light('Berth spot',(.038,-.112,.293),(.322,-.54,.943),8.3,(1,.65,.38),.049,kind='SPOT',spot=65)
  with frame((.519,0,0),turn=90):
   with facing((0,0,1.344)):
    fillet((0,0,-.074),2.249,1.98,.143,.079,'joinery',.017)
    skin(cham(-1.109,1.109,-.627,.731,.113,.026),flat,.036,-.016,'linen',.011,[rect(.177,.058,1.508,.876,.096,6)],.55)
    with frame((.177,.058,-.001)):screen(1.426,.802,'feed',.002)
    aperture((.177,.058,0),1.508,.876,[(.032,-.006,.102),(.04,.002,.094),(.032,.014,.082),(.0055,.031,.044)],'aniline',6)
    with frame((-.837,-.007,.034)):screen(.281,.158,2 if j==1 else 5,.004)
    for k in range(5):box((-.837,-.246-k*.022,.037),(.228,.01,.003),'black')
   fillet((0,.196,2.184),2.286,.66,.141,.062,'wood',.012)
   strip(0,.216,2.102,1.929,'silkL',False,.016)
   light('Berth reading cove',(0,.284,2.083),(0,.44,.667),19,(1,.71,.42),1.881,.072)
  # Slim edge shelf does not close off the foot of the bed.
  with frame((.117,1.233,0),turn=180):
   fillet((0,0,.406),.844,.211,.811,.05,'joinery',.015)
   fillet((0,0,.821),.885,.248,.036,.046,'wood',.006)
   with frame((.157,0,.839),turn=180):fit.books(.249,.18,.112,j*11)
   fit.lamp((-.283,0,.839),.301)
  with frame((-.049,-.799,.937),turn=7+j*5,pitch=-48):
   pad((0,.054,.01),.486,.295,.142,'tan' if j==1 else 'moss',.52,.008,32,14)

def single(room,j):
 a,b=room['fore'],room['aft']
 x=4.356 if j==1 else 4.925
 overhead(x/2+.417,(a+b)/2,x-.11,b-a-.187,False,True)
 berth(x,a+1.39,j)
 # Personal lockers on the forward and aft ends of each cabin.
 lockers(2.993 if j==1 else 3.329,a+.446,j,.477,'C'+str(j),color='joinery')
 with frame((3.378+(j+2)*.257,b-.442,0),turn=180):
  lockers(0,0,j+2,.514,'C'+str(j),color='linen')
 fit.work_desk((2.154,b-.452,0),180,j==2)
 fit.armchair((2.237,b-1.144,0),168 if j==1 else 198,'cushion' if j==1 else 'moss')
 fit.rug(2.268,b-1.342,2.141,1.562,'cushion' if j==1 else 'strap')
 # The hull steps out here. Fill the return with a reading nook.
 with frame((x+.497,a+3.408,0),turn=90):
  with facing((0,-.106,0)):fit.niche_wall(1.391,2.21,3,5,15+j,'slate')
  for t in (-1,1):fillet((t*.711,-.267,1.158),.049,.459,2.3,.013,'wood',.004)
  fillet((0,-.193,2.231),1.46,.42,.097,.026,'wood',.006)
  strip(0,-.021,2.18,1.281,'silkL',False,.016)
 fit.armchair((x-.117,a+3.448,0),-61 if j==1 else -72,'moss' if j==1 else 'aniline','slate')
 table((x-.88,a+3.164,0),.439,.526,.492)
 mug(x-.936,a+3.281,.505,'chalk')
 tablet((x-.809,a+3.072,.5075),.234,3+j,72)
 light('Quarters desk pool',(2.251,b-1.14,2.337),(2.239,b-.894,.65),105,(1,.735,.492),.069,kind='SPOT',spot=72)
 light('Quarters bedside pool',(x-.857,a+2.874,2.337),(x-.44,a+3.449,.38),123,(1,.704,.459),.074,kind='SPOT',spot=68)

def folding_bed(level):
 # In open coordinates local x runs across the bed, away from the pivot.
 # The outer pan becomes a flush panel on the cabinet when upright.
 c=.468;w=.90
 fillet((c+.015,0,-.016),w-.03,2.211,.107,.058,'wood',.012)
 fillet((c,0,-.066),w-.058,2.163,.047,.054,'linen',.009)
 with facing((c,0,-.091),-Y,X,-Z):
  skin(cham(-1.029,1.029,-.391,.391,.068,.02),flat,.006,-.004,'joinery',.003,[slot(0,.296,.328,.043)],.464)
  fillet((0,.296,.004),.362,.069,.022,.031,'slate',.003)
  bar((-.136,.295,.017),(.136,.295,.017),.026,.008,'brass')
  for t in (-1,1):
   box((t*.74,-.013,.006),(.004,.664,.005),'strapwelt')
   for sh_ in (-1,1):cap((t*.963,sh_*.322,.008),.007)
  plate_tag(-.615,.248,.006,'GUEST  0'+str(level+1),'PULL TO RELEASE')
  plane((.825,.224,.007),X,Y,.091,.007,'tealL')
  for k in range(4):fillet((0,-.272+k*.022,.007),1.132,.009,.004,.004,'strapwelt',.001)
 pad((c,0,.104),.846,2.111,.162,'cloth',.285,.006,44,18)
 pad((c,.308,.217),.863,1.456,.139,'bedding' if level else 'moss',.207,.015,46,20)
 pad((c,-.347,.261),.87,.197,.094,'cloth',.29,.008,36,16)
 pad((c,.744,.273),.867,.408,.072,'strapwelt',.296,.008)
 with frame((c,-.743,.245),pitch=-6,turn=-4 if level else 5):
  pad((0,0,0),.613,.422,.144,'cloth',.52,.007,40,18)
 for t in (-1,1):
  y=t*.697
  for s in [-1,1]:
   box((c+s*.435,y,.145),(.017,.048,.342),'strap',.005)
   fillet((c+s*.435,y,.042),.029,.066,.098,.007,'brass',.004)
  pad((c,y,.332),.889,.044,.022,'strap',.26,0,18,8)
  box((c+.197,y,.343),(.093,.057,.013),'rim',.003,.01)
  cyl((0,1.042*t,0),.065,.114,'rim',Y,20,.004)
  box((.086,1.04*t,0),(.155,.067,.049),'steel',.012)
 # Lipped outer edge and handhold.
 fillet((.908,0,.036),.034,2.048,.13,.012,'aniline',.005)
 if level:
  for s in (-1,1):tube((.918,s*.601,.046),(.918,s*.601,.294),.017,'rim',12)
  tube((.918,-.601,.294),(.918,.601,.294),.019,'rim',12)


def guest(room):
 a,b=room['fore'],room['aft']
 overhead(-3.479,(a+b)/2,4.858,b-a-.211,False,True)
 # This is a normal office when stowed. Bed panels and their bedding rotate
 # together about horizontal trunnions. Neither berth needs the desk moved.
 x,y=-5.401,24.548
 with frame((x,y,0)):
  fillet((-.418,0,1.284),.058,2.347,2.342,.027,'aniline',.007)
  fillet((-.162,0,.065),.515,2.351,.119,.041,'joinery',.01)
  fillet((-.233,0,2.384),.583,2.354,.096,.052,'wood',.01)
  for t in (-1,1):
   yy=1.141*t
   fillet((-.139,yy,1.21),.599,.053,2.376,.014,'joinery',.008)
   box((.152,yy,1.204),(.036,.053,2.268),'wood',.009)
   for k in range(2):
    z=.257+1.072*k
    cyl((0,yy,z),.094,.053,'iron',Y,24,.008)
    cyl((0,yy,z),.037,.159,'brass',Y,20,.004)
    cyl((0,yy,z),.023,.172,'steel',Y,16)
    if t<0:continue
    with frame((-.378,0,z+.629),turn=-90):
     sbox((0,0,0),2.17,.741,.025,'cushion',.044,.009)
     sbox((0,.014,.341),1.703,.015,.008,'silkL',.006,.002)
     light('Guest berth glow',(0,.146,.291),(0,.857,-.21),5.7,WW,1.721,.023)
 # Fixed ladder outside the end plate, clear of the moving berth.
 with frame((x+.19,y+1.307,0),turn=-90):
  # The outboard stile also returns to the cabinet end cheek. Both
  # bridges stay aft of the moving pans throughout the fold.
  for z in (.163,1.78):fillet((.005,-.16,z),.318,.054,.068,.015,'iron',.006,3)
  for i in (-1,1):
   y0=.134*i
   hose([(y0,-.166,.163),(y0,0,.189),(y0,.016,.385),(y0,.016,1.556),(y0,.0,1.74),(y0,-.154,1.78)],.019,'titanium',12,6)
  for k in range(5):
   z=.259+k*.259
   fillet((0,.018,z),.297,.098,.031,.015,'rim',.005)
   box((0,.023,z+.016),(.224,.073,.005),'grip',.002)
 for k in range(2):
  key='Crew deck / Accommodation / Quarters / Guest bunk 0'+str(k+1)
  p=(x,y,.257+1.072*k)
  folding.BUNKS[key]=dict(pivot=p,axis=tuple(Y),open=radians(90))
  part(key)
  with frame(p,roll=-90):folding_bed(k)
 part('Crew deck / Accommodation / Guest')
 lockers(-4.142,a+.431,4,.583,'G',color='linen')
 # Use the former guest wet cell for a narrow survey archive. The
 # unobstructed floor beside it leaves space to unfold either berth.
 with frame((-1.962,a+.472,0)):
  cabinet(0,0,1.674,'CHARTS',4,.857,'wood','joinery')
  with frame((-.267,-.066,.857)):fit.books(.744,.209,.231,28)
  tablet((.422,.058,.8595),.382,6,-12)
  sbox((0,-.353,1.558),1.544,1.106,.106,'joinery',.058,.008)
  monitor((0,-.268,1.514),1.42,6)
  strip(0,-.276,2.048,1.497,'silkL',False,.019)
  light('Archive wash',(0,.046,2.19),(0,-.172,.84),22,WW,1.203,.118)
 fit.work_desk((-2.681,b-.45,0),180,True,2.827)
 fit.armchair((-2.734,b-1.21,0),187,'aniline')
 fit.rug(-2.951,27.36,3.328,2.528,'strap')
 # Wide writing return with a chart rail, tray for field samples and soft console light.
 with frame((-4.778,b-.506,0),turn=180):
  cabinet(0,0,1.258,'LOG',3,.793,'wood','joinery')
  with facing((0,-.24,0)):
   with frame((0,.869,.019)):fit.niche_wall(1.249,1.402,3,4,37,'slate')
  tablet((-.23,.159,.7955),.374,3,-6)
  plant(.384,.114,.793,.61)
 with frame((-1.227,27.223,0),turn=90):
  cabinet(0,0,1.272,'FOLIO',3,.79,'wood','joinery')
  with frame((.03,0,.79)):fit.books(.644,.237,.174,91)
  sbox((0,-.258,1.431),1.222,.884,.170,'joinery',.047,.008)
  strip(0,-.178,1.826,1.032,'silkL',False,.019)
  monitor((0,-.132,1.431),1.116,5)
 with frame((-5.766,27.149,0),turn=-82.525):
  bench((0,0,0),1.686,.709,2,0,'moss',True)
  with frame((-.447,-.047,.656),turn=12,pitch=16):pad((0,0,0),.429,.162,.411,'tan',.44,.008,34,16)
  # A tapered back reaches the stepped hull without narrowing the nook.
  with facing((0,0,1.614)):
   spun((0,0,0),1.53,.91,[(-.63,.122,.072),(-.35,.097,.072),(-.321,.012,.062),
        (-.31,0,.06),(-.268,0,.06),(-.26,.008,.052)],'joinery',4)
  monitor((0,-.231,1.614),1.416,6)
  table((-.237,.815,0),.635,.445,.588)
  mug(-.076,.833,.601,'chalk')
  fit.lamp((-.432,.815,.601),.264)
 for x0,y0,t,c in [(-3.711,26.424,21,'aniline'),(-2.384,26.41,-24,'moss')]:
  fit.armchair((x0,y0,0),t+180,c,'slate')
 light('Worktop spot',(-2.51,b-1.478,2.336),(-2.759,b-.779,.697),147,(1,.724,.45),.069,kind='SPOT',spot=73)
 light('Office pool',(-3.95,25.3,2.331),(-4.43,25.316,.46),142,(1,.714,.462),.051,kind='SPOT',spot=76)
 light('Office reading spot',(-5.14,27.17,2.335),(-5.579,27.38,.32),126,(1,.714,.437),.063,kind='SPOT',spot=62)
 light('Office visitors',(-2.85,25.134,2.297),(-2.63,25.155,.04),75,WW,.091,kind='SPOT',spot=71)

def quarters():
 for key,name in [('capt','Captain'),('crew','Crew 01'),('crew2','Crew 02'),('guest','Guest')]:
  r=SHIP['accommodation'][key]
  sideRoom(r['side'],r['fore'],r['aft'],name,(r['door'],r['clear']),accent='brass' if r['side']<0 else 'teal')
  if "ensuite" in r:wetroom.private(r)
  if key=='capt':
   overhead(-2.987,19.152,3.883,6.089,False,True)
   fit.captain()
  elif key=='guest':guest(r)
  else:single(r,1 if key=='crew' else 2)
def wash():wetroom.common()
