import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,loadGame,saveGame,step} from '../core.mjs'
import {besideVehicle,fieldPoints,fieldReady,launchHold,motorCommand,parkedWalls} from '../motorpool.mjs'
import {driving,toggleReturn} from '../../viewer/control/vehicles.js'
import {hullCentre} from '../../viewer/stage/stations.js'
import {controls} from '../helm.mjs'
import {GOODS} from '../trade.mjs'

const tick=(s,...actions)=>step(s,1/60,{actions})
const ground={left:-115,right:115,fore:-175+hullCentre,aft:100+hullCentre,walls:[],walk:[]}
const launch={type:'launch'}
const ride=id=>({type:'ride',id})
const drive=(s,input)=>step(s,1/60,{drive:input,ground})
function landed(){
  const s=createGame('sandbox')
  tick(s,{type:'travel',place:'moon'})
  const site=s.entities.find(e=>e.id==='site')
  s.flight.p=site.p.map((n,i)=>i===2?n+site.r+240:n)
  tick(s,{type:'land'})
  assert(s.approach.active)
  if(!s.approach.guided)tick(s,{type:'assist'})
  for(let i=0;i<3600&&s.approach.active;i++)tick(s)
  assert(s.landed&&fieldReady(s))
  return s
}
function wait(s,predicate,input={}){
  for(let i=0;i<3000&&!predicate();i++)drive(s,input)
  assert(predicate(),JSON.stringify(s.voyage.motor)?.slice(0,230))
}

test('survey fit releases four machines only at landing sites and accepts older flight records',()=>{
  const g=createGame('sandbox')
  tick(g,ride('trail2'))
  assert(!g.voyage.motor)
  const s=loadGame(saveGame(landed()))
  assert(!Object.hasOwn(s.voyage,'motor'))
  assert(controls(s).some(([a])=>a==='garage'))
  tick(s,ride('ghost'))
  assert(!s.voyage.motor)
  s.trade.cargo[GOODS[0].id]=5
  assert(!motorCommand(s))
  tick(s,ride('mule'))
  assert(!s.voyage.motor)
  s.trade.cargo[GOODS[0].id]=4
  tick(s,ride('mule'))
  assert(s.voyage.outside&&s.voyage.motor.driver==='mule')
  assert.equal(s.view,'walk')
  tick(s,{type:'board'},{type:'view',view:'chase'},launch,ride('trail2'))
  assert.equal(s.voyage.motor.driver,'mule')
  assert(s.landed&&s.voyage.outside)
})

test('clamp travel, mid-ramp posture and parked positions resume on the same physics tick',()=>{
  const s=landed()
  tick(s,ride('aegis'))
  for(const z of [0,69,77,88]){
    const motor=s.voyage.motor
    wait(s,()=>driving(motor).z>z,{throttle:1})
    const restore=loadGame(saveGame(s))
    const input={throttle:1,steer:.25}
    for(let i=0;i<24;i++){
      drive(s,input)
      drive(restore,input)
    }
    assert.deepEqual(restore.voyage.motor,s.voyage.motor)
    assert.deepEqual(restore.shore,s.shore)
  }
  wait(s,()=>!driving(s.voyage.motor).speed,{brake:true})
  step(s,1/60,{ground,actions:[{type:'dismount'}]})
  assert(!s.voyage.motor.driver&&s.voyage.outside)
  const resumed=loadGame(saveGame(s))
  assert.equal(besideVehicle(resumed),'aegis')
  assert.equal(motorCommand(resumed)[0],'ride-aegis')
  assert(parkedWalls(resumed.voyage.motor).length)
  assert.equal(fieldPoints(resumed,{sites:[]})[0].id,'ride-aegis')
  resumed.shore.p[0]+=12
  tick(resumed,ride('aegis'),ride('mule'))
  assert(!resumed.voyage.motor.driver)
  tick(resumed,{type:'board'},launch)
  assert(resumed.landed)
  assert.match(launchHold(resumed),/Field vehicles out/)
  assert(!controls(resumed).some(([id])=>id==='launch'))
  tick(resumed,{type:'travel',place:'rocky'})
  assert.equal(resumed.place,'moon')
  tick(resumed,ride('aegis'))
  assert(!resumed.voyage.motor.driver,'must physically rejoin a parked vehicle')
  tick(s,ride('aegis'))
  toggleReturn(s.voyage.motor)
  wait(s,()=>driving(s.voyage.motor).recallPace>0)
  const recovering=loadGame(saveGame(s))
  for(let i=0;i<12;i++){drive(s,{});drive(recovering,{})}
  assert.deepEqual(recovering.voyage.motor,s.voyage.motor)
  wait(s,()=>!s.voyage.motor.driver)
  assert(!s.voyage.outside)
  assert.match(launchHold(s),/Ramp closing/)
  tick(s,{type:'view',view:'chase'},launch)
  assert(s.landed)
  wait(s,()=>!s.voyage.motor)
  tick(s,launch)
  assert(!s.landed&&s.approach.active)
})

test('the flight recorder rejects broken joint, route, mount and interlock data',()=>{
  const s=landed()
  tick(s,ride('mule'))
  wait(s,()=>driving(s.voyage.motor).z>90,{throttle:1})
  const valid=saveGame(s)
  for(const corrupt of [
    m=>m.driver='',
    m=>m.driver='invalid',
    m=>m.rampProgress=.3,
    m=>driving(m).trail[0][1]=87,
    m=>driving(m).feet.side=0,
    m=>driving(m).feet[1].pop(),
    m=>driving(m).speed='fast',
    m=>driving(m).phase='orbit',
    m=>m.vehicles.trail1=driving(m)
  ]){
    const g=JSON.parse(valid)
    corrupt(g.voyage.motor)
    assert.throws(()=>loadGame(JSON.stringify(g)),/field vehicles/)
  }
})

test('the handoff to an EVA suit checks the same surface obstacles as the bike',()=>{
  const s=landed()
  tick(s,ride('trail2'))
  const m=s.voyage.motor
  wait(s,()=>driving(m).z>87,{throttle:1})
  wait(s,()=>!driving(m).speed,{brake:true})
  const d=driving(m)
  const walk=[[d.x-5,d.z-5,d.x+5,d.z+5]]
  step(s,1/60,{actions:[{type:'dismount'}],ground:{...ground,walk}})
  assert.equal(m.driver,'trail2')
  step(s,1/60,{actions:[{type:'dismount'}],ground})
  assert.equal(m.driver,'')
  assert.equal(s.shore.place,'moon')
  assert(Math.abs(s.shore.p[2]+hullCentre-d.z)<.01)
})
