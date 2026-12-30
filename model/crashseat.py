"""Fold-up crash seat for bulkheads.

Local frame: origin on the mounting plane at deck level, X to the occupant's left, Y out of
the wall (the occupant faces +Y), Z up. The pan stows upright against the back.
Envelope: |x| <= .29, z .42 to 1.67, y 0 to .285 stowed and 0 to .64 open.
Each pan has its own part path and an entry in HINGES, in assembly coordinates:
 pivot, axis (unit vector) and open (radians, right handed about axis, from the stowed pose)."""
from atelier import *
from cabin import webbing
from share import shared
import kit
HINGES={}
PIVOT=V((0,.205,.47));STOW=87.
_line=CubicSpline([.50,.66,.84,1.02,1.22,1.36],[.072,.066,.074,.083,.098,.108],bc_type='natural')
def sheet(u,v):
 """Occupant side of the back shell. u across, v is height."""
 u,v=np.broadcast_arrays(np.asarray(u,float),np.asarray(v,float))
 q=np.clip((np.abs(u)-.13)/.10,0,1.2);k=ease((v-.90)/.12)
 return np.stack([u,_line(np.clip(v,.4,1.7))+(.018+.055*k)*q**2,v],-1)
def head(u,v):
 u,v=np.broadcast_arrays(np.asarray(u,float),np.asarray(v,float))
 return np.stack([u,.112+.16*np.clip(np.abs(u)-.085,0,1)**1.35*3.2,v],-1)
def frame_and_back():
 # Twin rails on isolation feet, tied by a pressed cross member.
 for s in (-1,1):
  limb([((s*.155,.030,.455),.040,.050,.4),((s*.155,.030,.70),.036,.046,.4),((s*.155,.036,1.15),.036,.046,.4),((s*.125,.058,1.42),.034,.044,.4),((s*.105,.070,1.60),.030,.036,.45)],'iron',X,steps=6,ends=.4)
  for z in (.60,1.24):
   fillet((s*.155,.007,z),.088,.014,.118,.012,'steel',.004,4)
   for a in (-1,1):
    for b in (-1,1):cap((s*.155+a*.031,.0145,z+b*.045),.0055,Y)
   lathe((s*.155,.012,z),[(0,.024),(.006,.024),(.009,.020),(.013,.020)],'rubber',Y,22)
  # Hinge cheek: forged arm, stop quadrant and pin.
  limb([((s*.17,.032,.54),.030,.075,.4),((s*.218,.09,.505),.028,.075,.42),((s*.247,.165,.478),.026,.062,.45),((s*.250,.205,.470),.026,.056,.48)],'iron',X,steps=6,ends=.35)
  lathe((s*.232,.205,.470),[(0,.026),(.004,.030),(.032,.030),(.036,.026)],'steel',X*s,30)
  lathe((s*.268,.205,.470),[(0,.017),(.004,.017),(.006,.013),(.006,.005)],'titanium',X*s,24)
  cap((s*.250,.165,.5095),.0045,(0,.25,1))
 for z in (.545,1.31):limb([((-.15,.04,z),.030,.022,.4),((0,.034,z),.036,.024,.4),((.15,.04,z),.030,.022,.4)],'steel',Z,steps=4,ends=.3)
 # Composite shell with a rolled edge, open slots and the upholstery let into it.
 o=rounded([(-.205,.515),(.205,.515),(.222,.86),(.248,1.05),(.232,1.245),(.135,1.325),(-.135,1.325),(-.232,1.245),(-.248,1.05),(-.222,.86)],.045,5)
 skin(o,sheet,.010,-.020,'ceramic2',.006,step=.026,flip=True,edge='slate')
 z=lambda k,w:[(-w,k),(w,k)]
 cushion(rounded([(-.135,.545),(.135,.545),(.140,.87),(-.140,.87)],.026),sheet,.026,'leather',.022,.006,[z(.625,.16),z(.71,.16),z(.795,.16)],.006,.010,flip=True,thread='stitch',base=.008)
 cushion(rounded([(-.140,.882),(.140,.882),(.132,1.10),(.126,1.215),(-.126,1.215),(-.132,1.10)],.026),sheet,.034,'leather',.024,.010,[z(.965,.16),[(-.16,1.075),(0,1.055),(.16,1.075)]],.007,.010,flip=True,thread='stitch',base=.008)
 for s in (-1,1):
  cushion([(s*a,b) for a,b in rounded([(.150,.915),(.208,.93),(.232,1.05),(.218,1.20),(.140,1.235),(.146,1.09)],.022)],sheet,.034,'bolster',.022,.010,flip=True,welt='strapwelt',base=.008)
 # Head restraint on its own adjustable carrier.
 limb([((-.075,.085,1.345),.024,.034,.4),((0,.080,1.350),.028,.036,.4),((.075,.085,1.345),.024,.034,.4)],'steel',Z,steps=4,ends=.3)
 for s in (-1,1):tube((s*.055,.082,1.33),(s*.055,.090,1.42),.0085,'rim',14)
 o=rounded([(-.105,1.375),(.105,1.375),(.172,1.42),(.178,1.56),(.125,1.655),(-.125,1.655),(-.178,1.56),(-.172,1.42)],.03,5)
 skin(o,head,.008,-.022,'ceramic2',.005,step=.024,flip=True,edge='slate')
 cushion(rounded([(-.082,1.395),(.082,1.395),(.090,1.50),(.082,1.63),(-.082,1.63),(-.090,1.50)],.022),head,.038,'leather',.024,.010,[[(-.1,1.47),(.1,1.47)]],.006,.010,flip=True,base=.006)
 for s in (-1,1):cushion([(s*a,b) for a,b in rounded([(.097,1.405),(.152,1.435),(.160,1.555),(.118,1.63),(.092,1.625),(.099,1.50)],.018)],head,.030,'bolster',.02,.008,flip=True,welt='strapwelt',base=.006)
 # Four-point harness, drawn up and docked on the chest plate clear of the pan.
 for s in (-1,1):
  p=lambda u,v,h:V(drape(sheet,np.array([u]),np.array([v]),np.array([h]),True)[0])
  fillet(p(s*.068,1.262,.017),.062,.016,.022,.006,'black',.003,3)
  webbing([p(s*.068,1.262,.012),p(s*.068,1.235,.040),p(s*.070,1.17,.052),p(s*.062,1.09,.051),p(s*.036,1.02,.053),p(s*.020,.985,.055)],.042,.0032,s+2)
  webbing([p(s*.226,.905,.018),p(s*.205,.930,.050),p(s*.120,.955,.058),p(s*.028,.968,.057)],.040,.0032,s+6)
  with frame(p(s*.069,1.15,.0555)):
   with facing((0,0,0),X,Z,Y):fillet((0,0,.002),.054,.030,.006,.005,'titanium',.002,3);fillet((0,.002,.0055),.044,.009,.003,.002,'black',.001,2)
 with facing(p(0,.978,.058),X,Z,Y):
  lathe((0,0,-.006),[(0,.026),(.003,.031),(.011,.031),(.0145,.028),(.016,.025)],'black',n=36)
  lathe((0,0,.009),[(0,.0235),(.0025,.023),(.0036,.021),(.0036,.016),(.0026,.015)],'titanium',n=36)
  for k in range(4):
   with frame(turn=90*k+45):fillet((.0195,0,.0125),.007,.011,.0016,.002,'ember' if k%2 else 'steel',.0006,2)
def pan_body():
 """Drawn open: hinge line on X, seat running along +Y, top at +Z."""
 fillet((0,.235,-.018),.430,.402,.030,.055,'iron',.009,6)
 fillet((0,.235,-.001),.418,.390,.010,.050,'slate',.003,6)
 flatpan=lambda u,v:np.stack([u,v,.004+.10*np.clip(np.abs(u)-.12,0,1)**1.5+.35*np.clip(v-.36,0,1)**2*-1],-1)
 cushion(rounded([(-.122,.052),(.122,.052),(.128,.30),(.118,.420),(-.118,.420),(-.128,.30)],.03),flatpan,.036,'leather',.026,.008,[[(-.14,k),(.14,k)] for k in (.145,.235,.325)],.007,.010,thread='stitch')
 for s in (-1,1):
  cushion([(s*a,b) for a,b in rounded([(.131,.055),(.200,.062),(.203,.33),(.180,.415),(.127,.420),(.137,.30)],.024)],flatpan,.038,'bolster',.024,.010,welt='strapwelt')
  # Moving half of the hinge, with its torsion spring housing.
  limb([((s*.198,.0,.0),.030,.050,.48),((s*.198,.04,-.010),.030,.046,.45),((s*.192,.12,-.020),.036,.034,.42),((s*.186,.20,-.027),.032,.018,.4)],'iron',X,steps=5,ends=.4)
  lathe((s*.178,0,0),[(0,.020),(.004,.023),(.042,.023),(.046,.020)],'titanium',X*s,26)
 tube((-.18,0,0),(.18,0,0),.0085,'rim',16)
 for k in range(7):lathe((-.108+k*.036,0,0),[(-.012,.0125),(-.010,.0145),(.010,.0145),(.012,.0125)],'steel',X,18)
 # The underside faces the room when stowed.
 with facing((0,.235,-.0325),X,Y,-Z):
  skin(rounded([(-.170,-.150),(.170,-.150),(.182,.02),(.150,.158),(-.150,.158),(-.182,.02)],.022),flat,.0035,-.004,'slate',.002,[slot(0,-.088+.017*k,.20,.0065) for k in range(5)],.3)
  fillet((0,.108,.0042),.150,.046,.003,.014,'black',.0012,4)
  limb([((-.058,.108,.004),.010,.012,.45),((-.046,.108,.017),.012,.009,.45),((.046,.108,.017),.012,.009,.45),((.058,.108,.004),.010,.012,.45)],'ember',Y,steps=5,ends=.4)
  label('PULL  TO  DEPLOY',(0,.068,.0040),.0092,'paint',X,Y,1,.16)
  label('CRASH  SEAT  /  25 G',(0,.028,.0040),.0070,'paint',X,Y,0,.16)
  for s in (-1,1):
   for y in (-.128,.128):cap((s*(.152 if y<0 else .132),y,.0038),.0052)
   plane((s*.142,.026,.0041),X,Y,.022,.003,'amberL')
def crashseat(serial,open=False):
 """Place one seat in the current frame. serial must be unique in the ship."""
 area=kit.PART;tag=str(serial).zfill(2)
 import seatmap
 seatmap.register('jump' if serial<=4 else 'crash', ('Jump seat ' if serial<=4 else 'Crash seat ')+tag,
                  (0,.344,1.299),(0,1,0),number=serial,fitting='bridgeSeats' if serial<=4 else 'shopSeats')
 shared('Crash seat',frame_and_back)
 # Identity and state on the head restraint carrier, individual to each seat.
 with facing((0,.1035,1.352),X,Z,Y):
  fillet((0,0,0),.092,.019,.006,.004,'black',.0015,3)
  label('SEAT  '+tag,(-.010,0,.0034),.0092,'paint',X,Y,1,.14);plane((.034,0,.0035),X,Y,.010,.0045,'tealL')
 path=area+' / Crash seat '+tag+' pan'
 HINGES[path]=dict(pivot=tuple(kit.MAT@PIVOT),axis=tuple((kit.MAT.to_3x3()@X).normalized()),open=-radians(STOW))
 part(path)
 try:
  with frame(PIVOT,pitch=0 if open else STOW):pan_body()
 finally:part(area)
