"""Continuous formed surfaces. Profiles contain the support loops that define the highlights."""
from kit import *

def corners(w,d,r,n=6):
 x=w*.5;y=d*.5
 if isinstance(r,(float,int)):r=[r]*4
 out=[]
 for j,(a,b) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
  t=max(.0001,min(r[j],x-.0001,y-.0001))
  for k in range(n+1):
   angle=(j+k/n)*pi*.5
   out.append((a*(x-t)+t*cos(angle),b*(y-t)+t*sin(angle)))
 return out
def shell(rows,mat,cap=True,smooth=True):
 # Successive transverse contours may sweep through a bend or return into a recessed panel.
 n=len(rows[0]);t=len(rows)-1
 vs=[p for row in rows for p in row]
 assert all(len(row)==n for row in rows)
 fs=[tuple(a*n+i for i in q) for a in range(t) for q in sides(n)]
 if cap:fs.extend([tuple(range(n-1,-1,-1)),tuple(range(n*t,n*(t+1)))])
 geom(vs,fs,mat,smooth=smooth)
def spun(p,w,d,profile,mat,n=6,bevel=.001):
 # Each tuple is (height, inset, corner radius) from the largest footprint.
 with frame(p):
  rows=[]
  for z,s,r in profile:
   rows.append([(x,y,z) for x,y in corners(w-2*s,d-2*s,r,n)])
  shell(rows,mat)
def fillet(p,w,d,h,r,mat,b=.012,n=6):
 b=min(b,h*.496,w*.2,d*.2)
 rows=[(-h*.5,b+.002,r),(-h*.5,b,r)]
 for angle in (-64,-38,-19,0):
  rows.append((-h*.5+b+b*sin(radians(angle)),b*(1-cos(radians(angle))),r))
 rows.extend([(-z,s,t) for z,s,t in rows[::-1]])
 spun(p,w,d,rows,mat,n)
def aperture(p,w,d,profile,mat,n=7):
 # Open stepped lip used around the inset plate. Returns down the inside edge.
 with frame(p):
  rows=[[(x,y,z) for x,y in corners(w-2*s,d-2*s,r,n)] for z,s,r in profile]
  shell(rows+[rows[0]],mat,False)

