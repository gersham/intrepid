"""Diverging magnetic duct, split lip and four full-width vectoring blades."""
from kit import *
def slot(flight,side):
 e=SPEC['engine'];ww=e['exitWidth'];h=e['exitHeight']
 throat=e['throat'];aft=throat+e['nozzle']
 # Round-to-flat transition is divided into facets under the engine cowling.
 rows=[(throat,.94,.94,.52),(throat+.45,1.13,1.13,.55),(aft-1.38,ww/2,h/2,.25),(aft,ww/2,h/2,.24)]
 def contour(y,w,h,c):
  return [(x,y,z) for x,z in cut(2*w,2*h,c)[::-1]]
 for a,b in zip(rows,rows[1:]):
  loft(contour(*a),contour(*b),'ceramic',.026,False)
 def lip(y,w,h,r,thick,mat):
  outside=contour(y,w/2,h/2,r)
  inside=contour(y,w/2-thick,h/2-thick,r*.7)
  for j in range(8):
   k=(j+1)%8
   plate([outside[j],outside[k],inside[k],inside[j]],mat,.135,.014,Y)
 lip(aft,ww,h,.24,.19,'titanium')
 lip(aft-.102,ww-.3,h-.3,.18,.16,'patinated')
 lip(aft-.194,ww-.54,h-.54,.12,.065,'tungsten')
 # Recessed plasma manifold. The blades are solid in front of the luminous throat.
 box((0,aft-.73,0),(ww-.41,.11,h-.46),'black',.028)
 if not flight:
  for k in range(15):
   x=(k-7)*(ww-.78)/14
   box((x,aft-.54,0),(.283,.095,h-.64),'ceramic2',.016)
   for s in [-1,1]:box((x+.097*s,aft-.465,0),(.033,.1,h-.49),'steel',.011)
 step=(h-.671)/(e['louvres']+1)
 for j in range(e['louvres']):
  z=(j-(e['louvres']-1)/2)*step
  with frame((0,aft-.25,z),pitch=-2.1):
   box((0,0,0),(ww-.56,.61,.139),'ceramic',.016,.049)
   box((0,.282,0),(ww-.62,.141,.167),'patinated',.012,.028)
   box((0,.366,.01),(ww-.68,.039,.126),'void',.006)
   for s in [-1,1]:
    bar((s*.046,.388,.036),(s*2.37,.388,.036),.017,.023,'patinated')
    for l in [.65,1.925,2.18]:box((s*l,.392,.012),(.019,.023,.103),'tungsten',.004)
   for i in [-1,1]:
    cyl((i*(ww/2-.29),0,0),.094,.32,'rim',X,12)
  if not flight:
   box((0,aft-.409,z+.119),(ww-.79,.025,.043),'amberL',.008)
 for s in [-1,1]:
  for j in range(13):
   x=(j-6)*(ww-.71)/12
   box((x,aft-.76,s*(h*.5+.048)),(.348,1.45,.124),'iron' if j%3 else 'metal',.02,.06)
   box((x,aft-.63,s*(h*.5+.12)),(.089,.93,.043),'void',.009)
  box((s*(ww/2-.076),aft-.8,0),(.24,1.64,1.39),'iron',.05,.075)
  for k in range(3):
   box((s*(ww/2-.095),aft+.021,(k-1)*.43),(.26,.12,.26),'steel',.02,.034)
   fastener((s*(ww/2-.095),aft+.096,(k-1)*.43),Y,.08)
 if flight:
  # The glowing throat is a continuous band of hot gas, not visible light bulbs.
  plane((0,aft-.227,0),X,Z,ww-.554,h-.604,'arc')
  for x in [-1.7,0,1.7]:point((x,aft+.59,0),24,(.066,.344,1),.71)

 armour_lip(aft,ww,h,side)
def armour_lip(aft,ww,h,side):
 # Independent heat tiles, tungsten hinges and the two outboard drive rods.
 with frame((0,aft,0)):
  for s in [-1,1]:
   with frame((0,0,1.306*s),m=basis(X,Y,s*Z)):
    box((0,.063,.038),(5.639,.404,.266),'black',.042,.151)
    box((0,.253,-.076),(4.889,.198,.101),'tungsten',.017,.123)
    for j in [-1,1]:
     with frame(mirror=j):
      shell=[(.024,.387),(.041,-.124),(1.658,-1.024),(2.69,-.898),(2.872,-.241),(2.771,.375),(2.376,.625),(.67,.59)]
      prism(shell,.006,.162,'iron',.034)
      prism([(.071,.399),(.962,-.249),(2.387,-.331),(2.247,.454),(1.376,.53)],.149,.246,'metal',.021)
      for k in range(5):
       x=.378+.399*k
       y=.332+k*.042
       box((x,y,.157),(.356,.305,.152),'steel',.024,.038)
       box((x,y+.153,.124),(.247,.047,.074),'tungsten',.008)
       box((x,y+.178,.166),(.116,.023,.034),'black')
       if s>0:fastener((x,y,.246),Z,.043)
      box((2.482,.498,-.037),(.449,.499,.231),'black',.02,.067)
      for k in range(5):box((2.482,.766,-.131+.048*k),(.347,.136,.019),'tungsten',.004)
      bar((.046,.341,-.128),(2.297,.569,-.128),.119,.081,'ceramic2',.018)
      bar((.111,.391,-.071),(1.016,.508,-.071),.084,.054,'tungsten',.01)
      if s>0:
       with frame((1.536,.679,.071),turn=5):
        box((0,0,0),(.63,.063,.261),'iron',.014)
        label('HOT  JET' if j>0 else ('PT  01' if side<0 else 'PT  02'),(0,.033,.017),.079,'primer',X*j*side,Z,1)
        box((-.389,.037,0),(.039,.021,.165),'ochre')
      for c in (-1,1):
       box((2.748+c*.091,.124,-.27),(.076,.338,.437),'titanium',.01,.016)
   with frame((s*2.77,.344,0)):
    box((0,-.119,0),(.234,.416,1.461),'blueblk',.032,.084)
    cyl((0,.092,0),.062,1.247,'metal',Z,12)
    for k in range(4):
     z=(k-1.5)*(h-.671)/5
     box((0,.038,z),(.243,.238,.193),'steel',.021,.039)
     cyl((0,.185,z),.083,.107,'tungsten',Y,12,.01)
     fastener((0,.244,z),Y,.04)
     bar((-.018*s,.104,z),(-.355*s,.009,z-.021),.094,.097,'metal',.015)
    for k in [-1,1]:
     bar((.003,.16,k*.659),(.188*s,.041,k*1.137),.167,.184,'iron',.028)
     box((0,.243,k*.873),(.13,.162,.071),'ochre',.008)
def root_panel(q,sign,finish):
 # Carry the swept root plate underneath the last mantle panel. The width
 # changes rapidly here, so resolve both the leading overlap and the taper
 # before applying the assembled airfoil to the outer edge.
 from hull import uv
 cols,rows=12,12
 def surface(a,b,c,d,h,m):
  points=[];faces=[]
  for i in range(rows+1):
   for j in range(cols+1):
    points.append(uv(q,lerp(a,b,j/cols),lerp(c,d,i/rows))+Z*(h*sign))
    if i*j:
     k=len(points)-1
     face=(k-cols-2,k-cols-1,k,k-1)
     faces.append(face if sign>0 else face[::-1])
  geom(points,faces,m,smooth=True)
 surface(-.015,1.01,-.117,1.,0,'steel')
 surface(.029,.971,-.043,.982,.062,finish)

def fairing(section,armour):
 # Transition from the outer wing into a reinforced, continuous rectangular slot.
 e=SPEC['engine'];cx=e['offset'];w=e['exitWidth']*.5;h=e['exitHeight']*.5
 x0=cx-w;x1=cx+w;end=e['throat']+e['nozzle']
 for sign in (-1,1):
  a=section(69.5,sign)[3:];aft=section(end,sign)
  b=[V((x,end-.146,1.25+sign*z)) for x,z in [(SPEC['cargoEdge']+.30,4.06 if sign>0 else 4.02),(x0-.166,1.7),(x0,1.475),(cx-w*.565,1.392),(cx+w*.565,1.392),(x1,1.412),(x1+.151,1.263),(aft[-1].x,.61)]]
  f=[a[0],lerp(a[0],a[1],.26),lerp(a[0],a[1],.4),lerp(a[0],a[1],.71),a[1],lerp(a[1],a[2],.64),a[2],a[3]]
  for i in range(len(b)-1):
   q=[f[i],f[i+1],b[i+1],b[i]]
   m='iron' if i in (1,5) else 'tile' if i in (2,4) else 'metal'
   if i>=5:root_panel(q,sign,m)
   else:
    plate(q,'steel',.142,.012,Z*sign)
    armour(q,m,.074,.036,.091,sign,.085,.014)
   u,v=b[i:i+2]
   bottom=1.25+sign*(h-.176 if 2<=i<=4 else -.014)
   plate([u,v,V((v.x,v.y,bottom)),V((u.x,u.y,bottom))],'iron' if i in (0,6) else 'carbon',.227,.014,Y)
  bar(b[0]+Y*.04,b[1]+Y*.04,.175,.106,'rim',.023)
  for j in range(9):
   x=cx+(j-4)*.566
   box((x,end-.043,1.25+sign*1.272),(.531,.217,.156),'metal',.024,.035)
   box((x,end+.069,1.25+sign*1.271),(.342,.016,.061),'black',.005)
 for i in [-1,1]:
  with frame((cx,0,1.25),mirror=i):
   x=w+.124
   box((x,end-.133,0),(.281,.326,2.469),'black',.045,.051)
   for j in range(4):
    z=(j-1.5)*.568
    box((x,end+.02,z),(.269,.127,.486),'iron',.024,.049)
    for t in [-1,1]:box((x,end+.091,z+t*.052),(.164,.08,.049),'rim',.01)
   for j in range(e['louvres']):
    z=(j-(e['louvres']-1)/2)*(2*h-.671)/(e['louvres']+1)
    cyl((w-.161,end+.077,z),.073,.083,'brass',Y,12,.007)
    fastener((w-.161,end+.121,z),Y,.041)
 box((8.014,end-.178,1.25),(.546,.423,2.762),'metal',.045,.08)
 for j in range(7):
  box((8.014,end+.031,.27+j*.321),(.523,.092,.244),'black',.021)
  box((8.014,end+.086,.254+j*.321),(.414,.091,.054),'rim',.011)
 for sign in [-1,1]:box((8.014,end+.062,1.25+sign*1.209),(.424,.141,.069),'redL',.012)
def plume(sign):
 part('Effects / Torch plume')
 # One bounded volume per engine, with five jets in the spaces around the four vanes.
 length=11.7
 box((0,72.524+length/2,0),(6.48,length,2.86),'plume' if sign<0 else 'plume2')
def flux(key,g,surface):
 tc=g.node('TexCoord',output='Generated')
 x,y,z=[g.node('SeparateXYZ',{0:tc},output=i) for i in range(3)]
 f=g.math
 t=f('SUBTRACT',1,y)
 w=f('ABSOLUTE',f('SUBTRACT',x,.5))
 r=f('ABSOLUTE',f('SUBTRACT',z,.5))
 v=g.vector('MULTIPLY',tc,(18.7,2.31,13.7))
 grain=g.node('TexNoise',{0:v,'Scale':1.38,'Detail':3.,'Roughness':.684,'Distortion':.14,'W':0.16 if key=='plume2' else .78},noise_dimensions='4D')
 grain.node.name='Plasma turbulence'
 edge=f('MULTIPLY_ADD',f('SUBTRACT',f('ADD',.388,f('MULTIPLY',t,.063)),w),27,0,True)
 limit=f('MULTIPLY_ADD',f('SUBTRACT',f('ADD',.282,f('MULTIPLY',t,.143)),r),14,0,True)
 stream=f('MULTIPLY_ADD',f('COSINE',f('MULTIPLY',r,tau*2.86/((2.25-.671)/5))),.474,.526)
 # Magnetic pinching into thin sheets, with small ripples along the flow.
 net=f('MULTIPLY_ADD',grain,5.41,-2.188,True)
 hot=f('MULTIPLY',f('POWER',y,15.72),f('POWER',stream,5.25))
 hot=f('MULTIPLY',hot,f('MULTIPLY_ADD',net,1.313,.082))
 base=f('MULTIPLY',f('POWER',y,3.5),f('MULTIPLY_ADD',net,1.073,.131))
 haze=f('MULTIPLY',base,f('MULTIPLY_ADD',stream,.61,.39))
 m=f('MULTIPLY',edge,limit)
 # The luminous gas starts behind the lip, spreading from the individual emitters.
 m=f('MULTIPLY',m,f('MULTIPLY_ADD',t,39,-.045,True))
 m=f('MULTIPLY',m,f('MULTIPLY_ADD',w,-1.47,1.143,True))
 strength=f('MULTIPLY',m,f('MULTIPLY_ADD',hot,1.79,f('MULTIPLY',haze,.089)))
 tint=(.005,.155,1,1)
 volume=g.node('VolumePrincipled',{'Density':0.,'Emission Color':tint,'Emission Strength':strength})
 g.set(surface,'Volume',volume)

def discharge(g,surface):
 tc=g.node('TexCoord',output='UV');f=g.math
 x,y=[g.node('SeparateXYZ',{0:tc},output=i) for i in (0,1)]
 w=f('ABSOLUTE',f('SUBTRACT',x,.5));r=f('ABSOLUTE',f('SUBTRACT',y,.5))
 edge=f('MULTIPLY_ADD',w,-6.46,3.048,True)
 edge=f('MULTIPLY',edge,f('MULTIPLY_ADD',f('POWER',w,1.8),-1.82,1.09))
 falloff=f('MULTIPLY',edge,f('MULTIPLY_ADD',r,-6.35,3.11,True))
 ripples=g.noise(g.vector('MULTIPLY',tc,(3.4,35.5,1)),1.47,4,.695,.319)
 flow=g.noise(g.vector('MULTIPLY',tc,(5.29,1.26,1)),1.34,4,.667)
 # Narrow, uneven filaments appear at the centre of a broad blue field.
 phase=f('MULTIPLY_ADD',r,32.74,f('MULTIPLY_ADD',ripples,3.278,-1.638))
 field=f('MULTIPLY_ADD',f('COSINE',phase),.5,.5)
 core=f('POWER',field,6.89)
 field=f('MULTIPLY_ADD',field,.35,.23)
 jet=g.noise(g.vector('MULTIPLY',tc,(7.5,8.9,1)),1.151,5,.674,.226)
 pulse=f('MULTIPLY_ADD',jet,4.24,-1.447,True)
 variation=f('MULTIPLY_ADD',pulse,.815,.254)
 strength=f('MULTIPLY_ADD',flow,.917,f('MULTIPLY',ripples,1.32))
 strength=f('MULTIPLY',strength,variation)
 m=f('MULTIPLY',falloff,f('MULTIPLY',strength,f('MULTIPLY_ADD',core,2.84,field)))
 col=g.ramp(f('MULTIPLY',m,.25),[(0,(.002,.009,.021)),(.075,(.002,.061,.646)),(.214,(.004,.227,1.145)),
               (.371,(.012,.67,2.14)),(.54,(.067,1.238,3.52)),(.83,(.55,3.21,6.4)),(.995,(1.38,5.21,8.84))])
 g.set(surface,0,g.node('Emission',{0:col,1:1.52}))

