"""The pressure spine, EVA crossroads, twin plant bypasses and service trunks."""
from interior import *
import cabin
def rib(w,y,floor=0,industrial=False):
 m='metal' if industrial else 'wall2'
 with frame((0,y,floor)):
  for i in [-1,1]:
   x=(w/2-.158)*i
   bar((x,0,.26),(x,0,1.864),.147,.127,m,.023,X)
   bar((x,0,1.84),(x-.314*i,0,2.23),.148,.137,m,.019,X)
   bar((x-.3*i,0,2.225),(.0,0,2.267),.153,.136,m,.023,X)
   bar((x,0,.32),(x-.084*i,0,.08),.148,.142,m,.025,X)
   for z in [.259,1.73]:
    box((x,0,z),(.147,.186,.126),'black',.024,.034)
    box((x,0,z),(.156,.192,.012),'orange' if industrial else 'silt',.002,.036)
   for t in [-1,1]:screw(x,t*.081,1.331)
def corridor(x,a,b,w,doorsL=(),doorsR=(),industrial=False):
 part('Crew deck / Transit / '+('Port' if x<0 else 'Starboard' if x>0 else 'Spine'))
 with frame((x,0,0)):
  wall((-w/2,b),(-w/2,a),[(b-y,m,s,op) for y,m,s,op in doorsL],dark=industrial,thin=True)
  wall((w/2,a),(w/2,b),[(y-a,m,s,op) for y,m,s,op in doorsR],dark=industrial,thin=True)
  roomdeck(-w/2,w/2,a,b,'deck' if industrial else 'walk',True)
  cabin.trunk(w,a,b,industrial)
  runner(0,a+.03,b-.03,w-.59,'orange' if industrial else 'titanium')
  for side,doors in [(-1,doorsL),(1,doorsR)]:
   x0=side*(w/2-.11)
   pos=a
   for y,q,_,op in sorted(doors)+[(b,0,None,True)]:
    l=y-q*.5-pos
    if l>.41:
     mid=pos+l*.5
     for z,th,mat in [(.097,.19,'iron'),(.286,.194,'steel'),(.45,.108,'metal'),(1.94,.089,'black')]:
      box((x0,mid,z),(.147,l-.162,th),mat,.017,.043)
     for z in [.216,.418]:
      tube((x0-side*.069,pos+.135,z),(x0-side*.069,pos+l-.135,z),.021,'cu',10)
     if l>.82:box((x0-side*.074,mid,.109),(.015,.12,.017),'safety' if industrial else 'silt')
     if l>1.02:
      with frame((x0,mid,0),turn=side*90):
       count=max(1,round(l/1.39));step=(l-.327)/count
       for j in range(count):
        xx=step*(j-(count-1)*.5)
        fbox((xx,0,1.19),step-.03,1.383,.044,'iron' if industrial else 'wall',.011,.094)
        fbox((xx,.028,1.19),step-.123,1.261,.023,'steel' if industrial else 'wall2',.009,.081)
        fbox((xx,.045,1.19),step-.153,1.229,.022,'resin' if industrial else 'wall',.009,.076)
        if step>.57:
         wallGrille(xx,.062,.747,step*.58,.162,4)
         label('S-'+str(round(mid+j)).zfill(2),(xx,.062,1.62),.050,'paint' if industrial else 'ink',X,Z,1)
         box((xx,.0575,1.578),(.115,.0025,.0055),'orange')
         for i in [-1,1]:
          for m in [-1,1]:screw(xx+i*(step/2-.159),.069,1.23+m*.46)
    pos=y+q*.5
   for j in range(3):
    xx=side*(w/2-.132-.107*j)
    tube((xx,a+.017,2.292),(xx,b-.019,2.292),.053,['cu','rim','rubber'][j],12)
  # One recessed downlight in alternate ceiling pans. Isolate the pools and
  # leave the diagonal shoulder members and side walls unlit.
  n=max(1,round((b-a)/2.16));step=(b-a)/n
  transverse=SPEC['isolation']+[SPEC['crossroads']['bayLock']] if industrial else []
  for k in range(n+1):
   y=a+k*step
   if k in (0,n) or any(abs(y-z)<.32 for z in transverse):continue
   if any(abs(y-d[0])<.5*d[1]+.211 for d in list(doorsL)+list(doorsR)):continue
   rib(w,y,industrial=industrial)
  for k in range(n):
   y=a+(k+.5)*step
   box((0,y,2.418),(w-.71,step-.049,.125),'steel',.018,.084)
   fbox_mat='iron' if industrial else 'metal'
   fillet((0,y,2.349),.54,step-.208,.047,.081,fbox_mat,.011)
   if k%2==0:
    for z in transverse:
     if abs(y-z)<.426:y+=.487 if y>=z else -.487
    ceilinglight(0,y,2.322,.14,min(1.04,step*.46),'softL',11 if industrial else 15,CW if k%4 else DAY)
   else:
    for q in (-1,1):
     box((q*.19,y,2.319),(.011,step-.562,.019),'black',.002)
    for j in range(5):
     box((0,y+.061*(j-2),2.322),(.232,.024,.01),'carbon',.002)
  if industrial:
   chamber=(b+SPEC['crossroads']['bayLock'])*.5
   for y in [chamber-.633,chamber+.633]:
    box((0,y,.015),(1.17,.073,.013),'iron')
    for j in range(-5,6):
     bar((j*.098-.026,y-.034,.023),(j*.098+.026,y+.034,.023),.03,.004,'safety')
   for side in (-1,1):
    with frame((side*.493,chamber,0),turn=side*90):
     sbox((0,0,1.391),.916,.429,.07,'black',.04,.008)
     label('BAY   LOCK  '+('P' if x<0 else 'S'),(0,.036,1.457),.086,'paint',X,Z,1,.142,.825)
     label('INTERLOCK  /  AUTO CYCLE',(0,.036,1.316),.035,'safety',X,Z,1,.089,.816)
     box((0,.037,1.247),(.394,.003,.013),'amberL')

def rescue():
 # True hole in the junction overhead, a pressure barrel to the outer lid,
 # and a recessed handwheel with three red dogs on the cabin face.
 from atelier import skin,flat,rect
 y=SPEC['crossroads']['rescue']
 with frame((0,y,0)):
  hole=[(.523*cos(j*tau/64),.523*sin(j*tau/64)) for j in range(64)]
  skin(rect(0,0,10.6,1.55,.004),flat,2.605,2.5,'iron',.003,[hole],.28)
  from atelier_hull_service import RESCUE_LID,RESCUE_RADIUS
  upper=RESCUE_LID-.4
  ring((0,0,(upper+2.53)*.5),.548,.502,upper-2.53,'metal',Z,64,.006)
  ring((0,0,upper-.034),RESCUE_RADIUS+.039,.502,.072,'steel',Z,64,.005)
  for k in range(7):
   z=2.641+k*.282
   bar((-.216,.432,z),(.216,.432,z),.033,.03,'safety',.006)
   for t in (-1,1):bar((t*.209,.433,z),(t*.209,.497,z),.034,.039,'iron',.003)
  for h in [2.686,upper-.228]:
   ring((0,0,h),.553,.455,.089,'rubber',Z,64,.007)
  for h,r,t,l,mat in [(2.471,.636,.50,.106,'iron'),(2.412,.601,.558,.056,'titanium'),
                         (2.411,.552,.534,.044,'safety'),(2.427,.517,.476,.064,'rubber')]:
   ring((0,0,h),r,t,l,mat,Z,64,.005)
  cyl((0,0,2.46),.487,.107,'navy',Z,64,.012)
  cyl((0,0,2.387),.438,.046,'metal',Z,48,.008)
  ring((0,0,2.356),.381,.362,.028,'black',Z,64,.004)
  for j in range(12):
   with frame(turn=j*30):
    fastener((.58,0,2.379),-Z,.019)
    if j%4==3:
     fbox((.484,0,2.362),.168,.052,.119,'ember',.009,.017)
     cyl((.46,0,2.329),.028,.011,'steel',Z,12)
    if j%4==0:
     bar((.072,0,2.298),(.236,0,2.298),.036,.028,'titanium',.004)
  cyl((0,0,2.345),.092,.128,'black',Z,28,.007)
  cyl((0,0,2.274),.059,.033,'safety',Z,16,.004)
  ring((0,0,2.298),.248,.21,.037,'ember',Z,56,.009)
  for sign in [-1,1]:
   with frame(turn=180 if sign<0 else 0):
    fillet((.92,0,2.458),.423,1.047,.09,.042,'black',.008)
    label('ESCAPE',(.85,0,2.411),.084,'sign',-Y,X,1,.21)
    label('RESCUE   /   01',(.996,0,2.411),.042,'safety',-Y,X,1,.194)
    for k in [-1,1]:
     fillet((.933,.436*k,2.408),.189,.028,.008,.01,'amberL',.002)
  for i in (-1,1):light('Rescue wheel',(i*.697,-.184,1.979),(0,.031,2.36),4.3,WW if i<0 else CW,.164,.09)
def junction():
 part('Crew deck / Transit / Lock junction')
 flatdeck([(-5.3,25),(5.3,25),(5.3,26.55),(-5.3,26.55)],ceiling=None,mat='carbon')
 floorfield(-5.3,5.3,25,26.55,mat='deck',busy=True)
 rescue()
 wall((-5.3,25),(5.3,25),[(5.3,1.55,'02   /   HABITATION',True)],dark=True)
 wall((5.3,26.55),(-5.3,26.55),[(.75,1.34,'STBD',True),(9.85,1.34,'PORT',True)],dark=True)
 for i in [-1,1]:
  with frame((5.3*i,SPEC['crossroads']['rescue'],0),turn=i*90):door(1.26,'STORE',True)
  for j in range(3):
   x=i*(1.36+j*1.46)
   if j==1:ceilinglight(x,25.78,2.378,.877,.149,'softL',14,WW if i<0 else DAY)
   for y in [25.364,26.204]:box((x,y,2.41),(1.373,.317,.119),'metal',.017,.058)
  for y in [25.31,26.19]:
   box((i*2.59,y,.005),(3.139,.010,.012),'safety')
  for j in range(3):
   for t in [-1,1]:bar((i*(3.91+.25*j),25.78,.024),(i*(3.76+.25*j),25.78+.22*t,.024),.016,.006,'paint')
  with frame((2.386*i,25.168,1.271)):
   sbox((0,.035,0),2.0,.44,.10,'black',.05,.01)
   label('0'+str(1 if i<0 else 2),(-.76*i,.0865,0),.20,'paint',X,Z,1)
   label('PORT' if i<0 else 'STARBOARD',(.12*i,.0865,.055),.085,'sign',X,Z,1)
   label('AIRLOCK    /    BRIDGE',(.12*i,.0865,-.075),.035,'orange',X,Z,1)
   box((0,.0855,-.165),(1.72,.003,.007),'tealL')
  with frame((2.32*i,26.396,1.235),turn=180):
   for j in [-1,1]:trim(j*.59,.021,0,1.12,1.63,'',True)
   monitor((0,.108,.11),.644,8)
   label('EMERGENCY SUPPLY',(0,.119,-.344),.036,'paint',X,Z,1,.127)
 for j in [-1,1]:
  for k in range(2):
   for x in [-1,1]:
    y=25.775+j*(.433+k*.103)
    tube((5.23*x,y,2.34),(1.208*x,y,2.34),.042,'rubber' if not k else 'rim',10)
    cyl((1.213*x,y,2.34),.064,.076,'steel',X,12,.006)
def forepass():
 p=SPEC['passage']
 def cabins(side):
  return [(r['door'],r['clear'],SHIP['rooms'][name].upper(),True)
          for name,r in SHIP['accommodation'].items() if r['side']==side]
 corridor(0,16,SHIP['stations'][5],p,cabins(-1),cabins(1))
 corridor(0,4,10,p,[(7.5,1.06,'MEDICAL',True)],[(7.5,1.06,'LAB',True)])
 with frame((0,SHIFT,0)):junction()
 part('Crew deck / Transit / Command threshold')
 with frame((0,aft_station(26.345),1.35),turn=180):
  fbox((0,0,0),2.133,.803,.086,'black',.016,.089)
  label('01     /     COMMAND',(0,.053,.076),.10,'sign',X,Z,1,.18)
  label('PORT                     STBD',(0,.055,-.147),.045,'safety',X,Z,1,.197)
  for i in [-1,1]:
   for k in (-1,1):bar((i*.917,.059,-.148),(i*.768,.061,-.148+k*.112),.021,.016,'amberL')
def sidepass():
 for i in [-1,1]:
  from gates import INVENTORY
  # Cut the side walls from the same schedule as the moving leaves.
  def openings(distance):
   return [(module_station(g['z']),g['width'],g['title'],not g['closed']) for g in INVENTORY
     if g['x']==i*distance and g['angle']==90 and g['z']>SHIP['stations'][6]]
  inside,outside=openings(3.8),openings(5.3)
  corridor(4.55*i,26.55,SPEC['bayStairs']['fore'],1.5,*([inside,outside] if i>0 else [outside,inside]),True)
  with frame((i*4.55,SPEC['bayStairs']['fore'],0),turn=180):door(1.25,'VEHICLE BAY  /  DOWN',True)
