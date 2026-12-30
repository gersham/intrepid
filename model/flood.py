"""Recessed working lights under the fixed aft fairing. All positions are local to the sill."""
from kit import *
from press import fillet,aperture

def worklight(p,target,watts,angle,colour,name,w=.69,h=.203):
 p=V(p);v=(V(target)-p).normalized()
 u=V((1,0,0));u=(u-v*v.dot(u)).normalized();q=v.cross(u).normalized()
 with frame(p,m=basis(u,q,v)):
  fillet((0,0,-.052),w+.188,h+.158,.202,.068,'blueblk',.018)
  aperture((0,0,.028),w+.068,h+.066,[(0,0,.049),(.036,.01,.042),(.039,.032,.022),(.008,.055,.019)],'rim')
  fillet((0,0,.036),w-.043,h-.042,.019,.019,'black',.004)
  for j in range(6):
   x=(j-2.5)*(w-.064)/6
   fillet((x,0,.049),w/6-.027,h-.075,.021,.015,'whiteL',.005,3)
  # Source is forward of the clear cover, aimed along the fixture normal.
  light(name,(0,0,.114),(0,0,3.66),watts*4.28,colour,.103,kind='SPOT',spot=angle)
  light(name+' spill',(0,0,.062),(0,0,1.),watts*.092,colour,w*.72,h*.71)
def ramp_lamps():
 part('Airframe / Ramp floodlights')
 for i in [-1,1]:
  worklight((1.68*i,69.27,1.469),(.68*i,69.35,-3.73),928,43,(.83,.915,1),'Loading ramp')
  worklight((4.364*i,71.114,.926),(2.832*i,73.336,-5),1817,52,(.751,.87,1),'Approach pool')
  worklight((5.733*i,69.258,-2.886),(5.071*i,71.76,-4.985),564,69,(1,.664,.387),'Freight service')
  worklight((2.629*i,75.393,2.242),(1.798*i,76.281,-5),1568,60,(.891,.946,1),'Apron flood',.971,.247)
  # A narrow warm cut across the restraints and sill.
  light('Sill return',(2.119*i,67.092,-.097),(.49*i,67.974,-3.178),143,(1,.543,.246),.052,kind='SPOT',spot=41)

