"""Electric trail motorcycle in its deck channel. Wheels point aft (+Y)."""
from kit import *
from interior import fbox, sbox
from fieldrig import link, operator


def wheel():
 # Deep shoulder lugs, a hollow rim with crossed spokes and inboard brake rotor.
 torus((0,0,0),.254,.070,'rubber',X,36,10)
 ring((0,0,0),.209,.18,.088,'metal',X,28,.004)
 cyl((0,0,0),.064,.158,'iron',X,14,.005)
 for k in range(30):
  with frame(pitch=12*k):
   with frame((0,0,.32),turn=19*(-1)**k):
    box((0,0,0),(.093,.044,.021),'grip',.004,.009)
   for j in (-1,1):
    with frame((.058*j,.028,.296),roll=j*37):
     box((0,0,0),(.043,.039,.016),'rubber',.003)
 for j in (-1,1):
  ring((j*.045,0,0),.199,.194,.007,'safety',X,30)
  ring((j*.078,0,0),.131,.108,.009,'titanium',X,24)
  for k in range(10):
   with frame(pitch=k*36):
    tube((j*.035,-.028,.043),(j*.026,.056,.187),.005,'rim',6)
    bar((j*.073,.015,.047),(j*.073,-.038,.121),.012,.016,'steel',.002,X)
  cyl((j*.105,0,0),.027,.063,'nickel',X,10)


def sideplate(x,profile,d,mat):
 with frame((x,0,0),m=basis(Y,Z,X)):prism(profile,-d/2,d/2,mat,.009)


def bike():
 radius=.331
 base=.114
 link('shoes')
 box((0,-.38,.079),(.637,.136,.044),'iron',.005,.021)
 box((0,0,.072),(.116,1.188,.045),'steel',.007,.015)
 # Individual pull-out tire shoes; there is no high lip across the exit.
 for j in (-1,1):
  with frame((0,j*.731,base)):
   box((0,0,-.012),(.247,.609,.024),'iron',.006,.034)
   with frame((0,0,radius)):
    link('front' if j>0 else 'rear')
    wheel()
    # Calipers stay with the fork / swingarm while the brake discs turn.
    link('fork' if j>0 else 'body',(0,-.339,.738) if j>0 else (0,.731,-radius))
    box((.077,.099,-.025),(.041,.068,.114),'brass',.008,.019)
   link('shoes')
   # Short nose ramp lets both tires roll off before the slide returns.
   with frame(m=basis(Y,Z,X)):
    prism([(.301,-.023),(.692,-.109),(.692,-.101),(.301,0)],-.097,.097,'metal',.003)
   for k in (-1,1):
    box((k*.099,0,.042),(.032,.456,.089),'metal',.005,.018)
    bar((k*.099,.032,.064),(k*.099,j*.229,.154),.03,.038,'safety',.005)
    fastener((k*.118,j*.133,.07),X*k,.012)
    # Paired rollers support the projecting end after it clears the rack.
    # Leave a gap either side of the rack crossmember.
    cyl((0,k*.209,-.061),.049,.176,'rubber',Y,12)
    box((0,k*.209,-.041),(.091,.129,.055),'steel',.006)
 with frame((0,0,base)):
  link('body')
  # One through-spindle motor, cooling plate, and removable traction battery.
  cyl((0,-.171,.381),.147,.276,'black',X,20,.012)
  for j in (-1,1):
   with frame(mirror=j):
    cyl((.145,-.171,.381),.112,.049,'titanium',X,18,.006)
    ring((.174,-.171,.381),.091,.061,.011,'iron',X,16)
    tube((.139,-.166,.374),(.127,-.731,.331),.04,'titanium',10,.024)
    tube((.127,-.725,.331),(.105,-.337,.613),.022,'metal',10)
    a=V((.09,-.328,.387));b=V((.091,-.197,.731))
    tube(a,b,.026,'nickel',10)
    for k in range(7):
     cyl(a.lerp(b,.26+.08*k),.045,.016,'safety',(b-a).normalized(),10)
    tube((.088,-.652,.789),(.094,-.14,.69),.022,'steel',10)
    tube((.132,-.193,.423),(.109,.317,.861),.026,'metal',10)
    tube((.132,-.193,.423),(.128,.206,.281),.027,'metal',10)
    tube((.128,.206,.281),(.12,.385,.807),.026,'titanium',10)
    tube((.121,-.072,.354),(.237,-.072,.354),.019,'grip',10)
    link('fork')
    # Telescopic fork, fork crown, protected stanchion and brake hose.
    a=V((.102,.731,.331));b=V((.102,.392,1.069))
    tube(a,b,.021,'nickel',10)
    tube(a,a.lerp(b,.367),.032,'steel',10)
    tube(a.lerp(b,.694),b,.033,'brass',10)
    hose([a,(.13,.581,.641),(.131,.543,.858),(.14,.382,.99),(.287,.301,1.101)],.008,'rubber')
    link('stand',(0,-.146,.599))
    bar((.135,-.146,.599),(.27,-.371,-.005),.028,.033,'iron',.002)
    tube((.276,-.38,.002),(.141,-.152,.633),.014,'safety',8)
    box((.276,-.38,-.011),(.085,.103,.027),'steel',.005)
    link('body')
  sideplate(0,[(-.211,.438),(.055,.28),(.211,.314),(.341,.693),
               (.147,.806),(-.149,.651)],.239,'black')
  sideplate(0,[(-.637,.741),(-.641,.808),(-.373,.827),(-.061,.755),
               (.178,.831),(.23,.71),(-.141,.665)],.211,'grip')
  sideplate(0,[(-.032,.708),(.164,.867),(.343,.895),(.388,.729),
               (.185,.618),(.078,.625)],.291,'safety')
  for j in (-1,1):
   with frame(mirror=j):
    sideplate(.125,[(-.133,.601),(.155,.619),(.178,.354),(-.022,.372),(-.124,.463)],.035,'navy')
    sideplate(.126,[(-.586,.695),(-.149,.577),(.038,.654),(-.306,.761),(-.62,.788)],.039,'shell')
    for k in range(5):
     tube((.149,-.062+.04*k,.46),(.149,-.031+.04*k,.55),.007,'metal',6)
    label('07',(.149,-.312,.678),.058,'ink',-Y*j,Z,1)
  fbox((0,-.659,.768),.174,.043,.03,'redL',.003,.012)
  link('fork')
  for z,y in ((.903,.473),(1.033,.41)):cyl((0,y,z),.039,.256,'steel',X,12)
  with frame((0,.525,.968),pitch=22):
   fbox((0,0,0),.228,.233,.128,'navy',.011,.045)
   sbox((0,.066,-.021),.173,.088,.039,'sensor',.026)
   fbox((0,.087,-.012),.128,.021,.007,'silkL',.002,.006)
  bar((0,.421,.831),(0,.894,.816),.159,.035,'safety',.009)
  hose([(-.356,.28,1.079),(-.206,.317,1.09),(-.127,.407,1.047),
        (.127,.407,1.047),(.206,.317,1.09),(.356,.28,1.079)],.016,'titanium')
  for i in (-1,1):
   cyl((i*.293,.296,1.087),.023,.129,'grip',X,10)
   bar((i*.341,.324,1.088),(i*.178,.381,1.099),.019,.016,'metal')
  link('body')
  # Unloaded cargo loop and two soft cases on the subframe.
  for j in (-1,1):
   with frame((j*.175,-.539,.691),pitch=-8):
    box((0,0,0),(.173,.318,.217),'olive',.018,.046)
    for y in [-.092,.092]:box((0,y,0),(.18,.036,.224),'strap',.004)
  operator(True)
