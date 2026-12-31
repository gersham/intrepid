"""Secondary hull hardware and painted maintenance callouts."""
from hull import *
from armour import prop_label,crest
def underside(sign):
 from ramp_motion import WEB
 part('Airframe / Stern returns')
 # The two rib bays follow one continuous incline to the transom.
 a=[(71.53,1.01,5.331),(74.137,2.132,5.261),(77.52,3.59,3.613)]
 for j in range(len(a)-1):
  y,z,w=a[j];v,h,r=a[j+1];v-=.066
  for k in range(3):
   p=(.076+k*w/3,y,z);q=(.076+(k+.96)*w/3,y,z)
   b=(.076+k*r/3,v,h);c=(.076+(k+.96)*r/3,v,h)
   quad=[V(a0) for a0 in (p,q,c,b)]
   plate(quad,'iron',.114,.019,-Z)
   armour(quad,'metal' if k==1 and j!=1 else 'steel',.045,.053,.114,-1,.053,.013)
   for u in [.109,.927]:bar(uv(quad,u,.056)-Z*.067,uv(quad,u,.943)-Z*.06,.067,.104,'black',.021)
  # Recess the central sill trim above the swept edge of the ramp.
  if j==0:
   bar((.026,y+.093,z+.061),(WEB+.01,y+.093,z+.061),.121,.062,'titanium',.011)
  bar((WEB if j==0 else .026,y,z-.072),(w-.025,y,z-.072),.146,.157,'titanium',.02)
  bar((WEB+.03 if j==0 else .313,y+.126,z-.101),(w-.31,y+.126,z-.101),.066,.059,'metal',.009)
  if j==0:
   box((4.72,71.581,.888),(1.518,.261,.282),'metal',.039,.082)
   box((4.72,71.722,.865),(1.296,.079,.059),'amberL',.01)
 with frame((3.232,73.661,1.684),pitch=23.15):
  box((0,0,.091),(1.491,2.302,.249),'black',.035,.113)
  for k in range(8):
   with frame((0,(k-3.5)*.241,-.017),pitch=-28):
    box((0,0,0),(1.235,.117,.158),'metal',.028,.053)
def detail():
 for i in [-1,1]:
  with frame(mirror=i):
   with frame((0,SPEC['stations'][-1]-67,0)):underside(i)
