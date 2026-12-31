"""Render original instrument textures. No external UI images or game assets."""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageFont
import random, math
from functools import cache
P=Path(__file__).parent/'assets'
SYSTEMS=json.loads((P.parents[1]/'ship.json').read_text())['systems']
REF=SYSTEMS['torch']['reference']
RATING=str(SYSTEMS['power']['maxGWEach'])+' GW'
random.seed(2708)
@cache
def font(s,b=False):
 return ImageFont.truetype(str(P/('barlow-Barlow-Bold.ttf' if b else 'barlowcondensed-BarlowCondensed-SemiBold.ttf')),s)
def txt(x,y,s,size=16,c='#86c7f2',a='lm',b=False):
 d.text((x,y),str(s),fill=c,font=font(size,b),anchor=a)
def line(pts,c='#355470',w=2):d.line(pts,c,w)
def rect(x,y,w,h,c,out=None,r=0):d.rounded_rectangle((x,y,x+w,y+h),r,fill=c,outline=out,width=2)
def circ(x,y,r,c,w=2,a=0,b=360):d.arc((x-r,y-r,x+r,y+r),a,b,c,w)
def pol(x,y,r,a):
 return x+math.cos(a)*r,y+math.sin(a)*r
C='#79e5ee';A='#ffa65e';W='#e0f4f6';G='#65cba3';B='#146186';L='#3d809d';D='#0c2232';Z='#05111b'
def graph(x,y,w,h,n,c=C):
 for k in range(5):line([x,y+k*h/4,x+w,y+k*h/4],'#1a405d',1)
 l=[]
 for i in range(n):
  j=i/n;v=(.63+.19*math.sin(21*j)+.09*math.sin(2*j)+random.uniform(-.15,.14))
  l+=(x+w*j,y+h*(1-v))
 line(l,c,2)
def dial(x,y,r,v,name,c):
 for a in range(39):
  b=(145+a*6.56)*math.pi/180
  line((*pol(x,y,r,b),*pol(x,y,r-8-(a%4==0)*5,b)),c if a/38<v else L,3)
 circ(x,y,r-15,L,2,145,395)
 circ(x,y,r-20,c,3,145,145+250*v)
 txt(x,y-4,round(v*100),int(r*.57),W,'mm',True)
 txt(x,y+r*.52,name,max(12,int(r*.21)),c,'mm')
def nav(x,y,r):
 for i in range(1,6):circ(x,y,r*i/5,L if i==5 else '#204863',2)
 for k in range(120):
  a=k*math.pi/60
  line((*pol(x,y,r,a),*pol(x,y,r-5-(k%5==0)*7,a)),L if k%5 else C,2)
  if not k%10:txt(*pol(x,y,r+15,a),((k+30)*3)%360,14,C,'mm')
 for k in range(8):
  a=k*math.pi/4;line((*pol(x,y,r*.16,a),*pol(x,y,r*.88,a)),B,1)
 for j in range(13):
  k=random.randint(1,35)
  i,b=pol(x,y,random.uniform(.14,.84)*r,k*math.pi/18)
  col=G if j%3 else A
  line((i,b,i+4,b+random.randint(8,26)),col,2)
  circ(i,b,6,col,2)
  if j%4==1:txt(i+12,b-8,'0'+str(k),17,col)
 line([x,y-25,x-17,y+17,x,y+9,x+17,y+17,x,y-25],C,4)
 circ(x,y,r*.69,C,3,275,342)
def schematic(x,y,size):
 pts=[(0,-40),(2,-36),(9,0),(22,23),(21,29),(14,34),(8,34),(2,41)]
 for s in [-1,1]:
  a=[(x+i*s*size,y+j*size) for i,j in pts]
  d.polygon(a,fill='#11374d',outline=C,width=2)
  for k in range(6):
   h=y+(-25+10*k)*size
   line([x,h,x+s*(4+1.5*k)*size,h],L,2)
  line([x+9*s*size,y+12*size,x+9*s*size,y+34*size,x+13*s*size,y+34*size,x+13*s*size,y+12*size],A,3)
  line([x+2*s*size,y-25*size,x+2*s*size,y+34*size],L,2)
def textlist(x,y,w,labels):
 for j,txt0 in enumerate(labels):
  yy=y+j*33
  line([x,yy+15,x+w,yy+15],B,1)
  rect(x,yy-3,6,6,C)
  txt(x+17,yy,txt0,19,C)
  txt(x+w,yy,'NOM' if j%3 else str(100-j)+'.7%',19,G if j%3 else W,'rm')
def telemetry(tag,n):
 if n==5:
  txt(40,91,'BAY 02    /    HOLD',26,W,b=True)
  textlist(37,147,237,['RAMP','INTERLOCK','PRESSURE','TETHER','LIGHTS','HYDRAULICS'])
  rect(316,71,329,428,D,L,19)
  for side in [-1,1]:
   x=477+side*84
   for j in range(4):
    rect(x-16,111+j*88,32,68,B,C,7)
    rect(x+side*38-7,126+88*j,14,39,G,None,2)
  rect(407,92,142,368,'#253e4d',C,16)
  for j in range(3):rect(421,105+j*49,115,39,'#0f2431',L,6)
  circ(478,318,44,C,3)
  line([439,398,478,435,518,398],A,7)
  txt(45,399,'R / 07',54,W,b=True);txt(49,458,'SURVEY    APC',21,C)
  for j in range(3):
   dial(714+112*j,152,52,[.76,.89,.98][j],['O2','BAT','LINK'][j],G)
  textlist(688,249,290,['SUSPENSION','BRAKE','UPLINK','CHARGE','CARGO P','CARGO S'])
  graph(688,436,290,54,56,A)
 if n==6:
  txt(35,82,'LANDING SITE   /   LIDAR',20,C)
  for j in reversed(range(37)):
   pts=[]
   for k in range(62):
    x0=k/61;y0=j/37
    v=.18*math.sin(17*x0-7*y0)+.12*math.cos(22*x0+12*y0)+.85*math.exp(-((x0-.37)**2+(y0-.59)**2)*38)+.209*math.sin(5*y0-2*x0)
    x=40+477*x0+161*y0;y=439-177*y0-144*v+random.uniform(-4,4)
    pts.append((x,y))
   d.polygon(pts+[(pts[-1][0],510),(pts[0][0],510)],fill=Z)
   d.line(pts,fill=C if j%4==0 else B,width=2)
  for x,y in [(289,176),(456,336)]:
   circ(x,y,15,A,2);line([x-21,y,x+21,y],A);line([x,y-21,x,y+21],A)
  txt(736,116,'218.7',49,W,b=True);txt(943,133,'KM',20,A)
  textlist(719,198,264,['RETURN','SAMPLES','DATUM','AZIMUTH','APERTURE'])
  graph(717,369,254,92,130,C)
 if n==8:
  for j in range(3):
   x=176+j*337
   dial(x,222,127,[.981,.784,.916][j],['OXYGEN','RECOVERY','WATER'][j],[G,C,A][j])
   graph(x-143,379,286,63,70,[G,C,A][j])
   txt(x,473,['101.3   KPA','22.0   DEG','312   L'][j],23,W,'mm',True)
 if n in [10,11]:
  txt(29,82,'THERMAL    /    OUTPUT' if n==10 else 'INDUCTOR   /   ANALYSIS',20,C)
  for j in range(2):
   x=391+j*248
   for k in range(9):
    y=131+k*39
    rect(x-35,y-13,70,34,D,B,4)
    d.ellipse((x-89,y-11,x+89,y+13),fill='#122a41',outline=C if j==0 else A,width=3)
    d.ellipse((x-51,y-6,x+51,y+5),fill='#163f54',outline=L,width=2)
    for side in [-1,1]:rect(x+75*side-5,y-1,10,13,G)
   txt(x,83,'CORE   '+str(j+1),18,W,'mm',True)
   txt(x,482,RATING+'   MAX',23,W,'mm',True)
  textlist(29,138,212,['BUS A','BUS B','HEAT','FLOW','TORCH','VECTOR'])
  graph(30,344,216,121,121,A)
  for j in range(2):dial(873,185+202*j,82,[.94,.68][j],['MAGNET','PRESSURE'][j],[G,A][j])
def scanner_check():
 """A 7.5 second test loop shared by the cabin console and cradle repeat display."""
 # The footboard crops the top and bottom command strips. Keep the test
 # indicator and all three trace fields inside that smaller opening.
 rect(0,0,1024,576,Z)
 rect(0,0,1024,49,D)
 rect(0,0,10,49,C)
 txt(31,24,'AUTODOCTOR',26,W,b=True)
 txt(298,24,'CRADLE   /   01',18,C)
 txt(986,24,'INTREPID     •     MEDICAL',18,C,'rm')
 rect(777,69,204,32,'#33271e',None,7)
 txt(879,85,'SELF TEST',20,A,'mm',True)
 for j,(name,value,unit,col) in enumerate([('ECG   I','72','BPM',C),('SpO2','98','%',A),('RESP','16','/ MIN',G)]):
  y=155+j*139
  rect(26,y-48,666,91,'#071825',None,6)
  for x in range(36,685,18):line([x,y-47,x,y+41],('#12344a' if (x-36)%90 else '#1d4557'),1)
  for h in range(-39,39,13):line([36,y+h,684,y+h],'#12344a',1)
  txt(28,y-67,name,21,col)
  txt(687,y-67,'CH   /   0'+str(j+1),15,L,'rm')
  txt(882,y,value,82,col,'rm',True)
  txt(905,y+16,unit,23,col)
  trace=[]
  for x in range(36,685):
   u=(x-36)/648
   p=(9*u)%1
   def peak(a,w):return math.exp(-((p-a)/w)**2)
   if j==0:v=6*peak(.14,.05)-7*peak(.245,.018)+43*peak(.293,.022)-15*peak(.341,.028)+10*peak(.566,.082)-6
   elif j==1:v=47*peak(.434,.117)+18*peak(.666,.132)-16
   else:v=23*math.sin(4*math.pi*u-.9)-5*math.sin(8*math.pi*u)
   trace.extend((x,y-v))
  line(trace,col,3)
 line([26,506,989,506],B,1)
 for k,label in enumerate(('VITALS','SCANNER','IMAGING','TOOLS','TRANSFER')):
  x=26+195*k
  rect(x,519,181,41,B if k==0 else D,None,6)
  txt(x+91,540,label,20,W if k==0 else C,'mm')

def make(name,n):
 global im,d
 im=Image.new('RGB',(1024,576),Z);d=ImageDraw.Draw(im)
 for x in range(0,1025,32):line([x,0,x,576],'#102636',1)
 for y in range(0,576,32):line([0,y,1024,y],'#102636',1)
 rect(0,0,1024,48,D);rect(0,46,1024,2,B)
 rect(0,0,10,48,A)
 txt(32,23,name,25,W,b=True);txt(1004,23,'ISV 07    /    INTREPID      +  072 : 46 : 08',19,C,'rm')
 txt(497,23,'SYS    '+str(100+n)+'      /      '+('RATING' if n in (3,7,10,11) else 'LIVE'),16,G,'mm')
 for j,s in enumerate(['LINK','CH 01','DIRECT','SURVEY','ROUTE','ARRAY','MODE','PROG','COMM','MORE']):
  rect(10+101*j,526,94,40,B if j==n%10 else D,None,4);txt(57+101*j,546,s,18,W if j==n%10 else C,'mm')
 for j in range(12):
  rect(568+j*7,16,4,16,G if j<10 else L)
 if n in [5,6,8,10,11]:telemetry(name,n)
 elif n in [0,2,4]:
  nav(512,286,192)
  dial(124,184,94,.84,'THRUST',C)
  dial(124,408,78,.57,'RCS',A)
  txt(755,81,'PASSIVE   /   L-BAND',20,C)
  graph(754,109,236,71,100,G)
  textlist(754,226,238,['LOCK','DELTA V','EM BIAS','ARRAY','THERMAL','GRAV'])
  txt(755,455,'087.4',42,W,b=True);txt(909,464,'KM / S',16,L)
  for s in [-1,1]:
   for k in range(39):
    x=512+239*s;y=96+10*k
    line([x,y,x+s*(7 if k%5 else 20),y],C if k==19 else L,2)
 elif n==1:
  for k in range(4):
   circ(338,280,89+k*65,'#286283',2,44+k*4,320+k*4)
  for k in range(67):
   a=random.uniform(34,630);b=random.uniform(76,480)
   circ(a,b,random.choice([1,2,3]),W)
  circ(338,280,54,A,4);circ(338,280,44,A,1)
  for k in range(5):
   x,y=pol(338,280,89+65*(k%4),1.74+1.89*k)
   circ(x,y,6,C,3);txt(x+15,y,'PT  •  '+str(k+1),15)
  line([108,344,311,154,576,256,611,146],G,3)
  txt(699,121,'17.46',62,W,b=True);txt(914,140,'AU',24,C)
  textlist(695,201,291,['COURSE','LOCAL TIME','WAYPOINT','ETA','JUMP LIMIT'])
  graph(695,386,285,87,76,A)
 elif n in [3,7]:
  schematic(478,280,4.9)
  for j,(label,value) in enumerate([
   ('PLANT 01',RATING),('PLANT 02',RATING),('BUS LIMIT',f"{REF['plantsTW']:.2f} TW"),
   ('JUMP',str(SYSTEMS['jump']['drawGW'])+' GW'),('THRUST GAIN',str(REF['thrustGain'])+'×'),
   ('TORCH PAIR',f"{REF['drawGW']} GW")]):
   y=102+33*j
   line((31,y+15,282,y+15),B,1)
   txt(35,y,label,18,C);txt(278,y,value,19,W,'rm',True)
  if n==3:
   peak=SYSTEMS['peakAllocation']
   line((31,318,282,318),C,2)
   txt(35,342,'PEAK ALLOCATION  /  GW',16,L)
   for j,(label,val,col) in enumerate([('TORCHES',REF['drawGW'],C),('DEFENCE',peak['defenceGW'],A),('SERVICES',peak['servicesGW'],G)]):
    y=374+j*39
    txt(35,y,label,16,W);txt(278,y,str(val),17,col,'rm',True)
    rect(35,y+12,242,4,B);rect(35,y+12,round(242*val/(REF['plantsTW']*1000)),4,col)
  else:
   graph(31,313,245,60,42,C);graph(31,401,245,66,42,A)
  for j in range(3):
   dial(694+118*j,146,57,[.51,.78,.96][j],['CARBON','H2O','H2 FEED'][j],[A,C,G][j])
  for j in range(7):
   y=248+34*j
   txt(656,y,['COILS','SPINE','CORE','LIFT','PORT','STBD','RAMP'][j],16,L)
   for k in range(22):rect(729+k*12,y-8,8,16,(C if j!=2 else A) if k<16+j else '#243244')
 elif n==9:
  scanner_check()
  # Preserve the established random sequence for the two subsequent displays.
  for _ in range(3*160):random.random()
 else:raise ValueError(name)
 im.save(P/('lcd.'+str(n)+'.png'))
if __name__=='__main__':
 for j,name in enumerate(['HELM','NAVIGATION','SENSORS','POWER','COMMAND','VEHICLE','SURVEY','SYSTEMS','LIFE SUPPORT','BIOMETRICS','REACTOR','TEST BENCH']):make(name,j)
