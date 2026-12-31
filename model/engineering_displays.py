"""Instrument cards for the five machinery stations. Reference traces, not the
simulator's live throttle or flight-state telemetry. Render with the model Python."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from functools import cache
from math import sin,cos,pi,tau
import random
import json

ROOT=Path(__file__).parent/'assets'
SYSTEMS=json.loads((ROOT.parents[1]/'ship.json').read_text())['systems']
TORCH=SYSTEMS['torch'];REF=TORCH['reference'];POWER=SYSTEMS['power'];JUMP=SYSTEMS['jump']
MINT='#68e5ca';AQUA='#64d4fb';INK='#050e18';BASE='#0c1f2c';SUB='#163042'
PAPER='#d6f0f5';AMBER='#ffb565';MUTED='#7094a6'

@cache
def font(h,bold):
 return ImageFont.truetype(str(ROOT/('barlow-Barlow-Bold.ttf' if bold else 'barlowcondensed-BarlowCondensed-SemiBold.ttf')),h)

def card(system,side):
 key=system+side
 rng=random.Random(key)
 out=Image.new('RGB',(1280,720),INK);d=ImageDraw.Draw(out)
 def box(x,y,w,h,c):d.rectangle((x,y,x+w,y+h),c)
 def text(x,y,v,h=24,c=PAPER,align='lm',bold=False):
  d.text((x,y),v,anchor=align,font=font(h,bold),fill=c)
 def line(x1,y1,x2,y2,c=MUTED,w=2):d.line([x1,y1,x2,y2],fill=c,width=w)
 def mark(x,y,r,t):return (x+r*cos(t),y+r*sin(t))
 if system=='jump':
  title='JUMP DRIVE';sub='FIELD TEST    /    GRAVITY EXCLUSION';accent=AQUA
  primary=str(JUMP['ratingC']);unit='c';scale='RATED TRANSIT';fill=1
  samples=[('FIELD COHERENCE','99.92','%'),('BUS DEMAND',str(JUMP['drawGW']),'GW'),('NOMINAL RANGE',str(JUMP['nominalDays']),'d')]
  charts=[('FIELD STABILITY',AQUA),('BUS RESERVE',MINT)]
  footer=['FIELD ARRAY','COIL BANKS','TIDAL INTERLOCK','VELOCITY HOLD']
 elif system=='plant':
  title='POWER PLANT  '+('01' if side=='P' else '02');sub='MATTER CONVERSION    /    ROD  '+('P 01' if side=='P' else 'S 02');accent=AMBER
  primary,fill=str(POWER['maxGWEach']),1
  scale='MAXIMUM OUTPUT';unit='GW'
  rate=POWER['maxGWEach']*1e15/(POWER['conversion']*299792458**2)
  samples=[('DIAMOND ROD',f"{POWER['rodKgEach']:.3f}",'kg'),('ROD DRAW',f"{rate:.3f}",'mg/s'),('PAIR OUTPUT',f"{REF['plantsTW']:.2f}",'TW')]
  charts=[('POWER OUTPUT',AMBER),('THERMAL MARGIN',AQUA)]
  footer=['MAIN BUS','FIELD LOCK','FEED BRAKE','RESTART CELL']
 else:
  title='PLASMA TORCH';sub='FLOW TEST    /    TORCH PAIR';accent=MINT
  primary,fill=str(REF['thrustGain'])+'×',1
  scale='PLASMA THRUST GAIN';unit='RATED'
  samples=[('THRUST LIMIT',str(TORCH['thrustMNEach']),'MN'),('SHIP LIMIT',str(TORCH['sustainedG']),'g'),('PAIR DRAW',str(REF['drawGW']),'GW')]
  charts=[('INJECTOR PRESSURE',AMBER),('MAGNETIC CONFINEMENT',MINT)]
  footer=['PELLET METER','WATER SCREEN','DIRECT H2','EXHAUST']
 box(0,0,1280,92,BASE);box(0,0,12,92,accent)
 text(40,46,title,43,PAPER,'lm',True)
 text(502,47,sub,25,accent)
 line(986,16,986,75,SUB,3)
 text(1020,35,{'P':'PORT    /    01','S':'STARBOARD    /    02','':'CENTRELINE'}[side],23,PAPER)
 text(1020,62,'INTREPID     •     SC 07',18,MUTED)
 box(22,115,430,473,BASE)
 text(47,146,'01   /   '+scale,23,accent)
 cx=236;cy=381
 for n in range(81):
  a=pi*(.745+1.51*n/80)
  c=accent if n/80<=fill else '#254156'
  line(*mark(cx,cy,180,a),*mark(cx,cy,146 if n%10==0 else 158,a),c,6 if n%10==0 else 4)
  if n%20==0 and n not in (0,80):text(*mark(cx,cy,130,a),str(n*5//4),18,MUTED,'mm')
 d.arc((cx-150,cy-150,cx+150,cy+150),134,134+272*fill,accent,2)
 text(cx,cy-4,primary,87,PAPER,'mm',True)
 text(cx,cy+57,unit,32,accent,'mm',True)
 text(cx,cy+158,'REFERENCE   /   01',22,MUTED,'mm')
 for j,(label,num,units) in enumerate(samples):
  x=470+j*265
  box(x,115,253,134,BASE);line(x,117,x+44,117,accent,4)
  text(x+17,146,label,21,MUTED)
  text(x+17,205,num,35 if len(num)>7 else 47,PAPER,'lm',True)
  text(x+232,213,units,23,accent,'rm')
 for j,(label,c) in enumerate(charts):
  x=470;y=266+j*166
  box(x,y,783,156,BASE)
  text(x+18,y+25,label,22,PAPER)
  text(x+765,y+25,'HISTORY     /     90 S',18,MUTED,'rm')
  for k in range(7):
   v=x+21+121*k
   line(v,y+53,v,y+138,SUB,2)
  for k in range(4):line(x+20,y+52+k*28,x+759,y+52+k*28,SUB)
  pts=[];phase=rng.random()*tau
  for k in range(243):
   t=k/242
   v=.24*sin(t*8+phase)+.085*cos(t*23+phase)+rng.uniform(-.046,.046)
   v+=.18*sin(t*47) if j==0 and .42<t<.54 else 0
   pts.append((x+21+t*728,y+91-v*83))
  d.line(pts,fill=c,width=3)
  xx,yy=pts[-1];d.ellipse((xx-5,yy-5,xx+5,yy+5),fill=c)
 for j,v in enumerate(footer):
  x=22+311*j;box(x,610,300,69,SUB);box(x+16,635,10,20,accent)
  text(x+42,645,v,23,PAPER)
 line(24,702,992,702,MUTED)
 text(1253,700,'ENGINEERING   /   TEST ARCHIVE',17,MUTED,'rm')
 out.save(ROOT/('lcd.'+key+'.png'),optimize=True)
if __name__=='__main__':
 for module in ('plant','torch','jump'):
  for side in (['P','S'] if module!='jump' else ['']):card(module,side)
