"""Aft closure of the freight bays: one armoured cheek on each side of the ramp.

 WRAP   ramp jamb, aft face and rolled outer corner, carried forward along the bay wall
 FLARE  side of the fixed overhead fairing, from the wing root to the stern marker
WRAP is a loft whose stations run down the ship (v = -z), so its frame is turned onto the bay.
"""
from atelier_hull import *
from ramp_motion import PIN,EDGE,WEB,CHEEK
TAIL=SPEC.get('tailShift',4.0)
def plan(z,i=0.):
 r=.045*z
 return (-z,[(WEB-.032,75.32),(CHEEK+.3*i,76.92+r-i),(8.99-.5*i,76.92+r-i),
             (9.20-.8*i,76.58+r*.8-.75*i),(9.14-.4*i,73.07),(9.17-.1*i,69.35)])
WRAP=Loft([plan(4.44),plan(3.42),plan(1.0),plan(-.6),plan(-2.3),plan(-2.62,.14),plan(-2.84,.46)],roll=.1,rolls={1:.05,2:.07,3:.16,4:.04},pitch=1.2,out=(0,0,1))
def flare(y,r,h,k,low):
 e=min(1.24,(h-k)*.42)
 return (y,[(.83*r,h-.5*e+.33),(r+.1,h-e+.29),(r+.18,lerp(h-e,low,.5)),(r+.1,low+.04),(.83*r,low-.13)])
# The strake grows out of the freight shoulder, runs level over the hatch and
# turns once towards the transom. Its nose lies on the shoulder and in the upper buttress.
from atelier_hull_facets import Folded
FLARE=Folded([(69.5,[(7.3,6.46),(9.15,6.12),(9.19,5.4),(9.15,4.54),(7.3,4.37)]),
 *(flare(*a) for a in ((71.2,8.86,6.85,4.4,4.5),(73.4,9.14,6.823,4.4,4.5),
 (77.25,9.14,6.8,4.4,4.5),(79.15,7.04,6.15,4.38,4.63),(82,4.29,5.1,3.8,3.9)))],station=False,edge=.03)
AFT=basis(X,-Z,Y)
def cheek(side):
 S=WRAP;tag='P' if side<0 else 'S'
 region=rect(0,-4.41,5,2.84).difference(hatches.opening())
 seams=[[(1.113,-3),(1.113,3)],[(3.45,-3),(3.45,3)],step(1.14,3.45,-1.0,0),step(1.6,3.45,1.42,-.42,.62,.12),step(3.45,5,1.0,.42,.5,.1),step(0,1.14,-.55,0)]
 features=[('door',1.062,.6,.269,.9,{'mat':'silt'}),('lamp',1.062,-.45,.287,.09,{'mat':'redL'})]
 with frame(m=AFT):
  A=Skin(S,region,seams,lambda u,v,i:'iron' if u<1.14 else 'shell' if u<1.4 or v<-1 else 'tile' if u<3.45 else 'shell',features,
   lambda u,v,i:.035 if 2.28<u<3.45 and v>-1 else 0.,name='cheek',th=.13,lip=.02,corner=.1)
  film(S,region,-.16,'black');close(S,2.84,'iron',depth=.12)
  for v in (-4.41,):returns(S,v,depth=.139)
  # One jamb stripe marks the clear width; the legend sits on the main panel.
  A.paint(rect(1.186,-4.04,1.216,2.2),'mustard')
  A.studs(.55,.085,lambda p,i:p.face.area>.4,.02);A.tool(31,.8,side=side);settle()
def fairing(side):
 # A backing strap crosses the butt joint between the fixed roof and
 # the freight shoulder, just inboard of the flare's leading edge.
 from hull import ROOF,roof_height
 y=ROOF[0][0];x=.83*ROOF[0][1]
 plate([(u,v,roof_height(u,v)-.052) for u,v in
        ((x-.22,y-.14),(x+.15,y-.14),(x+.15,y+.48),(x-.22,y+.48))],'iron',.165,.008,Z)
 # A scarf plate ties the leading end into the buttress. Its lower
 # edge follows the slope of the tank crown immediately underneath.
 plate([(7.35,69.61,6.36),(9.14,69.61,6.04),
        (9.14,69.61,5.37),(7.35,69.61,5.78)],'iron',.17,.008,Y)
 # Back the horizontal joint over the freight jamb. This starts aft
 # of the tank and stops just short of the hinge rebate.
 plate([(9.036,70.91,4.23),(9.036,76.8,4.23),
        (9.036,76.8,4.73),(9.036,70.91,4.73)],'iron',.13,.009,X)
 S=FLARE;start,end=69.55,81.85
 # The fore flange laps the mantle. Start the lower return at
 # the first free frame behind the last upper-hull tank.
 lip=2.86
 zone=Poly([(0,start),(lip,start),(lip,70.98),(4,70.98),(4,end),(0,end)])
 A=Skin(S,zone,[[(1,69),(1,82)],step(0,4,73.4,0),step(0,4,77.25,0),step(0,4,81.6,0)],
  lambda u,v,i:'shell' if u<1 or v>81.6 else 'tile',[('rcs',1.5,80.4,.36,.85)],
  0.,name='flare',th=.12,lip=.02,corner=.05)
 film(S,zone,-.13,'black')
 returns(S,start,0,lip,depth=.16)
 returns(S,70.98,lip,depth=.16)
 returns(S,end)
 A.studs(.66,.1,lambda p,i:p.face.area>.8,.024)
 settle()
def jamb():
 """Ramp actuator in the reveal between the freight wall and the cheek."""
 with frame((WEB+.206,73.1,-.528)):
  box((0,.08,.213),(.6,.44,3.98),'blueblk',.05,.12)
  for t in (-1,1):
   box((0,.36,1.6*t),(.4,.42,.3),'iron',.04,.08);cyl((0,.43,1.6*t),.13,.46,'tungsten',X,20,.02)
  cyl((0,.44,-.45),.085,2.2,'nickel',Z,20,.008);cyl((0,.44,.65),.13,1.6,'steel',Z,24,.02);cyl((0,.44,-.17),.15,.12,'tungsten',Z,24,.012)
def islands(names,mats,pick,to=None):
 """Move whole islands to another finish, or drop them. Used to retire lamps and loose legends."""
 from scipy.sparse import coo_matrix
 from scipy.sparse.csgraph import connected_components
 import kit
 old=kit.PART
 for key in list(data):
  if key[0] not in names or key[1] not in mats or key[3]:continue
  vs,fs,uvs=data[key]
  if not vs:continue
  p=np.array(vs)*[1,-1,1];n=len(p);a=[f[0] for f in fs for _ in f];b=[i for f in fs for i in f]
  k,lab=connected_components(coo_matrix((np.ones(len(a)),(a,b)),(n,n)),False)
  out=[]
  for i in range(k):
   q=p[lab==i];out.append(bool(pick(q.mean(0),np.ptp(q,axis=0))))
  out=np.array(out)
  if not out.any():continue
  gone=out[lab]
  for side,dest in ((~gone,key),(gone,(key[0],to,*key[2:]) if to else None)):
   ids=np.cumsum(side)-1;nv=[v for v,s in zip(vs,side) if s];nf=[tuple(int(ids[i]) for i in f) for f in fs if side[f[0]]]
   if dest is None:continue
   if dest==key:
    if nf:data[key]=[nv,nf,uvs]
    else:del data[key]
   else:
    base=len(data[dest][0]);data[dest][0].extend(nv);data[dest][1].extend(tuple(i+base for i in f) for f in nf)
 kit.PART=old
def quiet():
 """Exterior lighting plan. What stays lit has a job: wingtip navigation pair, one dorsal beacon,
 the tail pair, nose landing lamps, EVA hatch status, ramp work lights and the ship's name."""
 A='Airframe / '
 for name,mats,pick in (('Pressure shell',('redL',),None),('Sensor array',('navR','navG'),None),
   ('Sensor array',('navW',),lambda c,e:c[1]<60),('Stern returns',('softL','amberL'),None),('Upswept stern',('redL',),None),('Docking collars',('tealL',),lambda c,e:c[1]>SPEC['bridge']['exitStation'])):
  islands({A+name},mats,pick or (lambda c,e:True),'sensor')
 small=lambda c,e:max(e)<.35
 islands({A+'Fore arrays'},('stencil','mustard'),small)
 islands({k[0] for k in data if 'torch' in k[0]},('primer',),lambda c,e:max(e)<.12)
def trunnion(p,r,w,m='steel'):
 with frame(p):
  cyl((0,0,0),r,w,m,X,24,.012);cyl((0,0,0),r*.55,w+.06,'titanium',X,18,.008)
  for t in (-1,1):fastener((t*(w*.5+.03),0,0),X*t,r*.3)
def rams(flight):
 """Three-stage ramp rams and boxed side braces. Local origin: ramp hinge station at y=67."""
 # Boxed brace: two flanges, a set-back web and welded end gussets.
 a,b=V((WEB+.031,67.05,-2.4)),V((WEB+.031,71.42,.94));d=(b-a).normalized();n=X.cross(d).normalized()
 bar(a,b,.21,.2,'iron',.012,X)
 for t in (-1,1):bar(a+n*t*.15,b+n*t*.15,.3,.075,'steel',.014,n)
 for t in (.2,.4,.6,.8):bar(lerp(a,b,t)-n*.13,lerp(a,b,t)+n*.13,.27,.05,'steel',.008,d)
 for c,s in ((a,1),(b,-1)):plate([p+X*.127 for p in (c+n*.34,c-n*.34,c+d*s*.62-n*.17,c+d*s*.62+n*.17)],'steel',.27,.02,X)
 top=V((PIN,67.42,1.6))
 # Head mount is carried by the jamb and stays in place with the ramp raised.
 for t in (-1,1):plate([(PIN+t*.251,66.98,1.98),(PIN+t*.251,66.98,1.2),(PIN+t*.251,67.5,1.4),(PIN+t*.251,67.62,1.62),(PIN+t*.251,67.5,1.84)],'steel',.07,.012,X)
 box((PIN,66.97,1.59),(.6,.12,.98),'iron',.025,.06)
 for x in (-.23,.23):
  for z in (-.38,.38):fastener((PIN+x,67.035,1.59+z),Y,.04)
 trunnion(top,.118,.462)
 # Keep the hinge collars below the running surface across its full width.
 for k in range(6):
  x=.43+(EDGE-.59)*k/5
  cyl((x,67,-2.774),.146,.27,'steel',X,24,.02);cyl((x,67,-2.774),.153,.07,'iron',X,24,.01)
 import kit
 from ramp_motion import RAMP,STAGES,SHOE,STOW,DOWN,solve,MINIMUM
 restore=kit.PART
 a=STOW if flight else DOWN
 angle,length=solve(a)
 u=V((0,cos(a),sin(a)));up=V((0,-sin(a),cos(a)))
 # Deck clevis and shoe follow the ramp as a single rigid part.
 part(RAMP)
 with frame(V((PIN,67,-2.5))+u*SHOE[0],m=basis(X,u,up)):
  # A flanged outrigger keys into the side sill below deck level. The
  # outboard clevis never traverses the flat vehicle surface, even at stow.
  box((-.102,0,-.103),(.681,1.29,.235),'iron',.022,.102)
  for i in (-1,1):
   bar((-.371,i*.93,-.155),(.067,i*.353,-.15),.172,.194,'metal',.016,Z)
   box((.174,i*.473,-.111),(.155,.146,.174),'tungsten',.012,.025)
   fastener((.256,i*.473,-.111),X,.038)
  box((0,0,.045),(.45,1.0,.07),'steel',.016,.07)
  for t in (-1,1):plate([(t*.17,-.36,.07),(t*.17,.36,.07),(t*.17,.14,.38),(t*.17,-.14,.38)],'steel',.06,.01,X)
  for i in (-1,1):
   for j in (-1,1):fastener((i*.1,j*.42,.08),Z,.034)
  trunnion((0,0,SHOE[1]),.13,.27)
 # Cut the three stages to a common folded length. All remain rigid even at
 # intermediate positions. None is made longer by scaling the tubing.
 barrel,sleeve,rod=STAGES
 with frame(top,pitch=math.degrees(angle)):
  part(barrel)
  ring((0.,0.,0.),.198,.129,.282,'iron',X,32,.007)
  tube(Y*.139,Y*.331,.123,'steel',32)
  tube(Y*.242,Y*2.394,.165,'blueblk',40)
  for t,r,w,m in ((.352,.195,.2,'steel'),(.93,.185,.09,'iron'),(1.791,.185,.09,'iron'),(2.306,.205,.22,'steel'),(2.45,.16,.09,'tungsten')):
   cyl(Y*t,r,w,m,Y,28,.012)
  for t in (-1,1):
   o=Z*.2+X*t*.055
   tube(Y*.3+o,Y*2.257+o,.024,'cu' if t>0 else 'titanium',12)
   for z in (.316,2.218):cyl(Y*z+o,.033,.075,'iron',Y,8,.004)
  for t in (.619,1.274,1.943):box((0,t,.19),(.2,.07,.07),'iron',.01)
  box((0,1.32,-.168),(.1,.596,.012),'mustard',.002)
  part(sleeve)
  with frame(Y*((length-MINIMUM)*.5)):
   tube(Y*.36,Y*2.653,.125,'nickel',48)
   cyl(Y*2.564,.155,.136,'steel',Y,28,.012)
   cyl(Y*2.675,.12,.07,'tungsten',Y,28,.012)
  part(rod)
  with frame(Y*(length-MINIMUM)):
   tube(Y*.573,Y*(MINIMUM-.1),.09,'nickel',40)
   cyl(Y*(MINIMUM-.17),.13,.2,'steel',Y,28,.012)
 part(restore)
def build():
 import cargo_hatches as hatches
 globals()['hatches']=hatches
 for side in (-1,1):
  part('Airframe / Ramp side frames')
  with frame(mirror=side):cheek(side);fairing(side);jamb();hatches.coaming()
  hatches.leaf(side)
 quiet()
