"""Airframe finishes. Separate top coats, blasted metal, chipped edges and handling wear.
Linear values are modulated by two measured surface maps at independent real-world scales.
"""
from kit import *
# Blue-black blued steel, marine blue enamel and ochre survey paint.
# Bare steel is deliberately confined to fasteners, worn lips and thermal parts.
COATS={
 'shell':('263b52',.56,.455),'chalk':('3c5670',.54,.45),'porcelain':('30465b',.56,.45),
 'tile':('1a2b40',.55,.47),'silt':('33434f',.62,.44),'navy':('15263a',.55,.44),
 'iron':('1f2832',.63,.45),'blueblk':('111c2a',.61,.394),'black':('111822',.47,.437),
 'carbon':('171e25',.44,.463),'metal':('3b4b59',.824,.361),'titanium':('65696a',.86,.341),
 'steel':('24303c',.8,.35),'rim':('697887',.81,.356),'nickel':('a6acb2',.878,.28),
 'orange':('b2801c',.29,.431),'ember':('87571b',.44,.433),'safety':('d29c28',.317,.408),
 'red':('944134',.51,.362),'brass':('987546',.79,.345),'cu':('815936',.722,.397),
 'ceramic':('202328',.48,.43),'ceramic2':('383b40',.5,.446),
 'primer':('bf8c20',.303,.437),'oxide':('b17c1b',.38,.433),'ochre':('dca52c',.328,.381),
 'patinated':('75574d',.79,.306),'tungsten':('414851',.866,.332),'basalt':('202b39',.67,.374),'edge':('8090a0',.72,.324),
 'flake':('caa139',.317,.433),'foil':('cbab68',.772,.302),
 'mustard':('d8a121',.23,.443),'stencil':('bdc9ca',.35,.438),'radome':('192634',.246,.478)
}
def finish(k,g,surface,m):
 from finish import color
 c,metal,rough=COATS[k]
 m.diffuse_color=color(c);m.roughness=rough;m.metallic=metal
 bs=g.make('BsdfPrincipled')
 g.set(surface,0,bs.outputs[0]);f=g.math
 pos=g.node('TexCoord',output='Object')
 geo=g.make('NewGeometry')
 seed=geo.outputs['Random Per Island']
 oxide=g.image(ASSETS/'SurfaceImperfections008_2K-JPG_Color.jpg',g.vector('MULTIPLY',pos,(.147,.176,.14)),True,True)
 worn=g.image(ASSETS/'Metal054A_2K-JPG_Roughness.jpg',g.vector('MULTIPLY',pos,(.31,.247,.285)),True,True)
 # Spray direction follows the ship length. Low-frequency islands allow for replacement panels.
 streak=g.noise(g.vector('MULTIPLY',pos,(9.8,.44,12.6)),1.8,5,.68,.24)
 fine=g.noise(pos,59.4,3,.68,.08)
 fleck=f('MULTIPLY_ADD',worn,4.7,-.871,True)
 patina=f('MULTIPLY_ADD',oxide,.86,f('MULTIPLY',streak,.43))
 change=f('MULTIPLY_ADD',seed,.36,.82)
 value=f('MULTIPLY',change,f('MULTIPLY_ADD',patina,-1.23,1.655))
 base=g.mix(1,color(c),value,'MULTIPLY')
 # Occasional bright abrasions on exposed bevels and paint chips, never a continuous white line.
 point=f('MULTIPLY_ADD',geo.outputs['Pointiness'],9.9,-5.20,True)
 chips=f('MULTIPLY',point,f('MULTIPLY_ADD',fine,3.7,-1.64,True))
 exposed=f('MULTIPLY_ADD',chips,.58,f('MULTIPLY',fleck,.19),True)
 # Fine stipple in paint and regions of wear following the metal underneath.
 paint=k in ('mustard','primer','ochre','oxide','flake','safety','orange','stencil')
 if paint:
  grain=g.noise(g.vector('MULTIPLY',pos,(2.51,.72,2.06)),8.07,5,.69,.41)
  breaks=f('MULTIPLY_ADD',f('MULTIPLY',grain,fine),18.6,-7.21,True)
  backing=g.mix(f('MULTIPLY_ADD',oxide,1.3,-.38,True),color('263644'),color('637589'))
  base=g.mix(breaks,base,backing)
  exposed=f('MULTIPLY',exposed,.33)
 else:exposed=f('MULTIPLY',exposed,.628)
 base=g.mix(exposed,base,(.292,.341,.393,1.))
 r=f('MULTIPLY_ADD',patina,.444,rough-.227)
 r=f('MULTIPLY_ADD',worn,.944,f('SUBTRACT',r,.154))
 r=f('MULTIPLY_ADD',exposed,-.124,r)
 # Fine dirt accumulates at rebates, underlaps and flange returns.
 if k in ('chalk','tile','shell','porcelain','silt','iron','metal','basalt','primer','navy','steel','blueblk','tungsten'):
  ao=g.node('AmbientOcclusion',{'Distance':.392},output='AO',samples=3)
  shadow=f('MULTIPLY_ADD',ao,.771,.229)
  base=g.mix(1,base,shadow,'MULTIPLY')
  r=f('MULTIPLY_ADD',ao,-.11,f('ADD',r,.11))
 metalness=f('MULTIPLY_ADD',exposed,1.-metal,metal)
 g.set(bs,'Roughness',f('MAXIMUM',.127,r))
 g.set(bs,'Metallic',metalness)
 if k=='patinated':
  heat=g.noise(g.vector('MULTIPLY',pos,(.83,4.23,7.55)),1.12,4,.68)
  rainbow=g.ramp(heat,[(.18,'ab7744'),(.385,'73553e'),(.49,'654561'),(.58,'36436a'),(.672,'6d7371'),(.76,'977756')])
  base=g.mix(.731,base,rainbow)
 g.set(bs,'Base Color',base)
 if metal>.75:g.set(bs,'Anisotropic',.19) if 'Anisotropic' in bs.inputs else g.set(bs,'Anisotropic IOR Level',.19)
 height=f('MULTIPLY_ADD',worn,1.06,f('MULTIPLY_ADD',fine,.17,f('MULTIPLY',streak,.143)))
 g.set(bs,'Normal',g.node('Bump',{'Height':height,'Strength':.45,'Distance':.0059}))
 return m

