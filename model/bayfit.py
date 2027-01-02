"""The load bay is a welded pressure vessel. Recessed wall chases, flanged
frames, flush anchors and an overhead trolley keep the clear aisles usable."""
from interior import *
from share import shared
from press import aperture,fillet,spun,shell,corners

F,A=SPEC['bayStairs']['aft'],SPEC['stations'][-1]
W=SPEC['bayWidth']/2
Z0=SPEC['bayElevation']
ACCESS=SPEC['cargoAccess']
OUT=SPEC['cargoEdge']
END=SPEC['cargoEnd']
CENTRE=SPEC['apcStation']

def bayhousing(n,c):
 fillet((0,0,-.062),.72,.251,.149,.066,'iron',.023,4)
 aperture((0,0,0),.687,.202,[(0,0,.049),(.021,.008,.048),(.032,.024,.035),(.014,.036,.024)],'nickel',4)
 fillet((0,0,.017),.627,.145,.016,.026,'void',.005,3)
 for k in range(n):
  x=(k-(n-1)/2)*.586/n
  fillet((x,0,.032),.587/n-.013,.107,.009,.019,'softL' if c==DAY else 'silkL',.003,3)
def baylight(p,target,w,n=4,c=DAY,angle=51):
 v=(V(target)-V(p)).normalized();u=Y-v.dot(Y)*v
 if u.length<.001:u=X
 u.normalize()
 with frame(p,m=basis(u,v.cross(u),v)):
  shared('Bay light %d %s'%(n,'day' if c==DAY else 'warm'),lambda:bayhousing(n,c))
  light('Bay pool',(0,0,.117),(0,0,3.3),w*2.86,c,.093,kind='SPOT',spot=angle)
  light('Bay diffuser',(0,0,.064),(0,0,3.3),w*.057,c,.613,.116)

def stanchion(index):
 # A flanged upright with a replaceable strike guard and a continuous
 # load path from the deck collar through the knee into the roof girder.
 h=SPEC['bayHeight']
 box((0,0,h/2),(.21,.16,h-.14),'iron',.014,.036)
 for j in (-1,1):
  box((0,.14*j,h/2),(.295,.071,h-.138),'metal',.011,.025)
  box((.11*j,0,2.724),(.029,.153,5.19),'navy',.005)
  # Deep knees over the vehicle berth. The two faces towards the
  # transfer span have short haunches above the moving spreader.
  gate=(index==1 and j>0) or (index==2 and j<0)
  with frame((0,0,h),m=basis(Y*j,Z,X)):
   if gate:
    prism([(.115,-.60),(.202,-.60),(.57,-.154),(.115,-.154)],-.104,.104,'steel',.011)
    bar((.197,-.59,0),(.57,-.154,0),.046,.257,'metal',.006)
   else:
    prism([(.115,-1.585),(.198,-1.585),(.99,-.58),(.115,-.58)],-.094,.094,'steel',.014)
    for k in [-1,1]:
     prism([(.124,-1.18),(.128,-.743),(.491,-.743)],k*.092,k*.113,'blueblk',.005)
    bar((.193,-1.559,0),(.975,-.588,0),.062,.264,'metal',.009)
  box((.15*j,0,.72),(.061,.292,.939),'rubber',.014,.026)
  box((.183*j,0,.701),(.011,.219,.771),'safety',.003)
  for z in (.54,.702,.864):
   with frame((.19*j,0,z),pitch=26):
    box((0,0,0),(.009,.215,.069),'iron',.001)
  for z in (.269,1.174,3.614,5.538):
   fastener((.15*j,.135,z),X*j,.017)
   fastener((.15*j,-.135,z),X*j,.017)
 for z in (.187,1.248,3.527,h-.97):
  box((0,0,z),(.335,.388,.088),'titanium',.011,.043)
 box((0,0,.079),(.398,.475,.148),'steel',.012,.058)
 box((0,0,.019),(*SPEC['vehicleBays']['columnFoot'],.038),'titanium',.008,.061)
 for k in (-1,1):
  for j in (-1,1):fastener((.147*k,.194*j,.155),Z,.016)
 # Low clearance bars face both ways through the opening.
 for j in (-1,1):
  box((0,j*.178,1.59),(.187,.025,.471),'black',.004)
  box((0,j*.194,1.591),(.027,.012,.39),'coveL',.003)


def open_frames():
 """In the mirrored positive-X frame. Keep the ISO and crane sweeps clear."""
 posts=SPEC['vehicleBays']['columns']
 h=SPEC['bayHeight']
 with frame((W,0,Z0)):
  for index,y in enumerate(posts):
   with frame((0,y,0)):shared('Lower deck stanchion '+str(index),lambda:stanchion(index))
  mid=(A+F)/2
  # Sole strip is flush to foot traffic across the entire vehicle deck.
  box((0,mid,-.012),(.152,A-F,.029),'titanium',.003)
  # The deckhead absorbs the deep web across the transfer opening.
  # A shallow cap leaves the transverse runway and trolley unobstructed.
  for a,b,d in ((F,posts[1],.62),(posts[1],A,.174)):
   box((0,(a+b)/2,h-d/2),(.253,b-a,d),'blueblk',.014)
   for z in (h-.03,h-d+.024):
    box((0,(a+b)/2,z),(.369,b-a,.056),'metal',.007)
  for i,(a,b) in enumerate(zip(posts,posts[1:])):
   y=(a+b)/2
   for z in (() if i else (h-.205,h-.365)):
    cyl((-.141,y,z),.053,b-a-.31,'steel' if i else 'brass',Y,10)
    for end in (a+.381,b-.381):cyl((-.141,end,z),.065,.066,'rim',Y,10)
   # A marked inspection sill, with interrupted stripes at each shoe.
   for j in (-1,1):
    for k in range(3):
     t=y+j*((b-a)/2-.375-.128*k)
     bar((-.061,t-.038,.005),(.061,t+.038,.005),.065,.004,'safety')


def work_lights():
 # Soft reflected light from the amber side passages and overhead task fixtures.
 for sign in [-1,1]:
  light('Inspection bounce',(2.911*sign,63.22,1.431),(0,63.87,-.197),131,(.561,.719,1),.39,5.627)
  light('Rear return',(2.886*sign,69.883,1.396),(.122,66.738,-1.601),163,(.91,.925,1),1.571,.498)
  light('Outer rack',(6.353*sign,67.162,2.631),(7.363*sign,67.29,-.43),74,(.723,.849,1),1.774,.398)
  light('Transfer aisle',(6.293*sign,62.112,2.21),(6.723*sign,62.473,-2.351),36,WW,1.154,.299)
  light('Stairhead',(4.484*sign,56.274,2.212),(3.165*sign,56.335,-.332),33,(.72,.81,1),1.21,.481)
  light('Tie down',(4.198*sign,63.93,-.261),(1.242*sign,65.113,-1.822),114,WW,.712,1.204)
 light('Rail spill',(0,59.264,3.10),(0,62.006,-.411),161,(.621,.787,1),2.428,.271)
 light('Aft brow',(0,70.409,3.04),(0,69.061,-1.148),118,(.492,.696,1),3.27,.204)
