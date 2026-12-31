"""Secondary hull hardware and painted maintenance callouts."""
from hull import *
from armour import prop_label,crest
def underside(sign):
 from ramp_motion import WEB
 part('Airframe / Stern returns')
 # The two rib bays follow one continuous incline to the transom.
 a=[(71.53,1.01,5.847),(74.137,2.132,5.261),(77.52,3.59,3.613)]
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
   box((4.92,71.581,.888),(1.518,.261,.282),'metal',.039,.082)
   box((4.92,71.722,.865),(1.296,.079,.059),'amberL',.01)
 with frame((3.232,73.661,1.684),pitch=23.15):
  box((0,0,.091),(1.491,2.302,.249),'black',.035,.113)
  for k in range(8):
   with frame((0,(k-3.5)*.241,-.017),pitch=-28):
    box((0,0,0),(1.235,.117,.158),'metal',.028,.053)
 # The barrel of the ramp hinge and its fairings are independent from the fixed header.
 with frame((5.585,69.764,-.144)):
  box((-.104,.036,.048),(2.427,.213,1.583),'black',.042,.115)
  box((-.104,.157,.043),(2.223,.114,1.379),'iron',.029,.094)
  for k in range(9):
   with frame((-.106,.216,-.526+k*.147),pitch=-21):
    box((0,0,0),(1.949,.221,.074),'metal',.013,.023)
  for j in [-1,1]:
   x=-.104+j*.937
   box((x,.363,.071),(.141,.162,1.747),'titanium',.031,.017)
   for t in [-1,1]:fastener((x,.476,.713*t),Y,.041)
  box((-.193,.16,-1.013),(2.021,.176,.316),'resin',.027,.064)
  label('KEEP    CLEAR',(-.199,.254,-1.017),.164,'paint',X*sign,Z,1,.227)
  for j in range(4):
   x=-1.39+j*.068
   box((x,.077,.072),(.039,.273,3.012),'orange' if j<2 else 'metal',.008)
 for k in range(3):
  x=4.67+k*1.207
  box((x,69.603,-2.167),(.862,.273,.286),'iron',.026,.075)
  box((x,69.768,-2.166),(.631,.126,.164),'black',.013)
  for j in [-1,1]:
   cyl((x+.139*j,69.843,-2.166),.071,.048,'softL' if not k else 'titanium',Y,12)
def detail():
 for i in [-1,1]:
  with frame(mirror=i):
   with frame((0,SPEC['stations'][-1]-67,0)):underside(i)
