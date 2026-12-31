"""Survey berth 09. Cast concrete apron, instrument towers and a volcanic escarpment."""
from kit import *
import numpy as np
from scipy.ndimage import map_coordinates
from hull import grill

def escarpment():
 part('Outpost / Caldera')
 rng=np.random.default_rng(5879)
 angles=1236;nr=238
 theta=np.linspace(0,2*pi,angles,endpoint=False)[None,:];r=np.geomspace(49,1800,nr)[:,None]
 x=np.cos(theta)*r;y=np.sin(theta)*r
 def noise(size):
  count=max(16,int(1750/size))
  return map_coordinates(rng.standard_normal((count,count)),np.array([x/size,y/size]),order=3,mode='grid-wrap')
 # Eroded mesa rim. The far horizon stays low enough to frame the wing silhouette.
 h=np.clip((r-112)/156,0,1)**1.42
 cone=.53*noise(376)+.319*noise(171)+.109*noise(75)+.081*noise(37)+.033*noise(8)
 valley=np.sqrt(np.abs(noise(154)*.59+noise(81)*.2+noise(53)*.13+noise(19)*.066)+.009)
 rock=.61*np.clip(.62+.322*cone,0.,1.26)+.396*np.clip(1.12-.75*valley,0,1.051)
 high=h*((12.73+.033*r)*rock**1.77+5.86*noise(98)+2.98*noise(47)+.752*noise(14)+.424*noise(6))
 z=high+np.maximum(0,r-463)*(.018+.022*np.clip(noise(471),-.63,1.37))
 z+=.325*noise(3.25)+.17*noise(7.77)+.11*noise(1.93)
 z-=6.48+np.maximum(0,(110-r)*.26)
 pts=np.stack([x,y+38,z],axis=-1).reshape(-1,3)
 fs=[]
 for i in range(nr-1):
  for j in range(angles):
   a=i*angles+j;b=i*angles+(j+1)%angles
   fs.append((a,a+angles,b+angles,b))
 geom(pts.tolist(),fs,'rock',smooth=True)
def module(p,size,num,mat='silt'):
 with frame(p):
  w,d,h=size
  box((0,0,h*.5),(w,d,h),'black',.12,.12)
  for i in [-1,1]:
   with frame(turn=0 if i>0 else 180):
    box((0,-d/2,h*.5),(w-.21,.13,h-.22),mat,.035)
    for j in range(round(w*1.85)):
     box((j*.54-w*.5+.31,-d/2-.09,h*.5),(.18,.086,h-.5),'iron',.015)
    box((-.22*w,-d*.5-.14,h*.55),(w*.41,.07,h*.49),'chalk',.012)
    label(num,(-w*.22,-d/2-.18,h*.55),h*.33,'ink',-X,Z,1,maxw=w*.37)
    for s in [-1,1]:
     box((s*(w/2-.12),0,h/2),(.24,d+.14,h+.05),'metal',.034)
     box((s*(w/2-.12),0,h-.14),(.263,d+.16,.29),'safety',.019)
    box((w/2+.02,0,h*.5),(.16,d-.3,h-.22),mat,.035)
    for y in [-.25,.25]:bar((w/2+.1,d*y,.13),(w/2+.1,-d*y,h-.13),.08,.1,'metal',.012)
def tower(p,high=16):
 with frame(p):
  box((0,0,1.7),(3.4,3.4,3.4),'steel',.1,.62)
  box((0,0,2.95),(3.52,3.52,.37),'orange',.058,.58)
  box((0,0,high*.44),(1.8,1.8,high*.88),'iron',.05,.22)
  for i in range(4):
   with frame(turn=i*90):
    box((1.06,1.06,high/2),(.27,.27,high),'metal',.036)
    bar((1,1,high-.3),(.47,.47,high+1.62),.18,.18,'safety')
    n=int(high/2)
    for j in range(n):
     bar((1.06,(-1)**j,j*2),(1.06,-(-1)**j,(j+1)*2),.14,.13,'steel')
    for j in range(5):box((1.26,(j-2)*.31,high-.54),(.21,.22,.85),'softL',.036)
    tube((1.34,1.24,high),(1.34,1.24,high+2.68+i*.72),.065,'metal')
    cyl((1.34,1.24,high+2.7+i*.72),.102,.16,'navR')
  for z in [high-1.33,high+.12]:box((0,0,z),(3,3,.23),'metal',.025,.21)
  cyl((0,0,high+2),.22,6,'metal')
  cyl((0,0,high+5),.15,.3,'redL')
def pole(x,y):
 with frame((x,y,-5)):
  box((0,0,.18),(.65,.65,.36),'steel',.043,.091)
  box((0,0,.82),(.34,.34,1.45),'orange',.036,.044)
  for z in [.55,.92,1.29]:
   box((0,0,z),(.37,.37,.15),'ink',.012,.03)
  box((0,0,1.57),(.44,.44,.22),'black',.031,.042)
  box((0,0,1.71),(.36,.36,.13),'warmL',.021,.034)
def apron():
 part('Outpost / Pad 09')
 box((0,40,-5.67),(148,164,1.03),'concrete')
 for i in range(-8,8):
  for j in range(-5,11):
   box((i*8+4,j*10+5,-5.093),(7.954,9.957,.184),'concrete',.019,.112)
 for i in [-1,1]:
  for j in range(-2,10):
   with frame((i*26,j*10+5,-5)):
    box((0,0,-.022),(1.11,9.974,.12),'black',.014,.055)
    for k in [-1,1]:
     box((k*.61,0,.021),(.081,9.983,.04),'rim',.009)
     box((k*.79,0,.008),(.15,9.945,.012),'safety' if i==k else 'paint')
    for k in range(33):box((0,(k-16)*.295,.041),(.93,.2,.066),'iron',.012)
    for k in [-1,1]:
     box((0,k*3.53,.104),(.67,1.24,.12),'black',.021,.09)
     box((0,k*3.53,.171),(.32,.94,.021),'warmL',.004)
   if j%2==1:pole(i*28,j*10+3)
  for j in range(15):
   y=-6+j*6.35
   box((i*4.12,y,-4.988),(.14,3.3,.012),'paint')
   box((i*4.4,y,-4.987),(.06,3.3,.014),'safety')
  for j in range(32):
   x=i*(j*.74+1.43)
   for y in [-8,85]:
    with frame((x,y,-4.984),turn=-i*34):
     box((0,0,0),(.26,1.68,.012),'safety')
  for y in [1,28,49,68]:
   for x in [8,16,22]:
    cyl((i*x,y,-4.985),.49,.03,'iron',Z,12)
    ring((i*x,y,-4.965),.39,.33,.03,'safety',Z,12)
    box((i*x,y,-4.948),(.4,.09,.042),'black')
  for x in [10.3,21.9]:
   box((i*x,39,-4.99),(.091,84,.015),'paint')
  for y in [-4,81]:
   box((i*13,y,-4.982),(21.9,.19,.023),'paint')
   box((i*13,y+.43,-4.984),(21.9,.082,.021),'safety')
  label('09',(i*15.8,22,-4.967),4.67,'paint',-Y*i,-X*i,1)
  label('CAUTION   •   EXHAUST',(i*13,82.76,-4.966),.56,'paint',X,-Y,1)
  for j in range(8):
   box((i*17.6,66+j*1.45,-4.987),(7.6,.39,.018),'safety')
 for x in [-1.8,1.8]:
  box((x,87,-4.986),(.128,22,.013),'safety')
 for y in [74.52,76.28,78.18,80.05]:
  for i in [-1,1]:bar((0,y,-4.975),(i*1.45,y+.9,-4.975),.22,.02,'paint')
 for i in [-1,1]:
  dx=i*(34.4 if i==1 else 46.94)
  for j in range(3):
   module((dx,14+j*4.08,-5),(6.3,3.42,3.22),str(347+j),'orange' if j==1 else 'silt')
  module((dx,22.16,-1.72),(6.3,3.42,3.22),'351','chalk')
  for y in ([-9,37,86] if i>0 else [86]):tower((i*45,y,-5),16 if y==37 else 24)
 import berth
 berth.tanks();berth.threshold();berth.terminals()
 part('Outpost / East terminal')
 for y in [65,69,73,77,81]:
  box((-56,y,1.4),(13,3.9,12.8),'iron',.16,.49)
  box((-49.51,y,2.3),(.67,3.85,1.36),'sensor',.032)
  box((-49.16,y,2.27),(.1,3.16,.28),'warmL')
  for z in [5.69,6.53]:box((-49.34,y,z),(.94,3.7,.27),'tile',.04)
 for y in [70]:tower((-55,y,-5),24+y%8)
 for y in range(14,66,8):
  with frame((-58,y,-5)):
   box((-1,0,1.85),(9,7.75,3.69),'iron',.2,.62)
   box((-1,0,3.63),(8.1,7.2,.46),'shell',.09,.22)
   for j in range(3):box((3.6,(j-1)*2,2.77),(.23,1.58,.16),'softL')
def build():
 apron();boarding()
 part('Outpost / Verge')
 box((0,40,-5.976),(375,344,.647),'dust')
 escarpment()

def boarding():
 from flightcrew import officer
 from interior import crate
 part('Outpost / Surface party')
 officer((-3.786,aft_station(76.952),-5),206,4,'orange',0)
 officer((4.068,aft_station(79.69),-5),119,3,'chalk',1)
 officer((-8.25,13.24,-5),-47,1,'orange',2)
 for x,y,turn in [(10.62,aft_station(79.83),21),(-10.52,aft_station(79.87),-16),(-9.67,14.43,12)]:
  with frame((x,y,-5),turn):
   box((0,0,.069),(1.669,1.116,.139),'iron',.028,.088)
   for i in [-1,1]:
    crate((.379*i,0,.171),.703,.902,.714,'olive' if i<0 else 'iron','S-'+str(int(y)))
    box((.387*i,0,.511),(.161,.989,.782),'strap',.01)
    box((.389*i,.527,.344),(.169,.043,.288),'safety',.015)
   if x<-5:crate((.048,.048,.931),.741,.665,.512,'orange','P-09')
 for side in [-1,1]:
  for k in range(6):
   x=side*9.14;y=aft_station(78.933)+k*2.872
   cyl((x,y,-4.967),.194,.063,'steel',Z,12,.009)
   cyl((x,y,-4.931),.136,.026,'warmL',Z,20,.007)
