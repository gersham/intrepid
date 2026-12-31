"""Check the assembled outer skins, working clearances and fixed interfaces."""
import numpy as np
from math import sin,cos
from kit import SHIP,data,frame,loft_section
from ramp_check import boxes,bvh
import render,structure,stabilizers,scoops

def check_outline():
 # Check the built skins, excluding torch plumes and lighting effects.
 limits=[(-max(p[1] for p in v),-min(p[1] for p in v)) for (name,*_),(v,_,_) in data.items()
         if name.startswith('Airframe /') and v]
 fore=min(a for a,b in limits)
 stern=max(b for a,b in limits)
 assert abs(fore+SHIP['bow']['projection'])<.005 and abs(stern-SHIP['hullHalfWidths'][-1][0])<.005
 # Follow a clean strip of underside between the centreline studs and
 # the outboard vents. Panel relief is allowed, a second slope is not.
 (end,high),(lip,low)=SHIP['tailProfile'][-3:-1]
 ribs,_,_=boxes(lambda p:p=='Machinery / Stern lattice')
 tail=ribs[ribs[:,1]>=lip]
 # Check the structure behind the single ramp slope as well as the shell.
 assert end-.55<tail[:,1].max()<end-.28,('rib passes transom',tail[:,1].max(),end)
 assert np.min(tail[:,2]-np.interp(tail[:,1],[lip,end],[-low,-high]))>.052
 assert np.max(tail[:,2])<5.01
 print('Stern ribs stop inside transom at',round(tail[:,1].max(),3))
 stations=np.linspace(lip+.5,end-.5,57)
 expected=np.interp(stations,[lip,end],[-low,-high])
 tree=bvh(boxes(lambda p:p.startswith('Airframe /'),[-1.2,lip,-1],[1.2,end,6]))
 for x in (-1.,1.):
  heights=[]
  for y in stations:
   hit=tree.ray_cast((x,y,-4),(0,0,1))[0]
   assert hit is not None,(x,y,'open stern')
   heights.append(hit.z)
  deviation=np.ptp(heights-expected)
  assert deviation<.035,('stern slope change',x,deviation)
 print('Length including bow (m)',round(stern-fore,3),'single upsweep',lip,'to',end)

def check_sensor_face():
 # Read both guard strips on the assembled nose, with the cheek cladding in place.
 bow=SHIP['bow']
 face=-bow['projection']
 skin=boxes(lambda k:k.startswith('Airframe /'),[-1.,face-.03,-1.2],[1.,face+.25,4.2])
 tree=bvh(skin)
 for s in (-1,1):
  def guard(inset,z,finish):
   x=s*(bow['faceWidth']/2-inset)
   hit,_,index,_=tree.ray_cast((x,face-.3,z),(0.,1.,0.))
   assert hit is not None and skin[2][index][1]==finish,(s,z,finish,skin[2][index] if hit else None)
   assert face<=hit.y<=face+.003
  for h in (-.502,2.873,3.064):guard(.085,h,'mustard')
  for h in (-.55,.7,1.5,2.9,3.29):guard(.174,h,'titanium')
 print('Both optical guards and all six registration marks clear the nose plating')

def check_forward_skin():
 # Include both sloping frames and skin thickness. From below, every
 # ray across the socket return must see the hull before any services.
 low,high=[-3.3,3.81,-2.9],[3.3,24.95,0]
 skin=bvh(boxes(lambda key:key.startswith('Airframe /'),low,high))
 services=bvh(boxes(lambda key:key=='Machinery / Deck services',low,high))
 collisions=skin.overlap(services)
 assert not collisions,('Ventral tray pierces skin',len(collisions))
 closest=10.
 for x in np.arange(-2.88,2.89,.024):
  for y in [*np.arange(3.85,10.2,.025),6.097,6.10,6.103]:
   p=(x,y,-3.)
   base=skin.ray_cast(p,(0,0,1))[0]
   assert base is not None,('Open keel',x,y)
   unit=services.ray_cast(p,(0,0,1))[0]
   if unit is not None:
    closest=min(closest,unit.z-base.z)
 assert .07<closest<2,('Service tray standoff',closest)
 print('Fore lift to gear well, fairing continuous. Minimum tray inset (mm)',round(closest*1000,1))

def check_topside():
 # Sample the assembled airframe, including panel reveals. The first face
 # seen from outside must be the skin, never pipework or a service rack.
 from stations import physical,local
 from atelier_hull_skins import MANTLE
 lines='Airframe / Coolant trays'
 rack='Machinery / Deck services'
 start,end=physical(51.4),physical(69.4)
 low,high=[-15.,14.5,2.3],[15.,end+.1,10.]
 parts=boxes(lambda p:p.startswith(('Airframe /','Machinery / Magazine / Containment')) or p==rack,low,high)
 skin=bvh(parts)
 labels=parts[2]
 def strike(origin,ray):
  point,_,index,_=skin.ray_cast(origin,ray)
  assert point is not None,('Open upper plating',origin,ray)
  part,mat=labels[index]
  assert part not in (lines,rack) and mat!='cu',('Exposed services',origin,part,mat)
  return point.z
 # The three pipes under each removable cover run along a folded slope.
 # Follow the actual loft all the way to the junction with the tail fairing.
 closest=1.
 for side in (-1,1):
  for y in np.arange(start+.01,end,.035):
   u=np.linspace(3.012,3.138,25)
   section=MANTLE.at([(q,local(y)) for q in u])
   for x,_,z in section:
    top=strike((side*x,y,12.),(0,0,-1))
    assert top>z-.178,('Unlined coolant channel',side*x,y,z,top)
  # The deck runs unbroken beside the mission sockets and across the
  # bridges between them.
  m=SHIP['magazine'];bays=[b['station'] for b in SHIP['missionBays']]
  edge=m['width']/2+.12
  spans=[(edge,3.69,59.22,61.56)]+[(.01,edge,a+m['length']/2+.05,b-m['length']/2-.05) for a,b in zip(bays,bays[1:])]
  for lo,hi,fore,aft in spans:
   for x in np.arange(lo,hi,.035):
    for y in np.arange(fore,aft,.035):
     assert strike((x*side,y,12.),(0,0,-1))>SHIP['overhaulDeck'][1][1]-.02,('Low sill',x*side,y)
  # Shallow lines of sight across the rack end, drive lip and rail foot.
  for target,view in [((4.704,15.865,2.617),(2.6,.77,1.)),
                      ((2.831,44.042,5.104),(-1.05,-1.33,1.)),
                      ((4.33,60.314,5.771),(-1.05,-1.33,1.)),
                      ((6.554,58.819,5.102),(-2.6,.77,1.))]:
   sign=np.array([side,1.,1.])
   ray=np.array(view)*sign
   top=strike(np.array(target)*sign+ray*3,-ray)
   assert top>target[2]+.02,('Gap at panel joint',side,target,top)
 pipes,_,_=boxes(lambda p:p==lines)
 for x,y,z in pipes:
  closest=min(closest,strike((x,y,12.),(0,0,-1))-z)
 assert .05<closest<.5,('Coolant cover clearance',closest)
 print('Wing root covers and dorsal sockets closed. Minimum line recess (mm)',round(closest*1000,1))

def check_wings():
 # Measure thickness on the assembled skin, including wear strips and
 # both faces of the outboard panels. Stay clear of the tip instruments.
 for sign in (-1,1):
  x0,x1=sorted((sign*15,sign*22.1))
  wing=bvh(boxes(lambda p:p.startswith('Airframe /'),[x0,52,-1],[x1,78,5]))
  for span in (16.5,17.6,18.9,19.6,20.6,21.7):
   x=sign*span
   def thickness(y):
    hi=wing.ray_cast((x,y,8),(0,0,-1))[0]
    lo=wing.ray_cast((x,y,-3),(0,0,1))[0]
    assert hi is not None and lo is not None,(x,y)
    return hi.z-lo.z
   aft=wing.ray_cast((x,84,1.25),(0,-1,0))[0].y
   tip=thickness(aft-.035)
   assert .08<tip<.17 and tip<thickness(aft-.21)<thickness(aft-.45),('trailing',x,tip)
   if 17<span<19:
    fore=wing.ray_cast((x,43,1.25),(0,1,0))[0].y
    lead=thickness(fore+.21)
    assert .52<lead<.72 and lead<thickness(fore+.45),('leading',x,lead)
 print('Checked outboard taper at six stations on each wing.')

def check_intakes():
 cfg=SHIP['fuel']
 def edge(z):
  return np.interp(z,*np.array(SHIP['hullHalfWidths']).T)
 y=cfg['scoopStart']
 sweep=(edge(cfg['scoopEnd'])-edge(y))/(cfg['scoopEnd']-y)
 n=np.sqrt(1+sweep*sweep)
 # Include the hot and cold hardware behind the opening, both cheek returns
 # and the continuous wing skins in the broad phase for each moving strip.
 assert len(scoops.MOTION)==12 and {m['side'] for m in scoops.MOTION.values()}=={-1,1}
 parts={name:boxes(lambda p:p==name) for name in scoops.MOTION}
 fixed=boxes(lambda name:name not in parts,[-16,y-.5,.53],[16,cfg['scoopEnd']+.5,1.97])
 wall=bvh(fixed)
 clear=[]
 for t in np.linspace(0,1,81):
  others=[]
  for name,(v,f,m) in parts.items():
   motion=scoops.MOTION[name]
   xyz=v+scoops.travel(motion,t)
   d=(np.abs(xyz[:,0])-edge(xyz[:,1]))/n
   h=xyz[:,2]-1.25
   projection=d-scoops.contour(h)
   assert projection.max()<=.00001,(name,t,projection.max())
   assert (motion['side']*xyz[:,0]>0).all()
   if t==0:assert -.01<projection.max()<=.00001
   if t==1:assert np.min(abs(h))>=scoops.CLEAR
   clear.append(projection.max())
   tree=bvh((xyz,f,m))
   hits=wall.overlap(tree)
   if hits:
    i,j=hits[0]
    raise AssertionError((name,t,fixed[2][i],m[j],xyz[list(f[j])].mean(0)))
   for k,other in others:assert not tree.overlap(other),(name,k,t)
   others.append((name,tree))
 print('Two inlets, 12 blades, 81 poses. Minimum recess below the flow surface (mm)',round(-max(clear)*1000,2))

def check_fins():
 cfg=SHIP['stabilizers']
 t,front,rear,width=np.array(cfg['sections']).T
 for edge in (front,rear):
  assert np.allclose(edge,np.interp(t,t[[0,-1]],edge[[0,-1]]),rtol=0,atol=.001)
 assert (np.diff(width)<0).all()
 mag=SHIP['magazine']
 engine=SHIP['engine']
 assert cfg['sections'][0][1]>mag['station']+mag['length']/2
 foil=stabilizers
 for side,key in ((-1,'Port'),(1,'Starboard')):
  v,_,_=boxes(lambda p:p=='Airframe / Stabilizer / '+key)
  assert (v[:,0]*side>mag['width']/2).all()
  assert np.max(abs(v[v[:,2]<7+SHIP["freight"]["crownRise"],0]))<engine['offset']-engine['exitWidth']/2
  tip=v[np.argmax(v[:,2])]
  top=cfg['sections'][-1][0]
  assert abs(tip[2]-foil.deck-top*cos(foil.cant))<.18
  assert abs(side*tip[0]-foil.root-top*sin(foil.cant))<.18
  root=bvh(boxes(lambda p:p=='Airframe / Stabilizer / '+key))
  support=bvh(boxes(lambda p:p=='Airframe / Longerons',[v[:,0].min(),60,4.2],[v[:,0].max(),80,7.2+SHIP["freight"]["crownRise"]]))
  assert root.overlap(support),key+' fin is detached'
  print(key,'stabilizer, rooted on longeron, tip',tip.round(3))

def check_facets():
 # Sample the loft in module space. Finish positions live in ship stations.
 from stations import local
 from atelier_hull_skins import MANTLE,LONGERON,BONNET
 from atelier_hull_emitters import CASE
 cant=SHIP['stabilizers']['cant']
 for surface,u,v,desired in ((MANTLE,3.55,local(22.35),cant),(MANTLE,5.53,local(22.35),90-cant),
                              (CASE,3.62,4.8,cant),(BONNET,5.49,local(62),90-cant),(LONGERON,3.5,local(56),90-cant)):
  tangent=surface.frame_at([(u,v)])[0][0]
  degrees=np.degrees(np.arctan2(abs(tangent[2]),abs(tangent[0])))
  assert abs(degrees-desired)<.001,(u,v,degrees,desired)
 for loft,u,fore,aft,z in ((LONGERON,2.5,56.31,70.5,6.65+SHIP["freight"]["crownRise"]),(BONNET,3.5,59.6,69.6,5.445)):
  line=loft.at([(u,local(y)) for y in np.linspace(fore,aft,101)])
  assert max(abs(line[:,2]-z))<1e-7
 # The rail climbs parallel to the raked access deck.
 climb=LONGERON.at([(2.5,local(y)) for y in np.linspace(43.8,56.31,101)])[:,2]
 (y0,z0),(y1,z1)=SHIP['overhaulDeck']
 assert np.ptp(np.diff(climb))<1e-7 and abs((climb[-1]-climb[0])/12.51-(z1-z0)/(y1-y0))<1e-3
 assert np.ptp(CASE.at([(4.5,t) for t in np.linspace(4.52,6.72,51)])[:,0])<1e-7
 # Trace through the gaps between vanes to the original luminous strip.
 for sign,side in ((-1,'Port'),(1,'Starboard')):
  tip=boxes(lambda key:key=='Airframe / Tip emitters / '+side)
  tree=bvh(tip)
  for i in range(-4,4):
   x=sign*(SHIP['tip']['offset']+.16+(i+.5)*.055)
   for z in (1.268,1.28,1.292):
    index=tree.ray_cast((x,SHIP['tip']['front']-2,z),(0,1,0))[2]
    assert index is not None and tip[2][index][1]=='cyanL',(side,i,z,'obscured emitter')
 print('Shoulder, cowl, rail and wingtip flats checked. Both emitter strips clear.')

def check_mount():
 import foredeck
 prefix=foredeck.MOUNT+' / '
 bearing=boxes(lambda k:k==prefix+'Bearing')
 fairing=boxes(lambda k:k==prefix+'Fairing')
 cover=boxes(lambda k:k==prefix+'Mantlet')
 low=cover[0][:,2].min()
 span=np.ptp(cover[0][:,:2],axis=0)
 assert np.allclose(span,[4.288,7.13173],atol=.0001,rtol=0),span
 assert abs(cover[0][:,2].max()-bearing[0][:,2].max()-.8795)<.0001
 assert low-fairing[0][:,2].max()>.030
 hood=bvh(fairing)
 assert not hood.overlap(bvh(bearing))
 assert hood.overlap(bvh(boxes(lambda k:k=='Airframe / Nose casing')))
 print('Foredeck fairing seated. Mantlet gap (mm)',round((low-fairing[0][:,2].max())*1000,2))

def check_rescue_lid():
 from atelier_hull_service import RESCUE_LID,RESCUE_RADIUS,rescue_crown
 from atelier_hull_skins import DECK
 from stations import local
 station=SHIP['crossroads']['rescue']
 # The exposed surface follows the sloping foredeck. The pressure seat stays level.
 for y in (station-.68,station,station+.68):
  assert abs(DECK.at([(1.5,local(y))])[0,2]-rescue_crown(y))<1e-6
 hatch=boxes(lambda k:k.startswith('Roof lift / outer'))
 rim=boxes(lambda k:k=='Airframe / Rescue coaming')
 for points,_,_ in (hatch,rim):
  proud=points[:,2]-rescue_crown(points[:,1])
  assert -.001<proud.max()<.00001,proud.max()
 plug=bvh(hatch)
 assert not plug.overlap(bvh(rim))
 for angle in np.linspace(0,2*np.pi,48,endpoint=False):
  r=RESCUE_RADIUS-.01
  angle+=.026
  hit=plug.ray_cast((r*cos(angle),station+r*sin(angle),RESCUE_LID-.2),(0,0,1))[0]
  assert hit is not None and abs(hit.z-RESCUE_LID)<1e-5,(angle,hit)
 print('Flush dorsal lift doors and coaming, level pressure seat at',RESCUE_LID)

if __name__=='__main__':
 render.exterior(True)
 with loft_section():
  structure.stern()
  structure.voids()
  for s in (-1,1):
   with frame(mirror=s):structure.intake(s)
 check_outline()
 check_sensor_face()
 check_forward_skin()
 check_topside()
 check_wings()
 check_fins()
 check_intakes()
 check_facets()
 check_mount()
 check_rescue_lid()
