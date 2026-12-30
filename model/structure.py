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
 for key in ['1','1aft','2']:
  region=sh.Polygon(CELLS[key]).buffer(-.048,join_style='bevel')
  a,b,c,d=region.bounds
  l=(d-b)/math.ceil((d-b)/3.5)
  w=(c-a)/(3 if key=='2' else 1) # Two physically separate inboard banks.
  for j in range(round((d-b)/l)):
   for k in range(round((c-a)/w)):
    x=a+w*k;y=b+j*l
    cell=sh.box(x,y,x+w,y+l).intersection(region).buffer(-.05,join_style='bevel')
    if cell.is_empty or cell.area<.093:continue
    # Thin wingtip cells conform to the chine at the outboard shoulder.
    dz=.77 if key!='2' else .461
    mat=['navy','metal','resin'][int((j+k)%3)]
    plating(cell,1.25-dz,1.25+dz,'iron')
    plateTop=cell.buffer(-.059,join_style='bevel')
    plating(plateTop,1.25+dz-.024,1.25+dz+.063,mat)
    plating(cell.buffer(-.126,join_style='bevel'),1.25+dz+.04,1.25+dz+.089,'titanium')
    cap=1.25+dz+.113
    cx,cy=cell.centroid.coords[0]
    if cell.contains(sh.Point(cx,cy).buffer(.287)):
     cyl((cx,cy,cap),.261,.068,'black',Z,12,.008)
     cyl((cx,cy,cap+.047),.175,.062,'metal',Z,12,.008)
     ring((cx,cy,cap+.084),.131,.098,.031,'safety' if j%2 else 'cu',n=12)
    for side in [-1,1]:
     yy=cy+l*.298*side
     strap=sh.box(x-.079,yy-.064,x+w+.079,yy+.064).intersection(plateTop)
     plating(strap,cap-.043,cap+.031,'steel')
    if cell.contains(sh.Point(cx,cy).buffer(.708)):
     for side in [-1,1]:
      hose([(cx+.127*side,cy,cap+.068),(cx+.46*side,cy,cap+.126),(cx+.596*side,cy+.171,cap+.102),(cx+.596*side,cy+.361,cap-.051)],.049,'brass')
 # Shielded feed and high-pressure recovery line.
 for j in range(3):
  x=8.022+j*.293;z=2.31+.06*(j%2)
  # Carry the lines over the bay. Nothing crosses the room at working height.
  a=SPEC['torchAccess']['fore']-.47;b=SPEC['torchAccess']['aft']+.47
  high=2.874+.065*(j%2)
  hose([(x,44.819,z),(x,a-.739,z),(x,a-.46,z+.052),(x,a-.132,high-.071),(x,a,high),
        (x,b,high),(x,b+.132,high-.071),(x,b+.46,z+.052),(x,b+.739,z),(x,66.841,z)],
       .091,'steel' if j==1 else 'cu',12,3)
  for k in range(11):
   y=45.128+k*2.105
   if a-1<y<a or b<y<b+1:continue
   cyl((x,y,high if a<=y<=b else z),.132,.157,'metal',Y,12)
 for y in [48,55,63.721]:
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
  cyl((x,46.214,2.189),.248,.118,['blue','safety','teal'][j],Z,16,.012)
  hose([(x,46.134,2.28),(x,45.817,2.405),(x,45.353,2.397),(11.173,45.23,2.273)],.081,'titanium',10)
  hose([(x,46.303,.939),(x,46.978,.856),(9.423,47.101,.697),(8.634,47.47,2.317)],.078,'cu',10)
def voids():
 # Narrow service lattices occupy the overhead and below-deck spaces, especially
 # between the lifting platform, the power machinery, the wheel wells and bay.
 part('Machinery / Deck services')
 for s in [-1,1]:
  with frame(mirror=s):
   for j,(a,b) in enumerate(zip([4,10,16,22,25,27,34,50.8,57],[10,16,22,25,27,34,35.39,57,71])):
    h=depth(a)
    for up in [-1,1]:
     if up<0 and (j>=7 or 25<=a<34):continue
     z0=2.5 if up>0 else 0
     if a==50.8 and up==1:
      # Divert the engineering service bundles past the two sides of the dorsal well.
      margin=SPEC['magazine']['width']/2-1.41
      for k in range(4):
       x=1.261+.198*k;z=z0+.326+k%2*.079
       hose([(x,a,z),(x,50.973,z),(x+.689+margin,51.469,z),(x+.739+margin,52.411,z),
             (x+.739+margin,55.981,z),(x+.673+margin,56.479,z),(x,b,z)],.091,'cu' if k==2 else 'metal',12,6)
      for y in [50.925,51.899,54.32,56.487]:
       box((2.336+(margin if 51.5<y<56 else 0),y,3.04),(1.352,.162,.117),'metal',.022)
       box((2.891+margin,y,4.04),(.161,.162,2.021),'iron',.012)
       bar((2.932+margin,y,3.036),(1.694+margin,y,5.21),.151,.122,'steel',.017)
      for k in range(4):
       box((2.104+margin,51.605+1.397*k,4.488),(.915,1.523,.826),'iron',.034,.068)
      continue
     n=round((b-a)/1.683)
     l=(b-a)/n
     for k in range(4):
      x=1.261+.198*k
      z=z0+up*(.326+k%2*.079)
      cyl((x,(a+b)/2,z),.091,b-a,'cu' if k==2 else 'metal',Y,12)
     for k in range(n):
      y=a+l*(k+.5)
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
   for y in [12,18,28.1,31,34.84,50.997,59,65]:
    for j in range(3):
     x=.31+.283*j
     box((x,y,3.297),(.252,.866,.979),'iron',.028,.039)
     box((x,y,3.792),(.236,.782,.064),'rim',.009,.022)
def stern_ribs():
 part('Machinery / Stern lattice')
 # Coordinates here are relative to the aft pressure bulkhead. Stop
 # inside the transom's inner plate, clear of its light recesses.
 end=67.+SPEC['hullHalfWidths'][-1][0]-SPEC['stations'][-1]-.42
 for i in [-1,1]:
  for x in [.475,1.847]:
   x*=i
   for y1,y2,z1,z2 in [(67.4,71.5,2.676,1.278),(71.5,74.7,1.278,2.639),(74.7,end,2.639,3.977)]:
    top=4.73
    mid=(y1+y2)/2
    bar((x,y1,top),(x,y2,top),.171,.146,'metal',.017)
    bar((x,y1,z1),(x,y2,z2),.174,.171,'steel',.022)
    for y,z in [(y1,z1),(y2,z2)]:
     bar((x,y,z),(x,mid,top),.142,.139,'silt',.023)
    bar((x,y1,z1),(x,y1,top),.131,.114,'metal',.011)
    if x<0 and y2<75:
     box((x+.034,mid,4.255),(.373,y2-y1-.469,.536),'iron',.026,.111)
     box((x-.139,mid,4.272),(.059,y2-y1-.788,.136),'orange',.011)
def stern():
 with frame((0,SPEC['stations'][-1]-67,0)):stern_ribs()
def build():
 voids()
 stern()
 for sign in [-1,1]:
  with frame(mirror=sign):reservoirs(sign);intake(sign)
