"""Ultrawide artwork for the wraparound bridge displays: lcd.console0-4 (4:1) and lcd.overhead.

The outer quarters of each image land on the angled wings of the desk, the middle on the centre
facet. Nothing important sits on the two bends, near x = 565 and x = 1483.
"""
import avionics as av, math, random
from avionics import C,A,W,G,B,L,D,Z,P,txt,line,rect,circ,pol,graph,dial,nav,schematic
from PIL import Image,ImageDraw
W0,H0=2048,512
def rows(x,y,w,items,step=31,size=20):
 for j,(a,b,c) in enumerate(items):
  yy=y+j*step
  txt(x,yy,a,size,C);txt(x+w,yy,b,size,c,'rm');line([x,yy+step/2,x+w,yy+step/2],'#143a55',1)
def head(x,y,s,sub='',w=0):
 rect(x,y-9,5,18,A);txt(x+14,y,s,21,W,b=True)
 if sub:txt(x+w,y,sub,16,L,'rm')
def meter(x,y,w,v,name,c=C,n=30):
 txt(x,y,name,17,C)
 for k in range(n):rect(x+92+k*(w-150)/n,y-7,max(2,(w-150)/n-3),14,c if k/n<v else '#16303f')
 txt(x+w,y,f'{v*100:.0f}',19,W,'rm')
def ticks(x0,x1,y,step,big,up=1,c=L):
 k=0;x=x0
 while x<=x1:line([x,y,x,y-up*(12 if k%big==0 else 6)],c,1);x+=step;k+=1
def orbit(x,y,a,b,turn,c,w=2,t0=0,t1=360):
 q=math.radians(turn);p=[]
 for k in range(t0,t1+1,4):
  u=math.radians(k);i,j=a*math.cos(u),b*math.sin(u);p+=(x+i*math.cos(q)-j*math.sin(q),y+i*math.sin(q)+j*math.cos(q))
 line(p,c,w);return p
def start(n,title):
 av.im=Image.new('RGB',(W0,H0),Z);av.d=ImageDraw.Draw(av.im);random.seed(900+n)
 for x in range(0,W0,32):line([x,0,x,H0],'#0a1c29',1)
 for y in range(0,H0,32):line([0,y,W0,y],'#0a1c29',1)
 rect(0,0,W0,38,'#0a2030');rect(0,37,W0,2,B)
 txt(26,19,title,24,W,b=True);txt(300,19,'ISV 07  /  INTREPID',17,C)
 txt(1024,19,'072 : 46 : 08',22,W,'mm',True);txt(700,19,'LINK A + B',17,G);txt(1346,19,'SYS  '+str(100+n),17,C,'rm')
 txt(2022,19,'NOMINAL',19,G,'rm',True)
 for k in range(12):rect(1770+k*8,12,5,14,G if k<10 else L)
def finish(name,keys,active,save=True):
 rect(0,472,W0,40,'#071722');w=W0/len(keys)
 for k,s in enumerate(keys):
  rect(k*w+4,476,w-8,32,B if k in active else '#0d2636',None,4);txt(k*w+w/2,492,s,18,W if k in active else C,'mm')
 if save:av.im.save(P/('lcd.'+name+'.png'))
 return av.im
KEYS=['LINK','CH 01','DIRECT','SURVEY','ROUTE','ARRAY','MODE','TRIM','HOLD','PROG','CREW','COMM','LOG','MORE']
def helm(*,save=True):
 start(0,'HELM');d=av.d
 head(28,66,'PROPULSION','TORCH 1 + 2',500)
 dial(118,176,86,.84,'THRUST',C);dial(308,176,86,.79,'FLOW',C);dial(470,150,60,.57,'RCS',A)
 for k,(n,v) in enumerate([('PORT',.82),('STBD',.84),('VERNIER',.41),('LIFT',.12)]):meter(30,302+k*31,500,v,n,C if k!=2 else A)
 graph(30,424,500,38,90,G)
 # Attitude ball drawn as a wide ladder with the velocity vector.
 cx,cy=1024,252
 for k in range(-4,5):
  y=cy+k*42;l=110 if k%2==0 else 62
  if k:
   for s in (-1,1):line([cx+s*54,y+s*-9,cx+s*(54+l),y-s*(9+l*.13)],C if k<0 else L,2);
   if k%2==0:txt(cx+54+l+22,y-9-l*.13,abs(k)*10,17,C,'mm')
 line([cx-330,cy+40,cx+330,cy-40],W,2)
 circ(cx,cy,19,A,3);line([cx-46,cy,cx-19,cy],A,3);line([cx+19,cy,cx+46,cy],A,3);line([cx,cy-19,cx,cy-36],A,3)
 for s in (-1,1):
  x=cx+s*356
  for k in range(41):line([x,62+k*9.8,x-s*(18 if k%5==0 else 8),62+k*9.8],C if k%5==0 else L,2)
  rect(x-(8 if s<0 else 92),cy-20,100,40,'#0b2a3b',C,4);txt(x+s*-42 if s>0 else x+42,cy,'087.4' if s<0 else '412.0',25,W,'mm',True)
  txt(x-s*46,58,'KM / S' if s<0 else 'ALT  KM',15,L,'mm')
 ticks(764,1284,466,13,5);circ(cx,cy,186,'#1c4a63',2,205,335)
 nav(1836,254,158)
 txt(1540,72,'VECTOR',21,W,b=True)
 for k,(a,b) in enumerate([('HDG','274'),('PIT','+02.1'),('ROL','-00.4')]):txt(1540,112+k*50,a,16,L);txt(1540,133+k*50,b,27,W,b=True)
 for k,(a,c) in enumerate([('AUTO',G),('HOLD',G),('MANUAL',L)]):rect(1530,302+k*42,70,32,'#0b2a3b',c,4);txt(1565,318+k*42,a,17,c,'mm')
 return finish('console0',KEYS,(2,8),save)
def navigation(*,save=True):
 start(1,'NAVIGATION')
 head(28,66,'COURSE','SEGMENT 04',500)
 txt(30,120,'17.46',66,W,b=True);txt(202,136,'AU TO DATUM',20,C)
 rows(30,186,500,[('LOCAL TIME','14 : 08',W),('WAYPOINT','ORO  /  IV',W),('ETA','31 D  06 H',W),('DELTA V','18.2 KM/S',A),('MARGIN','+ 9.4 %',G),('JUMP LIMIT','CLEAR',G)])
 graph(30,384,500,74,110,A)
 cx,cy=1024,258
 for k in range(170):x=random.uniform(600,1450);y=random.uniform(46,466);circ(x,y,random.choice([1,1,1,2]),random.choice([W,L,C]))
 for k,a in enumerate((78,142,214,300,392)):orbit(cx,cy,a,a*.44,-9,'#24617f' if k!=2 else C,2)
 av.d.ellipse((cx-15,cy-15,cx+15,cy+15),fill=A)
 for a,t in ((78,40),(142,205),(214,310),(300,128),(392,350)):
  p=orbit(cx,cy,a,a*.44,-9,'#24617f',1,t,t+4);circ(p[0],p[1],7,C,3)
 line(sum([[cx+(-190+u*430)*1.,cy+62-150*u+135*u*u*1.3] for u in [k/40 for k in range(41)]],[]),G,4)
 txt(cx-222,cy+94,'DEPART',17,G);txt(cx+214,cy+122,'ARRIVE   IV',17,G);txt(cx+36,cy-30,'ORO',18,A)
 head(1516,66,'TRANSFER WINDOW','DAY  /  C3',500)
 for k in range(9):
  r=18+k*19;orbit(1752,248,r*1.36,r*.8,-24,[W,G,G,C,C,L,L,'#24617f','#1b4257'][k],2)
 line([1516,408,2010,408],C,2);line([1516,92,1516,408],C,2);ticks(1516,2010,408,19,5,-1)
 line([1752,92,1752,408],A,1);line([1516,248,2010,248],A,1);txt(1766,232,'NOW',18,A)
 txt(1516,442,'C3  11.8',24,W,b=True);txt(2010,442,'WINDOW   6 D  11 H',20,G,'rm')
 return finish('console1',KEYS,(4,),save)
def sensors(*,save=True):
 start(2,'SENSORS')
 head(28,66,'CONTACTS','PASSIVE  /  L',500)
 rows(30,102,500,[('01   RELAY  /  ORO','41 200',W),('02   ICE','8 114',W),('03   ICE','8 902',W),('04   UNCLASSIFIED','2 377',A),('05   HAB BEACON','61 090',W),('06   DEBRIS','905',A)])
 for k in range(3):graph(30,300+k*56,500,42,130,[C,A,G][k])
 # Lidar relief across the centre facet.
 for j in reversed(range(34)):
  p=[]
  for k in range(90):
   x0=k/89;y0=j/34;v=.2*math.sin(15*x0-7*y0)+.12*math.cos(24*x0+12*y0)+.95*math.exp(-((x0-.62)**2*9+(y0-.5)**2*5)*4)+.5*math.exp(-((x0-.18)**2*20+(y0-.7)**2*6)*4)+.18*math.sin(5*y0-2*x0)
   p.append((626+640*x0+150*y0,446-196*y0-132*v+random.uniform(-2.5,2.5)))
  av.d.polygon(p+[(p[-1][0],468),(p[0][0],468)],fill=Z);av.d.line(p,fill=C if j%4==0 else B,width=2)
 for x,y,s in ((1093,196,'218.7 KM'),(782,286,'204.1 KM')):circ(x,y,15,A,2);line([x-24,y,x+24,y],A);line([x,y-24,x,y+24],A);txt(x+30,y-14,s,20,A)
 txt(624,66,'LIDAR  /  LANDING SITE 03',21,W,b=True);txt(1440,66,'RES  0.4 M',17,G,'rm')
 # Spectrum waterfall on the right wing.
 head(1516,66,'SPECTRUM','8  -  40  GHZ',500)
 for j in range(44):
  for k in range(82):
   v=random.random()*.35+.9*math.exp(-((k-24-3*math.sin(j*.16))**2)/5)+.7*math.exp(-((k-57)**2)/9)*(j%9<6)+.35*math.exp(-((k-40)**2)/60)
   v=min(1,v);rect(1516+k*6.05,92+j*5.9,5,5,(int(8+225*max(0,v-.55)*2.0) if v>.55 else 8,int(28+165*v),int(52+150*v)))
 graph(1516,370,496,88,160,G)
 return finish('console2',KEYS,(3,5),save)
def systems(*,save=True):
 start(3,'SYSTEMS')
 head(28,66,'POWER','2  /  2  ONLINE',500)
 for k,(n,v) in enumerate([('PLANT 01',.82),('PLANT 02',.81),('MAIN BUS',.67),('AUX',.33),('COILS',.94),('RADIATOR',.58),('COOLANT',.76)]):meter(30,102+k*32,500,v,n,A if k==5 else C)
 graph(30,336,240,120,80,C);graph(290,336,240,120,80,A)
 # Ship plan on its side, with routed services.
 cx,cy=1024,250;pts=[(-40,0),(-36,2),(0,9),(23,22),(29,21),(34,14),(34,8),(41,2)];z=9.2
 for s in (-1,1):av.d.polygon([(cx+i*z,cy+s*j*z*.86) for i,j in pts],fill='#0d2c3e',outline=C)
 for s in (-1,1):
  line(sum([[cx+i*z,cy+s*j*z*.86] for i,j in pts],[]),C,3)
  for k in range(7):x=cx+(-24+8*k)*z;line([x,cy+s*6,x,cy+s*(8+max(0,k-1)*17)],L,2)
  line([cx-25*z,cy+s*10,cx+36*z,cy+s*10],A,3);line([cx+12*z,cy+s*10,cx+20*z,cy+s*96,cx+33*z,cy+s*96],A,3)
  for i,j in ((-16,10),(2,10),(14,10),(27,96)):circ(cx+i*z,cy+s*j,8,G,3)
 for x,y,a,b in ((-30,-150,'BRIDGE','22.0 C'),(-6,-176,'HABITAT','101.3 KPA'),(-30,150,'EVA','SEALED'),(-6,176,'HOLD','VENTED')):
  X=cx+x*z;Y=cy+y;txt(X,Y,a,18,C);txt(X,Y+(23 if y>0 else 23),b,20,W if b!='VENTED' else A,b=True);line([X-12,Y-10,X-12,Y+32],B,3)
 head(1516,66,'LIFE SUPPORT','4  ABOARD',500)
 for k,(v,n,c) in enumerate([(.98,'OXYGEN',G),(.78,'RECOVERY',C),(.92,'WATER',A)]):dial(1594+k*168,170,74,v,n,c)
 rows(1516,276,496,[('CABIN','101.3 KPA',W),('CO2','0.31 %',G),('SCRUBBER A','ONLINE',G),('SCRUBBER B','STANDBY',C),('HULL','INTEGRAL',G),('MAGAZINE','SAFE',G)])
 return finish('console3',KEYS,(5,9),save)
def command(*,save=True):
 start(4,'COMMAND')
 head(28,66,'SHIP STATE','CONDITION  GREEN',500)
 for k,(a,c) in enumerate([('HELM',G),('NAV',G),('SENSORS',G),('SYSTEMS',G),('EVA',C),('HOLD',A)]):
  x=30+(k%3)*170;y=92+(k//3)*62;rect(x,y,160,52,'#0b2a3b',c,5);txt(x+14,y+17,a,18,W,b=True);txt(x+14,y+38,['READY','READY','ACTIVE','READY','IDLE','CREW IN BAY'][k],15,c)
 rows(30,238,500,[('MISSION  DAY','073',W),('OBJECTIVE','SURVEY  /  IV',W),('RELIEF','18 : 00',W),('NEXT BURN','02 H 14 M',A)],33)
 graph(30,386,500,72,120,C)
 nav(1024,254,176)
 for s in (-1,1):
  x=1024+s*318;dial(x,168,82,.84 if s<0 else .67,'THRUST' if s<0 else 'BUS',C if s<0 else G)
  for k in range(4):rect(x-82,292+k*38,164,30,'#0b2434',B,3);txt(x-72,307+k*38,(['DELTA V','LOCK','THERMAL','GRAV'] if s<0 else ['ARRAY','COILS','FUEL','AIR'])[k],17,C);txt(x+72,307+k*38,(['18.2','A','NOM','0.94'] if s<0 else ['ON','SAFE','71 %','98 %'])[k],18,W if k%2 else G,'rm')
 head(1516,66,'TIMELINE','UTC + 0',500)
 for k,(t,s,c) in enumerate([('14:08','ORBIT TRIM',G),('15:30','LIDAR PASS 3',C),('16:22','BURN 04',A),('18:00','WATCH CHANGE',C),('19:45','SURFACE TEAM',C),('21:10','RELAY WINDOW',C)]):
  y=106+k*38;circ(1528,y,6,c,3);line([1528,y+8,1528,y+30],L,2);txt(1550,y,t,19,W,b=True);txt(1622,y,s,20,c);rect(1830,y-8,60+22*((k*3)%6),16,'#0f3a50' if c!=A else '#6b3b20',c,3)
 graph(1516,340,496,118,150,G)
 return finish('console4',KEYS,(10,11),save)
def overhead(*,save=True):
 """5:1 strip for the overhead repeaters."""
 av.im=Image.new('RGB',(1280,256),Z);av.d=ImageDraw.Draw(av.im);random.seed(41)
 for x in range(0,1280,32):line([x,0,x,256],'#0a1c29',1)
 for y in range(0,256,32):line([0,y,1280,y],'#0a1c29',1)
 for k,(v,n,c) in enumerate([(.84,'THRUST',C),(.57,'RCS',A),(.98,'O2',G)]):dial(92+k*160,122,68,v,n,c)
 graph(500,40,300,72,80,C);graph(500,138,300,72,80,A)
 rows(836,46,200,[('LINK','A + B',G),('BUS','67 %',W),('COILS','SAFE',G),('HULL','OK',G),('CABIN','22 C',W),('AIR','98 %',G)],32)
 txt(1160,72,'072:46',46,W,'mm',True)
 for k,(s,c) in enumerate([('MASTER',G),('SEAL',G),('TORCH',A)]):rect(1070,108+k*42,180,34,'#0b2a3b',c,4);txt(1160,125+k*42,s,19,c,'mm')
 rect(0,252,1280,4,B)
 if save:av.im.save(P/'lcd.overhead.png')
 return av.im
if __name__=='__main__':
 for f in (helm,navigation,sensors,systems,command,overhead):f()
