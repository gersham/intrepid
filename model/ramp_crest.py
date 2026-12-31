"""Rounded running surface over the ramp hinge.

The bay sill and the heel of the leaf share one arc, split at the hinge. Both halves are
cut below their own deck plane, so nothing stands proud with the ramp up or down.
"""
from kit import *
from shells import fbox
from ramp_motion import EDGE,CREST_RUN as RUN,heel

SPLIT=.024
PROUD=.0265 # Top of the leaf's wear plates above its reference plane.
SIDE=basis(Y,Z,X)

def _arc(sign,lift):
 """(along, height) from the split to the tangent point. sign -1 is the bay side."""
 n=14
 return [(sign*u,heel(u)+lift(u)) for u in [lerp(SPLIT,RUN,j/n) for j in range(n+1)]]

def _wear(sign,lift):
 top=_arc(sign,lift)
 with frame(m=SIDE):
  w=(2*EDGE-.02)/6
  for k in range(6):
   x=-EDGE+.01+w*(k+.5)
   prism([*top,*[(y,z-.020) for y,z in top[::-1]]],x-w/2+.006,x+w/2-.006,'nonslip')
 # Low tread bars follow the arc in the vehicle lanes and the walking lanes.
 for j in range(5):
  u=.085+j*.122
  slope=(heel(u+.01)+lift(u+.01)-heel(u-.01)-lift(u-.01))/.02*sign
  with frame((0,sign*u,heel(u)+lift(u)),pitch=math.degrees(atan2(slope,1))):
   for i in (-1,1):
    box((i*1.26,0,.002),(.78,.034,.012),'grip',.003)
    box((i*2.324,0,.002),(.852,.030,.012),'grip',.003)
    box((i*(EDGE-.117),0,.001),(.066,.096,.008),'safety',.002)

def sill():
 """Bay side. Origin at the hinge line on the deck."""
 lift=lambda u:0.
 top=[(y,z-.018) for y,z in _arc(-1,lift)]
 with frame(m=SIDE):prism([*top,(-RUN,-.106),(-SPLIT,-.106)],-EDGE,EDGE,'iron')
 _wear(-1,lift)
 # A painted line marks where the floor starts to fall away.
 box((0,-RUN-.030,.0008),(2*EDGE-.10,.040,.0016),'safety')

def leaf():
 """Ramp side, in the frame of the leaf."""
 lift=lambda u:PROUD*min(1,u/RUN)**2*(3-2*min(1,u/RUN))
 top=[(y,z-.018) for y,z in _arc(1,lift)]
 # The lip under the split lands on the wiper when the leaf is raised.
 with frame(m=SIDE):prism([(.003,-.140),(.020,-.140),*top,(RUN,-.244),(.003,-.244)],-EDGE,EDGE,'steel')
 _wear(1,lift)
 for i in (-1,1):
  box((i*(EDGE+.076),RUN/2,.009),(.126,RUN-.05,.04),'iron',.005,.037)
  for y in (.16,.36,.56):fastener((i*(EDGE+.076),y,.027),Z,.023)
