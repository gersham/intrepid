from kit import *
from finish import Tree
def environment(space=True,sky="dusk"):
 scene.world=bpy.data.worlds.new('Starlight' if space else 'Salt flats')
 w=scene.world;w.use_nodes=True
 g=Tree(w.node_tree)
 out=g.make('OutputWorld')
 coord=g.node('TexCoord',output='Generated')
 asset='kloofendal_48d_partly_cloudy_puresky' if space else 'quarry_02' if sky=='day' else 'sunset_in_the_chalk_quarry'
 vector=coord if space else g.node('VectorRotate',{'Vector':coord,'Axis':(0,0,1),'Angle':radians(123 if sky=='day' else -81)})
 tex=g.node('TexEnvironment',{0:vector},image=bpy.data.images.load(str(ASSETS/(asset+'_hdri.hdr')),check_existing=True))
 if space:
  tex=g.mix(.76,tex,(.34,.51,.9,1),'MULTIPLY')
  diffuse=g.node('Background',{0:tex,1:.216})
  path=g.node('LightPath')
  cam=g.node('Background',{0:sky_detail(g,coord),1:.88})
  g.set(out,0,g.node('MixShader',{0:path,1:diffuse,2:cam}))
 else:
  toned=g.mix(.31,tex,(.78,.872,1,1),'MULTIPLY')
  if sky=='night':toned=g.mix(.93,tex,(.21,.363,.728,1),'MULTIPLY')
  diffuse=g.node('Background',{0:toned,1:.72 if sky=='dusk' else .102 if sky=='night' else .555})
  path=g.node('LightPath')
  # Separate high cloud from the quarry light probe, so the mountain silhouettes
  # have the correct parallax and scale from each end of the pad.
  clouds=g.node('TexEnvironment',{0:vector},image=bpy.data.images.load(str(ASSETS/'kloofendal_48d_partly_cloudy_puresky_hdri.hdr'),check_existing=True))
  z=g.node('SeparateXYZ',{0:coord},output=2)
  height=g.math('MULTIPLY_ADD',z,2.16,.011,True)
  colour=g.ramp(height,[(0,(1.566,.927,.604)),(.27,(.58,.637,.706)),(.78,(.363,.481,.587)),(1,(.249,.341,.41))])
  if sky=='dusk':
   cloud=g.mix(.66,colour,clouds,'MULTIPLY')
   halo=g.node('VectorMath',{0:coord,1:(-.458,.883,.094)},operation='DOT_PRODUCT',output='Value')
   fall=g.math('POWER',g.math('MAXIMUM',0.,halo),17.)
   halo2=g.math('POWER',g.math('MAXIMUM',0.,halo),5103.)
   cloud=g.mix(fall,cloud,(1.77,.608,.222,1),'ADD')
   clouds=g.mix(halo2,cloud,(11.1,5.5,2.42,1),'ADD')
  if sky=='night':
   moonlit=g.ramp(height,[(0,(.344,.188,.121)),(.166,(.067,.102,.167)),(.592,(.032,.058,.105)),(1,(.012,.024,.046))])
   clouds=g.mix(.68,moonlit,clouds,'MULTIPLY')
   clouds=g.mix(.37,clouds,sky_detail(g,coord),'ADD')
  cam=g.node('Background',{0:clouds,1:.675 if sky=='dusk' else .335 if sky=='night' else .83})
  g.set(out,0,g.node('MixShader',{0:path,1:diffuse,2:cam}))
def space(name,lighting="survey"):
 global SUN_VECTOR
 start={'survey':(51,-13,44),'transit':(-65,85,24),'polar':(-55,-14,53),'dawn':(32,106,19.5)}[lighting]
 SUN_VECTOR=(MIRROR@V((start[0],start[1]-{'survey':52,'dawn':41,'polar':33,'transit':38}[lighting],start[2]))).normalized()
 part('Orbit / Celestial light')
 environment()
 if name not in ['rear','dorsal']:
  part('Orbit / Planet')
  orb((0,0,0),(2950,)*3,'planet',224,160)
  orb((0,0,0),(2956,)*3,'air',224,160)
  part('Orbit / Celestial light')
 if lighting=='dawn':
  light('Primary',(32,106,19.5),(0,41,0),13.32,(1,.677,.381),.69,kind='SUN')
  light('Blue limb',(-74,-21,54),(0,31,0),2.42,(.514,.676,1),16.4,kind='SUN')
  light('Airglow',(-62,45,-15),(0,38,0),27950,(.612,.709,1),57,47)
  light('Silver rim',(0,-35,14),(0,42,0),32414,(.876,.917,1),46,19)
  return
 if lighting=='polar':
  light('Primary',(-55,-14,53),(0,33,0),7.45,(1,.956,.911),.678,kind='SUN')
  light('Rim',(60,78,8),(0,45,0),5.17,(.632,.854,1),7.1,kind='SUN')
  light('Airglow',(18,89,-8),(0,50,2),20814,(.721,.774,1),65,27)
  return
 if lighting=='transit':
  light('Primary',(-65,85,24),(0,38,0),9.19,(1,.828,.663),.648,kind='SUN')
  light('Atmosphere',(56,-25,39),(0,35,0),1.96,(.466,.712,1),22.3,kind='SUN')
  light('Bow',(-53,-41,17),(0,22,0),37547,(.855,.916,1),53,9)
  light('Silver return',(0,65,-49),(0,46,0),9540,(.612,.881,1),79,34)
  light('Aft bounce',(28,110,7),(2,63,2),39925,(.598,.783,1),51,23)
  light('Reflected limb',(27,29,61),(0,46,0),34517,(.439,.577,1),87,32)
  return
 light('Primary',(51,-13,44),(0,52,0),9.6,(1,.873,.725),.84,kind='SUN')
 light('Planet shine',(-43,62,-21),(0,30,0),1.93,(.384,.643,1),11.4,kind='SUN')
 light('Airglow • aft',(13,128,21),(0,60,1),54500,(.65,.796,1),64,27)
 light('Atmosphere • near',(-59,16,22),(0,36,0),51500,(.491,.678,1),44,75)
def runway(sky="dusk"):
 wild=sky=='field'
 sky='dusk' if wild else sky
 environment(False,sky)
 if wild:
  import survey
  scene['Lift stroke factor']=survey.surface()
 else:
  part('Outpost / Landing pad')
  import outpost
  outpost.build()
  for side in (-1,1):
   light('Service return',(4.215*side,43.22,-4.91),(4.88*side,43.7,-2.82),55,(.7,.82,1),1.16,.72)
 if sky=='night':
  light('High orbit moon',(-29,-34,61),(0,46,0),.72,(.643,.742,1),2.71,kind='SUN')
  light('Pad rim',(38,88,22),(0,45,1.6),.427,(.56,.717,1),4.5,kind='SUN')
  light('Outpost gate',(-48,54,14),(-2,31,1.052),7891,(1,.497,.178),14.23,5.7)
  light('Runway north',(31,-9,10),(.32,16,.272),7889,(.442,.646,1),13.23,6.9)
  light('Marshalling',(-9.33,88,4.26),(0,71,1.028),1897,(.693,.807,1),6.6,1.51)
 elif sky=='dusk':
  light('Sun',(-45,-63,24),(0,43,0),4.32,(1,.472,.204),1.97,kind='SUN')
  light('Runway rim',(29,92,21),(0,47,0),2.11,(.48,.674,1),7,kind='SUN')
  light('Landing bounce',(-48,52,4),(-2,31,1.1),12806,(.751,.838,1),61,27)
  light('Nose return',(37,-34,14),(-1,21,1.6),25262,(.834,.896,1),38,19)
  light('Overcast',(-11,39,62),(0,39,1.1),31206,(.689,.866,1),62,34)
 else:light('Sun',(76,-14,55),(0,43,0),3.6,(1,.894,.711),1.8,kind='SUN')

def special(key,g,out,m):
 tc=g.node('TexCoord',output='Generated')
 if key in ('planet','air'):
  face=g.node('LayerWeight',{'Blend':.5},output='Facing')
  if key=='planet' and os.environ.get('INTREPID_WORLD','earth')=='earth':
   from atmosphere import marble
   shader=marble(g,tc,SUN_VECTOR,float(os.environ.get('INTREPID_LONG','-49')),float(os.environ.get('INTREPID_TILT','43')))
  elif key=='planet':
   v=g.vector('MULTIPLY',tc,(50,50,50))
   a=g.noise(v,.68,8,.63,.43)
   b=g.noise(v,4.8,7,.65,.24)
   c=g.noise(v,1.37,8,.61,.68)
   n=g.math('MULTIPLY_ADD',a,.69,g.math('MULTIPLY',b,.31))
   body=g.ramp(n,[(.32,'051125'),(.495,'10243a'),(.504,'174157'),(.51,'353d43'),(.535,'383c40'),(.55,'706452'),(.68,'85786d')])
   cloud=g.ramp(c,[(.431,'010101'),(.531,'787878'),(.648,'f1f1f1')])
   albedo=g.mix(cloud,body,(.45,.506,.584,1))
   scatter=g.math('POWER',face,3.5)
   edge=g.ramp(face,[(0,(.001,.01,.033)),(.57,(.008,.038,.089)),(.79,(.04,.14,.32)),(.962,(.15,.53,1)),(1,(1.7,2.3,3.5))])
   shader=g.node('BsdfPrincipled',{'Base Color':albedo,'Roughness':.76,'Emission Color':edge,'Emission Strength':1.13})
  else:
   opacity=g.ramp(face,[(0,(.0,.0,.0)),(.84,(0,0,0)),(.916,(.15,.15,.15)),(.98,(.56,.56,.56)),(1,(.87,.87,.87))])
   shader=g.node('MixShader',{0:opacity,1:g.node('BsdfTransparent'),2:g.node('Emission',{0:(.12,.49,1,1),1:1.6})})
  g.set(out,0,shader)
def sky_detail(g,coord):
 # A star field in direction space, with an oblique ribbon of interstellar dust.
 v=g.vector('MULTIPLY',coord,(1.2,1,3.5))
 a=g.noise(v,1.7,7,.67,.46)
 b=g.noise(v,7.9,8,.64,.29)
 n=g.math('MULTIPLY_ADD',a,.73,g.math('MULTIPLY',b,.27))
 sky=g.ramp(n,[(.3,'03040a'),(.465,'070b13'),(.53,'0e1423'),(.605,'20293c'),(.7,'46404f')])
 for scale,radius,power in [(35,.024,5),(122,.041,2.1),(244,.058,1.25)]:
  vor=g.node('TexVoronoi',{0:coord,'Scale':scale})
  star=g.math('MULTIPLY_ADD',vor,-1/radius,1,True)
  sky=g.mix(star,sky,(power*.87,power*.94,power,1),'ADD')
 return sky
def planet(cam):
 # Planet and outer air are positioned in the camera frame, far outside the craft.
 for name,r in [('planet',2950),('air',2956)]:
  o=next((o for o in bpy.data.objects if o.type=='MESH' and o.data.materials[0].name==name),None)
  if o is None:continue
  o.visible_shadow=False;o.visible_diffuse=False;o.visible_glossy=False;o.visible_transmission=False
  off={'vista':(1110,-2693,-2470),'vista2':(705,-2740,-2110),'vista3':(-1230,-2716,-2338),'vista4':(-770,-2737,-2272),'vista5':(1090,-2700,-2187),'feed':(-730,-2680,-2190),'burn':(640,-3090,-1580),'rear':(680,-3400,-2270),'bow':(-2100,-2890,-1400),'exhaust':(1470,-3400,-1500)}
  o.location=cam.location+cam.rotation_euler.to_quaternion()@V(off.get(cam.name,(-1140,-2955,-1840)))
