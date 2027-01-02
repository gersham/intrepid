"""Editable scene setup. Collections, cameras, materials and modifiers stay live in the file."""
from kit import *
import rooflift, mechanisms, outfitting,sections,places,drop,ramp_motion,cargo_hatches,folding,gates,scoops,fuel_hatches

def save(args):
 first=args.shots[0]
 scene.camera=bpy.data.objects[first]
 scene.render.resolution_y=round(args.width*sections.ratios.get(first,9/16))
 scene.render.filepath='//renders/'+first+'.png'
 scene.render.fps=24
 scene.render.use_persistent_data=False
 scene.render.threads_mode='AUTO'
 scene.unit_settings.system='METRIC'
 scene.unit_settings.length_unit='METERS'
 scene['Ship']='Intrepid   /   SC-07'
 scene['Crew complement']=SHIP['crew']['complement']
 scene['Guest berths']=SHIP['crew']['guestBerths']
 freight=SHIP['freight']
 scene['Freight capacity (TEU)']=freight['tiers']*(2*len(freight['side']['stations'])+len(freight['centre']['lanes'])*len(freight['centre']['stations']))
 scene['Lift DR-01']='Junction, station 29.775 / transfer airlock / weather deck'
 scene['Deck zero']='Crew deck, metres. Positive X is starboard. The bow points along positive Blender Y.'
 scene['Configuration']=args.stage
 if args.stage in ('flight','master','pad'):
  from tankage import register, SERVICE
  cells=register()['cells']
  for k,title in SERVICE.items():
   items=[c for c in cells if c['kind']==k]
   net=sum(c['volume'] for c in items)
   stock=sum(c['massKg'] for c in items)*.001
   scene[title]=f'{len(items)} vessels / {net:.3f} m³ net / {stock:.3f} t reference'
  scene['Tank register']='See Machinery / Tanks and renders/sheets/tankage.csv. Crew water isolated.'
 scene['Mission bays']=' / '.join(k['id']+' '+v for k,v in zip(SHIP['missionBays'],outfitting.loadout()))
 scene['Magazine']=len(outfitting.HINGES)*SPEC['magazine']['perDoor']
 scene['Frame guide']='1 closed / 60–84 open / 144 closed'
 # Every door, its catches, seals and stencil share a physical hinge origin.
 if args.stage in ('master','pad','flight','orbit') and (outfitting.HINGES or mechanisms.ROOTS):
  scene.frame_start=1;scene.frame_end=144
  for name,frame,value in [('Secured',1,0),('Release',12,0),('Open',60,1),('Close',84,1),('Latched',132,0),('End',144,0)]:
   scene.timeline_markers.new(name,frame=frame)
   outfitting.doors(value)
   for partname in outfitting.HINGES:
    o=bpy.data.objects['Launch door '+partname[-2:]]
    o.keyframe_insert('rotation_euler',index=1,frame=frame)
  if args.stage in ('master','pad'):
   scene.frame_end=1008
   for f in (1,*range(24,361),*range(396,733)):
    rooflift.pose(max(0,min(1,(f-24)/336,(732-f)/336)),f)
   for marker,f in [('DR-01 · depart',24),('DR-01 · vent',210),('DR-01 · roof',360),('DR-01 · return',396),('DR-01 · deck',732)]:
    scene.timeline_markers.new(marker,frame=f)
   for f,t in ((1,0),(816,0),(888,1),(936,1),(1008,0)):cargo_hatches.pose(t,f)
   # Inward unseating and translation are separate strokes. Sample the
   # easing so the sleeves never cut through the skin between the stops.
   fuel_hatches.pose(0,1)
   for i in range(41):
    fuel_hatches.pose(i/40,836+i)
    fuel_hatches.pose(1-i/40,948+i)
   scene['Fuel covers']='836 seated / 876–948 open / 988 reseated'
   for label,f in [('Unseat fuel covers',836),('Ground fill',876),('Seal fuel covers',948)]:
    scene.timeline_markers.new(label,frame=f)
   for what,f in [('Open both cargo hatches',817),('Inspect door rails',888),('Close cargo hatches',936),('Cargo sealed',1008)]:scene.timeline_markers.new(what,frame=f)
   scene['Cargo hatches']='816 closed / 888–936 open / 1008 closed'
   for f in (1,*range(144,481,2)):
    drop.pose(max(0.,min(1.,(144-f)/152+1)) if f<=304 else max(0.,min(1.,(f-312)/152)),f)
   for name,f in [('Return to deck',144),('Crew transfer',296),('Deploy lift',312),('Surface',464)]:
    scene.timeline_markers.new(name,frame=f)
   scene['Boarding lock']='1-144 at apron / 296-312 at deck / 464-816 at apron'
   for f in (1,*range(480,631,2),*range(1008,1159,2)):
    down=(1-drop.ease(480,630,f))+drop.ease(1008,1158,f)
    ramp_motion.pose(down,f)
   for name,f in [('Raise vehicle ramp',480),('Ramp secured',630),('Open vehicle ramp',1008),('Ready to unload',1158)]:
    scene.timeline_markers.new(name,frame=f)
   scene['Vehicle ramp']='1–480 down / 630–1008 secured / 1158 down / secured throughout freight drill'
  if args.stage in ('master','flight'):
   start=scene.frame_end
   scene.frame_end=start+240
   gates.timeline(start)
   scene['Seat and bunk guide']=f'{start+36}–{start+68} seats down / {start+164}–{start+192} guest bunks down'
   for delta,bunks,seats in [(0,0,0),(36,0,1),(68,0,1),(104,0,0),(116,0,0),(164,1,0),(192,1,0),(240,0,0)]:
    folding.pose(bunks,seats,start+delta)
   for label,delta in [('Jump and crash seats',36),('Office',116),('Guest berths',164),('Stowed',240)]:
    scene.timeline_markers.new(label,frame=start+delta)
  # Flight-only atmospheric sample after the existing door/seat cycle.
  if args.stage=='flight':
   t=scene.frame_end
   scene.frame_end=t+132
   scoops.pose(0,1)
   for i in range(41):
    scoops.pose(i/40,t+i)
    scoops.pose(1-i/40,t+92+i)
   for marker,f in [('Atmosphere',t),('Intakes open',t+40),('Leave atmosphere',t+92),('Intakes sealed',t+132)]:
    scene.timeline_markers.new(marker,frame=f)
   scene['Intake shutters']=f'{t} orbital / {t+40}–{t+92} atmospheric / {t+132} orbital'
  # A reversible demonstration for each system. The bridge hatch is
  # already closed before the belly shield and capsule separate.
  stages=[('Maintenance',[d['id'] for d in SHIP['overhauls']]),('Bridge escape hatch',['podHatch'])]
  if args.stage in ('flight','orbit'):
   stages+=[('Separation',['separate']),('Space drones',[f'orb{i}' for i in range(1,7)])]
  else:
   stages+=[('Wing security',['guard']),('Atmospheric drones',['quad'])]
  guide=[]
  for label,keys in stages:
   zero=scene.frame_end
   scene.frame_end=mechanisms.sequence(zero,keys)
   peak=zero+69
   scene.timeline_markers.new(label,frame=peak)
   scene[label]=peak
   guide.append(f'{label} at frame {peak}')
  scene['Mission guide']=' / '.join(guide)
  if args.stage=='master':
   import loading_drill
   if loading_drill.freight.DRILL:loading_drill.install(scene)
  scene.frame_set(72 if first in ('wells','battery','opencut') else 1)
 else:outfitting.doors(1 if first in ('wells','battery','opencut') else 0)
 for screen in bpy.data.screens:
  for area in screen.areas:
   if area.type=='VIEW_3D':
    v=area.spaces.active
    v.overlay.show_overlays=False
    v.clip_start=.012;v.clip_end=20480
    v.shading.type='SOLID'
    v.shading.color_type='MATERIAL'
    v.shading.light='STUDIO'
    v.shading.show_cavity=True
    v.shading.cavity_type='WORLD'
    v.shading.background_type='VIEWPORT'
    v.shading.background_color=(.011,.017,.028)
    v.region_3d.view_location=(0,-43.65,1.2)
    v.region_3d.view_distance=87
    v.region_3d.view_perspective='CAMERA'
    v.region_3d.view_camera_zoom=5.
 for i,(name,c) in enumerate(groups.items()):
  if ' / ' not in name:c.color_tag='COLOR_0'+str(1+i%8)
 bpy.context.view_layer.update()
 places.planet(scene.camera)
 if 'Orbit / Planet' in groups:
  for o in groups['Orbit / Planet'].objects:o.display_type='WIRE';o.hide_select=True
 text=bpy.data.texts.new('READ ME  •  Intrepid')
 text.write('''INTREPID   /   SC-07
Deep survey scout  •  88.20 m overall  •  3 crew and 2 guest bunks

The Outliner groups the pressure hull, systems, furnishings, lights and cameras.
Switch cameras by selecting a camera and using Ctrl + Numpad 0. Render with F12.
The solid viewport shows construction colours. The livery, inscriptions, displays,
surface wear, lamps and torch volumes appear in Cycles.

The crew floor is at Z 0 m. The vehicle floor is at Z −2.5 m. The bow is +Y.
Use crown, crossover and bilge to inspect the grated service runs. Four ladder
shafts inside the stores serve the centre crossing and both service levels.
The upper trunk reaches the bow. A second pair runs aft over the cargo rails.
The torchservice and torchroom cameras look straight at the engine casings.
Use autodoctor for the port scanner and nameplate for the brass plaque in the lounge.
The crossstairs camera faces the two banks of lockers under the flights.
In survey fit the fieldkit and boardkit cameras show the Mule-IV in P1
and Aegis-Wall in S1. Use cycles for a close view of the starboard bike.
Use rescuehatch and rescuelid to inspect the same shaft from below and above.
The separate escape trunk on the bridge floor leads to the pod. The cameras
rescuedeck, rescueopen and lifeboat look through it and along the seat aisle.
The refuel camera looks up at the starboard cover. On the ground, scrub
836–876 to uncover the socket and 948–988 to seal it. The avionics rack lamps
change as the timeline plays. Engineering displays show a fixed diagnostic run.
Scrub 1–144 to animate both banks of launch covers. At frame 72 the covers stand open.
The battery and wells cameras look into the bay. Magazine capacity is ''')
 text.write(str(scene['Magazine'])+' cells.\n')
 text.write(scene['Mission bays']+'\n'+scene.get('Mission guide','')+'\n')
 if args.stage in ('master','pad'):
  text.write('The dorsal lift runs up at frames 24–360 and returns at 396–732, with a stop in the attic lock. Use rooftransfer and roofdeck.\n')
  text.write('During Wing security, use guardtop and guardlow to see the folding assemblies. Use guarddetail for the raised starboard unit.\n')
  text.write('The forward lift returns to the ship at 144–296 and deploys at 312–464. Use the descent or noseground camera.\n')
  text.write('The vehicle ramp closes at 480–630 and opens at 1008–1158. Watch the loadramp or march camera.\n')
  text.write('The two freight hatches swing outward over frames 816–888. They close over 936–1008. Use cargoopen or cargolane.\n')
  if 'Freight start' in scene:
   text.write(f"Freight drill, frames {scene['Freight start']}–{scene['Freight secured']}. The clear-deck cut follows survey operations. Watch the twin hoists from cargoopen.\n")
   text.write(f"Use crossrail at {scene['Freight crossover']} to see the first pair roll inboard. Twelve loads cross to the centre, twelve stay outboard. The vehicle ramp stays sealed.\n")
 if args.stage in ('master','flight'):
  text.write(f'Select containment at {start+36} for the pressure bulkheads and docking at {start+104} for the open outer hatch.\n')
  text.write(f'Use jumpopen or auxopen at {start+36} for the six fold-down seats. The guestnight camera shows both bunks down at {start+164}.\n')
  text.write('The crew have one cabin each. The guest office converts without moving the desk or chairs. Three crew cabins have a private wet room each. Visitors use the shared head.\n')
 if args.stage=='flight':
  text.write('Use probeclose to inspect the optical head on the first starboard probe.\n')
  text.write('Use orbitalpair for all six probes or orbitalout and orbitalprobe for the two sides. The three pairs slide horizontally out of the bow, then turn their optics outboard. The eject camera follows the separation preview.\n')
  text.write('Use the scoop camera at frame 424 to see the intake shutters retracted for atmospheric flight. At 516 both intakes are sealed.\n')
 text.write('''The walkable plan, procedural fabrication source and web version accompany this file.

Earth colour and cloud textures by Solar System Scope, adapted for the orbital material.
https://www.solarsystemscope.com/textures/   https://creativecommons.org/licenses/by/4.0/
Other surface scans and light probes from Poly Haven and ambientCG, CC0.
Barlow typefaces by the Barlow Project authors, SIL Open Font License.
''')
 bpy.ops.file.pack_all()
 unpacked=[im.name for im in bpy.data.images if im.users and im.source=='FILE' and not im.packed_file]
 if unpacked:raise RuntimeError(('Unpacked images',unpacked))
 print('Saving',args.save,len(bpy.data.objects),'objects',len(bpy.data.cameras),'camera datablocks',
  sum(bool(im.packed_file) for im in bpy.data.images),'textures packed')
 bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/args.save),compress=True,relative_remap=True)

