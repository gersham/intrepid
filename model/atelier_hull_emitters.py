"""Wingtip beam weapons: raked armoured jaws around a deep, stepped optical throat.

Same station, axis and envelope as before (SPEC tip offset and front, z = 1.25). The aperture
is wholly recessed behind the jaws. Part names are unchanged for the viewer's section groups.
"""
from atelier_hull import *
from press import fillet,spun
from atelier_hull_facets import TipShroud
import atelier_hull_skins as skins
TIP=SPEC['tip'];AXIS=(TIP['offset'],TIP['front'],1.25)
def section(y,xi,xo,t,b):
 w=xo-xi
 return (y,[(xi,-.34*b),(xi,.36*t),(xi+.27*w,t),(xo-.33*w,.97*t),(xo,.54*t),(xo,-.48*b),(xo-.33*w,-b),(xi+.27*w,-b),(xi,-.34*b)])
# Use the original optical throat to locate the lens and baffles.
# Its outer edge meets the independently folded case at the jaw.
CASE=TipShroud()
THROAT=Loft([section(*r) for r in [(-.75,-.80,.94,.66,.56),(.5,-1.0,1.14,.92,.82),(2.4,-1.07,1.56,1.2,1.06),(4.6,-1.09,1.95,1.3,1.14),(6.6,-1.07,1.93,1.26,1.1),(8.2,-1.0,1.76,1.12,1.0),(10.1,-.86,1.42,.88,.8)]],
 roll=.09,pitch=1.1,out=(1,0,0))
# Forward edge in side view: the upper jaw overhangs, cheeks are cut back to clear the field of view.
JAW=[(0,.34),(1,.34),(2,-.62),(3,-.68),(4,.30),(5,.38),(6,-.34),(7,-.30),(8,.34)]
def jaw(u):return np.interp(u,[a for a,_ in JAW],[b for _,b in JAW])
def throat():
 # Include the sharp breaks of the case as well as the rolled lens seat.
 # Fold the leading edge back under the jaw and into its black liner.
 us=np.unique(np.r_[np.linspace(0,8,33),CASE.ulines,THROAT.ulines])[:-1]
 v=jaw(us);edge=np.column_stack([us,v]);seat=edge+[0,.078]
 core=np.array([.07,0,.03]);shape=THROAT.at(np.column_stack([us,np.full(len(us),.2)]))-[0,.2,0]-core
 def ring(sx,sz,y,follow):
  p=shape*[sx,0,sz]+core+[.09,0,0];p[:,1]=y+(v-.2)*follow;return p
 brow=ring(.755,.76,.47,.36);ledge=ring(.71,.70,.48,.34)
 rows=[CASE.lift(seat,-.108),CASE.lift(seat,-.035),CASE.lift(edge,-.047),
       ring(.85,.87,.26,.98),ring(.80,.81,.31,.80),brow,ledge,
       ring(.69,.66,.60,.10),ring(.64,.60,.61,.08),ring(.62,.57,.82,0)]
 faces=[q[::-1] for q in sides(len(us))]
 for a,b,m in zip(rows,rows[1:],['iron','steel','iron','titanium','steel','titanium','iron','steel','black']):
  geom([tuple(p) for p in np.r_[a,b]],faces,m)
 geom([tuple(p) for p in rows[-1]],[tuple(reversed(range(len(us))))],'carbon')
 # Bed each comb on the flat of its step, short of the bevels at both ends.
 for s,y,z in ((1,.535,.548),(-1,.558,-.473)):
  for j in range(-2,3):
   with frame((.112+j*.096,y,z),pitch=-12*s):
    box((0,-.035,0),(.034,.137,.044),'tungsten',.005)
 # Set the charge witness on the inclined face of the brow.
 l,r=np.searchsorted(us,[2.25,2.75])
 plate([V(lerp(brow[k],ledge[k],t))-Y*.002 for k,t in
        ((l,.4),(r,.4),(r,.6),(l,.6))],'cyanL',.006,.001,-Y)
def optic():
 # Local z looks forward out of the barrel.
 with frame((.16,.78,.03),pitch=90):
  fillet((0,0,.0),1.14,.80,.05,.18,'steel',.01)
  CASE.rim((0,0,.03),1.06,.72,[(0,0,.26),(.05,.012,.26),(.07,.03,.25),(.06,.05,.24),(.0,.062,.23)],'titanium')
  CASE.rim((0,0,.03),.90,.56,[(0,0,.24),(.028,.006,.24),(.034,.014,.235),(.026,.024,.23),(0,.03,.22)],'patinated')
  CASE.rim((0,0,.03),.81,.47,[(0,0,.22),(.022,.006,.22),(.028,.014,.215),(.02,.022,.21),(0,.026,.2)],'brass')
  spun((0,0,.03),.75,.41,[(0,0,.19),(.012,.004,.19),(.028,.03,.165),(.038,.07,.12),(.042,.12,.06)],'visor',10)
  # A cold slit emitter, divided by collimator vanes; quiet until the weapon is charged.
  fillet((0,0,.074),.5,.042,.006,.02,'cyanL',.001)
  for j in range(9):box(((j-4)*.055,0,.084),(.012,.11,.026),'tungsten',.002)
  for s in (-1,1):
   box((0,s*.075,.078),(.54,.016,.014),'titanium',.003)
   for t in (-1,1):fastener((s*.545,t*.118,.027),Z,.014)
def case(side):
 S=CASE;tag='1' if side<0 else '2'
 us=np.unique(np.r_[np.linspace(0,8,33),[a for a,_ in JAW]])
 region=Poly([(u,v) for u,v in zip(us,jaw(us))]+[(8,10.1),(0,10.1)])
 seams=[[(1.5,-1),(1.5,11)],[(3.62,-1),(3.62,11)],[(5.4,-1),(5.4,11)],[(7.55,-1),(7.55,11)],
  step(1.5,3.62,1.35,.35,.5),step(3.62,5.4,1.9,-.4,.5),step(5.4,7.55,1.5,.3,.5),step(1.5,3.62,5.2,.6,.45),step(3.62,5.4,4.9,.5,.5),step(5.4,7.55,5.6,-.5,.5),step(0,8,8.3,0)]
 features=[('rcs',2.5,7.0,.5,1.0),('rcs',4.5,6.05,.46,.95),('rcs',6.5,7.05,.5,1.0),
  ('lamp',4.5,1.05,.11,.46,{'mat':'navR' if side<0 else 'navG'}),('door',2.5,.72,.36,.5)]
 A=Skin(S,region,seams,lambda u,v,i:'iron' if 5.4<u or u<1.5 else ('shell' if v<1.6 else 'tile') if u<3.62 else 'silt' if v<1.8 else 'shell',features,
  lambda u,v,i:.035 if 1.5<u<3.62 and v<1.6 else 0,name='emitter',corner=.045,th=.09,lip=.017,gap=.02)
 film(S,region,-.095,'black');close(S,10.1,face='iron',depth=.12)
 for a,b in skins.WINGBAND:A.paint(sweep(S,.681,a+.681*AXIS[0]-AXIS[1],b+.681*AXIS[0]-AXIS[1],1.5,5.4),'mustard')
 A.paint(Poly([(1.5,-.02),(3.62,-.02),(3.62,.07),(1.5,.07)]),'mustard')
 A.tool(61,.9,side=side);A.studs(.5,.07,lambda p,i:p.face.area>.5,.016)
def build():
 for key in list(data):
  if key[0].startswith('Airframe / Tip emitters'):del data[key]
 under({'Airframe / Pressure shell'},lambda *a:False,None,lambda x,y,z:57.05<y<66.9 and abs(x)>beam(y)-.12 and -.1<z<2.3)
 for side in (-1,1):
  part('Airframe / Tip emitters / '+('Port' if side<0 else 'Starboard'))
  with frame(mirror=side):
   with frame(AXIS):
    case(side);settle()
    # The raked lip and its armour share the same rigid section at the
    # leading edge. The lens remains on the original optical bench.
    throat();CASE.prepare_casing()
    optic();settle()
