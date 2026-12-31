"""A single swing-down pressure leaf, with the actuators inside the seal.

Local axes are transverse, hinge-to-toe and normal to the tread. The outer
skin goes under the ram shoes. The two long seals land outside the shoes.
The entire seal carrier stays on the ship as the lower leaf swings away.
"""
from kit import X,Y,Z,box,frame,part,cyl,plate,fastener
from ramp_motion import CREST_RUN,EDGE,PAN,WEB,LENGTH as L,STOW,GASKET,LAND
from math import degrees

def returns():
 # Built in the moving frame. Run an uninterrupted pan under each actuator
 # pocket, keyed into the tread's side sill. The last metre is tapered with
 # the main leaf so none of the extra structure can strike the apron.
 a,b=CREST_RUN,L-.003
 box((0,(a+b)/2,-.136),(2*PAN,b-a,.216),'steel',.008)
 # Beside the tread the pan still runs to the hinge line at full height.
 for s in (-1,1):box((s*(EDGE+PAN)/2,(a+.013)/2,-.136),(PAN-EDGE,a+.007,.216),'steel',.004)
 for sign in (-1,1):
  with frame(mirror=sign):
   inner=EDGE+.07
   w=PAN-inner
   x=inner+w/2
   # Outer seal land and the two inner pressure rails.
   box((PAN-.037,(L-.22)/2,-.029),(.074,L-.238,.048),'tungsten',.004)
   for dx in (inner+.105,PAN-.09):
    box((dx,L*.46,-.25),(.111,L*.895,.116),'iron',.011,.02)
   for j,(a,b) in enumerate(((.08,1.45),(1.477,2.38),(2.407,3.78),(3.807,4.943))):
    m=(a+b)/2
    box((x,m,-.256),(w-.106,b-a,.113),'navy' if j%3 else 'silt',.017,.062)
    box((x,m,-.308),(w-.187,b-a-.103,.036),'iron',.009,.052)
    box((x,m,-.325),(w-.246,b-a-.161,.021),'tile',.008,.044)
    for u in (a+.113,b-.113):
     for d in (-.144,.144):fastener((x+d,u,-.335),-Z,.021)
    if j in (0,2):
     box((x,m,-.336),(.187,.064,.008),'mustard',.002)
   # The well is open from the vehicle side for servicing. Flush diagonal
   # drain ribs stop below the driving deck and clear the clevis.
   for y in (.42,1.66,2.88):
    box((x+.034,y,-.021),(w-.242,.068,.023),'iron',.005,.01)
 # One continuous, replaceable nose strip closes both upper corners.
 plate([(-PAN,L-.26,.025),(PAN,L-.26,.025),(PAN,L-.003,0.),(-PAN,L-.003,0.)],
       'rim',.048,.006,Z)

def surround():
 # Fixed frame. The rigid backing rails remain clear throughout the swing.
 # Only the rubber lips overlap the corresponding lands at full closure.
 part('Airframe / Cargo door')
 cyl((0,0,-.270),.120,2*(WEB-.07),'iron',X,32,.012)
 part(GASKET)
 # The wiper follows the relief below the running surface. Its ends stay at deck level.
 for s in (-1,1):box((s*(EDGE+WEB)/2,-.047,-.051),(WEB-EDGE,.154,.096),'rubber',.008)
 # Run the wiper right out to the drum ends. Short vertical returns
 # meet the side seals outside the moving pan, behind the coaming.
 box((0,.0325,-.161),(2*(WEB-.062),.165,.078),'rubber',.004)
 for s in (-1,1):
  box((s*(PAN+.039),.049,-.047),(.084,.156,.263),'rubber',.006)
 with frame(pitch=degrees(STOW)):
  part(LAND)
  # A transverse striker ties the toe to the overhead fairing.
  box((0,L-.056,.136),(2*WEB,.226,.186),'steel',.013)
  box((0,L+.036,.058),(2*WEB,.045,.051),'iron',.006)
  for side in (-1,1):
   with frame(mirror=side):
    box((WEB-.047,L/2,.121),(.272,L+.03,.172),'metal',.011)
    box((PAN-.011,L/2,.12),(.051,L-.17,.113),'iron',.008)
    for u in (.45,1.61,2.77,3.93,5.09):
     box((PAN+.062,u,.008),(.077,.379,.093),'tungsten',.01,.016)
     for v in (u-.113,u+.113):fastener((PAN+.055,v,-.042),-Z,.018)
  part(GASKET)
  for s in (-1,1):
   # Follow the ramp's toe bevel. A constant section here would crush the
   # gasket on the two sharp upper corners.
   with frame(mirror=s):
    y=L-.26
    x=PAN+.0185
    box((PAN-.006,y/2,.015),(.049,y+.003,.058),'rubber',.004)
    plate([(x,y-.002,.014),(x,L,-.011),(x,L,.044),(x,y-.002,.044)],
          'rubber',.049,.003,X)
  box((0,L-.094,.025),(2*PAN+.055,.098,.05),'rubber',.004)

