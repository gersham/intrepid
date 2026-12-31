"""Cranked delta pressure envelope, armour and flight hardware."""
from kit import *
from random import Random
from ramp_motion import WEB as RAMP_WEB
from atelier_hull_service import RESCUE_Y,rescue_liner
rng=Random(488)
# The two square jambs, pressure wall, sleeves and trim share one station.
# Local X follows the swept side aft, local -Y points out of the ship.
DOCK=SPEC['bridge']['exitStation']
DOCK_FORE,DOCK_AFT=DOCK-2.,DOCK+2.
def docking_frame():
 return frame((beam(DOCK),DOCK,1.25),turn=math.degrees(atan2(DOCK_AFT-DOCK_FORE,beam(DOCK_AFT)-beam(DOCK_FORE))))
def mix(a,b,t):return a+(b-a)*t
def section(y,side=1):
 w=beam(y)
 dep=depth(y) if y<=57 else sample([(57,2.9),(67,2.75),(72.5,2.67)],y)
 # Chines start at the edges of the pressure deck, leaving space for both torches.
 span=min(w,9.4)
 shoulder=sample([(0,1.75),(10,3.76),(28,6.33),(38,8.55),(46,8.65),(57,7.76),(67,7.78),(72.5,7.79)],y)
 wing=max(0,min(1,(y-38)/13))
 xs=[0,min(w*.30,2.05),shoulder*.78,shoulder,lerp(shoulder,w,.46),lerp(shoulder,w,.81),w]
 well=max(0,min(1,(y-51.7)/5.3,(74.0-y)/2.5)) if side<0 else 0
 heights=[dep,dep*.98,dep*lerp(.8,.996,well),dep*lerp(.48,.988,well),lerp(dep*.32,.58,wing),lerp(dep*.20,-.2,wing),lerp(.03,-.64,wing)]
 if side<0:
  # Continue the bow chine under the new forward trunnion. A shallow,
  # straight keel facet clears the folded shoe without changing the deck.
  lift=sample(SHIP['noseGear']['keel'],physical(y))
  heights=[z+lift*k for z,k in zip(heights,(1.,1.,.56,0.,0.,0.,0.))]
 return [V((x,y,1.25+side*(1.25+z))) for x,z in zip(xs,heights)]
def patch(y1,y2,k,side=1):
 a=section(y1,side);b=section(y2,side)
 return [a[k],a[k+1],b[k+1],b[k]]
def uv(q,a,b):return mix(mix(q[0],q[1],a),mix(q[3],q[2],a),b)
def sub(q,u,v,s,t):return [uv(q,u,v),uv(q,s,v),uv(q,s,t),uv(q,u,t)]
def armour(q,mat,offset=.06,gap=.045,corner=.16,side=1,th=.09,bv=.018):
 w=min((q[1]-q[0]).length,(q[2]-q[3]).length)
 l=min((q[3]-q[0]).length,(q[2]-q[1]).length)
 if min(w,l)<=gap*2.1:return
 a=gap/w;b=gap/l
 c=min(.35,corner/w);d=min(.35,corner/l)
 pts=[uv(q,u,v)+Z*offset*side for u,v in [(a+c,b),(1-a,b),(1-a,1-b-d),(1-a-c,1-b),(a,1-b),(a,b+d)]]
 plate(pts,mat,th,min(bv,th*.36),Z*side)
def local(q,u=.5,v=.5,offset=.085):
 x=(uv(q,1,v)-uv(q,0,v)).normalized()
 z=x.cross(uv(q,u,1)-uv(q,u,0)).normalized()
 return frame(uv(q,u,v)+Z*offset,m=basis(x,z.cross(x),z))
def grill(p,w,l,n,mat='steel',axis=0,depth=.09):
 with frame(p,turn=axis):
  box((0,0,0),(w,l,depth),mat,.022,.12)
  box((0,0,depth*.45),(w*.91,l*.93,depth*.36),'void',.009,.09)
  for j in range(n):
   with frame((0,(j-(n-1)*.5)*l*.86/n,depth*.7),pitch=-28):
    box((0,0,0),(w*.85,l*.51/n,.043),'silt',.009)
def hatch(p,w,l,base='black',cap='tile',c=.19):
 with frame(p):
  box((0,0,.02),(w,l,.08),base,.014,c)
  box((0,0,.062),(w-.114,l-.114,.052),cap,.014,c*.8)
  for s in [-1,1]:
   for j in [-1,1]:
    box((s*(w/2-.18),j*(l/2-.27),.09),(.086,.23,.018),base,.005,.02)
    box((s*(w/2-.18),j*(l/2-.27),.102),(.038,.1,.017),'rim',.004)
def rcs(p,size=1):
 with frame(p):
  cyl((0,0,.03),size*.65,.15,'black',Z,12,.025)
  ring((0,0,.137),size*.57,size*.43,.14,'titanium',Z,16,.02)
  cyl((0,0,.143),size*.43,.053,'void',Z,24)
  ring((0,0,.17),size*.29,size*.23,.048,'steel',Z,16)
  for i in range(4):
   with frame(turn=i*90):
    box((0,size*.694,.018),(size*.32,.048,.03),'safety',.005)
def sidewall(a,b):
 # The top and bottom chines are straight through the docking bay. Only the
 # side wall needs new ends where the machined pressure panel takes over.
 if a==DOCK_FORE:return
 A,B=section(a)[-1],section(b)[-1]
 C,D=section(a,-1)[-1],section(b,-1)[-1]
 if a!=SPEC['fuel']['scoopStart']:plate([A,B,D,C],'blueblk',.085,.012,X)
 # The chisel and the foredeck skin meet at an uninterrupted chine.
 if a<16:return
 for s,p,q in ((1,A,B),(-1,C,D)):
  bar(p,q,.19,.17,'metal',.025)
  if 0<a<38:bar(p-Z*.27*s,q-Z*.27*s,.14,.275,'shell' if s==1 else 'iron',.024)
 if a==SPEC['fuel']['scoopStart']:return
 with along((A.x,a,1.25),(B.x,b,1.25)) as length:
  with frame((length/2,-.055,0),m=basis(X,-Y,Z)):
   if a in (6.1,10,16,22,25):
    box((0,0,0),(length-.2,.11,.94),'carbon',.045,.05)
    for k in range(3):
     with frame(((k-1)*length*.31,.048,0),roll=24):
      box((0,0,0),(.115,.14,1.09),'iron',.02)
    box((0,.078,.52),(length*.82,.06,.057),'orange',.01)
   else:
    count=max(1,int(length/1.4))
    for k in range(count):
     x=(k-(count-1)*.5)*length/count
     box((x,0,0),(length/count*.84,.16,.7 if b<41 else .49),'iron',.04)
     box((x,.09,0),(length/count*.55,.08,.11),'void',.01)
def skin(flight):
 part('Airframe / Pressure shell')
 spans=[0,2.3,6.1,10,16,22,25,29,33,38,41,47.5,51.7,57,61,64.7,66.8,67,69.5,72.5]
 edges=sorted([v for v in spans if not 25<v<38]+[DOCK_FORE,DOCK_AFT])
 for sign in [-1,1]:
  with frame(mirror=sign):
   for a,b in zip(edges,edges[1:]):sidewall(a,b)
   for j,(a,b) in enumerate(zip(spans,spans[1:])):
    for s in [1,-1]:
     for k in range(0 if a<67 else 3,6):
      part('Airframe / Pressure shell')
      q=patch(a,b,k,s)
      # Above the medical spaces and mess, the launch trays sit on the
      # sealed cabin roof. The outer folded skin carries the hatch returns.
      if s>0 and 2.3<=a<16 and k>=1:continue
      if a==69.5:continue
      if s<0 and b<=6.1 and k<3:continue # Aperture and matching facets in drop.keel()
      if k==4:
       import watchposts
       if watchposts.liner(q,a,b,s):continue
      if s<0 and k==0:
       import escape
       if a<module_station(escape.Y0+escape.XL) and b>module_station(escape.Y0-escape.XL):
        escape.liner(q,a,b)
        continue
      if s>0 and k==0 and a in (16,22):
       # The rigid charge tray closes the shallow recess in the foredeck.
       continue
      if s>0 and k==0 and a<RESCUE_Y<b:
       rescue_liner(q)
       continue
      # The raised service deck replaces the old centre skin. Keep the two
      # pressure returns at the outer longerons, clear of the instrument slots.
      if s>0 and k<2 and b>39.43 and a<67:
       part('Airframe / Pressure shell / Dorsal return')
       if a<39.43:plate(patch(a,39.43,k),'iron',.10,.005,Z)
       if k==1:
        if a<51.4:
         r=patch(max(a,39.43),min(b,51.4),1)
         e,f=[mix(p,t,(3.87-p.x)/(t.x-p.x)) for p,t in [(r[0],r[1]),(r[3],r[2])]]
         plate([e,r[1],r[2],f],'iron',.1,.008,Z)
        if b>51.4:plate(patch(max(a,51.4),b,1),'iron',.1,.006,Z)
       continue
      # Split only the keel facets crossed by a well. Keep the skin beneath
      # the workshop stairs fixed when the two long main covers are open.
      nose=SPEC['noseGear']
      forward=a<nose['wellAft'] and b>nose['wellFore']
      if forward:
       front,back=nose['wellFore'],nose['wellAft']
      else:
       front,back=SPEC['mainGear']['wellFore'],SPEC['bayStairs']['fore']
      if s<0 and k<=(1 if forward else 2) and a<back and b>front:
       if a<front:plate(patch(a,front,k,s),'carbon',.10,.008,-Z)
       if b>back:plate(patch(back,b,k,s),'carbon',.10,.008,-Z)
       q=patch(max(a,front),min(b,back),k,s)
       if forward and k==1:
        # The nose opening crosses the first chine. Retain the fixed
        # strip out to the second chine, including the apron lamp seat.
        edge=nose['wellEdge']+.11
        f,g=[mix(u,v,(edge-u.x)/(v.x-u.x)) for u,v in ((q[0],q[1]),(q[3],q[2]))]
        plate([f,q[1],q[2],g],'carbon',.10,.008,-Z)
        q=[q[0],f,g,q[3]]
       if not flight:continue
       part('Airframe / Landing covers')
       plate(q,'carbon',.028,.006,-Z)
       continue # The matching exterior plate follows the belly loft.
      plate(q,'carbon' if k in (0,2,4) else 'iron',.1,.008,Z*s)
      if b-a<.3:continue
      w=(q[1]-q[0]).length
      if k==0:base='navy' if a<25 or 33<=a<51.7 or a>61 else 'shell'
      elif k==1:base='shell' if a<51 else 'tile'
      elif k==2:base='porcelain' if a in (6.1,10,16,22,25,29,33,47.5,51.7,57) else 'tile'
      elif k==3:base='iron' if a<41 else 'silt'
      elif k==4:base='shell'
      else:base='shell' if a>=38 else 'tile'
      if s<0:base=['steel','iron','silt','black','tile','iron'][k]
      if k in (1,2,4,5) and a in (22,61):base='iron' if k!=5 else 'basalt'
      if k==0 and a<16:base='shell'
      if a==41 and k>=4:base='black'
      if k==3 and a>=47.5:base='black'
      # Major plates and their smaller inspection fields.
      groove=k in (1,2,4) and w>1.35 and b-a>3.5
      if groove and j%3!=0:
       split=.72 if j%2 else .32
       armour(sub(q,0,0,1,split),base,.09,.035,.15,s)
       armour(sub(q,0,split,1,1),base if j%2 else ('shell' if base!='orange' else 'orange'),.078,.035,.19,s)
      else:armour(q,base,.084,.036,.23,s)
      if w>.7 and k in (1,2,5) and b-a>1.2:
       for u in (.13,.87):
        for v in (.11,.85):
         if w<1.25 and u>.5:continue
         arm=sub(q,u-.028,v-.021,u+.028,v+.021)
         armour(arm,'steel',.115,0,.005,s,.025,.003)
      if s<0:continue
      if k==1 and a in [10,25,64.7]:
       with local(q,.4,.5,.099):
        hatch((0,0,0),min(1.7,w*.62),min((b-a)*.6,2.3),'iron','silt' if a!=38 else 'black')
      if k==2 and a in (16,33):
       with local(q,.56,.46,.14):rcs((0,0,0),min(w*.53,1.05))
      if k==4 and a==64.7:
       with local(q,.5,.46,.112):rcs((0,0,0),.94)
      if k==2 and a<38 and a>6 or k==5 and 47<a<67:
       armour(sub(q,.74,0,.801,1),'primer' if a not in (22,61,64.7) else 'oxide',.125,.007,.018,s,.035,.004)
       armour(sub(q,.64,0,.68,1),'blueblk',.122,.004,.015,s,.032,.004)
      if k in (1,4) and w>2.2 and b-a>2.7:
       with local(q,.2,.18,.124):
        for h in range(3):box((0,h*.086,0),(.45-h*.086,.043,.022),'ink',.003)
   from nozzle import fairing
   fairing(section,armour)
   # The two inlet wells and their guide vanes are built with the wing
   # leading edge in scoops.py.
   part('Airframe / Pressure shell')
 # Centerline terminators
 for y in [0,SPEC["stations"][-1]]:
  a=section(y);b=section(y,-1)
  for i in [-1,1]:
   with frame(mirror=i):
    for k in range(6):
     if y>0 and k>=3:continue
     if y>0:
      plate([a[k],a[k+1],V((a[k+1].x,y,2.5)),V((a[k].x,y,2.5))],'iron',.1,.012,Y)
     else:plate([a[k],a[k+1],b[k+1],b[k]],'iron',.12,.015,Y if y else -Y)
def tail():
 part('Airframe / Upswept stern')
 # Insert pressure skins between the former after bulkhead and the new sill.
 # Engine stations are independent of the ramp hinge.
 for s in [-1,1]:
  with frame(mirror=s):
   for a,b in [(67,69.5),(69.5,71)]:
    for k in range(3):
     for face in [1,-1]:
      # The centre strip is now the continuous mission sill all the way
      # to the aft pressure bulkhead. Keep the flank returns on both sides.
      if face>0 and k==0:continue
      q=patch(a,b,k,face)
      plate(q,'carbon',.106,.012,Z*face)
      armour(q,(['navy','tile','silt'] if face>0 else ['metal','iron','iron'])[k],.079,.039,.135,face,.085,.014)
   # Outboard side of the new sealed freight volume.
   box((7.706,65.262,-.037),(.143,16.722,5.394),'iron',.025)
   for y in [58.82,62.49,66.16,69.83,72.511]:
    span=3.562 if y<72 else 1.641
    box((7.807,y,-.723),(.109,span,3.852),'steel',.028,.076)
    box((7.879,y,-1.467),(.051,span-.26,.611),'silt',.016,.035)
    box((7.901,y,-1.794),(.046,span-.29,.047),'ochre',.006)
   # Terminate the freight floors at the new outboard jambs. No fixed
   # metal hangs across the lower leaf or its sidecar actuators.
   margin=RAMP_WEB-.05
   run=7.72-margin
   box((margin+run/2,72.214,-2.613),(run,2.686,.215),'iron',.033,.076)
   box((margin+run/2,72.251,-2.762),(run-.181,2.477,.139),'metal',.036,.159)
   for k in range(3):
    box((margin+run*(k+.5)/3,72.213,-2.862),(run/3-.143,2.33,.091),'steel',.022,.116)
   box((5.47,72.196,2.641),(4.507,2.44,.158),'steel',.018,.087)
 # The fixed tail extends past the swing leaf. Leave the cargo shoulder clear.
 with frame((0,SPEC['stations'][-1]-67,0)):_fixed_tail()
def _fixed_tail():
 # Fixed overhead fairing, rising clear of the bottom ramp leaf.
 rows=[(67,7.795,5.25,2.68),(71.5,7.79,5.2,1.0),(72.5,7.79,5.18,1.43),(78,4.29,5.1,3.8)]
 for s in [-1,1]:
  with frame(mirror=s):
   for (a,w,h,f),(b,t,j,g) in zip(rows,rows[1:]):
    def lineAt(y,r,z,k):
     e=min(1.24,(z-k)*.42)
     return [V(i) for i in [(0,y,z),(.42*r,y,z-.03),(.82*r,y,z-e*.48),(r,y,z-e),(r,y,k+e*.24),(.81*r,y,k),(0,y,k)]]
    left=lineAt(a,w,h,f);right=lineAt(b,t,j,g)
    for k,mat in enumerate(['navy','chalk','tile','iron','black','iron']):
     q=[left[k],left[k+1],right[k+1],right[k]]
     # Above the extended port and starboard freight holds the underside
     # stays above the ceiling. It drops only over the ramp aperture.
     if a==67 and k in (3,4,5):
      if k==3:
       plate([(w,a,2.62),(w,a,h-1.235),(t,b,j-1.235),(t,b,1.31),(w,69.41,2.62)],'iron',.113,.018,X)
      elif k==4:
       plate([(RAMP_WEB,69.44,2.625),(w,69.44,2.625),(t,b,1.28),(RAMP_WEB,b,1.019)],'iron',.092,.017,-Z)
       plate([(RAMP_WEB,67,2.68),(RAMP_WEB,69.44,2.625),(RAMP_WEB,b,1.019)],'metal',.115,.012,X)
      else:
       plate([(0,67,2.5),(RAMP_WEB,67,2.5),(RAMP_WEB,b,1),(0,b,1)],'iron',.14,.02,-Z)
      continue
     plate(q,'steel',.14,.02,(0,0,1) if k<3 else (1,0,0) if k==3 else (0,0,-1))
     if k<3:armour(q,mat,.105,.039,.19)
     if k==1 and a==72.5:armour(sub(q,.132,0,.288,1),'silt',.145,.008,.02,1,.04)
   # Hollow pressure casing. The aft face lies beyond the last pallet,
   # and the lock jambs remain entirely outside the vehicle clearance.
   casing=SPEC['bayWidth']/2-RAMP_WEB
   box((RAMP_WEB+casing*.5,68.188,-.027),(casing,2.373,5.208),'steel',.042,.073)
   box((5.092,69.376,-.034),(5.333,.191,5.243),'steel',.072,.082)
   for j in range(4):
    box((3.42+j*1.093,69.512,.045),(.955,.226,4.532),'iron',.046,.069)
    for h in [-1.739,1.71]:
     box((3.42+j*1.093,69.666,h),(.736,.093,.279),'black',.023)
   box((RAMP_WEB,68.12,0),(.234,2.316,5.08),'metal',.034,.081)
   box((RAMP_WEB-.01,69.271,.3),(.18,.086,3.68),'warmL',.025)
   box((6.92,69.754,1.19),(1.238,.291,1.862),'black',.064,.127)
   for z in (1.83,-1.71):
    box((4.89,69.771,z),(1.25,.178,.072),'redL',.018)

def forebody():
 part('Airframe / Sensor array')
 # The chisel retains its sensor face. The side banks are fitted separately.
 from radome import cap
 cap()
 for i in [-1,1]:
  with frame(mirror=i):
   for q in (patch(10,16,1),patch(25,29,1)):
    with local(q,.55,.55,.136):
     for v in [-.7,.7]:
      box((0,v,0),(.79,.28,.025),'blueblk',.005,.1)
      for j in range(3):box((-.23+j*.23,v,.023),(.12,.09,.028),'orange' if j==0 else 'rim',.004)
 # The foredeck and the rescue coaming are built on the continuous outer skin.
def weapons():
 from outfitting import emitters,magazine
 emitters();magazine()
def nacelles(flight):
 part('Airframe / Plasma torches')
 for i in [-1,1]:
  side=i
  with frame((SPEC['engine']['offset']*i,0,1.25),mirror=i):
   part('Airframe / Coil packs')
   rows=[(48,.59),(49.6,1.32),*SPEC['torchAccess']['casing'],(55.1,1.78),(56,1.31),(62.8,1.31),(64,1.73),(66.9,.94),(67.5,1.13)]
   for (y,r),(b,s) in zip(rows,rows[1:]):tube((0,y,0),(0,b,0),r,'steel',36,s,.018,cap=False)
   for j in range(6):ring((0,56.42+j*1.07,0),1.67,1.27,.32,'cu',Y,24,.035)
   for y in [49.771,51.013,53.97,55.288,63.894,65.468]:
    r=1.75 if y in [53.97,55.288,63.894] else 1.412
    ring((0,y,0),r+.035,r-.195,.236,'metal',Y,24,.023)
    for k in range(10):
     with frame((0,y,0),roll=36*k):
      box((0,0,r+.117),(.192,.496,.224),'steel',.039,.049)
      box((0,.015,r+.23),(.117,.166,.038),'safety' if k%3 else 'rim',.006)
   for i in [-1,1]:
    for k in range(2):
     x=i*(.682+k*.344)
     tube((x,54.48,1.078-k*.157),(x,64.23,1.078-k*.157),.091,'metal' if k else 'brass',12)
   part('Airframe / Plasma torches')
   # Dorsal nacelle fairing around the coil spine
   covers=[(47.6,1.05,1.53),(50.4,1.84,2.37),(54,2.16,2.85),(62,2.31,2.93),(65,2.27,2.76),(67,2.2,2.38),(70.3,2.71,1.77),(72.38,2.87,1.4)]
   def arch(y,w,h):
    return [V((u*w,y,v*h)) for u,v in [(-1,0),(-.98,.65),(-.66,.93),(-.48,1),(.48,1),(.66,.93),(.98,.65),(1,0)]]
   # Both overwing covers are continuous on the outside. Interrupt only the
   # buried inner return that used to bisect the maintenance room.
   access=SPEC['torchAccess']
   def cover_at(y):
    t=(y-50.4)/3.6
    return (y,lerp(1.84,2.16,t),lerp(2.37,2.85,t))
   for j,(p,q) in enumerate(zip(covers,covers[1:])):
    l=arch(*p);r=arch(*q)
    for k in range(7):
     if k==0 and p[0]==50.4:
      for a,b in [(l,arch(*cover_at(access['fore']-.069))),(arch(*cover_at(access['aft']+.069)),r)]:
       closed=[a[0],a[1],b[1],b[0]]
       plate(closed,'black',.072,.018,Z)
       armour(closed,'iron',.096,.048,.103)
      continue
     quad=[l[k],l[k+1],r[k+1],r[k]]
     plate(quad,'black',.072,.018,Z)
     mat='shell' if k in (1,5) else 'tile' if k in (2,4) else 'iron'
     if j==3:mat='basalt' if k in (1,2,4,5) else 'black'
     armour(quad,mat,.096,.048,.17)
   from nozzle import slot,plume
   slot(flight,side)
   if flight:plume(side)
def hatch_side():
 part('Airframe / Docking collars')
 half=math.hypot(DOCK_AFT-DOCK_FORE,beam(DOCK_AFT)-beam(DOCK_FORE))*.5
 for i in [-1,1]:
  with frame(mirror=i):
   with docking_frame():
    # The collar encloses a real bore through the pressure wall. Its two
    # sliding leaves are fitted in physical coordinates by gates.build().
    from atelier import facing,skin,rect,flat
    hole=[(.815*cos(t*tau/64),.815*sin(t*tau/64)) for t in range(64)]
    with facing((0,0,0),out=-Y):
     # The grip on a translating plug reaches 30.5 mm outboard. Stand the
     # face off the wall and close the perimeter outside the slide pockets.
     for s in (-1,1):
      box((s*(half-.072),0,0),(.17,2.55,.12),'iron',.005)
      box((0,s*1.211,0),(2*half-.276,.16,.12),'iron',.005)
     skin(rect(0,0,2*half,2.56,.019),flat,.071,.046,'steel',.009,[hole],.18)
    for w,r,mat in [(.14,1.38,'black'),(.29,1.18,'rim'),(.34,1.02,'carbon'),(.39,.97,'brass')]:
     ring((0,-w,0),r,r-.13,.16,mat,Y,16,.024)
    ring((0,-.239,0),.855,.795,.374,'iron',Y,64,.007)
    ring((0,-.389,0),.871,.778,.038,'rim',Y,64,.004)
    for j in range(8):
     with frame((0,-.4,0),roll=j*45):
      box((0,0,1.135),(.22,.22,.21),'metal',.02)
      fastener((0,-.12,1.135),-Y,.055)
    for x in (.34-half,half-.34):
     box((x,-.132,.05),(.153,.153,1.834),'iron',.015,.033)
     box((x,-.19,.05),(.094,.14,1.72),'tealL',.014)
def exterior(flight):
 rng.seed(488);skin(flight);forebody();tail();weapons();nacelles(flight);hatch_side()
