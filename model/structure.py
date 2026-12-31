"""Tank cells, air separation plant and double-skin service decks."""
from kit import *
from hull import grill
PLAN=json.loads((ROOT/'model'/'plan.json').read_text())
# Plan polygons are physical. Restore the local profile before lofting.
CELLS={k:[(x,module_station(y)) for x,y in pts] for k,pts in PLAN['wingCells'].items()}
def plating(poly,z1,z2,mat):
 if poly.is_empty or poly.area<.02:return
 if poly.geom_type=='Polygon':
  prism(list(sh.orient_polygons(poly).exterior.coords)[:-1],z1,z2,mat,.018)
 else:
  for p in poly.geoms:plating(p,z1,z2,mat)
def reservoirs(sign):
 prefix='Machinery / '+('Port' if sign<0 else 'Starboard')+' reserves'
 part(prefix)
 # The jackets are fitted by tank_art in physical metres after wing lofting.
 # Dry pellet transfer, water supply and direct hydrogen bypass.
 for j in range(3):
  x=8.022+j*.293;z=2.31+.06*(j%2)
  # Carry the lines over the bay. Nothing crosses the room at working height.
  a=SPEC['torchAccess']['fore']-.47;b=SPEC['torchAccess']['aft']+.47
  high=2.874+.065*(j%2)
  hose([(x,44.819,z),(x,a-.739,z),(x,a-.46,z+.052),(x,a-.132,high-.071),(x,a,high),
        (x,b-.883,high),(x+.94,b-.364,high),(x+1,b+.132,high-.071),(x+1,b+.46,z+.052),(x+1,b+.739,z),(x+1,66.841,z)],
       .091,'steel' if j==1 else 'cu',12,3)
  for k in range(11):
   y=45.128+k*2.105
   if a-1<y<a or b<y<b+1:continue
   cyl((x+int(y>=b),y,high if a<=y<=b else z),.132,.157,('brass','teal','metal')[j],Y,12)
 for y in [48,55,63.721]:
  with frame((int(y>54),0,0)):
   hose([(8.027,y,2.291),(8.747,y,2.531),(9.394,y,2.488),(10.173,y,1.882)],.121,'black')
def intake(sign):
 part('Machinery / '+('Port' if sign<0 else 'Starboard')+' air separation')
 cfg=SPEC['fuel'];a,b=cfg['scoopStart'],cfg['scoopEnd']
 region=sh.Polygon(CELLS['scoop'])
 plating(region.buffer(-.128),.315,.409,'steel')
 with along((beam(a)-.956,a,1.25),(beam(b)-.956,b,1.25)) as length:
  box((length*.5,0,0),(length-.236,.302,1.353),'iron',.036,.089)
  for z in [-.477,0,.477]:
   tube((.29,0,z),(length-.213,0,z),.174,'metal',12)
  for k in range(9):
   box(((k+.5)*length/9,0,0),(.098,.601,1.373),'brass' if k in (2,7) else 'steel',.021,.026)
 for j,(x,y,r) in enumerate([(10.2,42.8,.496),(10.285,44.64,.609),(11.553,44.539,.506)]):
  cyl((x,y,1.347),r,1.576,'metal',Z,20,.024)
  for z in [.604,1.102,1.582,2.034]:ring((x,y,z),r+.063,r-.036,.135,'steel',n=24,bv=.013)
  cyl((x,y,2.112),r*.862,.163,'black',Z,24,.014)
  for k in range(12):
   with frame((x,y,2.213),turn=30*k):
    bar((.053,0,0),(r*.773,.147,.043),.076,.058,'rim',.01)
  cyl((x,y,2.262),.118,.081,'cu',Z,12,.012)
 for j in range(3):
  x=10.158+j*1.049
  cyl((x,46.214,1.341),.397,1.686,'rim',Z,20,.032)
  for z in [.641,.86,1.665,2.086]:cyl((x,46.214,z),.423,.124,'metal',Z,20,.014)
  cyl((x,46.214,2.189),.248,.118,['safety','teal','steel'][j],Z,16,.012)
  hose([(x,46.134,2.28),(x,45.817,2.405),(x,45.353,2.397),(11.173,45.23,2.273)],.081,'titanium',10)
  hose([(x,46.303,.939),(x,46.978,.856),(9.423,47.101,.697),(8.634,47.47,2.317)],.078,'cu',10)
def bow_services():
 # Connect the sensor manifold to the new pipe bank under the bow
 # grate. Feeders terminate at the blind end of the service trunk.
 for k in range(4):
  x=.163+.254*(k%2);z=2.825+.255*(k//2)
  hose([(x,4,z),(x,5.12,z),(x-.018,5.67,z),(x-.018,6.342,z)],.091,'cu' if k==2 else 'metal',12,6)
  ring((x-.018,6.299,z),.118,.09,.076,'iron',Y,16,.003)
 # The cable pairs terminate in a flanged manifold just behind the lift.
 # Keep its service face on the inboard run, below the overhead cowl.
 box((.293,4.115,2.648),(.565,.353,.058),'iron',.007,.039)
 box((.293,4.071,2.954),(.551,.201,.592),'titanium',.014,.044)
 box((.293,4.011,3.259),(.534,.141,.045),'metal',.006,.02)
 box((.292,4.025,3.286),(.312,.046,.012),'safety',.002)
 for j in range(4):
  x=.163+.254*(j%2);z=2.825+.255*(j//2)
  cyl((x,4.178,z),.122,.079,'iron',Y,12,.005)
  ring((x,4.235,z),.111,.09,.047,'titanium',Y,12,.003)
  ring((x,4.286,z),.101,.089,.044,'titanium',Y,12,.003)
 for i,y in enumerate((4.315,)):
  x=(.657,.731,.938,1.326,1.726,2.186)[i]
  box((x/2+.031,y,2.677),(x,.135,.067),'metal',.009,.019)
  for a in (x*.205,x*.88):
   box((a,y,2.637),(.131,.239,.036),'iron',.006,.03)
  for a in (x*.177,x*.9):
   box((a,y,3.4),(.074,.149,.053),'titanium',.006,.011)
   fastener((a,y,3.429),Z,.017)
  box((x,y,3.137),(.076,.167,.962),'steel',.012)
  box((x/2+.031,y,3.362),(x,.125,.071),'iron',.014)
  if i<4:
   box((x/2+.043,y+.507,3.508),(x-.092,.86,.214),'iron',.027,.048)
   for d in (-.265,.265):box((x-.038,y+.507+d,3.492),(.031,.286,.116),'metal',.009)
   box((x/2+.043,y+.487,3.629),(x-.192,.692,.033),'titanium',.006,.076)
   box((x/2+.043,y+.486,3.649),(x-.244,.638,.027),'blueblk',.005,.062)
   box((x/2+.043,y+.274,3.665),(.177,.032,.006),'steel',.0015)
   box((x/2-.056,y+.274,3.665),(.018,.032,.006),'safety',.001)
def voids():
 # Narrow service lattices occupy the overhead and below-deck spaces, especially
 # between the lifting platform, the power machinery, the wheel wells and bay.
 part('Machinery / Deck services')
 for s in [-1,1]:
  with frame(mirror=s):
   for j,(a,b) in enumerate(zip([4,10,16,22,25,27,34,50.8,57],[10,16,22,25,27,34,35.39,57,71])):
    h=depth(a);end=b
    for up in [-1,1]:
     b=end
     if up<0 and (j>=7 or 25<=a<34):continue
     z0=2.5 if up>0 else 0
     if up==1 and a in (4,10):
      if a==4:bow_services()
      continue
     # The starboard tray is routed along the accessible tube wall.
     if up==1 and s>0 and a in (16,22,25,27,34):continue
     if up==1 and a==50.8:
      # Run the full cable tray outside both tubs to the aft pressure
      # frame. The old inboard turn at the back of the hold crossed bay B.
      hinge=SPEC['stations'][-1];rise=SPEC['freight']['crownRise']
      for k in range(4):
       x=1.261+.198*k;z=z0+.326+k%2*.079
       hose([(x,a,z),(x,50.966,z),(x+1.027,51.412,z),(x+1.182,52.276,z),
             (x+1.182,53.22,z),(x+1.182,55.77,z+rise),(x+1.182,hinge-.238,z+rise),(x+1.182,hinge-.143,z+rise)],.091,'cu' if k==2 else 'metal',12,6)
       ring((x+1.182,hinge-.178,z+rise),.098,.089,.094,'brass',Y,16,.004)
      box((2.747,hinge-.088,2.935+rise),(.904,.141,.5),'iron',.018)
      for y in (51.376,53.92,56.536,59.066,61.85,64.325,66.765,68.985,hinge-.256):
       r=rise if y>55 else 0
       box((2.935,y,3.105+r),(1.462,.165,.128),'metal',.02)
       # The first high-bay brace sits ahead of the sloping deck. Its
       # foot is high enough for the hoist, its head below the socket bed.
       short=55<y<57
       head=5.79 if short else 5.0505+r
       start=3.0295+r
       box((3.527,y,(start+head)/2),(.161,.162,head-start),'iron',.012)
       bar((3.491,y,3.177+r),(2.237,y,5.345 if short else 4.988+r),.151,.122,'steel',.017)
      for k in range(14):
       # Step the cabinets up *after* the socket, allowing for the front
       # edge of each cabinet rather than just its centre.
       centre,height=4.354+(rise if k>4 else 0),.745
       if k==3:centre,height=5.061,.614
       if k==4:centre=5.58
       box((2.705,52.056+1.37*k,centre),(.873,1.293,height),'iron',.041,.068)
      # Power distribution cabinets move to the gap between sockets.
      first,last=[module_station(v['station']) for v in SHIP['missionBays']]
      centre=(first+last)*.5
      for bay in (-1,1):
       y=centre+bay*1.818+.673
       box((1.589,y,4.293+rise),(.765,3.26,1.517),'metal',.066,.115)
       box((1.217,y,4.284+rise),(.135,3.19,1.218),'iron',.025,.082)
       for k in range(5):
        v=y+.61*(k-2)
        box((1.191,v,4.282+rise),(.092,.578,1.132),'steel',.018,.053)
        box((1.143,v,4.66+rise),(.013,.264,.043),'safety' if k==0 else 'rim',.004)
        bar((1.314,v,3.548+rise),(1.879,v,2.677+rise),.134,.129,'iron',.013)
      continue
     if up==1 and a==57:continue
     if up<0:
      # Keep the avionics service trays above the forward gear bay ends.
      n=SPEC['noseGear']
      if a<n['wellAft']+.18 and b>n['wellFore']-.19:
       if a>=n['wellFore']-.19:continue
       b=n['wellFore']-.19
       if b-a<.87:continue
     n=round((b-a)/1.683)
     l=(b-a)/n
     for k in range(4):
      x=1.261+.198*k
      z=z0+up*(.326+k%2*.079)
      cyl((x,(a+b)/2,z),.091,b-a,'cu' if k==2 else 'metal',Y,12)
     for k in range(n):
      y=a+l*(k+.5)
      # The ventral frames behind the lift sit on the inclined chine.
      # Use the shallow outboard end of each frame, leaving the centre
      # clear for W01 and the full cable run on both sides.
      if a in (4,10,16) and up<0:
       h=sample([(4,.89),(5.5,1.095),(7,1.23),(8.5,1.34),(10,1.435),(16,1.72),(22,1.89)],a+k*l)
      with frame((0,y,z0),m=basis(X,Y,Z*up)):
       box((1.337,0,h*.74),(1.198,l-.132,h*.294),'iron',.042,.076)
       box((2.018,0,h*.711),(.273,l-.209,h*.249),'metal',.031,.059)
       for t in [-1,1]:
        box((2.143,t*l*.251,h*.701),(.061,l*.391,.174),'black',.009)
        box((1.579,t*(l*.5-.036),h*.439),(1.163,.167,h*.741),'steel',.023)
        bar((2.161,0,.194),(2.161,t*(l*.5-.023),h*.895),.057,.076,'rim',.008)
       cyl((1.847,0,.531),.064,l,'brass',Y,12)
       if up<0:
        box((.551,0,.292),(1.019,l-.073,.192),'blueblk',.024,.076)
        ring((.546,0,.389),.381,.354,.046,'cu',n=16)
   for y in [18,31,34.84,50.997]:
    for j in range(3):
     x=.31+.283*j
     if s>0 and x>.7 and y<35:continue
     box((x,y,3.297),(.252,.866,.979),'iron',.028,.039)
     box((x,y,3.792),(.236,.782,.064),'rim',.009,.022)
def stern_ribs():
 part('Machinery / Stern lattice')
 # Coordinates here are relative to the aft pressure bulkhead. Stop
 # inside the transom's inner plate, clear of its light recesses.
 end=67.+SPEC['hullHalfWidths'][-1][0]-SPEC['stations'][-1]-.42
 for i in [-1,1]:
  # Narrow twin webs inboard and a deeper outer truss. Put the
  # service boxes on the truss web, outside the two tank liners.
  for x in [.392,1.959]:
   rib=.079 if x<1 else .142
   x*=i
   for y1,y2,z1,z2 in [(67.4,71.5,2.676,1.278),(71.5,74.7,1.278,2.639),(74.7,end,2.639,3.977)]:
    top=4.73
    mid=(y1+y2)/2
    bar((x,y1,top),(x,y2,top),rib,.146,'metal',.017)
    bar((x,y1,z1),(x,y2,z2),rib,.171,'steel',.022)
    for y,z in [(y1,z1),(y2,z2)]:
     bar((x,y,z),(x,mid,top),rib,.139,'silt',.023)
    bar((x,y1,z1),(x,y1,top),rib,.114,'metal',.011)
    if x<-.9 and y2<75:
     box((x,mid,4.255),(.196,y2-y1-.469,.536),'iron',.026,.111)
     box((x-.099,mid,4.272),(.028,y2-y1-.788,.136),'orange',.011)
def stern():
 with frame((0,SPEC['stations'][-1]-67,0)):stern_ribs()
def build():
 voids()
 stern()
 for sign in [-1,1]:
  with frame(mirror=sign):reservoirs(sign);intake(sign)
