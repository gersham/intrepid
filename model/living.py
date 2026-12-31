"""Habitation joinery, thermal liners and shared equipment. Metres above deck zero."""
from interior import *
from atelier_mess import overhead,cabinet,lockers,bench,table,Lining
import atelier_mess as fit
from math import copysign
def sideRoom(side,a,b,name,aperture,accent='teal',deck='walk',start=.8,edge=.22,outer=None):
 """Follow the tapered hull, giving the pressure skin a small stand-off."""
 part('Crew deck / Accommodation / '+name)
 f=world_beam(a)-edge;g=world_beam(b)-edge
 if outer is not None:f=g=outer
 pts=[(start*side,a),(f*side,a),(g*side,b),(start*side,b)]
 flatdeck(pts,mat='carbon')
 floorfield(*sorted([start*side,f*side]),a,b,mat=deck)
 n=round((b-a)/1.2) if g>f+.001 else 0
 for i in range(n):
  u=(i+.013)/n;v=(i+.987)/n
  prism([(x*side,y) for x,y in [(f+.007,lerp(a,b,u)),(lerp(f,g,u),lerp(a,b,u)),(lerp(f,g,v),lerp(a,b,v)),(f+.007,lerp(a,b,v))]],-.033,0,deck,.003)
 if side==1:
  wall((start,a),(f,a),accent=accent)
  wall((f,a),(g,b),accent=accent)
  wall((g,b),(start,b),accent=accent)
 else:
  wall((-f,a),(-start,a),accent=accent)
  wall((-g,b),(-f,a),accent=accent)
  wall((-start,b),(-g,b),accent=accent)
 center,clear=aperture
 # A single set of sliding doors in the spine, with locally finished reverse faces.
 for lo,hi in [(a,center-clear/2),(center+clear/2,b)]:
  with frame(((start+.048)*side,(lo+hi)/2,0),turn=-90*side):
   wallspan(-(hi-lo)/2,(hi-lo)/2,thin=True)
   box((0,.092,.107),(hi-lo,.081,.214),'iron',.012)
   box((0,.071,2.36),(hi-lo,.15,.28),'metal',.017)
 for j in [-1,1]:
  box((side*(start+.072),center+j*(clear/2+.057),1.04),(.16,.108,2.08),'metal',.015)
  box((side*(start+.156),center+j*(clear/2+.057),1.372),(.008,.009,.41),accent,.002)
 with frame(((start+.092)*side,center,0),turn=-90*side):
  fbox((0,.02,2.24),clear+.08,.32,.103,'iron',.01,.065)
  rocker((clear/2+.294,.126,1.21))
def spow(v,k):return copysign(abs(v)**k,v)
def pad(p,w,d,h,mat,soft=.36,wrinkle=0,n=28,m=12):
 # Box cushion with a continuous superelliptic crown and fabric creasing at the edges.
 x,y,z=p;vs=[];fs=[]
 for j in range(1,m):
  a=pi*(j/m-.5)
  for i in range(n):
   t=i*tau/n
   c=spow(cos(a),soft)
   u=spow(cos(t),soft)*c;v=spow(sin(t),soft)*c
   ripple=wrinkle*(.54*sin(u*14+v*9)+.31*cos(v*19-u*10)+.26*sin(26*v+1))*max(abs(u),abs(v))**1.6
   vs.append((x+w*.5*u,y+d*.5*v,z+h*.5*spow(sin(a),soft)+ripple))
  if j>1:fs.extend([tuple(k+n*(j-2) for k in face) for face in sides(n)])
 for side in (-1,1):
  k=len(vs);vs.append((x,y,z+h*.5*side));q=0 if side<0 else (m-2)*n
  for i in range(n):fs.append((q+i,q+(i+1)%n,k)[::side])
 geom(vs,fs,mat,smooth=True)
def mug(x,y,z,mat='chalk',lid=False):
 with frame((x,y,z)):
  cyl((0,0,.012),.047,.024,'rubber',Z,24,.004)
  tube((0,0,.014),(0,0,.118),.043,mat,28,.051,.005)
  ring((0,0,.117),.051,.045,.011,'nickel',Z,32)
  cyl((0,0,.119),.045,.003,'leather' if not lid else 'rubber')
  if not lid:torus((.055,0,.065),.033,.007,mat,Y,20,8)
  else:
   cyl((0,0,.13),.047,.019,'black',Z,24,.004)
   box((.009,0,.14),(.054,.019,.007),'rim',.002)
  label('07',(0,.050,.077),.028,'paint' if mat!='chalk' else 'ink',X,Z,1)
def bottle(x,y,z,mat='teal',h=.238,r=.043):
 for u,v,q,p,m in [(0,.08,.82,1,'metal'),(.08,.72,1,1,mat),(.72,.87,1,.57,mat),(.87,.91,.57,.57,'rim'),(.91,1,.62,.62,'rubber')]:
  tube((x,y,z+u*h),(x,y,z+v*h),q*r,m,16,p*r,.003)
 cyl((x,y,z+.46*h),r*1.02,h*.115,'paint',Z,16,.002)
def plant(x,y,z,scale=1):
 r=Random(785+round(y*100))
 with frame((x,y,z),m=Matrix.Scale(scale,4)):
  cyl((0,0,.018),.095,.036,'black',Z,16,.006)
  tube((0,0,.033),(0,0,.17),.086,'porcelain',16,.126,.009)
  cyl((0,0,.172),.12,.01,'leather')
  ring((0,0,.165),.126,.118,.03,'brass',n=20)
  for i in range(19):
   with frame((0,0,.17),turn=i*137):
    h=r.uniform(.14,.412);w=r.uniform(.083,.218)
    path=[V((w*u**1.38,0,h*(u*1.44-.51*u*u))) for u in [0,.26,.5,.82,1]]
    strip=[]
    for j,v in enumerate(path):
     dy=.043*sin(j*pi/4)**.55+.0006
     strip.extend([v-Y*dy,v+Z*dy*.38,v+Y*dy])
    geom(strip,[(j,j+3,j+4,j+1) for j in range(12) if j%3!=2],'leaf' if i%4 else 'olive2',smooth=True)
def sink(x,y,z,w=.79,d=.43,depth=0):
 """Rolled stainless lip and a pressed bowl. The wet cells have
 shallow vessel sinks above the vanity and shorter taps below the mirror."""
 from atelier import shell,corners
 with frame((x,y,z)):
  # Leave a dry landing for the bottles at the end of the shared vanity.
  if not depth and w>.7:
   fillet((-w/2+.071,0,.004),.179,d+.012,.008,.023,'steel',.002,3)
   cx=.088;w-=.176
  else:cx=0
  lip=.009 if depth else .052
  bottom=-depth if depth else .006
  def loop(h,s,r):return [(cx+u,v,h) for u,v in corners(w-2*s,d-2*s,r,5)]
  shell([loop(*row) for row in [(-.001,-.013,.082),(lip-.005,-.018,.087),
        (lip,-.014,.083),(lip,-.003,.072),(lip-.005,.004,.065)]],'rim',False)
  bowl=[loop(*row) for row in [(lip-.005,.004,.065),(lip-.012,.007,.062),
        (bottom+.017,.021,.054),(bottom+.004,.031,.044),(bottom,.046,.03)]]
  shell(bowl,'steel',False)
  geom(bowl[-1],[tuple(range(len(bowl[-1])))],'steel')
  drain=(cx+w*.17,0,bottom+.002)
  ring(drain,.031,.023,.005,'metal',Z,20)
  cyl(drain,.023,.003,'black',Z,20)
  # The full-size tap mounts behind the lip. A corner pedestal keeps the
  # shallow basin usable without projecting through the mirror.
  tx,ty,tz=(cx,-d/2-.061,0) if depth else (cx-w*.27,-d/2+.006,lip-.014)
  with frame((tx,ty,tz)):
   lathe((0,0,0),[(0,.036),(.008,.036),(.015,.028),(.089,.026),(.1,.019)],'nickel',n=18)
   h=.31 if depth else .215
   reach=-ty-.02
   hose([(0,0,.088),(0,0,h-.053),(0,reach*.34,h),(0,reach*.89,h-.005),(0,reach,h-.058)],.014,'nickel',12)
   cyl((0,reach,h-.061),.019,.034,'iron',Z,16,.003)
   bar((.012,0,.067),(.085,0,.108),.014,.018,'metal',.004)
def tablet(p,w=.393,screen=6,turn=8):
 with frame(p,turn):
  box((0,0,.013),(w,w*.65,.031),'black',.009,.023)
  plane((0,0,.03),X,-Y,w-.038,w*.65-.035,'lcd.'+str(screen))
  box((0,-w*.35,.009),(w*.76,.019,.017),'titanium',.005)
def mess():
 import wardroom,messfit
 part('Crew deck / Accommodation / Mess')
 a,b=10,16;f,g=beam(a)-.22,beam(b)-.22
 flatdeck([(-f,a),(f,a),(g,b),(-g,b)],mat='carbon')
 floorfield(-f,f,a,b,mat='walk')
 wall((-f,a),(f,a),[(f,1.51,'03   /   SCIENCE',True)],accent='slate')
 wall((g,b),(-g,b),[(g,1.51,'01   /   COMMAND',True)],accent='slate')
 for i in [-1,1]:
  prism([(i*f,a),(i*g,b),(i*f,b)],-.031,0,'walk',.003)
  start,end=((f,a),(g,b)) if i==1 else ((-g,b),(-f,a))
  wall(start,end,dark=True)
  with along((*start,0),(*end,0)) as l:wardroom.recessed_wall(l,i<0)
  # Longitudinal frames, cast with a shallow light rebate on the aisle side.
  fit.limb([((i*1.077,a+.03,2.40),.15,.15,.25),((i*1.077,b-.05,2.40),.15,.15,.25)],'slate',X,ends=.02)
  bar((i*.997,a+.1,2.372),(i*.997,b-.1,2.372),.007,.008,'coveL')
 runner(0,10.078,15.927,1.202,'steel')
 for j in range(4):
  y=10.797+j*1.47
  with fit.down((0,y,2.44)):
   fit.skin(fit.cham(-.9,.9,-.725,.725,.1,.02),fit.flat,.03,-.03,'iron' if j%2 else 'slate',.007,[fit.slot(0,(k-4)*.045,.8,.017) for k in range(9)] if j%2 else [fit.rect(0,0,.5,.5,.06,5)],.8)
   for s in [-1,1]:
    for t in [-1,1]:fit.cap((s*.8,t*.62,.0302),.006)
   if j%2==0:
    fit.fillet((0,0,.0),.49,.49,.03,.05,'black',.004,5)
    fit.lathe((0,0,.012),[(0,.10),(.012,.10),(.018,.094),(.018,.076),(.006,.066)],'steel',n=36,cap=False)
    fit.cyl((0,0,.017),.066,.004,'silkL',Z,28)
    light('Lounge aisle pool',(0,0,.05),(0,0,2.4),70,(1,.76,.54),.07,kind='SPOT',spot=64)
 wardroom.ambient()
 overhead(2.553,11.553,2.703,2.875,True)
 overhead(2.763,14.346,3.186,2.54,False,True)
 wardroom.pantry()
 with frame((-2.77,15.586,0),turn=180):
  cabinet(0,0,2.91,'',4,top='wood')
  with fit.facing((0,.05,0)):
   fit.skin(fit.cham(-1.42,1.42,.90,2.22,.09,.02),fit.flat,.05,-.2,'joinery',.01,[fit.rect(-.36,1.55,1.32,.78,.045,5)],.8)
   fit.spun((-.36,1.55,0),1.36,.82,[(-.04,0,.061),(.004,0,.061),(.01,.006,.055)],'black',4)
   with frame((-.36,1.55,.012)):fit.screen(1.24,.6975,1)
   fit.light('Lounge aft display',(-.36,1.55,.09),(-.36,1.4,2),3.4,COOL,1.1,.6)
   with frame((.93,1.55,.044)):fit.cold_store()
   for s in [-1,1]:
    for z in [1.0,2.12]:fit.cap((s*1.34,z,.0502),.006)
  plant(-1.18,.18,.84,.95)
  bottle(.627,.16,.84,'iron');mug(.42,.2,.84,'iron')
 wardroom.dining()
 part('Crew deck / Accommodation / Galley')
 cabinet(2.52,10.566,2.724,'GL',5,.878,basin=(-.76,-.015,.70,.40))
 # Flush induction field with etched zones, one pan in use.
 fit.fillet((3.08,10.55,.8795),.86,.46,.005,.03,'panelglass',.0015,5)
 for x,q in ((2.87,.105),(3.31,.082)):
  fit.aperture((x,10.55,.882),2*q,2*q,[(-.0004,0,q),(.0004,.0002,q),(.0004,.0022,q),(-.0004,.0024,q)],'amberL' if x<3 else 'steel',12)
 fit.lathe((2.87,10.55,.8825),[(0,.10),(.004,.112),(.012,.118),(.085,.12),(.089,.123),(.091,.121),(.088,.116),(.012,.112)],'nickel',n=44)
 fit.limb([((2.87,10.66,.955),.028,.014),((2.86,10.76,.985),.022,.013),((2.85,10.87,.99),.026,.016)],'black',X)
 messfit.galleywall()
 light('Galley preparation',(2.539,10.55,1.535),(2.541,10.62,.87),11,(1,.80,.58),2.4,.03)
 for j in range(5):
  bottle(2.17+j*.085,10.30,.878,['olive2','milk','iron'][j%3],.16+(j%3)*.035,.031)
 fit.fillet((2.33,10.52,.8865),.34,.22,.017,.012,'wood',.004,4)
 fit.dispenser()
 part('Crew deck / Accommodation / Lounge')
 # Planting, a breakfast bar and two chairs draw the sitting area in around the settee.
 import atelier_cabins as soft
 soft.rug(2.70,14.05,2.75,1.95)
 fit.settee()
 with frame((.36,.13,0)):fit.low_table()
 fit.horizon()
 soft.peninsula((2.06,11.98,0),1.20)
 for x in [1.78,2.36]:soft.stool((x,12.42,0))
 soft.divider((1.43,13.16,0),1.36,90)
 soft.armchair((2.17,13.10,0),168);soft.armchair((3.24,13.17,0),-160,'leather')
 fit.lathe((3.78,13.45,0),[(0,.12),(.01,.12),(.016,.10),(.03,.02),(.44,.016),(.455,.10),(.46,.165),(.478,.165),(.483,.155)],'joinery',n=32)
 soft.lamp((3.80,13.47,.483),.30);mug(3.70,13.40,.483,'chalk')
 light('Lounge chairs pool',(2.7,13.3,2.33),(2.65,13.45,.4),95,(1,.68,.42),.06,kind='SPOT',spot=72)
