"""Fixed hardware around the outer mould line: intakes, hinge lines, door jambs and lamps.
The armour itself is lofted in atelier_hull_skins; this module dresses its working edges.
"""
from hull import *
from interior import fbox
import atelier_hull_skins as skins
TAIL=skins.TAIL
def band(q,u,v,t,l,m,h=.015,w=.045):
 n=(q[1]-q[0]).cross(q[3]-q[0]).normalized()
 bar(uv(q,u,v)+n*h,uv(q,t,l)+n*h,w,.012,m,.002,n)
def pad(q,corners,m,dist=.073,th=.048,bv=.011):
 n=(q[1]-q[0]).cross(q[3]-q[0]).normalized()
 pts=[uv(q,u,v)+n*dist for u,v in corners]
 plate(pts,m,th,bv,n)
def edge(q,u=.04,v=.05,du=.91,dv=.9,be=.055):
 return [(u+du*x,v+dv*y) for x,y in [(be*1.88,0),(1-be,0),(1,be),(1,1-2*be),(1-1.74*be,1),(0,1),(0,be)]]
def fixture(p,w,d,mat='steel',light='rim',bolts=True):
 with frame(p):
  box((0,0,0),(w,d,.026),'void',.004,.021)
  box((0,0,.013),(w*.791,d*.81,.021),mat,.004,.012)
  box((0,-d*.158,.026),(w*.479,d*.439,.012),light,.003,.008)
  if bolts:
   for s in [-1,1]:fastener((w*.239*s,d*.24,.027),Z,min(.014,w*.109))
from scoops import intake as intakes
from wing import elevons
def stern():
 part('Airframe / Stern door frames')
 # The stern finishes on one plane at the upper end of the ramp fairing.
 # Recess the lights and transom panels inside the aft station.
 end,half=SPEC['hullHalfWidths'][-1]
 rim=[(0,5.613),(1.53,5.613),(1.891,5.207),(3.627,5.194),
      (half+.114,4.858),(half+.135,3.979),(3.58,3.682),(0,3.582)]
 contour=rim+[(-x,z) for x,z in rim[-2:0:-1]]
 plate([(x,end-.083,z) for x,z in contour],'steel',.269,.027,Y)
 with frame((0,end,0)):
  fbox((0,-.102,4.588),3.86,1.15,.113,'shell',.023,.216)
  fbox((0,-.053,4.57),2.071,.454,.053,'blueblk',.009,.121)
  label('INTREPID',(0,-.025,4.572),.254,'stencil',X,Z,1,.16,1.76)
  for k in [-1,1]:box((k*1.272,-.036,4.572),(.041,.028,.414),'mustard',.005)
  for i in (-1,1):
   with frame(mirror=i):
    fbox((2.964,-.112,4.471),2.007,.983,.12,'navy',.017,.18)
    fbox((2.974,-.067,4.49),1.756,.573,.087,'tile',.013,.109)
    fbox((2.974,-.031,4.49),1.568,.408,.038,'shell',.007,.087)
    fbox((1.651,-.088,4.564),.491,.714,.151,'iron',.019,.083)
    fbox((1.651,-.043,4.564),.37,.543,.066,'black',.009,.033)
    for z in (4.474,4.654):
     box((1.651,-.013,z),(.272,.025,.056),'redL',.008)
    for z in (4.046,4.897):
     for x in (2.327,3.533):fastener((x,-.047,z),Y,.029)
    box((4.15,-.064,4.395),(.066,.093,.464),'mustard',.012)
 for i in [-1,1]:
  with frame(mirror=i):
   box((2.837,70.753+TAIL,1.496),(.538,1.159,.348),'iron',.034,.103)
   box((2.841,70.871+TAIL,1.316),(.393,.945,.064),'softL',.016)
   light('Cargo pin',(2.822,70.722+TAIL,1.241),(2.14,68.5+TAIL,-2.793),85,(1,.789,.552),.45,.31)
def collars(side):
 part('Airframe / Markings and tooling')
 # Captive catches and a flush approach stripe in the machined annulus.
 with docking_frame():
  for k in range(16):
   with frame(roll=k*22.5+11.25):
    box((0,-.094,.974),(.114,.011,.078),'iron',.002,.012)
    cyl((0,-.099,.974),.028,.009,'steel',-Y,12,.002)
    cyl((0,-.103,.974),.015,.003,'black',-Y,6)
    if k%4==0:box((.103,-.096,.979),(.065,.006,.024),'mustard',.001)
  for i in [-1,1]:
   for k in (-1,0,1):
    with frame(roll=i*(90+6*k)):
     box((0,-.098,.921),(.074,.006,.023),'ochre',.001)
  with frame((0,-.075,0),mirror=side):
   for t in (-1,1):
    box((1.32*t,0,0),(.247,.012,.427),'navy',.002,.036)
    label('P 01' if side<0 else 'S 02',(1.32*t,-.007,.024),.053,'stencil',-X,Z,1,.12,.197)
    label('DOCK',(1.32*t,-.007,-.059),.028,'mustard',-X,Z,1,.16,.215)
def build():
 skins.central();stern()
 for i in [-1,1]:
  with frame(mirror=i):
   skins.paired(i);intakes(i);elevons();collars(i)
 # Runs after trim, so its superseded sill hardware and lamps can be retired.
 import atelier_hull_tail
 atelier_hull_tail.build()
 import atelier_hull_belly
 atelier_hull_belly.build()
