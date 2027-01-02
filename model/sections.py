"""Cut the fitted meshes at deck height, along the port seat row or across the bay."""
from kit import *
import bmesh
import numpy as np

views={
 'axon':((-48,-5,99),(0,40,0),92.1,47),
 'foreplan':((-16,18.5,56),(0,18.5,0),39.4,0),
 'aftplan':((-27,53,72),(0,53,0),49.8,0),
 'bridgecut':((7.94,35.55,22),(0,30.08,.372),18.35,-43),
 # Clear the near-side crane rail and frame both bikes, including the one
 # in P1 tucked against the port side of the hold.
 'holdcut':((-13.4,63.27,38.1),(-.15,64.24,-.68),31.65,0),
 'sectionfore':((-90,18.8,2.18),(0,18.8,.86),43.26,0),
 'sectionaft':((-90,59.7,1.77),(0,59.7,.274),49.4,0),
 'drives':((-49,45.35,3.214),(0,45.37,1.27),19.32,0),
 'hangarcut':((-38,62.332,2.977),(0,62.244,.1),27.6,0),
 'liftcut':((-24,1.214,.54),(0,2.958,-.52),11.927,0),
 'socketcut':((-24,1.214,.54),(0,2.958,-.52),11.927,0),
 'placement':((-28,54.3,3.55),(0,54,2.43),15.4,0),
 'magcut':((-14,51.4,8.68),(0,SPEC['magazine']['station'],4.312),8.603,0),
 'opencut':((-5.77,50.993,14.833),(0,SPEC['magazine']['station'],4.282),9.953,0),
 'reactors':((-17,57,21),(0,44,1.6),16.7,0),
}
for _name,(_p,_t,_l,_a) in views.items():
 if _name in ('liftcut','socketcut'):continue
 _total=_name in ('axon','foreplan','sectionfore')
 _dy=SHIFT/2 if _total else SHIFT
 def _move(v):return (v[0],v[1]+_dy,v[2])
 views[_name]=(_move(_p),_move(_t),_l+(SHIFT if _total else 0),_a)
# These cameras use assembled coordinates. The office and cabins occupy the
# extension itself, so frame both ends about the cabin block's midpoint.
_stern=SHIP['hullHalfWidths'][-1][0]
_centre=.5*(_stern-SHIP['bow']['projection'])
_length=_stern+SHIP['bow']['projection']
_q=.5*(SHIP['extension']['fore']+SHIP['extension']['aft'])
_stairs=SHIP['bayStairs']
views.update({
 'plan':((0,_centre,120),(0,_centre,0),_length+6,-90),
 'section':((-132,_centre,1),(0,_centre,1),_length+4,0),
 'habcut':((-8.3,_q-4.85,42),(0,_q,0),25.23,68.5),
 'cabinplan':((0,_q,47),(0,_q,0),15.67,-90),
 'probecut':((-6.53,9.16,33),(0,9.16,3.096),14.55,0),
 'staircut':((0,_stairs['station']+27,1.194),(0,_stairs['station'],.117),14.53,0),
 'loadcut':((0,70.88,48),(0,70.88,-.65),24.45,-90),
 'fuelcut':((-78,50,103),(0,42.3,1.21),93.1,0),
 'tailcut':((-12,107,26),(0,78.6,2.663),24.7,0),
 'watercut':((-17,7.42,26),(0,10.67,-.815),20.48,0),
 'wingcut':((42,57.8,32),(13.08,58.23,1.263),31.8,0),
 'atticcut':((-32,77,43),(0,51.43,3.64),43.12,0),
 'keelcut':((-55,41,-79),(0,36.2,-1.09),40.72,0),
})
# Look across both removable cartridges. The compact option occupies one plinth.
if SHIP['magazine']['perDoor']==9:
 _a,*_,_b=(slot['station'] for slot in SHIP['missionBays'])
 _mid=.5*(_a+_b)
 _run=(_b-_a)+SHIP['magazine']['length']
 views.update({
  'placement':((-28,_mid+.3,3.55),(0,_mid,2.207),_run+4.9,0),
  'magcut':((-17,_mid-5.4,9.7),(0,_mid,4.072),_run+2.7,0),
  'opencut':((-12,_mid-6.1,17.8),(0,_mid,4.018),_run+3.12,0),
 })
# A transverse slice just aft of each probe pair. Look forward so that
# port and starboard agree with the deck plan.
bowsections=dict(zip(('noseframe','probestation','loungeframe'),SHIP['orbital']['stations'],strict=True))
for (key,at),span in zip(bowsections.items(),(8.827,10.825,12.61),strict=True):
 views[key]=((1.124,at+31,3.896),(0,at,1.428),span,0)
# Leave the complete reservoirs, ribs and service heads above the section
# plane. Cut the rest of the airframe to the sill of each installation.
storage_planes={'fuelcut':-.228,'tailcut':1.145,'watercut':-1.576,'wingcut':.42,'atticcut':2.38,'keelcut':-.083}
sideshots={'liftcut','socketcut','section','sectionfore','sectionaft','drives','hangarcut','placement','magcut'}
def setup(name):
 part('Section / Lights')
 scene.world=bpy.data.worlds.new('Section');scene.world.color=(.011,.016,.029)
 scene.world.use_nodes=True;scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.009,.018,.031,1.)
 scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.77
 if name in storage_planes:
  _,(x,y,z),span,_=views[name]
  side=-1 if name=='keelcut' else 1
  light('Sun',(-26,22,49*side),(0,46,-1),4.81,(1,.914,.813),8,kind='SUN')
  light('Sheen',(17,59,25*side),(0,44,0),2.1,(.492,.682,1),13,kind='SUN')
  light('Panel reflection',(x+span*.32,y-span*.18,z+side*span*.42),(x,y,z),
        3.68*span**2,(.7,.866,1),span*.64,span*.077)
  light('Raking reflection',(x-span*.2,y+span*.52,z+side*span*.16),(x,y,z),
        2.46*span**2,(1,.771,.537),span*.41,span*.148)
 elif name in bowsections:
  at=bowsections[name]
  light('Dorsal rim',(-3.76,at+3.422,9.1),(0,at-1.92,4.),2035,(.53,.746,1),5.3,2.72)
  light('Bay key',(-5,at+9,6.7),(0,at,1.8),1700,(.98,.93,.86),4.4,3.15)
  light('Starboard edge',(5,at+4,3.8),(1.1,at,.98),820,(.56,.76,1),2.45,2.41)
  light('Trunk',(.5,at+6,-2.1),(0,at,.32),537,(.68,.78,.98),2.71,1.46)
 elif name in sideshots:
  light('Key',(-31,31,25),(0,44,0),4.8,(1,.89,.76),7,kind='SUN')
  light('Bounce',(-40,45,0),(0,40,2.1),1.91,(.519,.696,1),13,kind='SUN')
 else:
  light('Key',(-18,9,25),(0,42,.1),4.37,(1,.917,.812),9,kind='SUN')
  light('Bounce',(34,65,61),(0,41,0),2.26,(.478,.687,1),14,kind='SUN')
def clip(name):
 longitudinal=name in sideshots
 transverse=name=='staircut' or name in bowsections
 lock_section=name in {'liftcut','socketcut'}
 keyhole=name in {'section','sectionfore'}
 if lock_section or keyhole:bpy.context.view_layer.update()
 # For the side plate cut through the port bunks / seats / plant, clear of the keel.
 axis=1 if transverse else 0 if longitudinal else 2
 normal=V((0,-1,0)) if transverse else V((-1,0,0)) if longitudinal else V((0,0,1))
 above=axis==2 and name!='keelcut'
 if name=='keelcut':normal=-Z
 bm=bmesh.new()
 paths={o:c.name for c in bpy.data.collections for o in c.objects if o.type=='MESH'}
 for obj in list(bpy.data.objects):
  if obj.type!='MESH':continue
  path=paths.get(obj,'')
  if path.startswith('Section'):continue
  if name in ['magcut','opencut'] and ' / Magazine / ' not in path:
   obj.hide_render=True;continue
  if name=='opencut':continue
  if name=='reactors' and not (path.startswith('Machinery / Jump') or path.startswith('Machinery / Power') or path.startswith('Crew deck / Service')):
   obj.hide_render=True;continue
  if name in storage_planes:
   if path.startswith('Machinery / Tanks / '):
    if name=='watercut' and not path.endswith('Fresh water'):obj.hide_render=True
    if name=='atticcut' and not path.endswith('Upper hull'):obj.hide_render=True
    if name=='keelcut' and not path.endswith('Lower hull'):obj.hide_render=True
    continue
   if name in ('tailcut','fuelcut') and 'Stern lattice' in path:continue
   if name in ('wingcut','fuelcut') and ('reserves' in path or 'air separation' in path or 'Coil packs' in path):continue
   if name in ('atticcut','fuelcut') and path.startswith(('Machinery / Power plant', 'Machinery / Jump drive', 'Machinery / Magazine /')):continue
   if name=='watercut' and path.startswith('Airframe / Boarding socket'):continue
   if name=='atticcut' and 'Deck services' in path:continue
   if name=='keelcut' and path.startswith(('Airframe / Landing gear','Machinery / Escape','Airframe / Escape')):continue
   limit=storage_planes[name]
   if name in ('fuelcut','watercut') and path=='Machinery / Deck services':limit=-.743
  elif name=='probecut':
   # Strip the upper cowl. Keep the six stowed craft intact with
   # the centre service run and the lips of their launch trays in cut.
   if path.startswith('Airframe / Orbital drone'):continue
   limit=SHIP['orbital']['height']+.178
  elif name in bowsections:
   limit=-bowsections[name]-.834
   if name=='probestation' and (path.startswith(('Crew deck','Machinery / Deck services')) and 'Orbital' not in path):
    limit=-8.814
  elif transverse:
   limit=-_stairs['aft']-.15
  elif longitudinal:
   limit=-1.943
   if ' / Magazine / ' in path:
    if '/ Round ' in path or '/ Lid ' in path:continue
    limit=-.5*(SPEC['magazine']['doorSpan'][0]+(int(sqrt(SPEC['magazine']['perDoor']))-1)*SPEC['magazine']['pitch'][0])
   elif name in ['placement','magcut'] or (abs(obj.location.x)<.01 and 'Deck services' in path):limit=-.9625
   if name=='placement' and 'Airframe /' in path and 'Magazine' not in path:limit=-.9625
   if 'Landing gear' in path and 'Recesses' not in path:continue
   if 'Recesses' in path:limit=-.21
   if 'Side casing' in path and '01' in path:obj.hide_render=True;continue
   if 'Power plant 01' in path:limit=-3.405
   if lock_section or (keyhole and path.startswith(('Crew deck / Fore lift','Airframe / Boarding socket','Airframe / Sensor array'))):
    # The longitudinal sheet uses an offset section. Step toward the centre
    # of the bow so the narrow pressure lock is included alongside port rooms.
    # Section through the actual deployed door leaves and step in world space.
    # A cut in local coordinates would rotate with each opening leaf.
    limit=-.031
    if obj.parent:
     world=obj.matrix_world.copy()
     obj.parent=None
     obj.matrix_world=Matrix.Identity(4)
     obj.data.transform(world)
  else:
   if name=='reactors':continue
   if 'Deck services' in path:obj.hide_render=True;continue
   if ('Upswept stern' in path and name not in ('holdcut','aftplan','loadcut')) or 'Tip emitters' in path:continue
   # Leave a structural frame around the pressure vessel. Remove only the dorsal cowl.
   limit=1.957
   if path.startswith('Airframe'):limit=1.434
   if 'Wing machinery' in path or 'Plasma torches' in path:limit=1.298
   if 'Coil packs' in path:continue
   if 'reserves' in path or 'air separation' in path or path=='Machinery / Tanks / Wings':continue
   if path in ('Machinery / Tanks / Upper hull','Machinery / Tanks / Fixed tail'):
    obj.hide_render=True;continue
   if 'Jump drive' in path or 'Power plant' in path:limit=1.837
   # Keep the removable payload intact when peeling off the hold roof.
   if 'Survey APC' in path or (path.startswith('Load / ') and path.endswith((' / lower',' / upper',' / vehicles'))):continue
   if 'freight' in path or 'Hold' in path:limit=.744
   if name=='loadcut' and ('Airframe' in path or 'freight' in path or 'Hold' in path or 'Stern lattice' in path):limit=.335
  mesh=obj.data
  pos=np.empty(len(mesh.vertices)*3,dtype='f');mesh.vertices.foreach_get('co',pos)
  if not len(pos):continue
  if not np.isfinite(pos).all():raise ValueError('Check model coordinates in '+obj.name)
  v=pos[axis::3]
  if (v.min()>limit if above else v.max()<limit):
   obj.hide_render=True;continue
  if (v.max()<=limit if above else v.min()>=limit):continue
  if os.environ.get('SECTION_LOG'):print('SLICE',obj.name,len(mesh.vertices),flush=True)
  bm.free();bm=bmesh.new();bm.from_mesh(mesh)
  co=V((0,0,0));co[axis]=limit
  ret=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],dist=.00003,plane_co=co,plane_no=normal,clear_outer=True)
  edges=[edge for edge in ret['geom_cut'] if isinstance(edge,bmesh.types.BMEdge) and edge.is_valid and edge.is_boundary]
  if edges and len(edges)<1800 and not mesh.uv_layers and 'Power plant' not in path:
   result=bmesh.ops.holes_fill(bm,edges=edges,sides=0)
   for f in result['faces']:f.smooth=False
  bm.to_mesh(mesh);mesh.update()
 bm.free()

ratios={'fuelcut':.486,'tailcut':.681,'watercut':.672,'wingcut':.518,'atticcut':.624,'keelcut':.537,'noseframe':.841,'probestation':.742,'loungeframe':.701,'probecut':.756,'habcut':.775,'cabinplan':.881,'bridgecut':.664,'staircut':.523,'loadcut':.756,'liftcut':.825,'socketcut':.825,'placement':.631,'magcut':.644,'section':.208,'sectionfore':.328,'sectionaft':.298,'drives':.594,'foreplan':.516,'aftplan':.927,'axon':.588,'plan':.559,'bridge':.496,'stations':.519,'social':.5,'living':.509,'port':.44,'rear':.433}
