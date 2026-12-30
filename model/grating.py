"""Welded open bar grating over the plant and drive service trenches."""
from interior import *

def cassette(span,width,index):
 # Longitudinal load bars, shorter raised, twisted cross bars, bolted perimeter.
 # Each cell is physically open all the way to the pipe gallery.
 rim=width/2-.073
 rail=span/2-.004
 for side in (-1,1):
  x=side*(width/2-.035)
  box((x,0,-.056),(.064,span-.006,.11),'iron',.005)
  box((x,0,-.006),(.06,span-.012,.012),'steel',.003)
  box((x+.006*side,0,.001),(.014,span-.16,.003),'safety',.001)
  box((side*(rim+.008),0,-.024),(.018,span-.008,.048),'rim',.003)
  box((0,side*(rail-.009),-.024),(rim*2,.018,.048),'metal',.002)
  box((0,side*(rail-.017),-.102),(width-.04,.037,.111),'iron',.004)
  for end in (-1,1):fastener((x,end*(span/2-.046),0),Z,.012)
 count=round(2*rim/.035)
 for j in range(1,count):
  x=-rim+2*rim*j/count
  box((x,0,-.018),(.005,2*rail-.032,.034),'titanium' if j%4 else 'rim',.0006)
 count=round(span/.073)
 for j in range(1,count):
  y=-rail+2*rail*j/count
  with frame((0,y,-.004),pitch=45):
   box((0,0,0),(rim*2,.007,.007),'metal')
 for s in (-1,1):
  # Flush lifting sockets in the wide rails.
  x=(width/2-.035)*s
  box((x,-.041,.002),(.039,.111,.005),'iron',.002,.008)
  box((x,-.041,.005),(.019,.082,.002),'black',.001)
  box((x,-.041,.006),(.033,.017,.007),'nickel',.002)
  if s!=(-1)**index:continue
  for k in range(3):box((x,rail-.12-.034*k,.003),(.036,.013,.004),'safety',.001)

def trench(length,n,width,warm):
 count=length/n
 for k in range(n):
  with frame((0,-length/2+(k+.5)*count,0)):cassette(count,width,k)
 # Restraints, insulated lines, saddles, cable tray and the lower deck.
 # The lights are recessed into the sides, below the tread.
 length-=.024
 box((0,0,-1.986),(width+.013,length+.017,.097),'blueblk',.009)
 for s in [-1,1]:
  x=s*(width/2-.037)
  box((x,0,-.113),(.083,length,.142),'steel',.016)
  box((x,0,-1.306),(.063,length,.186),'metal',.014)
  for j in range(2):
   u=x-s*(.054+j*.096)
   z=-.618-.514*j if s>0 else -.902-.591*j
   cyl((u,0,z),.077 if j==0 else .062,length,'cu' if j==0 else 'rim',Y,18)
   for k in range(n):
    v=(k+.136)*count-length/2
    cyl((u,v,z),.091 if j==0 else .075,.052,'iron',Y,16,.006)
    cyl((u,v-.031,z),.087 if j==0 else .069,.017,'brass',Y,16,.003)
  for k in range(n):
   y=(k+.5)*count-length/2
   box((x,y,-.289),(.037,count*.644,.057),'iron',.005)
   box((x-s*.021,y,-.282),(.014,count*.611,.025),'amberL' if warm else 'cyanL',.003)
   if k%2==(s>0):
    light('Service trench',(x-s*.06,y,-.256),(-x*.41,y+.102,-.926),6.8,WW if warm else COOL,.065,count*.59)
   if k%2==0:
    box((s*.282,y,-1.144),(.103,.064,1.824),'steel',.008)
    for h in (-.485,-1.227):box((s*.252,y,h),(.212,.101,.089),'iron',.009)
 for k in range(1,n):
  y=k*count-length/2
  box((0,y,-.193),(.754,.081,.071),'iron',.008)
  box((0,y,-1.758),(.735,.111,.091),'steel',.006)
  if k%2:bar((-.24,y-.03,-1.707),(.244,y+count*.84,-1.707),.068,.062,'metal',.007)

def service_floor():
 half=SPEC['serviceWidth']/2
 for y in (38-half,44-half,50-half):
  flatdeck([(-3.8,y-half),(3.8,y-half),(3.8,y+half),(-3.8,y+half)],grated=True)
  with frame((0,y,0),turn=90):trench(7.6,8,2*half,y>44)
 flatdeck([(-half,44),(half,44),(half,49.2),(-half,49.2)],grated=True)
 with frame((0,46.6,0)):trench(5.2,6,2*half,False)

