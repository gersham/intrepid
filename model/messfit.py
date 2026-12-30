"""Fitted furniture and pressed linings for the crew common room."""
from living import *
from press import fillet,spun,corners,aperture,shell
from shellwork import panel
from math import hypot
# One continuous settee follows the hull angle and curves around the aft return.
R=1.027
A=1.946
ARC=R*(pi/2+.1875)
B=A+ARC
END=B+1.13
def hatch(x,y,z,w,h,mat,name='',worn=False):
 # Formed front with a real negative handle return. Local Y points into the room.
 with frame((x,y,z)):
  with frame(m=basis(X,Z,Y)):
   recess=.093-h/2 if h<1 else -.278
   slot=[(x,z+recess) for x,z in corners(min(.207,w*.42),.043,.019,5)]
   fillet((0,0,.003),w,h,.039,.041,'black',.009)
   panel(corners(w-.019,h-.022,[.043,.043,.062,.062],6),[slot],.018,.049,mat,.007,'slate',0)
   fillet((0,recess+.012,.033),min(.155,w*.27),.014,.019,.004,'rim',.004,3)
   for i in [-1,1]:
    for j in [-1,1]:
     fastener(((w*.5-.049)*i,(h*.5-.051)*j,.047),Z,.0063)
  if name:
   label(name,(-w*.5+.082,.05,h*.5-.111),.024,'ink' if mat!='slate' else 'linen',X,Z,1,.162,w*.62,-1)
   if worn:
    for i in range(3):box((-.074+i*.021,.052,h*.5-.164),(.012,.004,.038),'burnt' if i==0 else 'iron')
def galleywall():fit.galleywall()
