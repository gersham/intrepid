import fs from 'node:fs'
import {flightRatings} from './web/flight.mjs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
// Use the actual station frames and liner integrals, including both sides of each bank.
const python=process.env.PY||'python3'
const register=JSON.parse(execFileSync(python,['-B','model/tankage.py','--json']))
assert.equal(register.cells.length,143)
assert.equal(register.cells.length,new Set(register.cells.map(c=>c.id)).size)
const tankCSV=execFileSync(python,['-B','model/tankage.py','--csv'])
const tankLayout=execFileSync(python,['-B','viewer/tank_layout.py'])
const tablePath='viewer/tank-table.js'
const ship=JSON.parse(fs.readFileSync('ship.json'))
assert.deepEqual(ship.fuel.collection,['Water','Methane','Hydrogen'])
assert.equal(ship.systems.torch.directFeed,'Hydrogen')
assert.equal(ship.systems.gravity.inertialCompensation.source,"gravPlates")
const files={PLAN_CONTROLS:'web/plan-controls',CREW_DETAIL:'crew',TORCH_MODEL:'torches',TORCH_DETAIL:'torch-detail',
 GEAR_MODEL:'gear',GEAR_VIEW:'gear-view',ARMAMENT:'armament',LONGITUDINAL:'longitudinal',
 PLATES:'plates',BOARDING:'boarding',VEHICLE:'vehicle',SYSTEMS:'systems',TANK_SHEET:'tankage',
 QUARTERS_DETAIL:'quarters',LOADING:'loading',AIRFRAME_PATHS:'airframe-data',AIRFRAME_CHART:'airframe'}
let html=fs.readFileSync('template.html','utf8')
 .replace('TANK_REGISTER',()=>JSON.stringify(register))
 .replace('TANK_LEDGER',()=>tankCSV.toString('base64'))
 .replace('FLIGHT_RATINGS',()=>JSON.stringify(flightRatings(ship.systems)))
 .replace('SHIP_DATA',()=>JSON.stringify(ship).replaceAll('<','\\u003c'))
for(const [marker,name] of Object.entries(files)){
 assert(html.includes('// '+marker),'Missing template insertion point for '+name)
 html=html.replace('// '+marker,()=>fs.readFileSync(name+'.js','utf8'))
}
const script=html.match(/<script>([\s\S]+?)<\/script>/)[1]
new Function(script)
const chart=new Function(script.split('// UI')[0]+`
 return {stairFlight,layout,valid,s,probePlan,torchPlan,tankPerformance,gearPose,gearFootprint,beam,stern,rampEnd,rampRun,
  rampDrop,hull,wingCells,sheetViews,sheetPresets,doorSchedule,doorInventory,liftPose,restraints,rampProjection,rampActuator,hatchPose,hatchOpening,bridgePane,guestFit,bunkPose,
  crew:{bridgeStations,render(view){detail=view;return crewFittings()}},
  arm:{draw(isOpen,small=false){lidsOpen=isOpen;compact=small;return armament()},longitudinal},
  sheet(view,{small=false,shut=view==='loading',down=1,gear=1,open=true,hatches=1,bunks=0,jump=false,workshop=false,tank=null,ports=[]}={}){
   hatchProgress=hatches;bunkProgress=Number(bunks);jumpDown=jump;workshopDown=workshop
   detail=view;compact=small;closed=shut;liftProgress=down;gearProgress=gear;lidsOpen=open;sel=tank
   changedDoors.clear()
   for(const port of ports)planGate(port)
   return sheetSVG(sheetData())
  }
 }
`)()
const {stairFlight,layout,valid,s,torchPlan,gearPose,gearFootprint,beam,stern,rampEnd,rampRun,rampDrop,hull,wingCells,crew,arm}=chart
function modelPlan(){
 const areas=layout().map(({id,x,y,elevation,area})=>({id,x,y,elevation,area}))
 const gates=chart.doorInventory()
 assert.equal(gates.length,new Set(gates.map(d=>d.id)).size)
 assert(gates.every(d=>d.width>=.8 && d.title && d.group))
 assert.equal(gates.filter(d=>d.kind==='external').length,2)
 for(const z of ship.isolation)assert.deepEqual(gates.filter(g=>g.z===z && g.kind==='pressure').map(g=>g.x),[-4.55,4.55])
 const result={gates,freight:ship.freight,tubes:ship.tubes,magazine:ship.magazine,missionBays:ship.missionBays,overhaulDeck:ship.overhaulDeck,escapePod:ship.escapePod,overhauls:ship.overhauls,
  sentries:ship.sentries,orbital:ship.orbital,probeBanks:[-1,1].map(chart.probePlan),atmospheric:ship.atmospheric,tip:ship.tip,wingCells:wingCells(),stairs:stairFlight(),
  stations:crew.bridgeStations,torch:torchPlan(1).vertices,bridge:ship.bridge,lift:ship.lift,areas}
 assert.deepEqual(areas.map(r=>r.id).sort(),Object.keys(ship.rooms).sort())
 assert(areas.every(r=>[r.x,r.y,r.area].every(Number.isFinite)&&r.area>0))
 assert.equal(areas.find(r=>r.id==='bay').area,ship.bayWidth*14)
 assert.equal(result.stairs.axis,'x')
 assert(Math.abs(result.stairs.run-result.stairs.start+result.stairs.end)<1e-8)
 assert(result.stations.length===ship.crew.complement)
 for(const [name,points] of Object.entries(result.wingCells)){
  for(const [x,y] of points)assert(x<=beam(y)+1e-8&&y>=43&&y<=76.5,'Wing bounds '+name)
 }
 return result
}
if(process.argv.includes('--plan-only')){
 const current=modelPlan()
 publish('model/plan.json',JSON.stringify(current,null,1)+'\n')
 publish(tablePath,tankLayout)
 console.log('Intrepid · World-space model data only · '+current.areas.length+' elements')
 process.exit(0)
}
for(const state of [true,false])for(const small of [false,true]){
 const svg=arm.draw(state,small)
 assert(!/NaN|undefined|Infinity/.test(svg))
 assert.equal(svg.split('fill="#d49759"').length-1,small?16:72)
 assert.equal(svg.split('>'+(small?4:9)+' CELLS<').length-1,state?0:small?4:8)
 assert.equal(svg.split('<g ').length,svg.split('</g>').length)
}
chart.sheet('main')
assert(arm.longitudinal().includes('data-id="magazine"'))
for(const id of ['magazineB','magazineC'])assert(arm.longitudinal().includes('data-id="'+id+'"'))
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} ≠ ${b}`)
const {bridge:B,accommodation:Q,crew:people}=s
assert.deepEqual(crew.bridgeStations,[[-1.64,33.1,'HELM'],[1.64,33.1,'OPERATIONS'],[0,37.05,'COMMAND']])
assert.equal(crew.bridgeStations.length,people.complement)
assert.equal(crew.bridgeStations.filter(([x])=>x===0).length,1)
for(const [x,y,role] of crew.bridgeStations){
 assert(y-1.244>s.stations[6]&&y+.71<s.stations[7]&&Math.abs(x)+.78<3.22)
 if(x){
  close(Math.abs(x),(B.well[0]+B.well[2])/2)
  assert(y>B.well[1]&&y<B.well[3]&&y+.71<B.exitStation)
 }else assert(y-1.244>B.dais[1]&&y+.71<B.dais[2])
 assert(crew.render('flight').includes('>'+role+'<'))
}
assert.deepEqual(B.well,[.86,31.72,2.42,33.5])
assert.deepEqual(B.dais,[.855,35.47,38.09,.2])
close(B.wellDepth,.18)
assert.equal(B.jumpOffsets.length*2,people.jumpSeats)
assert(B.jumpMount-.64>B.exitStation+B.clearOpening/2 && B.jumpMount<s.stations[7])
assert(B.jumpOffsets[0]-.46>B.dais[0] && B.jumpOffsets.at(-1)+.46<3.8)
assert(B.jumpOffsets[1]-B.jumpOffsets[0]>.906)
const glass=chart.bridgePane()
for(const [t,x,y] of [[0,0,30.86],[-Math.PI/2,-3.36,32.98],[Math.PI/2,3.36,32.98]]){
 const pt=glass.point(t)
 close(pt[0],x);close(pt[1],y)
}
for(let j=0;j<=200;j++){
 const [x,y]=glass.point(Math.PI*(j/200-.5))
 close((Math.abs(x)/3.36)**2.45+(Math.max(0,32.98-y)/2.12)**2.45,1)
 assert(y>s.stations[6]&&y<B.exitStation-B.clearOpening/2)
}
for(const view of ['flight','mess','quarters','guest','clinic','bridge']){
 const svg=crew.render(view)
 assert(!/NaN|undefined|Infinity/.test(svg))
 assert.equal(svg.split('<g ').length,svg.split('</g>').length)
}
assert(crew.render('quarters').includes('2 bunks folded'))
assert.equal(Q.guest.berths,people.guestBerths)
assert.equal(Q.guest.folding,true)
const bunks=chart.guestFit
assert.equal(bunks.heights.length,Q.guest.berths)
close(bunks.station-bunks.length/2,23.4425);close(bunks.station+bunks.length/2,25.6535)
close(bunks.pivot,-5.401);close(bunks.reach,.925)
// Check the hardware through the full 90° swing. Peak rail height occurs
// between end stops, at the angle where the rail passes over the pivot.
let headerGap=Infinity
close(bunks.header,2.336);close(bunks.plinth,.1245);close(bunks.ladder,25.855)
assert(bunks.ladder-.134-.019>bunks.station+bunks.length/2)
for(let j=0;j<=90;j++){
 const p=chart.bunkPose(j/90)
 const clearance=bunks.header-(bunks.heights[1]+p.high)
 headerGap=Math.min(headerGap,clearance)
 assert(clearance>0,`Upper berth touches cabinet at ${j}° travel`)
 assert(bunks.heights[0]+p.low>bunks.plinth)
 assert(bunks.heights[0]+p.high<bunks.heights[1]+p.low)
 assert(Math.abs(bunks.pivot)-p.project(bunks.reach,-.094)>3.711+.36)
}
const [railX,railZ,railRadius]=bunks.rail
assert(bunks.heights[1]+Math.hypot(railX,railZ)+railRadius<bunks.header)
assert.equal(Object.values(Q).filter(q=>q.ensuite).length,3)
assert(!Q.guest.ensuite && Q.wc)
assert.equal(Q.crew.berths,1);assert.equal(Q.crew2.berths,1)
for(const side of [-1,1]){
 const cabins=Object.values(Q).filter(q=>q.side===side).sort((a,b)=>a.fore-b.fore)
 let end=s.extension.fore
 for(const cabin of cabins){
  close(cabin.fore,end);end=cabin.aft
  assert(cabin.door-cabin.clear/2>cabin.fore&&cabin.door+cabin.clear/2<cabin.aft)
  if(cabin.ensuite){
   const [x0,y0,x1,y1]=cabin.ensuite
   close(x0,s.passage/2);close(y0,cabin.fore)
   assert(x0<1.77-.41&&1.77+.41<x1&&x1<beam(y0))
   assert(y1<cabin.door-cabin.clear/2&&y1>y0)
  }
 }
 close(end,s.extension.aft)
}
for(const passage of [1.4,1.6,1.8]){
 for(const bayWidth of [10.9,11.1,11.2]){
 s.passage=passage;s.bayWidth=bayWidth
 assert(valid())
 const main=layout()
 assert.equal(main.length,Object.keys(s.rooms).length)
 assert.equal(s.bow.shoulder,beam(0))
 assert(s.bow.faceWidth>0&&s.bow.faceWidth<2*s.bow.shoulder)
 assert.equal(stern()+s.bow.projection,88.2)
 assert.equal(s.storeStations[0],36)
 assert.equal(s.storeStations.at(-1),59.6)
 for(const store of main.filter(r=>r.id.startsWith('store'))){
  const k=Number(store.id.at(-1))-1,edge=s.storeEdges[k]
  if(k===0){
   assert(Math.abs(store.x)<beam(store.y))
   continue
  }
  assert(edge<beam(s.storeStations[k]))
  if(k===1){
   const risers=main.filter(r=>r.id.startsWith('shaft'+store.id[5]))
   assert.equal(risers.length,2)
   close(store.area+risers.reduce((n,r)=>n+r.area,0),(edge-5.3)*(s.storeStations[2]-s.storeStations[1])+
     (s.storeEdges[2]-5.3)*(s.storeStations[3]-s.storeStations[2]))
  }
  if(k===3){
   const {fore,aft}=s.torchAccess
   assert(fore<s.engineering.torchDoor-.6&&aft>s.engineering.torchDoor+.6)
   assert(store.area>(edge-5.3)*(s.storeStations[k+1]-s.storeStations[k])+5)
   continue
  }
  assert(Math.abs(Math.abs(store.x)-(edge-5.3)/2-5.3)<1e-8)
  if(s.storeStations[k+1]>s.engine.throat-s.engine.length)assert(edge<s.engine.offset-s.engine.diameter/2)
 }
 const ramp=main.find(r=>r.id==='ramp')
 assert(Math.abs(ramp.y+rampRun()/2-rampEnd())<1e-9)
 assert.equal(s.bayElevation-rampDrop(),s.groundElevation)
 assert.equal(stern(),86)
 assert.equal(Math.max(...s.tailProfile.map(([x])=>x)),stern())
 assert.equal(stern()-79.5,6.5)
 assert.deepEqual(s.tailProfile.slice(-4),[[86,-5.1],[86,-3.8],[79.5,-1],[75,-2.5]])
 assert(hull().includes('L'+beam(stern())+' '+stern()))
 assert(beam(65)>beam(71)&&beam(71)>beam(stern()))
 assert((beam(65)-beam(42))/23>2*(beam(42)-beam(29))/13)
 for(const id of ['bay','ramp','cargoP','cargoS'])assert.equal(main.find(r=>r.id===id).elevation,-2.5)
 close(s.bayHeight+s.bayElevation,4.1)
 assert.deepEqual(s.engineering.entrances,['port','stbd'])
 assert(s.engineering.windowCenters.every(x=>Math.abs(x)+s.engineering.windowWidth/2<bayWidth/2))
 assert(Math.abs(Math.hypot(4.5,3.5)-Math.hypot(rampRun(),rampDrop()))<1e-9)
 const machines=main.filter(r=>r.kind==='equipment')
 assert.equal(machines.length,3)
 assert.equal(Math.max(...s.mechanicalDepths.map(([,d])=>d)),s.machinerySpan.top-s.crewHeight)
 assert(machines.every(r=>!('elevation' in r)&&r.span.top-s.crewHeight===3&&r.span.bottom===-3))
 assert.equal(s.landingGear.length,3)
 assert(s.landingGear[0][1]>s.stations[6]&&s.landingGear[0][1]<s.stations[7])
 const stowed=gearPose(0)
 // The inboard panel nests above the horizontal girder. Its opposite
 // folds below it. Keep the hinge eyes clear of both sides of the well.
 assert(stowed.pivot>6.5)
 assert(stowed.hingeOffset>0 && stowed.hingeHeight>0)
 assert(stowed.wellFore>s.stations[10] && stowed.wellAft===s.bayStairs.fore)
 assert(stowed.station-stowed.halfLength>stowed.wellFore+.159)
 assert(stowed.station+stowed.halfLength<stowed.wellAft-.159)
 assert.equal(s.landingGear[1][1],s.landingGear[2][1])
 assert(s.noseGear.halfLength<s.noseGear.wellEdge-.179)
 assert(s.noseGear.wellAft<s.escapePod.station-s.escapePod.length/2)
 assert.equal(s.escapePod.seats,6)
 assert(s.escapePod.station+s.escapePod.length/2<s.stations[7])
 assert(s.escapePod.station+s.escapePod.hatch/2<s.bridge.dais[1])
 assert(s.escapePod.hatch<2*s.bridge.well[0])
 assert.equal(stowed.padAngle,Math.PI/2)
 assert(stowed.wings[0].y-.128>.194 && stowed.wings[1].y+stowed.hingeHeight<2.39)
 assert(gearPose(0,true).x<gearPose(1,true).x)
 let lowest=0
 for(const nose of [false,true]){
  const down=gearPose(1,nose)
  const [width,span]=gearFootprint(nose)
  assert(width*span>=3*(nose?2.8*3.36:2.5*4.12))
  assert.equal(down.padAngle,0)
  assert.equal(down.angle,Math.PI/2)
  assert.equal(down.x,down.pivot)
  assert.equal(down.x,nose?s.landingGear[0][1]:s.landingGear[2][0])
  close(down.y+down.padDrop,-s.groundElevation)
  for(let step=0;step<=1000;step++){
   const p=gearPose(step/1000,nose)
   close(Math.hypot(p.x-p.pivot,p.y-p.depth),down.length)
   assert(p.x>=gearPose(0,nose).x && p.x<=down.x)
   if(nose)assert.equal(p.padAngle,0)
   else assert(p.x+.68<p.wellEdge-.179)
   function clear(x,y){
    assert(x>.1 && y>.194 && y<=-s.groundElevation+1e-8)
    if(nose){
     assert(x>p.wellFore+.159)
     if(x>p.wellAft-.159)assert(y>3)
    }else if(x>=p.wellEdge-.179)assert(y>3)
    lowest=Math.max(lowest,y)
   }
   const w=nose?p.halfPad:p.hingeOffset
   for(const u of [-w,w])for(const v of [p.padDrop-.45,p.padDrop]){
    clear(p.x+u*Math.cos(p.padAngle)-v*Math.sin(p.padAngle),
          p.y+u*Math.sin(p.padAngle)+v*Math.cos(p.padAngle))
   }
   assert.equal(p.wings.length,nose?0:2)
   for(const wing of p.wings){
    close(Math.hypot(wing.x-p.x,wing.y-p.y),Math.hypot(w,p.padDrop-p.hingeHeight))
    const tip=wing.x+wing.side*wing.span,sole=wing.y+p.hingeHeight
    for(const x of [wing.x,tip])for(const y of [sole-.478,sole])clear(x,y)
    if(!step)close(wing.x,p.pivot+p.depth+p.hingeHeight+s.groundElevation)
    if(step===1000){
     close(tip,p.pivot+wing.side*p.halfPad)
     close(sole,-s.groundElevation)
    }
   }
  }
 }
 close(lowest,-s.groundElevation)
 assert(s.landingGear.every(([x,y])=>Math.abs(x)<beam(y)))
 assert.equal(s.landingGear[1][0],-s.landingGear[2][0])
 assert(machines.every(r=>r.panels===undefined))
 const service=main.find(r=>r.id==='service')
 assert(Math.abs(machines.reduce((a,r)=>a+r.area,service.area)-7.6*(s.stations[10]-s.stations[8]))<1e-6)
 const {offset,diameter,length,throat}=s.engine
 for(const sign of [-1,1]){
  const torch=torchPlan(sign)
  const end=throat+s.engine.nozzle,wingEnd=s.hullHalfWidths[6][0]
  assert.equal(Math.max(...torch.vertices.map(v=>v[1])),end)
  close(end-wingEnd,3)
  const lip=torch.vertices.filter(([,y])=>y===end).map(([x])=>Math.abs(x))
  assert.equal(lip.length,2)
  close(Math.max(...lip),offset+s.engine.exitWidth/2)
  close(Math.min(...lip),offset-s.engine.exitWidth/2+s.engine.exitInset)
  assert(end+.42<s.cargoHatches.station)
  for(const [x,y] of torch.vertices){
   if(y<=wingEnd)assert(Math.abs(x)<beam(y))
   else assert(Math.abs(x)>s.hullHalfWidths[7][1] && Math.abs(x)<offset+s.engine.exitWidth/2+.22)
   assert(Math.abs(x-torch.x)<=(y<=throat?diameter:s.engine.exitWidth)/2+1e-8)
  }
 }
 assert(offset+diameter/2<beam(throat-length))
 assert(offset-diameter/2>s.cargoEdge)
 const {fuel,tip}=s
 const duct=y=>beam(y)-fuel.scoopDepth-.13
 assert(10.2+.49*Math.hypot(1,beam(47)-beam(46))<duct(46.8))
 assert(11.25<duct(47.74) && 12.43<duct(49.68))
 assert(fuel.scoopEnd+fuel.clearance<throat-length)
 for(const side of ['P','S']){
  const scoop=main.find(r=>r.id==='scoop'+side)
  const tank=main.find(r=>r.id==='tank'+side+'1')
  assert(scoop.area>22 && scoop.area<22.4)
  for(const [x,y] of tank.vertices)if(y>fuel.scoopStart-fuel.clearance && y<fuel.scoopEnd+fuel.clearance)
   assert(Math.abs(x)+fuel.clearance<=fuel.plantInner+1e-8)
 }
 for(const vertices of [chart.wingCells()[1],chart.wingCells()['1aft']]){
  const ys=vertices.map(v=>v[1])
  assert(Math.max(...ys)<=s.torchAccess.fore-fuel.clearance || Math.min(...ys)>=s.torchAccess.aft+fuel.clearance)
 }
 for(const obj of main.flatMap(r=>r.aftVertices?[r,{id:r.id,vertices:r.aftVertices}]:r.vertices?[r]:[])){
  for(const [j,[x,y]] of obj.vertices.entries()){
   const [u,v]=obj.vertices[(j+1)%obj.vertices.length]
   for(let k=0;k<=100;k++){
    const dist=Math.abs(x+(u-x)*k/100),station=y+(v-y)*k/100
    assert(dist<=beam(station)+1e-8,obj.id+' hull '+station)
    if(station>=throat-length){
     const flare=Math.min(1,Math.max(0,(station-throat)/(s.engine.nozzle-1.38)))
     const radius=diameter/2+flare*(s.engine.exitWidth-diameter)/2
     assert(Math.abs(dist-offset)>=radius+fuel.clearance-1e-7)
    }
    if(station>=tip.front&&station<=tip.base)assert(dist<tip.offset-1)
    assert(dist>(station<=48?8.7:7.25))
   }
  }
 }
 assert(tip.offset+1<beam(tip.front+8) && tip.offset+1<beam(tip.base) && tip.base<throat)
 assert(tip.offset>beam(tip.front))
 assert.equal(tip.front+Math.max(...tip.outline.map(p=>p[1])),tip.base)
 assert(tip.offset+Math.max(...tip.outline.map(p=>p[0]))<beam(65))
 const cfg=s.magazine,mag=main.find(r=>r.id==='magazine')
 // The covers of every pack finish flush with one level deck.
 for(const bay of s.missionBays)close(cfg.roof+bay.rise+.403,s.overhaulDeck[1][1])
 close(s.overhaulDeck[1][1],5.512+s.freight.crownRise)
 for(const port of s.overhauls)assert(port.station-port.length/2>s.overhaulDeck[0][0]&&port.station+port.length/2<s.overhaulDeck[1][0])
 assert.equal(mag.host,'eng')
 assert.equal(mag.kind,'overhead')
 assert(cfg.base>s.crewHeight&&cfg.roof-cfg.base>cfg.missileLength)
 assert.equal(cfg.missileLength,2)
 assert.equal(cfg.doors*cfg.perDoor,36)
 assert.equal(s.compactMagazine.perDoor*s.compactMagazine.doors,16)
 assert.equal(cfg.doors,4)
 // Pack A is centred over engineering. Its aft end passes above the
 // bulkhead and the bay stairs, clear of the hold ceiling.
 assert(cfg.station-cfg.length/2>54.8&&cfg.station<59.6)
 assert(cfg.base+s.missionBays[0].rise>s.bayHeight+s.bayElevation)
 assert(cfg.width>=cfg.doorSpan[0]*2&&cfg.length>=cfg.doorSpan[1]*2)
 assert(cfg.width/2<3.8)
 close(main.find(r=>r.id==='eng').area,7.6*(59.6-54.8))
 for(const side of ['P','S']){
  assert(main.find(r=>r.id==='tip'+side))
  assert.equal(main.filter(r=>r.id.startsWith('tank'+side)).length,2)
  const lock=main.find(r=>r.id==='lock'+side),eva=main.find(r=>r.id==='eva'+side)
  const bank=main.find(r=>r.id==='weapons'+side)
  assert.equal(bank.host,eva.id)
  close(bank.y,37.25)
  assert(Math.abs(bank.x)+.27<beam(bank.y-.9))
  assert(Math.abs(bank.x)-.27>5.3+.9)
  const store=main.find(r=>r.id==='store'+side+1),baylock=main.find(r=>r.id==='baylock'+side)
  close(lock.area+store.area,7*((beam(29)+beam(36))/2-5.3))
  close(eva.area,6*(7.9-5.3))
  close(baylock.area,1.5*(s.bayStairs.fore-s.crossroads.bayLock))
  assert(s.crossroads.lockAft-B.exitStation>1.7&&B.exitStation-s.crossroads.split>1.7)
  assert.equal(main.find(r=>r.id==='cargo'+side).area,(s.cargoEdge-bayWidth/2)*(s.cargoEnd-s.cargoFore))
  assert.equal(Math.abs(main.find(r=>r.id==='engine'+side).x),offset)
 }
 assert(main.every(r=>r.area>0&&s.rooms[r.id]))
 const flight=stairFlight()
 assert.equal(flight.risers*flight.rise,-s.bayElevation)
 assert.equal(flight.axis,'x')
 close(flight.top-flight.bottom,flight.run)
 close(flight.bottom*2,flight.landing)
 close(flight.station,(flight.fore+flight.aft)/2)
 assert(flight.station-flight.width/2>flight.fore&&flight.station+flight.width/2<flight.aft)
 assert(flight.entry-.625>flight.top&&flight.entry+.625<5.3)
 assert.equal(main.find(r=>r.id==='bay').area,bayWidth*14)
 assert(2*s.walkClearance+s.apc[0]<bayWidth && 2*s.walkClearance+s.apc[1]<s.stations.at(-1)-s.bayStairs.aft)
 assert.equal(s.apcStation,(s.bayStairs.aft+s.stations.at(-1))/2)
 assert(s.cargoEnd>s.stations.at(-1) && s.cargoEdge<beam(s.cargoEnd))
 close(s.stations[7]-s.stations[6],7.85)
 assert(B.exitStation>B.well[3])
 assert(B.exitStation+B.clearOpening/2<B.dais[1])
 assert(s.lift.radius<s.lift.station && s.lift.radius+s.lift.station<4)
 assert.equal(s.lift.travel,4.68)
 assert.equal(s.lift.stepProjection,.36)
 assert.equal(s.lift.baseClearance,.18)
 assert.equal(s.lift.stepHeight,.2)
 }
}
// Restore nominal layout before assembling any deliverable.
Object.assign(s,structuredClone(ship))
// The option checks above include the compact magazine. Restore the
// standard sheet controls too, so both export paths use the same footprint.
chart.sheet('main')
const plan=modelPlan()
const magazineArea=plan.areas.find(a=>a.id==='magazine')
close(magazineArea.y,ship.magazine.station)
close(magazineArea.area,ship.magazine.width*ship.magazine.length)
// Every opening is 80 mm longer than its cartridge. Exactly one metre of
// deck separates neighbours.
for(const [i,bay] of ship.missionBays.entries()){
 const area=plan.areas.find(a=>a.id===(i?'magazine'+bay.id:'magazine'))
 close(area.y,bay.station)
 close(area.area,magazineArea.area)
 if(i)close(bay.station-ship.missionBays[i-1].station-ship.magazine.length-.08,1)
}
const aftPack=plan.areas.find(a=>a.id==='magazine'+ship.missionBays.at(-1).id)
assert(aftPack.y-magazineArea.y>ship.magazine.length)
assert(aftPack.y-ship.magazine.length/2>ship.bayStairs.aft)
// The removable tub stops at 74.62 m. Its longest side rails extend
// 331.5 mm further. Leave a 48 mm joint before the fixed stern shield.
const sternJoint=ship.stations.at(-1)-aftPack.y-(ship.magazine.length+.663)/2
assert(sternJoint>=.048 && sternJoint<.049)
const probes=ship.orbital
assert.equal(probes.stations.length,3)
close(probes.envelope.reduce((a,b)=>a*b),2)
assert(probes.travel>probes.setback+probes.envelope[1]/2)
assert(probes.well[1]>probes.envelope[1]&&probes.well[0]>probes.envelope[2])
assert(probes.slide>probes.well[0])
for(const bank of plan.probeBanks){
 const side=bank.id==='probeP'?-1:1
 assert(bank.floor>2.617)
 for(const [n,door] of bank.hatches.entries()){
  const [start,end]=door
  const [x,y]=bank.stowed[n]
  close((start[1]+end[1])/2,y)
  assert(side*x>probes.envelope[0]/2)
  assert(door.every(([xx,v])=>Math.abs(xx)<beam(v)+.16&&side*(xx-x)>probes.envelope[0]/2))
  assert(start[1]>4&&end[1]+probes.slide<(bank.hatches[n+1]?.[0][1]??16))
 }
}
const gates=chart.doorSchedule()
const bridgeDoors=gates.filter(g=>g.id==='bridge')
assert.deepEqual(bridgeDoors.map(d=>[d.x,d.y,d.angle,d.w]),[[-3.8,34.08,90,1.42],[3.8,34.08,90,1.42]])
assert(gates.every(d=>d.y!==s.stations[6]||Math.abs(d.x)-d.w/2>3.8))
assert.deepEqual(s.bridge.screen,[6.72,1.70])
assert.equal(gates.filter(g=>g.id==='eng').length,2)
assert(gates.filter(g=>g.id==='eng').every(d=>Math.abs(d.x)===3.8))
assert.deepEqual(gates.filter(g=>g.id==='bay'&&g.y===s.bayStairs.fore).map(d=>d.x),[-4.55,4.55])
assert.equal(gates.filter(g=>g.id==='bay').length,2)
assert.equal(s.vehicleBays.columns.length,3)
{
 const [,fore,aft]=s.vehicleBays.columns
 const [,foot]=s.vehicleBays.columnFoot
 const {centre,box,transfer,pairs}=s.freight, at=centre.stations.at(-1)
 assert(Math.min(aft-at,at-fore)-(foot+box[1])/2>.30)
 assert(centre.gauge/2 < transfer.bridgeEnd && transfer.wingEnd < (s.bayWidth/2+s.cargoEdge-s.freight.side.gauge)/2)
 assert.deepEqual(pairs.flat().sort(),['C1L','C1M','C1R','C2L','C2M','C2R','P1','P2','P3','S1','S2','S3'])
}
for(const key of ['mech','bike']){
 const {station,x}=s.vehicleBays[key], [a,b]=s.vehicleBays.columns
 assert(station>a+.35&&station<b-.35&&x>s.bayWidth/2+1&&x<s.cargoEdge-1)
}
for(const [id,q] of Object.entries(Q)){
 const doors=gates.filter(g=>g.id===id)
 assert.equal(doors.length,q.ensuite?2:1)
 assert.deepEqual(doors.map(d=>[d.x,d.y,d.w,d.angle]),
   [[q.side*s.passage/2,q.door,q.clear,90],...(q.ensuite?[[q.side*1.77,q.ensuite[3],.82,0]]:[])])
}
const F=stairFlight()
close(F.start,3.8);close(F.end,1.38);close(F.run,2.42);close(F.width,1.18)
close(F.fore,59.6);close(F.station,60.3);close(F.aft,61)
close(F.risers,12);close(F.going,.22);close(F.landing,2.76)
close(s.cargoAccess,73.2)
assert(s.cargoAccess+1<s.stations.at(-1)&&s.cargoAccess-1>s.apcStation+s.apc[1]/2)
for(const side of ['P','S']){
 const door=k=>plan.gates.find(g=>g.id===k+side)
 for(const k of ['bridge','outer','lock'])close(door(k).z,B.exitStation)
 for(const k of ['stair','baylock','fwd','aft'])assert.equal(door(k).travel,'up')
 assert(door('stair').closed && !door('baylock').closed)
 for(const k of ['stair','baylock'])assert.equal(door(k).mate,(k==='stair'?'baylock':'stair')+side)
 assert(door('baylock').z-.23>door('shop').z+door('shop').width/2)
 for(const [k,z] of [['coil',42.4],['drive',48.4],['plant',54.4]])close(door(k).z,z)
 close(door('inner').z,s.crossroads.lockAft)
}
for(const g of plan.gates){
 assert(g.faces.length===2&&g.faces.every(name=>name&&name.length<=18)&&g.faces[0]!==g.faces[1],g.id)
}
for(const {id,y} of plan.areas.filter(a=>a.id.startsWith('cargo'))){
 close(y-(s.cargoEnd-s.cargoFore)/2,s.cargoFore)
 assert(!gates.some(g=>g.id===id&&g.angle===0))
}
const h=s.cargoHatches
close(h.station,s.cargoEnd);close(h.height,6.6);close(h.outer-h.inner,2.8)
close(h.sill,s.bayElevation);close(h.swing,100)
assert.deepEqual(h.pivot,[9.09,81.13])
// Check the deepest frame corner, the sill and the header through the complete
// swing. At full opening even the lowest rib must clear the outer jamb.
let hatchMargin=Infinity
for(const z of [h.sill+.10,0,h.sill+h.height-.035]){
 const reference=chart.hatchPose(0,z)
 for(let j=0;j<=100;j++){
  const {x,y,angle,body,arm}=chart.hatchPose(j/100,z)
  close(angle,j)
  for(const [k,[u,v]] of [...body,...arm].entries()){
   const [a,b]=[...reference.body,...reference.arm][k]
   close(Math.hypot(a-x,b-y),Math.hypot(u-x,v-y))
   assert(u>s.ramp[0]/2&&v>h.station)
   if(j===100)hatchMargin=Math.min(hatchMargin,u-h.outer)
  }
 }
}
assert(hatchMargin>0,`Open hatch crosses loading edge by ${-hatchMargin} m`)
close(chart.hatchOpening(1).margin,hatchMargin)
close(chart.hatchOpening(0).width,0);close(chart.hatchOpening(1).width,h.outer-h.inner)
assert(chart.hatchOpening(.89).margin<0&&chart.hatchOpening(.90).margin>0)
close(s.ramp[0],6.4)
const fin=s.stabilizers
assert(fin.cant>0&&fin.cant<90&&fin.root[0]>s.rampSkinWidth/2)
for(const [i,[t,a,b,r]] of fin.sections.entries()){
 assert(a<b && r>0 && (!i || t>fin.sections[i-1][0]), 'Invalid fin section')
 assert(fin.root[0]+Math.sin(fin.cant*Math.PI/180)*t-r>s.rampSkinWidth/2, 'Tail intrudes on ramp')
}
for(const shut of [false,true]){
 const a=chart.rampActuator(shut)
 assert(a.pin-.205>s.ramp[0]*.5, 'Ram crosses driving lane')
 assert(a.pin+.31<s.cargoHatches.inner, 'Ram intersects freight hold')
 const half=s.rampSkinWidth/2
 assert(half>a.pin+.265 && half<a.pin+.453-.126, 'Pressure skin must cover rams and clear the jamb')
 close(Math.hypot(a.shoe[0]-s.stations.at(-1),a.shoe[1]+s.bayElevation),Math.hypot(4.05,.24))
}
close(chart.rampProjection(true),4.5)
close(chart.rampProjection(false),rampRun())
assert.equal(s.stations.at(-1),75)
assert.equal(s.cargoEnd,80.05)
assert.equal(s.apcStation,68)
const {ties,shoes}=chart.restraints()
assert.equal(ties.filter(t=>t[4]==='cross').length,4)
assert.equal(ties.filter(t=>t[4]==='diagonal').length,4)
assert.equal(ties.filter(t=>t[4]==='clamp').length,4)
assert.equal(shoes.length,4)
for(const [x,y,u,v] of ties){
 for(const [a,b] of [[x,y],[u,v]]){
  assert(Math.abs(a)+s.walkClearance<s.bayWidth/2)
  assert(Math.abs(b)+s.walkClearance<(s.stations.at(-1)-s.bayStairs.aft)/2)
 }
}
for(let i=0;i<=1000;i++){
 const p=chart.liftPose(i*.001)
 assert(!(p.entry>0&&p.exit>0))
 if(p.car>0&&p.car<1)assert(p.entry===0&&p.exit===0&&p.projection===0)
 if(p.step>0||p.exit>0)assert.equal(p.car,1)
 close(p.guide,p.down/2)
 close(p.bottom,Math.min(-s.lift.keelDepth,p.floor-.18))
 assert(p.sleeve/2<=s.lift.sleeveLength-.2)
 assert(p.down-s.lift.cabinHeight+.12<=s.lift.keelDepth+p.sleeve)
}
close(chart.liftPose(0).bottom,-1.453)
const low=chart.liftPose(1)
close(low.sleeve,.885)
close(low.bottom,-4.82);close(low.floor,-4.64);close(low.tread,-4.8);close(low.projection,.36)
const artwork={
 ...Object.fromEntries(Object.entries(chart.sheetViews).map(([view,[name]])=>[name,[view]])),
 ...chart.sheetPresets
}
delete artwork.armament
function checkSheet(svg,name){
 assert(!/(?:NaN|undefined|Infinity)/.test(svg),name+' has an invalid dimension')
 assert.equal(svg.match(/<g\b/g)?.length,svg.match(/<\/g>/g)?.length,name+' has unbalanced groups')
 assert(!/(?:width|height| r)="-/.test(svg),name+' has a negative size')
 assert(!/4\.94 m|87\.70 m|30\.08 m|6\.70 × 1\.675 m|73\.25 m|5 stations|4 berths/.test(svg),name+' has a superseded specification')
}
const sheets={}
for(const [name,args] of Object.entries(artwork)){
 const svg=chart.sheet(...args)
 checkSheet(svg,name);sheets[name]=svg
}
for(const gear of [0,.22,.5,.6,.8,1])checkSheet(chart.sheet('gear',{gear}),'gear sequence')
for(const isNose of [true,false]){
 const size=gearFootprint(isNose).map(v=>v.toFixed(2)).join(' × ')+' m'
 assert(sheets.gear.includes(size)&&sheets['gear-stowed'].includes(size))
}
for(const down of [0,.09,.52,.828,.917,1])checkSheet(chart.sheet('lift',{down}),'lift sequence')
assert(!sheets.bridge.includes('data-id="bay"'))
assert(sheets.bridge.includes('6.72 × 1.70 m'))
assert(sheets.bridge.includes('Four jump seats folded')&&sheets['bridge-seats'].includes('Four jump seats deployed'))
assert(sheets.workshop.includes('SEATS   /   FOLDED')&&sheets['workshop-seats'].includes('SEATS   /   DEPLOYED'))
assert(sheets.quarters.includes('Water recovery'))
assert.equal(sheets.guest.split('class="berth-tray"').length-1,people.guestBerths)
assert.equal(sheets['guest-night'].split('class="berth-tray"').length-1,people.guestBerths)
assert(sheets['guest-turning'].includes('45° above horizontal')&&sheets['side-night'].includes('Bunks down'))
assert(sheets['main-stowed'].includes('Car at deck'))
assert(sheets.guest.includes('Office configuration')&&sheets['guest-night'].includes('Two guest berths'))
assert.equal(sheets.loading.split('class="clear-freight-route"').length-1,2)
assert(!chart.sheet('loading',{hatches:.89}).includes('class="clear-freight-route"'))
assert(sheets.loading.includes('Hatches open 100°')&&sheets['loading-closed'].includes('Both freight hatches sealed'))
assert(sheets['loading-turning'].includes('Hatches in transit    /    52°'))
assert.equal(sheets.bridge.split('class="jump-seat"').length-1,people.jumpSeats)
assert.equal(sheets.workshop.split('class="crash-seat"').length-1,people.workshopSeats)
const pockets=s.freight.side.stations.length*2+s.freight.centre.stations.length*s.freight.centre.lanes.length
assert.equal(pockets*s.freight.tiers,24)
for(const sheet of [sheets.main,sheets['vehicle-bay']]){
 const stacks=[...sheet.matchAll(/class="freight-stack" data-slot="(\w+)" data-tiers="2"/g)]
 assert.deepEqual(stacks.map(m=>m[1]).sort(),['P2','S2'])
 const vehicles=[...sheet.matchAll(/class="vehicle-saddle" data-slot="(\w+)"/g)]
 assert.deepEqual(vehicles.map(m=>m[1]).sort(),s.vehicleBays.slots)
 assert.equal(sheet.split('class="bay-column"').length-1,s.vehicleBays.columns.length*2)
 const clear=pockets-stacks.length-vehicles.length
 assert.equal(sheet.split('class="freight-pocket"').length-1,clear)
 assert.equal(sheet.split('class="deck-lock"').length-1,clear*4)
}
assert.equal(sheets.loading.split('class="freight-stack"').length-1,pockets)
for(const id of ['loading','loading-turning','loading-closed']){
 assert(sheets[id].includes('RAMP RAISED')&&sheets[id].includes('class="cross-transfer"'))
 assert(!sheets[id].includes('powered-sled'))
}
assert(!sheets.loading.includes('vehicle-saddle'))
assert.equal(s.cargoEnd-s.cargoFore,20.25)
assert.equal(s.stations.at(-1)-F.aft,14)
// The screened bed and the water share volume. Verify every fitted vessel
// against the reference fractions before checking the rounded plate totals.
{
 const {cells,bedFraction,packing,pelletKgM3,waterFill,waterKgM3}=register
 assert.deepEqual([bedFraction,packing,pelletKgM3,waterFill,waterKgM3],[.5,.60,1700,.98,998.2])
 assert.equal(s.fuel.storage.layout,'floodedPelletBed')
 assert.equal(s.fuel.storage.potableIsolated,true)
 const byId=new Map(cells.map(c=>[c.id,c]))
 for(const c of cells){
  const fresh=c.id.startsWith('W')
  assert.equal(c.kind,fresh?'fresh':'combined',c.id)
  assert(c.volume>c.occupied&&c.occupied>0&&c.low<c.high,c.id)
  close(c.bed,c.volume*(fresh?0:bedFraction))
  close(c.solid,c.bed*packing)
  close(c.pores,c.bed-c.solid)
  close(c.water,(fresh?c.volume:c.bed)*waterFill)
  close(c.freeWater,c.water-c.pores)
  close(c.occupied,c.solid+c.water)
  close(c.margin,c.volume-c.occupied)
  close(c.solid+c.pores+c.freeWater+c.margin,c.volume)
  close(c.carbonKg,c.solid*pelletKgM3)
  close(c.waterKg,c.water*waterKgM3)
  close(c.massKg,c.carbonKg+c.waterKg)
  if(c.id.endsWith('P')){
   const mate=byId.get(c.id.slice(0,-1)+'S')
   assert.equal(c.kind,mate.kind,c.id)
   close(c.volume,mate.volume)
  }
  const fore=Math.min(...c.polygon.map(([,y])=>y))
  assert.equal(c.bank==='Fixed tail',fore>s.stations.at(-1),c.id)
  const mark='data-id="'+c.id+'" data-service="'+c.kind+'"'
  assert.equal(sheets.tankage.split(mark).length-1,c.zone==='wing'?2:1,c.id)
 }
 for(const [bank,n] of [['Upper hull',46],['Lower hull',33],['Wings',34],['Fixed tail',24],['Fresh water',6]]){
  assert.equal(cells.filter(c=>c.bank===bank).length,n,bank)
 }
 const sum=(items,key)=>items.reduce((n,c)=>n+c[key],0)
 const both=cells.filter(c=>c.kind==='combined'),crew=cells.filter(c=>c.kind==='fresh')
 assert.equal(both.length,137)
 assert.equal(crew.length,6)
 const expected={volume:1116.124437,solid:334.837331,pores:223.224887,freeWater:323.676087,water:546.900974,margin:234.386132}
 for(const [field,value] of Object.entries(expected))assert.equal(+sum(both,field).toFixed(6),value,field)
 for(const [field,tonnes] of [['carbonKg',569.223463],['waterKg',545.916552],['massKg',1115.140015]]){
  assert.equal(+(sum(both,field)/1000).toFixed(6),tonnes,field)
 }
 assert.equal(+sum(crew,'volume').toFixed(6),27.684251)
 assert.equal(+sum(crew,'water').toFixed(6),27.130566)
 assert.equal(Math.round(sum(cells,'water')*1000),574032)
 const flight=chart.tankPerformance()
 assert.equal(flight.thrust,200)
 assert.equal(flight.dryTonnes,1000)
 assert.equal(+flight.g.toFixed(6),9.642068)
 assert.equal(+flight.gWithWater.toFixed(6),9.520174)
 for(const value of ['Fixed tail','60% packing','98% fill','30% GRAPHITE','20% PORE WATER','29% FREE WATER','21% MARGIN',
  '1,700 kg/m³','998.2 kg/m³','569.223','545.917','1,116.124','1,115.140','27,131 L','574,032 L','2,115.140 t','2,142.222 t','9.642 g','9.520 g']){
  assert(sheets.tankage.includes(value),value+' missing from tankage plate')
 }
 for(const tank of ['F01P','A01S','T12C','K01C','W01C']){
  const selected=chart.sheet('tankage',{tank})
  checkSheet(selected,tank)
  assert.equal(selected.split('aria-current="true"').length-1,byId.get(tank).zone==='wing'?2:1,tank)
  assert(selected.includes('>'+tank+'   /   '),tank)
 }
 const open=chart.sheet('refuel',{ports:['fuelP','fuelS']})
 checkSheet(open,'open fuel covers')
 for(const [mark,service] of [['P 01','DRY CARBON'],['S 02','TORCH WATER']]){
  assert(open.includes('>FUEL    /    '+mark+'<')&&open.includes('>'+service+'<'))
  assert(!sheets.refuel.includes('>'+service+'<'))
 }
 assert(sheets.scoops.includes('methane cracking')&&sheets.scoops.includes('Hydrogen'))
}
assert(sheets.airframe.includes('45.61 m over fittings')&&sheets.airframe.includes('0.88 m above bearing'))
assert(sheets.airframe.includes('ROOF LIFT   /   DR-01')&&sheets.airframe.includes('WINGTIP OPTICS'))
assert(sheets.refuel.includes('data-gate="fuelP"')&&sheets.refuel.includes('data-gate="fuelS"'))
for(const ports of [s.fuelPorts,s.reactantPorts])assert(ports.slide>ports.length/2&&ports.setback>.017)
for(const id of ['reactS','reactP']){
 const open=chart.sheet('refuel',{ports:[id]})
 checkSheet(open,'Diamond rod '+id)
 assert(open.includes('data-gate="'+id+'" data-open="1"'))
 assert(sheets.refuel.includes('data-gate="'+id+'" data-open="0"'))
}
assert(sheets.lounge.includes('3.20 × 1.20 m')&&sheets.lounge.includes('Nameplate'))
assert(sheets.clinic.includes('Autodoctor')&&sheets.clinic.includes('Scan arch'))
assert(sheets['vehicle-bay'].includes('id="survey-apc"'))
assert(sheets.lift.includes('Underside   −4.82 m')&&sheets.lift.includes('Floor   −4.64 m'))
assert(sheets.lift.includes('Step   +20 cm')&&sheets.lift.includes('36 cm towards the bow'))
assert(sheets['lift-stowed'].includes('At crew deck'))
assert.equal(sheets['escape-pod'].split('class="rescue-seat"').length-1,6)
assert.equal(sheets['launch-deck'].split('class="probe-unit"').length-1,6)
assert.equal(sheets['launch-deck'].split('class="quad-unit"').length-1,8)
assert(sheets.side.includes('72 cells')&&sheets['side-compact'].includes('16 cells'))
assert(sheets.side.includes('Ramp lowered')&&sheets['side-stowed'].includes('Ramp raised'))
function publish(file,data){
 // Write through a sibling so the web viewer and the modelling jobs always
 // read a complete document. Preserve timestamps of unchanged outputs.
 const bytes=Buffer.from(data)
 if(fs.existsSync(file)&&bytes.equals(fs.readFileSync(file)))return false
 const temp=file+'.'+process.pid+'.tmp'
 try{fs.writeFileSync(temp,bytes,{mode:0o600});fs.renameSync(temp,file)}
 finally{if(fs.existsSync(temp))fs.unlinkSync(temp)}
 return true
}
// A self-contained, narrow version for embedding. It uses the same layer
// controls, in-memory selection and rendering code as the full editor.
function atlas(source){
 const style=`<style>
 *{box-sizing:border-box}
 [hidden],header,aside,nav h2,nav button span,nav button{display:none!important}
 body{margin:0}main{width:100%;color:var(--foreground);font:13px/1.4 var(--font-sans)}
 button,select{cursor:pointer;color:var(--foreground);background:var(--secondary);border:1px solid var(--border);border-radius:var(--radius);font:inherit;padding:6px 9px;min-width:0;white-space:nowrap}
 button:hover,button.on{background:var(--accent);color:var(--accent-foreground);border-color:var(--ring)}
 button:disabled{opacity:.4;cursor:default}
 button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid var(--ring);outline-offset:1px}
 nav{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin:0 0 7px}
 nav button:is(#d0,#d1,#command,#mess,#lift,#side,#quarters,#guest,#workshop,#loading){display:block!important;padding:6px 2px;font-size:12px}
 .tools,#mode,#zoomControls,.adjust{display:flex;gap:5px;align-items:center;flex-wrap:wrap}
 .tools{margin-bottom:7px}
 #viewSelect{flex:1 1 135px;max-width:212px}
 #tankPicker{max-width:100%}
 #mode{flex:1 1 auto}
 #mode:not(:has(>:not([hidden]))){display:none}
 #zoomControls{margin-left:auto}#zoomControls button{font-size:15px;line-height:18px;min-width:32px}
 #tankCSV{font:12px var(--font-mono);color:var(--foreground);white-space:nowrap}
 #zoomPct,small{font:11px var(--font-mono);color:var(--muted-foreground)}
 .adjust{flex-wrap:nowrap;flex:1}input{flex:1;min-width:45px;width:98px}
 #plan{display:block;width:100%;border-radius:var(--radius);touch-action:pan-y;cursor:grab;user-select:none}
 #plan.zoomed{touch-action:none}#plan:active{cursor:grabbing}#plan text{pointer-events:none}
 #plan .room text{pointer-events:painted}.room,.sheet-gate{cursor:pointer}.room:hover,.sheet-gate:hover{filter:brightness(1.25)}
 #key{margin:8px 0 0;color:var(--muted-foreground);font-size:12px}
 @media(max-width:665px){
  nav{grid-template-columns:repeat(3,minmax(0,1fr))}nav button#mess{display:none!important}.tools{font-size:12px}
  #mode{order:3;flex:1 0 100%;justify-content:center}
  #mode button{padding:6px}#viewSelect{max-width:none}
 }
 @media(max-width:395px){#zoomPct{display:none}}
 @media(max-width:330px){nav{grid-template-columns:repeat(2,minmax(0,1fr))}nav button#mess{display:block!important}#viewSelect{flex-basis:100%}}
 </style>`
 const inline=source.replace(/<style>[\s\S]*?<\/style>/,style)
  .replace(/<header>[\s\S]*?<\/header>/,'<span id="title" hidden></span>')
  .replace('<div id="key">','<div id="key" data-summary role="status">')
 assert(inline.includes('data-summary role="status"'))
 new Function(inline.match(/<script>([\s\S]+?)<\/script>/)[1])
 return inline
}
if(process.argv.includes('--check')){
 assert(fs.existsSync(tablePath)&&fs.readFileSync(tablePath).equals(tankLayout),
  'Tank picking data is out of date. Run node build.mjs --plan-only.')
 console.log('Plan checks passed for '+Object.keys(sheets).length+' sheets · '+plan.gates.length+' gates')
 process.exit(0)
}
if(process.argv.includes('--sheets') || process.argv.includes('--vectors')){
 fs.mkdirSync('renders/sheets',{recursive:true})
 publish('renders/sheets/tankage.csv',tankCSV)
 publish('renders/sheets/atlas.html',atlas(html))
 for(const [name,svg] of Object.entries(sheets)){
  const base='renders/sheets/'+name
  const fresh=fs.existsSync(base+'.svg')&&fs.existsSync(base+'.png')&&fs.statSync(base+'.png').mtimeMs>=fs.statSync(base+'.svg').mtimeMs
  const updated=publish(base+'.svg',svg)
  if(process.argv.includes('--sheets') && (updated||!fresh)){
   const png=execFileSync('rsvg-convert',['--format=png'],{input:svg,maxBuffer:32*1024*1024})
   assert.equal(png.readUInt32BE(16),2880)
   publish(base+'.png',png)
  }
 }
}
publish(tablePath,tankLayout)
publish('model/plan.json',JSON.stringify(plan,null,1)+'\n')
publish('index.html',html)
console.log('Guest berth minimum header clearance · '+(headerGap*1000).toFixed(1)+' mm')
console.log('Open cargo hatch minimum frame clearance · '+(hatchMargin*1000).toFixed(1)+' mm')
console.log('Intrepid · '+Object.keys(chart.sheetViews).length+' views, '+plan.areas.length+' elements, '+Object.keys(sheets).length+' verified sheets'+(process.argv.includes('--sheets')?' · SVG + PNG published':''))
