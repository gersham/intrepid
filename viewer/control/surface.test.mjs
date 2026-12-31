import test from 'node:test'
import assert from 'node:assert/strict'
import {canCycle,canSwing,canCargo,onPlatform,stepSurface,clearPad,standingHeight} from './surface.js'
import {inside} from './deck.js'
import ship from '../../ship.json' with {type:'json'}

const hinge=ship.stations.at(-1)
const parked=()=>({landed:true,mode:'walk',zone:'deck',ramp:true,rampProgress:1,lift:false,lockProgress:0,lockHeight:0})
function move(s,p,x,z) {
  const h=stepSurface(s,p,x,z)
  s.position=[p.x,h+1.54,p.z]
  return h
}
function cycle(s,p,t) {
  s.lockProgress=t;s.lockHeight=t*4.68
  return move(s,p,0,0)
}
const equal=(a,b)=>assert.ok(Math.abs(a-b)<.00001,[a,b].join(' vs '))
test('the ramp, apron and fore lift form one continuous route to the crew deck',()=>{
  const s=parked(),p={x:0,z:hinge-1.43}
  assert(inside(p.x,p.z))
  let prev=move(s,p,0,0)
  assert(canSwing(s))
  for(let j=0;j<194;j++){
    const h=move(s,p,0,.045)
    assert(Math.abs(h-prev)<.024)
    if(j===76)assert(!canSwing(s))
    prev=h
  }
  assert.equal(s.zone,'apron')
  equal(prev,-5)
  assert(canSwing(s))
  move(s,p,0,4);move(s,p,-12,0);move(s,p,0,-hinge-15);move(s,p,12,0)
  equal(p.x,0);equal(p.z,-3.7)
  assert(canCycle(s))
  s.lift=true;cycle(s,p,1)
  equal(move(s,p,0,4),-4.80)
  assert(!canCycle(s))
  equal(move(s,p,0,1.68),-4.64)
  assert(canCycle(s));assert.equal(s.zone,'car')
  s.lift=false
  for(let k=0;k<=100;k++)equal(cycle(s,p,1-k*.01),.04-4.68*(1-k*.01))
  assert.equal(s.zone,'deck')
  move(s,p,0,5)
  assert(inside(p.x,p.z)&&p.z>6.8)
})
test('the car can reverse without losing the rider or stepping through closed doors',()=>{
  const s=parked(),p={x:0,z:2.26}
  assert(onPlatform(p.x,p.z))
  s.lift=true
  cycle(s,p,.37)
  move(s,p,0,-9)
  assert(onPlatform(p.x,p.z));assert.equal(s.zone,'car')
  s.lift=false
  equal(cycle(s,p,.23),.04-4.68*.23)
  s.lift=true
  cycle(s,p,1);move(s,p,0,-4)
  assert.equal(s.zone,'apron')
  move(s,p,5,0);move(s,p,0,5);move(s,p,-5,0)
  assert(clearPad(p.x,p.z))
  assert(p.x>1.78)
})
test('ascending from the pad reaches the hold and the stowed leaf cannot be crossed',()=>{
  const s={...parked(),zone:'apron'},p={x:.07,z:hinge+9}
  move(s,p,0,-9.6)
  assert.equal(s.zone,'ramp')
  move(s,p,4,0)
  assert(p.x>2.86&&p.x<=ship.ramp[0]/2-.275)
  move(s,p,0,-1)
  assert.equal(s.zone,'deck')
  assert(inside(p.x,p.z))
  s.ramp=false;s.rampProgress=.87
  move(s,p,0,8)
  assert(inside(p.x,p.z)&&p.z<hinge)
  equal(standingHeight(s,p.x,p.z),-2.5)
})
test('walk outboard of the old ramp edge and keep clear of the new strut pockets',()=>{
  for(const sign of [-1,1]){
    const s=parked(),p={x:sign*2.83,z:hinge-1.2}
    assert(inside(p.x,p.z))
    move(s,p,0,3.7)
    assert.equal(s.zone,'ramp')
    equal(p.x,sign*2.83)
    move(s,p,0,5)
    assert.equal(s.zone,'apron')
    move(s,p,0,-8.7)
    assert.equal(s.zone,'deck')
    assert(!clearPad(sign*(ship.ramp[0]/2+ship.rampPinOffset),hinge+3.5))
  }
})
test('the three skids, underbody and boarding aperture are kept clear',()=>{
  for(const [x,z] of [...ship.landingGear,[0,2],[0,50],[2,hinge+2],[-7.52,13.12]])assert(!clearPad(x,z))
  for(const [k,[x,z]] of ship.landingGear.entries()){
    const {halfPad:w,halfLength:l}=k?ship.mainGear:ship.noseGear
    const edge=k?w:l, end=k?l:w, side=Math.sign(x)||1
    assert(!clearPad(x+side*(edge+.31),z))
    assert(!clearPad(x,z-end-.31))
    assert(clearPad(x+side*(edge+.34),z))
    assert(clearPad(x,z-end-.34))
  }
  for(const side of [-1,1]){
    // The wings cover both the former route and the new outer edge.
    for(const x of [3.1,6,10.52])assert(!clearPad(side*x,58))
    assert(clearPad(side*11.1,58))
    assert(!clearPad(side*2.55,36.7))
    assert(!clearPad(side*2.45,38.6))
    assert(!clearPad(side*1.875,ship.lift.station-.25))
    assert(!clearPad(side*2.50,50.625))
    assert(clearPad(side*2.68,50.625))
    assert(clearPad(side*2.14,ship.lift.station))
  }
  for(const [x,z] of [[0,-2],[0,hinge+11],[-9,hinge]])assert(clearPad(x,z))
})

test('on foot, pass around the flight line crew, freight skids and raised edge',()=>{
  for(const q of [[-3.786,80.952],[4.068,83.69],[-8.25,13.24],[10.62,83.83],[-10.52,83.87],[-9.67,14.43],[26,54],[-26,54],[0,-29],[0,112.5]])assert(!clearPad(...q))
  const s={...parked(),zone:'apron'},p={x:.07,z:hinge+8.69}
  move(s,p,12,0)
  assert(p.x>3.29 && p.x<3.36)
  move(s,p,-2,0)
  move(s,p,0,6)
  move(s,p,9,0)
  assert(p.x>10 && p.z>87)
  assert(!canCycle(s))
  s.position=[0,-3.46,-.14]
  assert(!canCycle(s))
  s.position=[0,-3.46,-1]
  assert(canCycle(s))
})

test('cargo controls require a landed ship and clearance for a complete sweep in either direction',()=>{
  const h=ship.cargoHatches,[x,z]=h.pivot
  const s=parked()
  assert(!canCargo({...s,mode:'orbit',landed:false}))
  assert(canCargo({...s,mode:'orbit'}))
  s.position=[0,-.96,hinge-1.5]
  assert(canCargo(s))
  for(const zone of ['ramp','car'])assert(!canCargo({...s,zone}))
  assert(!canCargo({...s,ghost:true}))
  assert(!canCargo({...s,position:[0,1.54,2]}))
  for(const side of [-1,1]){
    s.zone='apron'
    for(let n=0;n<=100;n++){
      const a=h.swing*Math.PI/180*n/100
      for(const u of [0,x-h.outer,(x-h.inner)/2,x-h.inner]){
        const v=u?z-h.face+.32:0
        s.position=[side*(x-u*Math.cos(a)-v*Math.sin(a)),-3.46,z+u*Math.sin(a)-v*Math.cos(a)]
        assert(!canCargo(s))
        assert(!canCargo({...s,cargo:true,pose:{cargo:n/100}}))
      }
    }
    s.position=[side*(x+1.4),-3.46,z+1]
    assert(canCargo(s))
    s.position=[side*(x-1),-3.46,z+4]
    assert(canCargo(s))
  }
})

test('an open freight door is a view over the apron, not a shortcut through the sill',()=>{
  const s=parked()
  for(const side of [-1,1])for(const cargo of [false,true]){
    const p={x:side*6.425,z:ship.cargoAccess}
    s.cargo=cargo
    s.pose={cargo:Number(cargo)}
    const roller = ship.cargoEnd - 3.8
    move(s,p,0,roller - ship.cargoAccess)
    equal(p.z,roller)
    move(s,p,.63*side,0)
    equal(p.x,side*7.055)
    equal(move(s,p,0,10),ship.bayElevation)
    assert(inside(p.x,p.z))
    assert(p.z>ship.cargoEnd-.6&&p.z<ship.cargoEnd-.21)
    assert.equal(s.zone,'deck')
    assert(canCargo(s))
  }
})
