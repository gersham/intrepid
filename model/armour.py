"""Emblem, stencil helpers and the replacement of the base armour by the lofted skins."""
from hull import *
def lozenge(points,z,depth,mat,b=.024):
 prism(points,z-depth,z,mat,b)
def crest(x,y,z,size,mat='ink'):
 with frame((x,y,z)):
  for sign in [-1,1]:
   with frame(mirror=sign):
    lozenge([(0,-size*.54),(size*.41,size*.39),(.34*size,.35*size),(0,-.248*size)],.008,.014,mat,0)
    lozenge([(0,-size*.082),(.208*size,.247*size),(0,.156*size)],.008,.014,mat,0)
def plate_welt(q,u1,v1,u2,v2,mat='ink',z=.132,w=.022):
 p=uv(q,u1,v1);d=uv(q,u2,v2)
 bar(p+Z*z,d+Z*z,w,.015,mat)
def prop_label(s,sign,p,size,mat='ink',bold=1):
 label(s,p,size,mat,right=-Y*sign,up=-X,bold=bold,tracking=.12)
def detail():
 # Hull plating is generated first. Retire the deck plates now under the continuous lofts.
 from atelier_hull_skins import clear
 clear()
 import atelier_hull_emitters
 atelier_hull_emitters.build()
