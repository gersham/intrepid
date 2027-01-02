// Bundle with esbuild --bundle --platform=node --format=esm and run in viewer/.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Texture, Vector3} from 'three'
import {bindShip,meta} from './model.js'
import {makeTankCut} from './stage/tanks.js'
import {byId} from './presets.js'
import {vessels,vesselAt,vesselFor} from './tanks.js'
import {viewHash,viewRoute} from './routes.js'
import {fitPack} from './control/mission.js'
import {commandGate} from './control/gates.js'
import {onboardFeeds} from './feeds.js'
import spec from '../ship.json' with {type:'json'}

test('all installed vessel corners, mirrored banks and selection links agree',()=>{
  const code={A:'attictanks',K:'keeltanks',W:'water',F:'wingtanks',T:'tailtanks'}
  const all=byId.get('tankage')
  assert.equal(vessels.length,143)
  for(const cell of vessels){
    const view=byId.get(code[cell.id[0]])
    assert.equal(vesselFor(view,cell.id),cell)
    for(const v of [view,all]){
      assert.equal(viewRoute(viewHash(v,{tank:cell.id})).pose.tank,cell.id)
      for(const row of cell.loft)for(let j=1;j<row.length;j+=2){
        const at=new Vector3(row[j]/1000,row[j+1]/1000,row[0]/1000)
        assert.equal(vesselAt(v,at)?.id,cell.id)
      }
    }
  }
  assert.equal(vesselAt(all,new Vector3(0,12,45)),undefined)
  for(const hash of ['#bridge?tank=A23C','#water?tank=A23C','#tankage?tank=bogus'])
    assert.equal(viewRoute(hash).pose.tank,undefined)
})

function shipFixture(){
 const ship=new Group()
 for(const name of Object.keys(meta.groups)) {
   const o=new Group()
   o.name=name
   const config=[...meta.fieldRig,...meta.loadRig,...meta.roof,...meta.lock,...meta.mechanisms,...meta.landing,...meta.doors,...(meta.deployment?.cargo||[]),...(meta.deployment?.cabin||[])].find(d=>d.name===name)
   o.position.fromArray(config?.pivot||[0,0,0])
   if(['seat','upper','spreader'].includes(config?.role)){
     const heads=new InstancedMesh(undefined,undefined,4)
     const [dx,dz]=spec.freight.fittings.map(value=>value/2)
     heads.userData.twistHead=true
     for(let i=0;i<4;i++)heads.setMatrixAt(i,new Matrix4().makeTranslation(i&1?dx:-dx,0,i&2?dz:-dz))
     o.add(heads)
   }
   ship.add(o)
 }
 return ship
}

test('tank inspection isolates the requested bank for one draw and preserves shared finishes and moving fittings',()=>{
 const ship=shipFixture()
 const lid=ship.getObjectByName(meta.doors[0].name)
 const stowed=ship.getObjectByName(meta.gates[0].name)
 stowed.visible=false
 const hull=ship.getObjectByName(Object.keys(meta.groups).find(name=>meta.groups[name]==='Airframe / Hull'))
 const paint=new MeshBasicMaterial()
 const plate=new Mesh(undefined,paint)
 hull.add(plate)
 const groups={tailtanks:'Fixed tail',attictanks:'Upper hull',keeltanks:'Lower hull',wingtanks:'Wings',water:'Fresh water'}
 const banks=Object.entries(groups).map(([id,suffix])=>{
   const node=new Group()
   node.userData.section='Machinery / Tanks / '+suffix
   node.add(new Mesh(undefined,paint))
   ship.add(node)
   return {id,node}
 })
 const cut=makeTankCut(ship,meta)
 for(const id of ['tankage',...Object.keys(groups),'tankage']){
   const p=byId.get(id)
   cut.render(p,p.section,()=>{
     for(const bank of banks){
       assert.equal(bank.node.visible,id==='tankage'||bank.id===id,id+' / '+bank.id)
       assert.equal(bank.node.children[0].material,paint)
     }
     assert.equal(lid.visible,false)
     assert.equal(stowed.visible,false)
     assert.equal(hull.visible,id!=='keeltanks')
     if(hull.visible){
       assert.notEqual(plate.material,paint)
       assert.equal(plate.material.clippingPlanes[0].constant,p.hullCut)
     }
   })
   assert.ok(hull.visible&&lid.visible&&!stowed.visible&&banks.every(b=>b.node.visible))
   assert.equal(plate.material,paint)
 }
 const replacement=new MeshBasicMaterial()
 plate.material=replacement
 assert.throws(()=>cut.render(byId.get('water'),-1,()=>{
   assert.equal(plate.material.clippingPlanes[0].constant,-1)
   const m=ship.getObjectByName('Tank locator')
   assert.ok(m.isMesh)
   assert.equal(m.geometry.attributes.position.count,32)
   assert.equal(m.material.clippingPlanes[0].constant,-1)
   throw Error('draw failed')
 },'W01C'),/draw failed/)
 assert.equal(ship.getObjectByName('Tank locator'),undefined)
 assert.ok(hull.visible&&lid.visible&&!stowed.visible&&banks.every(b=>b.node.visible))
 assert.equal(plate.material,replacement)
 cut.dispose()
})

test('tank focus sees through omitted covers without operating them, then normal picking resumes',()=>{
 const ship=shipFixture(), state={id:'water',mode:'cutaway',section:-.05}
 const model=bindShip(ship,state)
 const lid=model.doors[0].node
 lid.position.set(0,-.5,1)
 const panel=new Mesh(new PlaneGeometry(2,2))
 lid.add(panel)
 const fresh=new Mesh(new PlaneGeometry(2,2))
 fresh.position.set(0,-.5,0)
 ship.add(fresh)
 model.areas.push({node:fresh,group:'Machinery / Tanks / Fresh water'})
 ship.updateMatrixWorld()
 const camera=new PerspectiveCamera(50,1,.067,100)
 camera.position.set(0,-.5,3)
 camera.updateMatrixWorld()
 const canvas={getBoundingClientRect:()=>({left:0,top:0,width:2,height:2})}
 const hit=()=>model.rayHit({clientX:1,clientY:1},camera,canvas)
 assert.equal(hit().object,fresh)
 assert.equal(model.pickGate(null,camera,canvas,{object:panel}),null)
 state.section=-1
 assert.equal(hit(),undefined)
 state.id='keeltanks'
 state.section=-.05
 assert.equal(hit(),undefined)
 state.id='section'
 assert.equal(hit().object,panel)
 assert.equal(model.pickGate(null,camera,canvas,hit()),'lid1')
})

test('external landing matches the deck height, doors interlock and the lift reverses cleanly',()=>{
 const ship=shipFixture()
 const state={doors:false,landed:false,lift:false}
 const model=bindShip(ship,state)
 assert.equal(model.arms.length,117)
 assert.equal(model.lock.length,13)
 const car=model.lock.find(e=>meta.groups[e.name].endsWith('Pressure car'))
 const tread=model.lock.find(e=>e.action==='step')
 const named=suffix=>model.lock.find(e=>meta.groups[e.name].endsWith(suffix))
 const base=named('Hull shoe'),inner=named('Lower sleeve'),outer=named('Upper sleeve')
 const button=model.lock.find(e=>e.button)
 assert.ok(car&&tread&&base&&inner&&outer&&button)
 model.update(.01,state)
 assert.equal(state.lockHeight,0)
 state.landed=state.lift=true
 for(let j=0;j<170;j++){
  model.update(.05,state)
  for(const e of model.lock) {
   if(state.lockProgress>.15 && e.action==='close' && e.angle)assert.ok(Math.abs(e.node.rotation.y-e.angle)<1e-5)
   if(state.lockProgress<.851 && e.action==='open')assert.equal(Math.abs(e.node.rotation.y),0)
   assert.ok(e.node.position.y>=-spec.lift.travel-.00001)
  }
  const {keelDepth,collarSeat,travel,baseClearance,sleeveLength}=spec.lift
  const soleZ=Math.min(-keelDepth,spec.groundElevation+travel+baseClearance-state.lockHeight)
  assert.ok(Math.abs(base.node.position.y-keelDepth-soleZ)<1e-5)
  assert.equal(base.node.position.y,tread.node.position.y)
  assert.equal(car.node.position.y,button.node.position.y)
  assert.equal(inner.node.position.y,outer.node.position.y*2)
  assert.ok(Math.abs(inner.node.position.y+Math.max(0,state.lockHeight-keelDepth-collarSeat))<1e-5)
  assert.ok(sleeveLength+outer.node.position.y>.2)
  if(state.lockProgress<.819)assert.equal(tread.node.position.z,0)
 }
 assert.ok(Math.abs(car.node.position.y+spec.lift.travel)<1e-6)
 assert.ok(Math.abs(tread.node.position.z+.513)<1e-5)
 for(const e of model.arms) {
  if(e.angle)assert.ok(Math.abs(e.node.rotation[e.axis]-e.angle)<1e-5)
  if(e.delta)assert.ok(e.node.position.distanceTo(new Vector3(...e.pivot).add(new Vector3(...e.delta)))<1e-5)
 }
 for(const [x,z] of spec.landingGear.slice(1)){
  for(const sign of [-1,1]){
   const name=(x<0?'Port':'Starboard')+(sign<0?' inboard':' outboard')
   const wing=model.arms.find(e=>meta.groups[e.name]==='Airframe / Landing gear / '+name)
   const hinge=new Vector3(x+Math.sign(x)*sign*spec.mainGear.hingeOffset,
     spec.groundElevation+spec.mainGear.hingeHeight,z)
   assert.ok(wing?.node.position.distanceTo(hinge)<1e-5,name)
  }
 }
 const leaf=model.arms.find(e=>e.leaf)
 const rod=model.arms.find(e=>e.stroke===1)
 const flap=model.arms.find(e=>e.flap)
 const head=new Vector3(...leaf.head)
 const shoe=new Vector3(0,leaf.shoe[1],leaf.shoe[0])
 const stowed=shoe.clone().applyAxisAngle(new Vector3(1,0,0),-leaf.stow).add(leaf.node.position).sub(head)
 assert.ok(stowed.length()>2.9)
 state.ramp=false
 for(let j=0;j<220;j++) {
   if(j===61)state.ramp=true
   if(j===81)state.ramp=false
   model.update(.05,state)
   const pin=shoe.clone().applyAxisAngle(new Vector3(1,0,0),leaf.node.rotation.x-leaf.stow).add(leaf.node.position)
   const nose=stowed.clone().applyQuaternion(rod.node.quaternion).add(rod.node.position)
   assert.ok(nose.distanceTo(pin)<.00005,'Rod pin must agree with deck clevis')
   const knuckle=new Vector3(0,flap.up,flap.along).applyAxisAngle(new Vector3(1,0,0),leaf.node.rotation.x-leaf.stow).add(leaf.node.position)
   assert.ok(knuckle.distanceTo(flap.node.position)<1e-5,'Toe plate must stay on its pin')
   const swing=flap.node.rotation.x-leaf.node.rotation.x,eased=state.rampProgress**2*(3-2*state.rampProgress)
   assert.ok(swing>=0&&swing<=flap.fold+1e-9&&(eased>flap.start||swing===0),'Toe plate stays folded until the leaf is half way down')
 }
 assert.equal(state.rampProgress,0)
 state.lift=false
 for(let j=0;j<61;j++)model.update(.05,state)
 const y=car.node.position.y
 state.lift=true
 model.update(.05,state)
 assert.ok(car.node.position.y<y&&car.node.position.y>y-.106)
 state.landed=false
 model.update(.05,state)
 for(const e of [...model.lock,...model.arms]){
  assert.ok(e.node.position.distanceTo(new Vector3(...e.pivot))<1e-6)
  assert.ok(Math.abs(e.node.quaternion.w-1)<.00001)
 }
})

test('motion feeds reuse UV transforms, pause away from the room and restore their stills',()=>{
 const ship=new Group(),vid=[]
 const doc=Object.assign(new EventTarget(),{hidden:false,createElement(){
  const v={setAttribute(){},removeAttribute(){},canPlayType(){return 'probably'},
  play(){this.playing=true;this.onplaying?.();return Promise.resolve()},pause(){this.playing=false},load(){}}
  vid.push(v);return v
 }})
 const materials=['horizon','panorama'].map(name=>{
  const map=new Texture()
  map.flipY=false
  map.repeat.set(.81,.74);map.offset.set(.08,.012)
  const m=new MeshBasicMaterial({name:'lcd.'+name,map})
  ship.add(new Mesh(undefined,m))
  return m
 })
 const stills=materials.map(m=>m.map)
 const feeds=onboardFeeds(ship,doc)
 const walk=z=>feeds.update({mode:'walk',position:[0,1.56,z]})
 walk(64)
 assert.equal(vid.length,0)
 walk(13)
 assert.ok(vid[0].playing&&vid[0].loop&&vid[0].muted)
 assert.ok(materials[0].map.isVideoTexture)
 assert.equal(materials[0].map.flipY,false)
 assert.ok(materials[0].map.matrix.equals(stills[0].matrix))
 walk(30)
 assert.ok(!vid[0].playing&&vid[1].playing)
 assert.ok(vid[1].src.endsWith('Intrepid-panorama-loop.mp4'))
 doc.hidden=true
 doc.dispatchEvent(new Event('visibilitychange'))
 assert.ok(!vid[1].playing)
 doc.hidden=false
 walk(30)
 assert.ok(vid[1].playing)
 vid[1].onerror()
 assert.equal(materials[1].map,stills[1])
 feeds.dispose()
 assert.ok(vid.every(v=>!v.playing))
 materials.forEach((m,i)=>assert.equal(m.map,stills[i]))
})

test('all ten refit hinges use their physical pivots, reverse in place and stow independently',()=>{
 const state={landed:true,lift:false,ramp:false,doors:false,cargo:false,bridgeSeats:false,shopSeats:false,bunks:false}
 const model=bindShip(shipFixture(),state)
 const banks={
   cargo:model.cargo,
   bunks:model.cabin.filter(e=>e.kind==='bunks'),
   bridgeSeats:model.cabin.filter(e=>e.kind==='bridgeSeats'),
   shopSeats:model.cabin.filter(e=>e.kind==='shopSeats')
 }
 assert.deepEqual(Object.values(banks).map(b=>b.length),[2,spec.crew.guestBerths,spec.crew.jumpSeats,spec.crew.workshopSeats])
 const members=Object.values(banks).flat()
 assert.equal(new Set(members.map(e=>e.node)).size,10)
 for(const hatch of banks.cargo){
   assert.equal(hatch.axis,'y')
   const side=Math.sign(hatch.pivot[0])
   assert.deepEqual([side*hatch.pivot[0],hatch.pivot[2]],spec.cargoHatches.pivot)
   assert.ok(Math.abs(hatch.angle*180/Math.PI-side*spec.cargoHatches.swing)<1e-7)
 }
 for(const e of banks.bunks)assert.ok(e.axis==='z'&&Math.abs(e.angle+Math.PI/2)<1e-7)
 const advance=(frames,only)=>{
   for(let i=0;i<frames;i++){
     model.update(1/60,state)
     for(const [key,items] of Object.entries(banks)){
       const fraction=state.pose[key]
       assert.ok(fraction>=0&&fraction<=1)
       if(only&&key!==only)assert.equal(fraction,0)
       for(const e of items){
         assert.ok(e.node.position.distanceTo(new Vector3(...e.pivot))<1e-6)
         assert.ok(Math.abs(e.node.rotation[e.axis]-fraction*e.angle)<1e-6)
       }
     }
   }
 }
 advance(1)
 for(const key of Object.keys(banks)){
   state[key]=true
   advance(33,key)
   const mid=state.pose[key]
   assert.ok(mid>0&&mid<1)
   state[key]=false
   advance(1,key)
   assert.ok(state.pose[key]<mid&&state.pose[key]>mid-.025)
   state[key]=true
   advance(1,key)
   assert.ok(Math.abs(state.pose[key]-mid)<1e-8)
   advance(245,key)
   assert.equal(state.pose[key],1)
   state[key]=false
   advance(245,key)
   assert.equal(state.pose[key],0)
 }
 Object.keys(banks).forEach(k=>state[k]=true)
 advance(240)
 state.landed=false
 advance(2)
 assert.deepEqual(state.pose,{scoops:0,cargo:0,bunks:1,bridgeSeats:1,shopSeats:1})
})

test('scoop shutters react to air, reverse continuously and stay sealed on the ground',()=>{
 const state={environment:'moon',landed:false}
 const model=bindShip(shipFixture(),state)
 const tick=dt=>model.update(dt,state)
 tick(0)
 assert.equal(model.scoops.length,12)
 assert.equal(state.pose.scoops,0)
 state.environment='atmosphere'
 tick(.56)
 const partial=state.pose.scoops
 assert(partial>0&&partial<1)
 for(const {node,setback} of model.scoops){
   assert(setback>0 && node.position.z>0 && node.position.z<=setback)
   assert(Math.abs(node.position.y)<1e-8)
 }
 state.environment='deep'
 tick(.01)
 assert(state.pose.scoops<partial&&state.pose.scoops>partial-.02)
 state.environment='jovian'
 tick(.01)
 assert(Math.abs(state.pose.scoops-partial)<1e-8)
 tick(2)
 for(const e of model.scoops){
  assert(Math.abs(e.node.position.y-e.delta)<1e-8)
  assert(Math.abs(e.node.position.z-e.setback)<1e-8)
  assert(Math.abs(e.node.position.x-e.inboard)<1e-8)
 }
 state.landed=true
 tick(1.7)
 assert.equal(state.pose.scoops,0)
 for(const e of model.scoops)assert(e.node.position.length()<1e-8)
 const entry={environment:'jovian'}
 bindShip(shipFixture(),entry).update(0,entry)
 assert.equal(entry.pose.scoops,1)
})

for(const id of ['fuelS','reactP'])test(id+' retracts into its sleeve and returns along the same path',()=>{
 const state={landed:true,doors:false,lift:false}
 const model=bindShip(shipFixture(),state),f={...spec.fuelPorts,...(id==='reactP'?spec.reactantPorts:{})}
 model.update(.01,state)
 assert.equal(model.fuel.length,8)
 const g=state.gateIndex[id]
 g.open=true
 for(const p of [.1,f.release,.5,.77,1,.77,.5,f.release,.1,0]){
   g.open=p>g.time
   model.update(Math.abs(p-g.time)*f.duration,state)
   for(const m of model.fuel){
     const q=m.node.position
     if(m.gate!==id){assert.equal(q.length(),0);continue}
     const inward=q.dot(new Vector3(...m.drop).normalize())
     const along=q.dot(new Vector3(...m.slide).normalize())
     if(p<=f.release)assert(Math.abs(along)<1e-6)
     if(p>=f.release)assert(Math.abs(inward-f.setback)<1e-6)
     if(p===1)assert(Math.abs(along-f.slide)<1e-6)
     if(p===0)assert(q.length()<1e-6)
   }
 }
})

test('all four wing props fold at the elbows and return under the stripe',()=>{
 const state={landed:true,doors:false,lift:false}
 const model=bindShip(shipFixture(),state)
 model.update(0,state)
 const group=new Map(model.mechanisms.filter(e=>e.gate==='guard').map(e=>[meta.groups[e.name].split(' / ').at(-1),e]))
 const posts=['DP','DS','VP','VS'].map(id=>{
   const pick=tag=>{const item=group.get(id+' '+tag);assert.ok(item,id+' '+tag);return item}
   const foot=pick('Sleeve 1'),top=pick('Sleeve 3')
   // The two 0.75 m links meet on the fore side of the folded assembly.
   // Sample their attachment points in the exported Three.js coordinates.
   const h=(top.pivot[1]-foot.pivot[1])/2
   const z=-Math.sqrt(.75**2-h*h)
   return {id,foot,top,h,z,head:pick('Head'),covers:[pick('Fore'),pick('Aft')]}
 })
 const control=state.gateIndex.guard
 for(const open of [true,false]){
   assert(commandGate(state,'guard',open))
   for(let sample=0;sample<96;sample++){
     model.update(control.duration/96,state)
     for(const {id,foot,top,h,z,head,covers} of posts){
       const endpoint=(o,y)=>new Vector3(0,y,z).applyQuaternion(o.quaternion).add(o.position)
       const delta=endpoint(foot.node,h).distanceTo(endpoint(top.node,-h))
       assert(delta<.0021,id+' disconnected at '+control.time+' by '+delta)
       const rise=top.node.position.y-top.pivot[1]
       assert(Math.abs(rise-head.node.position.y)<1e-6)
       if(Math.abs(rise)>1e-5)assert(covers.every(e=>Math.abs(e.node.position.z-e.pivot[2])>1))
     }
   }
   for(const {id,head} of posts){
     const expected=open?(id[0]==='D'?1.35:-1.35):0
     assert(Math.abs(head.node.position.y-expected)<1e-6)
   }
 }
 for(const e of group.values()){
   assert(e.node.position.distanceTo(new Vector3(...e.pivot))<1e-6)
   assert(Math.abs(e.node.quaternion.w-1)<1e-6)
 }
})

test('the three machinery lids and the scout hatch turn about their fixed hinge pins',()=>{
 const state={landed:true,doors:false,lift:false,ramp:false}
 const model=bindShip(shipFixture(),state)
 model.update(0,state)
 const [[fore,low],[aft,high]]=spec.overhaulDeck
 const grade=(high-low)/(aft-fore)
 assert(grade>0 && grade<.2)
 for(const cover of [...spec.overhauls,{...spec.atmospheric,id:'quad',x:0}]){
   const {id,x,station,length,width}=cover
   const lid=model.mechanisms.find(e=>e.gate===id&&(id!=='quad'||meta.groups[e.name].endsWith('/ UAV')))
   const gate=state.gateIndex[id]
   assert(lid&&gate,id)
   const {node,steps,pivot}=lid
   const hinge=new Vector3(...pivot)
   assert.equal(steps.length,1,id)
   const axis=new Vector3(...steps[0].axis)
   assert(Math.abs(axis.length()-1)<1e-6&&axis.z>.95,id)
   assert(Math.abs(hinge.z-station)<.001&&Math.abs(Math.abs(hinge.x-x)-width/2)<.03,id)
   if(id!=='quad'){
     const height=low+(station-fore)*grade
     assert(Math.abs(hinge.y-height)<.001&&Math.abs(gate.y-height)<.001,id)
     assert(Math.abs(axis.y/axis.z-grade)<1e-6,id)
   }
   // Both knuckles must stay on the fixed journals, including at half travel.
   const pins=[-1,1].map(sign=>axis.clone().multiplyScalar(sign*.3*length/axis.z))
   for(const open of [true,false]){
     assert(commandGate(state,id,open))
     for(let i=0;i<98;i++){
       model.update(gate.duration/96,state)
       for(const pin of pins){
         const moving=pin.clone().applyQuaternion(node.quaternion).add(node.position)
         assert(moving.distanceTo(pin.clone().add(hinge))<.0005,id+' pin at '+gate.time)
       }
     }
     assert(Math.abs(node.quaternion.w-(open?Math.cos(101*Math.PI/360):1))<1e-6,id)
   }
 }
})

test('six recessed probe doors clear before the horizontal departure and close after retrieval',()=>{
 const state={landed:false,doors:false,lift:false}
 const model=bindShip(shipFixture(),state)
 model.update(0,state)
 for(let i=0;i<6;i++){
   const key='orb'+(i+1),side=i%2?1:-1,guide=state.gateIndex[key]
   const bank=model.mechanisms.filter(e=>e.gate===key)
   assert.equal(bank.length,3)
   const payload=bank.find(e=>meta.groups[e.name].includes('Orbital drone'))
   const cover=bank.find(e=>meta.groups[e.name].endsWith('/ D'+(i+1)))
   const start=new Vector3(...payload.pivot)
   assert(Math.abs(start.x+side*spec.orbital.setback-guide.x)<1e-5)
   assert(Math.abs(start.y-guide.y)<1e-5&&Math.abs(start.z-guide.z)<1e-5)
   for(const open of [true,false]){
     assert(commandGate(state,key,open))
     for(let j=0;j<65;j++){
       model.update(guide.duration/64,state)
       const node=payload.node
       const travel=side*(node.position.x-start.x)
       assert(travel>=-1e-6&&travel<=spec.orbital.travel+1e-6)
       assert.equal(node.position.y,start.y)
       assert.equal(node.position.z,start.z)
       if(travel>1e-6)assert(cover.node.position.z>=spec.orbital.well[0])
       if(travel<spec.orbital.setback+1.4)assert(Math.abs(node.quaternion.w-1)<1e-6)
       for(const e of model.mechanisms)if(e.gate.startsWith('orb')&&e.gate!==key)
         assert(e.node.position.distanceTo(new Vector3(...e.pivot))<1e-6)
     }
     assert(Math.abs(payload.node.position.x-start.x-side*spec.orbital.travel*(+open))<1e-5)
     assert(Math.abs(cover.node.position.z-spec.orbital.slide*(+open))<1e-5)
   }
 }
})

test('the alternating module scenes and both halves of the detached pod keep their own transforms',()=>{
 const state={landed:false,doors:false,lift:false}
 const model=bindShip(shipFixture(),state)
 const tick=dt=>model.update(dt,state)
 tick(0)
 assert.equal(model.doors.length,12)
 for(const bay of ['A','B','C'])for(const type of ['survey','missiles']){
   fitPack(state,bay,type)
   assert.equal(state.packs[bay],type)
   tick(.1)
   assert(model.packs.filter(e=>e.bay===bay&&e.pack===type).length>0)
   for(const e of model.packs)assert.equal(e.node.visible,state.packs[e.bay]===e.pack)
 }
 const moving=model.mechanisms.filter(e=>e.gate==='separate'||e.host==='separate')
 const fixed=model.mechanisms.filter(e=>e.gate==='podHatch'&&!e.host)
 assert(moving.length>=3&&fixed.length>=2)
 const start=new Map([...moving,...fixed].map(e=>[e,e.node.position.clone()]))
 const cycle=state.gateIndex.separate
 for(const open of [true,false]){
   assert(commandGate(state,cycle.id,open))
   for(let n=0;n<40;n++){
     tick(cycle.duration/40)
     for(const e of moving){
       const delta=start.get(e).y-e.node.position.y
       assert(Math.abs(delta-spec.escapePod.release*cycle.progress)<1e-6,e.name)
     }
     for(const e of fixed)assert(e.node.position.equals(start.get(e)))
   }
 }
})

test('all 46 tread blocks follow the terrain and reset without accumulating tilt',()=>{
 const state={landed:true,lift:false}
 const model=bindShip(shipFixture(),state)
 const pads=model.arms.filter(e=>e.contact)
 assert.equal(pads.filter(e=>!e.spring).length,46)
 assert.equal(pads.filter(e=>e.spring).length,46)
 const capture=()=>pads.map(e=>[...e.node.position,...e.node.quaternion,...e.node.scale])
 model.update(0,state)
 const flat=capture()
 // The port and starboard shoes rotate into place. Measure ground
 // normals and bearing centres in each carrier's original local frame.
 const frames=pads.map(e=>{
   const inverse=e.node.quaternion.clone().invert()
   const axis=new Vector3(0,1,0).applyQuaternion(inverse)
   const point=new Vector3().fromArray(e.contact).sub(e.node.position).applyQuaternion(inverse)
   return {e,axis,point}
 })
 for(let pass=0;pass<2;pass++){
   state.rough=true
   model.update(.01,state)
   for(const {e,axis,point} of frames){
     const [rise,a,b]=e.bed
     if(e.spring){
       const dim=e.axis==='z'?'x':'y'
       assert(Math.abs(e.node.scale[dim]-(1-rise/meta.terrain.travel))<1e-6)
     }else{
       const bearing=point.clone().applyQuaternion(e.node.quaternion).add(e.node.position)
       const expected=new Vector3().fromArray(e.contact)
       expected.y+=rise
       assert(bearing.distanceTo(expected)<1e-6,e.name)
       const up=axis.clone().applyQuaternion(e.node.quaternion)
       assert(up.distanceTo(new Vector3(-a,1,-b).normalize())<1e-6,e.name)
     }
   }
   state.rough=false
   model.update(.01,state)
   assert.deepEqual(capture(),flat)
 }
 state.rough=true
 state.landed=false
 model.update(0,state)
 for(const {node} of pads)assert.deepEqual(node.scale.toArray(),[1,1,1])
})

import {axles,boomLength,driveCamera,footPose} from './vehicles.js'
import {driving,embark,groundAt,stepVehicle,vehiclePreset,vehicles} from './control/vehicles.js'

test('drive links only release the chosen survey vehicle at the matching rack',()=>{
 for(const u of vehicles){
   const id=vehiclePreset(u.id), p=byId.get(id)
   const hash=viewHash(p,{driver:u.id,landed:true,load:'apc',environment:'berth'})
   const r=viewRoute(hash)
   assert.equal(r.drive,u.id)
   assert.equal(r.environment,'berth')
   assert.equal(r.pose.load,'apc')
   assert(!viewRoute('bridge?drive='+u.id).drive)
   assert(!viewRoute(id+'?drive=toString').drive)
 }
})

test('a chase camera shortens its boom at walls in either direction',()=>{
 assert.equal(boomLength(0,0,0,5,[[4,1,6,2]]),1)
 assert.equal(boomLength(0,0,4,0,[[2,-1,3,1]]),.455)
 assert.equal(boomLength(0,0,-4,0,[[-3,-1,-2,1]]),.455)
})

test('the packed joints keep both wheel centres, knee pins and ankle soles supported at every grade',()=>{
 const s={load:'apc',landed:true,ramp:true,pose:{},mode:'walk',zone:'deck',position:[3.5,-.8,63]}
 const model=bindShip(shipFixture(),s)
 const camera=new PerspectiveCamera(60,16/9,.032,6000)
 model.update(0,s)
 const almost=(a,b,t=.00015)=>assert(Math.abs(a-b)<t,a+' vs '+b)
 for(const unit of vehicles){
   s.driver=''
   s.vehicles={}
   assert(embark(s,unit.id))
   const d=driving(s),rig=model.field.rigs[unit.id]
   let frames=0,steps=0,last
   while(d.z<87){
     assert(++frames<1550,'held at '+d.z)
     stepVehicle(s,1/60,{throttle:1})
     model.field.update(s)
     assert(rig.body.node.visible)
     if(unit.bike){
       const {front,rear}=axles(d)
       const f=rig.front.node.position,r=rig.rear.node.position
       almost(r.y,rear)
       almost(f.y,front)
       almost(f.distanceTo(r),1.462)
     }else{
       if(last!==d.feet.side)steps++
       last=d.feet.side
       almost(d.feet[1][3]*d.feet[-1][3],0)
       for(const l of rig.legs){
         const side=l.side
         const hip=rig['thigh'+side].node.position,knee=rig['shin'+side].node.position
         const ankle=rig['foot'+side].node.position
         almost(knee.distanceTo(hip),l.top)
         almost(ankle.distanceTo(knee),l.bottom)
         const f=footPose(d,side==='L'?1:-1)
         almost(f.ankle.distanceTo(ankle),0)
         for(const t of [-.334,0,.334]){
           const y=f.y-t*Math.tan(f.pitch)
           assert(y>=groundAt(d,f.x+t*Math.sin(f.yaw),f.z+t*Math.cos(f.yaw))-.00001)
         }
       }
     }
     for(const mode of ['follow','front','visor']){
       s.driveCam=mode
       driveCamera(camera,s)
       assert(camera.position.toArray().every(Number.isFinite))
       assert(camera.matrixWorld.elements.every(Number.isFinite))
       assert(camera.position.y>spec.groundElevation+.5)
     }
   }
   if(!unit.bike)assert(steps>25)
   model.field.update(s)
   if(rig.pilot)assert(!rig.pilot.node.visible)
   s.driveCam='front'
   model.field.update(s)
   if(rig.pilot)assert(rig.pilot.node.visible)
 }
})
