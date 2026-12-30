"""Wardroom in the port half of the six-metre mess. Seats face in across a free centre aisle."""
from living import *
import atelier_mess as fit
from share import shared
from atelier_mess import recessed_wall,pantry
def dining():
 part('Crew deck / Accommodation / Wardroom')
 with frame((-2.404,12.942,0)):
  # Inlaid mat with a metal lip; the seat rails are flush with it.
  fit.fillet((0,0,.006),2.823,4.673,.016,.22,'steel',.004,8)
  fit.fillet((0,0,.012),2.79,4.64,.014,.205,'basaltMat',.003,8)
  for s in [-1,1]:
   for x in [.70,1.02]:
    fit.fillet((s*x,0,.0165),.06,2.66,.012,.012,'steel',.003,4)
    fit.fillet((s*x,0,.0205),.026,2.6,.006,.006,'void',.001,3)
    for k in range(9):fit.cap((s*(x+.021),(k-4)*.31,.0225),.004)
   for y in [-.857,0,.857]:
    with frame((s*.923,y,.019),turn=90*s):
     import seatmap
     seatmap.register('dining','Dining chair',(0,.02,1.251),(0,1,0),pitch=-.23)
     shared('Wardroom chair',fit.chair)
  fit.dining_table()
  z=.789
  for j in [-1,1]:
   for x,y in [(.315*j,-.855*j)]:
    fit.lathe((x,y,z),[(0,.08),(.004,.085),(.012,.128),(.0165,.134),(.0175,.132),(.013,.122),(.006,.082),(.0055,.01)],'chalk',n=48)
    for k,l in ((-1,.17),(1,.19)):
     fit.limb([((x-.07,y+.17*k,z+.004),.008,.003),((x+.02,y+.17*k,z+.007),.006,.003),((x+.08,y+.17*k,z+.004),.017,.002)],'nickel',Y)
   mug(.24*j,-.52*j,z,'iron' if j>0 else 'chalk')
  tablet((-.25,-.18,z),.30,5,84)
  fit.fillet((.02,.18,z+.006),.17,.42,.012,.03,'aniline',.004,5)
  for j,c in enumerate(['olive','iron','creamTin']):bottle(.02,.06+.115*j,z+.012,c,[.15,.24,.12][j],.032)
  with frame((.26,.60,z),turn=-17):
   for k in range(3):fit.fillet((.003*k,0,.004+.006*k),.21,.29,.0055,.004,['cloth','resin','cloth'][k],.0008,2)
   fit.tube((-.05,.04,.0205),(.07,-.03,.0205),.004,'steel',10)
def ambient():
 part('Crew deck / Accommodation / Wardroom')
 with frame((-2.404,12.939,2.497)):fit.dining_light()
