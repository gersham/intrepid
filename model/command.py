"""Protected, windowless flight deck. Forward panels repeat the remote optic feed."""
from interior import *
import cabin,atelier_bridge as fit
from atelier_couch import couch
from atelier_desk import desk
FORE,AFT,EXIT=26.55,34.40,30.08
# x, y, deck height, console artwork, tag, part and title. Two operators ahead, the captain above and behind.
stations=[(-1.64,29.10,-fit.WELL[4],0,'01','HELM','FLIGHT'),(1.64,29.10,-fit.WELL[4],3,'02','OPERATIONS','OPERATIONS'),(0,33.05,.204,4,'03','COMMAND','COMMAND')]
def switches(x,y,z,n,cols=4,spacing=.046):
 """Wall keypad facing +Y. Low sculpted caps in one recessed well."""
 rows=(n+cols-1)//cols;t=spacing
 with frame((x,y,z-(rows-1)*t*.595),m=basis(X,Z,Y)):
  fit.fillet((0,0,.0),cols*t+.008,rows*t*1.19+.008,.008,.006,'void',.002,3)
  for i in range(n):
   fit.keycap(t*((i%cols)-(cols-1)*.5),((rows-1)*.5-i//cols)*t*1.19,t*.88,t*1.05,.004,.009,'black' if i%4 else 'iron',['led','sign','dim','sign','amberL','dim','tealL'][i%7])
def bridge():
 part('Crew deck / Command / Bridge')
 mid=(FORE+AFT)/2
 fit.deck_with_wells(FORE,AFT)
 fit.track(.725,27.35,31.3);fit.track(3.08,30.75,AFT-.3)
 wall((-3.8,FORE),(3.8,FORE),dark=True)
 wall((3.8,AFT),(-3.8,AFT),dark=True)
 wall((3.8,FORE),(3.8,AFT),[(EXIT-FORE,1.42,'02   /   STARBOARD',True)],dark=True,plain=True)
 wall((-3.8,AFT),(-3.8,FORE),[(AFT-EXIT,1.42,'02   /   PORT',True)],dark=True,plain=True)
 for i in [-1,1]:
  with frame((3.8*i,mid,0),turn=90*i):fit.sidebay(i,mid)
 fit.aftwall(SPEC['bridge']['jumpMount'],SHIP['bridge']['jumpOffsets'])
 fit.panorama(FORE);fit.ceiling();fit.dais();fit.crossing(EXIT)
 for x,y,z,n,tag,role,title in stations:
  part('Crew deck / Command / '+role.title())
  with frame((x,y,z)):
   import seatmap
   captain=role=='COMMAND'
   seatmap.register('captain' if captain else role.lower(), 'Captain' if captain else role.title(),
                    (0,.109,1.397), pitch=-.114 if captain else -.135)
   couch(role,n,tag);desk(n,tag,title)
 part('Crew deck / Command / Bridge')
 cabin.overhead();cabin.bridge_deck()
 fit.downlight(0,33.3,2.274,260,(0,32.95,.6),WW,58)
 light('Bridge aft rim',(0,AFT-.4,2.15),(0,30.9,1.2),48,(.44,.64,1),2.6,.12)
 for i in [-1,1]:light('Bridge exit pool',(i*3.45,EXIT,2.05),(i*3.1,EXIT,0),16,WW,.5,.14)
