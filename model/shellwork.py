"""Continuous die-formed panels with flush markings and negative-space service reveals."""
from kit import *
from press import *
def loop(p):
 if isinstance(p,sh.Polygon):p=p.exterior
 return list(p.coords)[:-1]
def panel(foot,holes,depth,cap,material,bevel=.018,edge='metal',corners=.032):
 # Offsetting a ring with mitred returns leaves most of the face undisturbed.
 p=sh.Polygon(foot,holes)
 if not p.is_valid:raise ValueError(sh.is_valid_reason(p))
 if corners:
  p=p.buffer(-corners,join_style='mitre').buffer(corners,quad_segs=3)
 p=sh.orient_polygons(p)
 if p.geom_type!='Polygon':raise ValueError(p)
 def skin(poly,h,rev,m):
  vs=[];fs=[]
  for t in sh.constrained_delaunay_triangles(poly).geoms:
   pts=loop(sh.orient_polygons(t))
   n=len(vs);vs.extend([(x,y,h) for x,y in pts]);fs.append((n,n+1,n+2)[::rev])
  geom(vs,fs,m)
 skin(p,depth,-1,'black')
 # The chamfer is constructed on the perimeter, including the edges of cut-outs.
 # Dense tangent corners retain their order under this normal offset.
 def inset(path,t,z):
  out=[]
  for i,p0 in enumerate(path):
   p=V((p0[0],p0[1],0))
   a=(p-V((*path[i-1],0))).normalized();b=(V((*path[(i+1)%len(path)],0))-p).normalized()
   unit=(a+b).normalized()
   out.append(p+t*Z.cross(unit)/max(.42,a.dot(unit))+Z*z)
  return out
 rings=[]
 for boundary in [p.exterior,*p.interiors]:
  path=loop(boundary)
  rows=[inset(path,s,h) for s,h in [(0,depth),(0,cap-bevel),(.177*bevel,cap-.563*bevel),
    (.538*bevel,cap-.143*bevel),(.883*bevel,cap-.017*bevel),(bevel,cap)]]
  shell(rows[:2],edge,False,False)
  shell(rows[1:],material,False,True)
  rings.append([(v.x,v.y) for v in rows[-1]])
 face=sh.Polygon(rings[0],rings[1:])
 if not face.is_valid:face=face.buffer(0)
 skin(face,cap,1,material)
def splash(points,h,mat):
 # Stencilling on a flat casting. The surface film is below 1 mm.
 plate([(x,y,h) for x,y in points],mat,0,0,Z)
def rivet(x,y,z,size=.024):
 cyl((x,y,z+.0015),size,.004,'black',Z,16)
 cyl((x,y,z+.003),size*.724,.005,'tungsten',Z,16)
 box((x,y,z+.0058),(size*.926,size*.18,.0018),'black')
def cheek(side):
 part('Airframe / Cheek castings')
 with frame(m=basis(X,Z,Y)):
  fore=[(-.242,-.409),(-.242,.289),(.451,.913),(.872,1.102),(6.243,1.102),(6.745,.691),
   (6.745,-.339),(6.208,-.828),(4.877,-.828),(4.387,-.616),(.029,-.616)]
  port=[(2.527,-.393),(2.729,-.167),(5.512,-.167),(5.692,-.346),(5.543,-.506),(2.612,-.506)]
  second=[(6.802,.689),(6.318,1.106),(11.72,1.106),(12.122,.929),(12.874,.176),(12.874,-.696),
     (12.659,-.911),(12.071,-.911),(11.681,-.661),(7.22,-.661),(6.802,-.328)]
  gap=[(8.779,-.54),(8.196,.019),(8.278,.152),(11.665,.152),(12.126,-.357),(12.126,-.54)]
  last=[(17.747,-.785),(17.716,.167),(18.692,1.136),(21.183,1.136),
     (22.08,.425),(21.821,-.411),(21.43,-.796),(19.752,-.796),(19.484,-.638),(18.52,-.638),(18.264,-.785)]
  stern=[(19.407,-.314),(19.407,.641),(20.643,.641),(21.089,.219),(20.996,-.314)]
  panel(fore,[port],.417,.821,'shell',.044,'steel',.084)
  panel(second,[gap],.426,.822,'tile',.036,'metal',.069)
  panel(last,[stern],.418,.821,'iron',.039,'steel',.074)
  # The forward name is painted, with a cut line underneath and a single tooling recess.
  label('INTREPID',(3.241,.381,.824),.385,'mustard',X*(-side),Y,1,.196,3.928)
  label('SC 07     /     DEEP SURVEY',(3.234,.008,.824),.081,'stencil',X*(-side),Y,1,.171,3.788)
  for s in [-1,1]:
   for j in range(2):
    x=3.246+(1.783+.154*j)*s
    splash([(x,.188),(x+.079,.188),(x+.218,.574),(x+.136,.574)],.824,'primer' if j else 'mustard')
  for start,end,z in [(.771,5.672,.824),(6.922,11.57,.824),(18.837,20.734,.823)]:
   splash([(start,.865),(end,.865),(end+.104,.936),(start+.067,.936)],z,'navy')
   splash([(start,.868),(start+.41,.868),(start+.479,.937),(start+.067,.937)],z+.001,'primer')
   for x in [start+.049,end-.051]:rivet(x,.759,z,.031)
  for x,y in [(.342,-.416),(6.304,-.619),(6.449,.46),(7.246,-.435),(12.489,-.557),
     (12.497,.168),(18.046,-.368),(21.289,-.578)]:
   rivet(x,y,.823,.034)
  label('O2    //    SERVICE',(9.857,.535,.825),.101,'stencil',X*(-side),Y,1,.096)
  for k in range(3):
   x=11.456+.157*k
   splash([(x,.427),(x+.081,.427),(x+.207,.643),(x+.125,.643)],.824,'mustard')
  for j in range(6):
   with frame((7.249+j*.114,.169,.829),turn=27):
    fillet((0,0,0),.072,.462,.022,.034,'blueblk',.009)
    fillet((0,.004,.007),.049,.421,.021,.023,'void',.007)
  # Access opening with two adjacent bundles spanning the full visible length.
  for z in [-.361,-.258]:
   tube((2.477,z,.729),(5.718,z,.729),.041,'titanium' if z<-.3 else 'steel',10)
   for xx in [2.899,4.913,5.031]:cyl((xx,z,.729),.051,.065,'tungsten',X,10)
  for x in [8.934,9.961,11.672]:
   fillet((x,-.179,.739),.112,.73,.112,.043,'metal',.008)
   for y in [-.429,.065]:rivet(x,y,.796,.025)
  for j in range(8):
   x=19.456+.172*j
   with frame((x,.139,.738),turn=14):
    box((0,0,0),(.069,1.073,.089),'metal',.016)
  # The keel step reads as a single long return under each access opening.
  for x,l in [(0,12.901),(17.748,4.217)]:
   p=[(x,-.713),(x+.253,-.851),(x+l*.346,-.851),(x+l*.411,-1.104),(x+l-.438,-1.104),
      (x+l-.188,-1.314),(x+l-.519,-1.443),(x+.447,-1.443),(x,-1.266)]
   panel(p,[],.088,.576,'navy',.034,'steel',.079)
   splash([(x+.738,-1.232),(x+l*.413,-1.232),(x+l*.413+.062,-1.31),(x+.811,-1.31)],.579,'mustard')
   for j in range(3):
    x1=x+l*.528+j*.096
    splash([(x1,-1.213),(x1+.046,-1.213),(x1+.109,-1.323),(x1+.067,-1.323)],.579,'oxide')

