"""Secondary hull hardware and painted maintenance callouts."""
from hull import *
from armour import prop_label,crest
def sill(sign):
 part('Airframe / Fore arrays')
 with along((2.17,.36,1.24),(beam(12),12,1.24)) as l:
  with frame(m=basis(X,-Y,Z)):
   # Zircon baffles keep the antenna rail distinctly segmented along the nose.
   for j in range(3):
    x=1.217+j*2.183
    box((x,.478,.062),(1.932,.262,.863),'iron',.054,.166)
    box((x,.612,.063),(1.688,.068,.663),'black',.017,.064)
    for k in range(6):
     with frame((x-.661+k*.267,.672,.066),roll=-16):
      box((0,0,0),(.163,.108,.56),'metal',.022,.017)
      box((0,.061,0),(.046,.03,.441),'rim',.006)
    for k in [-1,1]:box((x+k*.907,.614,.081),(.061,.043,.436),'tile',.007)
    box((x,.623,-.336),(.57,.046,.067),'orange' if j==2 else 'titanium',.007)
   x=8.451
   box((x,.452,.013),(3.313,.326,.843),'black',.045,.156)
   box((x,.617,.014),(3.032,.083,.693),'navy',.021,.066)
   label('SENSOR   /   07',(x,.666,.072),.228,'stencil',-X*sign,Z,1,tracking=.167)
   label('STATIC  SENSITIVE',(x,.666,-.205),.079,'mustard',-X*sign,Z,1,tracking=.257)
   for k in [-1,1]:
    x0=x+1.429*k
    for t in [-1,1]:fastener((x0,.668,.226*t),Y,.023)
   for k in range(3):
    box((10.238+k*.157,.49,.072),(.083,.167,.743),'orange' if k<2 else 'tile',.011)
   tube((.373,.459,-.572),(l-.61,.459,-.572),.102,'titanium',12)
   for k in range(12):
    x=.441+k*.913
    cyl((x,.459,-.572),.125,.136,'black',X,12,.013)
   box((.994,.461,-.702),(.956,.237,.257),'iron',.019,.061)
   for j in [-1,1]:
    box((.97+.219*j,.592,-.704),(.319,.038,.087),'whiteL',.012)
 for y in [6.267,12.674]:
  x=beam(y)-.167
  with frame((x,y,2.636),turn=79.27,pitch=-33):
   box((0,0,0),(1.574,.62,.256),'metal',.031,.105)
   box((0,0,.131),(1.404,.515,.058),'carbon',.014,.076)
   for j in [-1,1]:
    cyl((.371*j,0,.16),.194,.048,'steel',Z,16,.009)
    ring((.371*j,0,.189),.174,.14,.033,'nickel',n=16)
    cyl((.371*j,0,.182),.141,.023,'void',Z,16)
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
   sill(i)
   with frame((0,SPEC['stations'][-1]-67,0)):underside(i)
