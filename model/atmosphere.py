"""Orbital environment. Terrain and clouds from Solar System Scope's Earth maps.
See the asset credits for the two source products. The terrain detail and lighting
are constructed in the surface shader at render time.
"""
from kit import *
def marble(g,tc,lit,long=-49,tilt=43):
 f=g.math
 p=g.vector('SUBTRACT',tc,(.5,.5,.5))
 p=g.node('VectorRotate',{'Vector':p,'Axis':(.73,.49,.16),'Angle':radians(tilt)})
 p=g.node('VectorRotate',{'Vector':p,'Axis':(0,0,1),'Angle':radians(long)})
 def sph(file,v,linear=False):
  a=bpy.data.images.load(str(ASSETS/file),check_existing=True)
  if linear:a.colorspace_settings.name='Non-Color'
  return g.node('TexEnvironment',{0:v},image=a,interpolation='Cubic')
 terrain=sph('8k_earth_daymap.jpg',p)
 v=g.node('VectorRotate',{'Vector':p,'Axis':(0,0,1),'Angle':radians(-17)})
 clouds=sph('8k_earth_clouds.jpg',v,True)
 # Fractions of the small cyclones break up according to the local cloud cover.
 q=g.vector('MULTIPLY',p,(49.,49.,52.))
 clouds2=g.noise(q,5.38,7,.643,.187)
 wisps=g.noise(g.vector('MULTIPLY',q,(.9,1.33,2.1)),1.67,7,.689,.749)
 relief=f('MULTIPLY_ADD',clouds2,.473,f('MULTIPLY_ADD',wisps,.352,-.405))
 weather=f('MULTIPLY_ADD',clouds,1.265,f('SUBTRACT',relief,.043),True)
 dense=f('POWER',weather,1.14)
 # Blue ocean, iron-rich uplands, and crests catching sunlight through the atmosphere.
 surface=g.mix(.716,terrain,(.51,.754,.93,1),'MULTIPLY')
 shore=g.ramp(terrain,[(.002,(.0021,.006,.014)),(.04,(.007,.062,.109)),(.07,(.033,.099,.109)),(.141,(.146,.094,.068)),(.467,(.38,.257,.196)),(.78,(.649,.634,.671))])
 surface=g.mix(.513,surface,shore)
 elevation=g.noise(q,2.108,8,.731,.223)
 contrast=f('MULTIPLY_ADD',elevation,2.96,-.436)
 surface=g.mix(1,surface,contrast,'MULTIPLY')
 albedo=g.mix(dense,surface,(.484,.549,.609,1))
 # Optical path through the thin blue air and a more attenuated unlit limb.
 shadow=g.node('VectorMath',{0:g.node('NewGeometry',output='Normal'),1:lit},output='Value',operation='DOT_PRODUCT')
 sunlight=f('MULTIPLY_ADD',shadow,2.97,.347,True)
 face=g.node('LayerWeight',{'Blend':.5},output='Facing')
 edge=g.ramp(face,[(0,(.001,.003,.009)),(.517,(.004,.018,.04)),(.723,(.022,.085,.218)),(.91,(.065,.249,.689)),(.989,(.359,.972,2.257)),(1,(1.278,3.19,5.53))])
 air=f('MULTIPLY_ADD',sunlight,.859,.089)
 elev=f('MULTIPLY_ADD',dense,1.75,f('MULTIPLY',elevation,.074))
 normal=g.node('Bump',{'Height':elev,'Strength':.39,'Distance':.841})
 return g.node('BsdfPrincipled',{'Base Color':albedo,'Roughness':.593,'Emission Color':edge,'Emission Strength':air,'Normal':normal})

