"""Flush equipment banks on the aft faces of the two closed stair flights."""
from interior import *


def door(x, bottom, width, height, side, name, drawer):
 with frame((x,0,bottom+height/2)):
  fbox((0,.004,0),width,height,.048,'black',.007,.037)
  fbox((0,.027,0),width-.029,height-.026,.039,'resin',.012,.032)
  fbox((0,.048,0),width-.078,height-.076,.018,'navy',.006,.024)
  pull=-.032 if height<.38 else 0 if drawer else -.078
  sbox((0,.058,pull),.257,.098,.017,'iron',.021)
  sbox((0,.067,pull),.234,.079,.009,'void',.018)
  for j in (-1,1):
   fbox((.089*j,.078,pull),.024,.051,.028,'steel',.004,.009)
   fastener((.09*j,.094,pull),Y,.009)
  # Recessed bail with an amber witness line on the spring catch.
  cyl((0,.086,pull+.008),.015,.161,'titanium',X,12)
  box((0,.099,pull+.009),(.068,.006,.012),'safety',.002)
  if name:
   z=min(height/2-.076,pull+.23)
   fbox((0,.058,z),width-.134,.091,.009,'iron',.002,.009)
   label(name,(0,.064,z),.041,'paint',X*side,Z,1,.11,width-.18)
  if not drawer:
   for j in (-1,1):
    cyl((width/2-.019,.039,(height*.5-.127)*j),.019,.102,'titanium',Z,12)
    box((width/2-.027,.046,(height*.5-.127)*j),(.067,.017,.042),'metal',.004)
   indicator(-width/2+.104,.058,-height*.5+.094,'tealL',.073)
   for k in range(3):
    box((.113,.058,-height*.5+.091+.027*k),(.114,.01,.009),'black',.002)


def bank(s,side):
 """Stagger the drawer heads under the inclined aft stringer."""
 a,b=s['fore'],s['aft']
 top,foot=s['top'],s['bottom']
 deck=SPEC['bayElevation']
 # The solid triangular cheek and the cabinet carcass stop below both beams.
 height=-deck-.38
 base=foot+.187
 with frame((0,b-.049,deck)):
  with frame(m=basis(X,Z,Y)):
   prism([(base,.012),(top,.012),(top,height)],a-b+.24,-.012,'blueblk',.008)
   prism([(base+.038,.043),(top-.028,.043),(top-.028,height-.08)],-.017,.013,'iron',.006)
  bar((base,.017,.019),(top,.017,height),.062,.067,'titanium',.009)
  bar((base+.19,.05,.177),(top-.115,.05,height-.11),.012,.014,'safety')
  box(((base+top)/2,.017,.057),(top-base,.079,.083),'steel',.009,.015)
  port=side<0
  for idx,(x,w,d) in enumerate(((2.345,.498,.293),(2.871,.506,.444),(3.456,.637,.408))):
   labels=('SHACKLES','RIGGING','TOW BAR') if port else ('FUSES','TOOLS','PATCHES')
   door(x,.108,w,d,side,labels[idx],True)
   if idx==1:door(x,.556,w,.341,side,'SLINGS' if port else 'SPARES',True)
   if idx==2:door(x,.521,w,.854,side,'RECOVERY' if port else 'FIELD KIT',False)
  # Triangular upper infill doubles as the compartment identification plate.
  label('EQUIPMENT',(3.513,.019,1.529),.062,'paint',X*side,Z,1,.096,.397)
  strip(3.513,.021,1.452,.393,'silkL',False,.023)
  light('Locker wash',(3.48,.328,1.738),(3.252,.01,.553),16,WW,.58,.11)
  for x in (2.04,2.602,3.133,3.763):
   fastener((x,.06,.057),Y,.015)
  for dy in (.274,b-a-.216):
   box((foot-.098,a+dy-b+.049,.002),(.032,.226,.006),'safety',.001)
   box((foot-.159,a+dy-b+.049,.002),(.089,.023,.006),'safety',.001)
