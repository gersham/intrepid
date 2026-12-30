"""Formed seat shells, one-piece cantilevers and galley castings."""
from press import *
from interior import fbox,wallGrille,strip
import numpy as np
from scipy.interpolate import CubicSpline
def curve(rows,steps=5):
 # Sweep in the yz plane. Secondary dimensions vary continuously along arc length.
 table=np.array(rows,dtype=float)
 t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(table[:,:2],axis=0),axis=1))]
 path=CubicSpline(t,table,bc_type='natural',axis=0)
 for u in np.linspace(0,t[-1],steps*(len(t)-1)+1):
  y,z,*extra=path(u);dy,dz=path(u,1)[:2]
  yield V((0,y,z)),V((0,dz,-dy)).normalized(),extra,u/t[-1]
def bucket(p,mat,pad=False):
 strip=[];rands=[[],[]]
 for center,n,(w,h,cup),u in curve(p,4):
  curve_end=min(1,u*27,(1-u)*25)
  k=max(.002,1-(1-curve_end)**2)**.5
  d=h*k
  w=w-.064*(1-k)
  thickness=.39*d
  row=[]
  for a,b in corners(w,d,thickness,5):
   s=abs(2*a/w)
   # The bolsters roll forward on the outside of the seat. The crown flattens at waist height.
   ripple=.00094*sin(49*u+28*s)*s**3 if pad else 0
   row.append(center+X*a+n*(b+cup*(s**2.5)*k+ripple))
  strip.append(row)
  for j,side in enumerate([-1,1]):
   rands[j].append(center+X*(.409*w*side)+n*(d*.501+cup*.818**2.5*k+.0008))
 shell(strip,mat)
 if pad:
  for path in rands:
   hose(path[1:-1],.0029,'strapwelt',6,2)
   for idx in range(2,len(path)-3):
    bar(path[idx],lerp(path[idx],path[idx+1],.616),.0016,.0023,'stitch')
def swan(profile,w,d,mat):
 # Extrude a single tapered plate with a rolled cross section.
 rows=[]
 for c,n,(th,wd),u in curve(profile,5):
  taper=1-.75*max(0.,1.-min(u*18,(1-u)*18))**2
  rows.append([c+X*x+n*y for x,y in corners(w*wd,d*th*taper,.008*taper,4)])
 shell(rows,mat)
