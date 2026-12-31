"""Folding plate at the foot of the vehicle ramp.

Origin at the hinge pin, Y towards the tip and Z out of the driving face. The leaf gives
up its last tread panel to the plate, so the driving face starts level with the tread.
"""
from kit import *
from ramp_motion import PLATE,TOE,LAY,DOWN,LENGTH
PITCH=-DOWN

LUGS=(-2.86,-1.80,-.56,.56,1.80,2.86)
L,W=PLATE['length'],PLATE['width']
TOP=-PLATE['face']
LOW=TOP-PLATE['thickness']

def leaf():
 """Fixed half of the hinge, in the frame of the leaf."""
 u,n=PLATE['hinge'],PLATE['pin']
 for x in LUGS:
  for s in (-1,1):
   box((x+s*.075,u,n-.024),(.040,.052,.052),'iron',.004)
   cyl((x+s*.075,u,n),.024,.040,'iron',X,18,.003)
  box((x,u+.045,.004),(.250,.120,.016),'steel',.003,.012)
  for s in (-1,1):fastener((x+s*.105,u+.070,.012),Z,.013)
 # Rubber landing pads take the plate when it is folded back.
 for x in (-2.86,0,2.86):box((x,u-L+.16,.036),(.080,.110,.020),'rubber',.003)

def flap():
 part(TOE)
 a=.034
 # One bevelled wear plate. The tip runs down to a rounded edge on the apron.
 with frame(m=basis(Y,Z,X)):
  prism([(a,TOP),(L-.075,TOP),(L-.006,LOW+.007),(L,LOW+.002),(L-.004,LOW),(a,LOW)],-W/2,W/2,'steel')
 n=6;w=W/n
 for k in range(n):
  x=-W/2+w*(k+.5)
  box((x,.535,TOP+.0005),(w-.022,.96,.003),'deck' if k%2 else 'walk',.001,.03)
 for j in range(9):
  y=.105+j*.115
  for i in (-1,1):
   box((i*1.26,y,TOP+.004),(.78,.034,.012),'grip',.003)
   box((i*2.324,y,TOP+.004),(.852,.030,.012),'grip',.003)
 for i in range(24):
  x=-W/2+(i+.5)*W/24
  if i%2:box((x,L-.115,TOP+.0008),(W/24,.055,.0016),'safety')
 # Deep webs stand in the wedge above the foot of the leaf and carry the axle load.
 foot=(LENGTH-PLATE['hinge'])*math.cos(PITCH-LAY)
 rise=math.tan(LAY)
 for x in (-2.72,-1.94,-1.62,-.92,-.32,.32,.92,1.62,1.94,2.72):
  pts=[(.10,LOW),(L-.16,LOW),(L-.20,LOW-.020)]
  pts+=[(foot+.03,LOW-(L-foot-.03)*rise+.022),(foot-.04,LOW-min(foot*math.tan(PITCH-LAY)-.062,(L-foot)*rise-.022)),(.24,LOW-.012)]
  with frame(m=basis(Y,Z,X)):prism(pts,x-.011,x+.011,'iron',.002)
 for y,h in ((.34,.030),(.62,.062),(.88,.044)):
  box((0,y,LOW-h/2),(W-.30,.030,h),'iron',.003)
 # Moving lugs and the pin. Every lug lies between the tyre tracks of the carrier.
 for x in LUGS:
  cyl((x,0,0),.023,.104,'steel',X,18,.003)
  box((x,.034,-.016),(.104,.062,.026),'steel',.003)
  cyl((x,0,0),.0105,.215,'nickel',X,14,.002)
 # The underside faces the bay when the ramp is shut.
 for s in (-1,1):
  box((s*1.27,.20,LOW-.0008),(.50,.095,.0016),'safety')
  with frame((s*1.27,.20,LOW-.002)):label('STAND CLEAR',(0,0,0),.050,'ink',-X,-Y,1,.08)
