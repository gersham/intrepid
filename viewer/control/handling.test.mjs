import test from 'node:test'
import assert from 'node:assert/strict'
import ship from '../../ship.json' with {type:'json'}
import meta from '../payload/manifest.json' with {type:'json'}
import {crestRun} from './ramp.js'
import {handlingTime,manifest,pickOrder,transform,wheelHeight} from './freight.js'
import {cycle,roofNear,roofStation,ride} from './roof.js'

const {loadRig,roof}=meta
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} expected ${b}`)
const {seat,box:[w,l,h],side,centre,carry}=ship.freight
const ground=ship.groundElevation,deck=ship.bayElevation
const low=deck+seat, upper=low+seat+h
const seatRigs=loadRig.filter(r=>r.role==='seat')
const byRole=(role,bay)=>loadRig.filter(r=>r.role===role&&r.bay===bay)

test('the APC carries four two-high ISO stacks, full freight uses all twelve positions',()=>{
  assert.deepEqual(Object.values(pickOrder).map(a=>a.length),[6,6,12])
  assert.equal(seatRigs.length,12)
  const empty=manifest('empty'), loaded=manifest('freight'), patrol=manifest('apc')
  assert.equal(loaded.count,24)
  near(upper+h-deck,5.302)
  assert.ok(patrol.vehicle&&!loaded.vehicle&&!empty.vehicle)
  assert.equal(Object.keys(empty.cases).length,0)
  assert.equal(patrol.count,8)
  assert.equal(Object.keys(patrol.cases).length,8)
  assert.deepEqual(Object.keys(patrol.locks),['P1','P2','S1','S2'])
  assert.deepEqual(Object.keys(patrol.tiers),Object.keys(patrol.locks))
  assert.deepEqual(manifest(),patrol)
  assert.deepEqual(manifest('apc',0),manifest('empty',0))
  assert.deepEqual(manifest('apc',1),loaded)
  for(const r of seatRigs){
    const [x,y,z]=r.pivot
    near(y+(r.locked?0:r.rise),deck)
    const occupied=!!patrol.locks[r.slot]
    near(transform(r,empty).y,deck-r.rise)
    near(transform(r,patrol).y,occupied?deck:deck-r.rise)
    near(transform(r,patrol).turn,occupied?Math.PI/2:0)
    if(occupied)assert.ok(z+l/2<ship.cargoAccess-.5)
    near(transform(r,loaded).turn,Math.PI/2)
    near(transform(r,loaded).y,deck)
    const boxes=pickOrder[r.bay].filter(b=>b.slot===r.slot)
    assert.equal(boxes.length,2)
    for(const b of boxes){
      near(b.x,x);near(b.z,z)
      near(b.y,b.tier==='upper'?upper:low)
      const rig=loadRig.find(m=>m.slot===r.slot&&m.role===b.tier)
      assert.equal(transform(rig,empty),null)
      assert.deepEqual(transform(rig,patrol),occupied?transform(rig,loaded):null)
    }
  }
  for(const bay of ['P','S','C']){
    for(const role of ['spreader','trolley','ropes'])assert.equal(byRole(role,bay).length,1)
    const cfg=bay==='C'?centre:side
    near(loaded.cranes[bay].y-.06,deck+ship.bayHeight-cfg.hoist)
  }
})

test('all three cranes hand off, lock and release without passing through a neighbouring unit',()=>{
  const frames=handlingTime*30
  for(let n=0;n<=frames;n++){
    const t=n/frames, state=manifest('empty',t)
    assert.ok(!state.vehicle)
    const boxes=Object.entries(state.cases)
    for(let j=0;j<boxes.length;j++){
      const [id,b]=boxes[j]
      assert(b.y>=ground && b.y<=upper+carry+1e-6)
      for(let k=0;k<j;k++){
        const [key,other]=boxes[k]
        if(Math.abs(other.x-b.x)<w && Math.abs(other.z-b.z)<l)
          assert.ok(Math.abs(other.y-b.y)>=h+seat-1e-6,`${id} / ${key} at ${n}`)
      }
    }
    for(const r of loadRig){
      const p=transform(r,state)
      if(!p) continue
      assert.ok(Number.isFinite(p.x+p.y+p.z+(p.angle??0)+(p.turn??0))&&(p.scale??1)>0)
      if(r.role==='seat'&&p.turn>0){
        near(p.y,deck)
        near(state.cases[r.slot+'lower'].y,low)
      }
      if(r.role==='upper'&&p.turn>0){
        const base=state.cases[r.slot+'lower']
        near(p.y,base.y+h+seat)
        near(p.x,base.x);near(p.z,base.z)
      }
      if(r.role==='spreader'&&p.turn>0){
        assert.ok(boxes.some(([id,b])=>id[0]===r.bay&&Math.hypot(p.x-b.x,p.y-b.y-h,p.z-b.z)<1e-5),`spreader ${r.bay} at ${n}`)
      }
    }
    for(const bay of ['P','S']){
      const c=state.cranes[bay]
      if(c.z>ship.cargoEnd-1)near(c.extension,1)
    }
  }
  // Six wheels cross a radius with no step at either tangent.
  const hinge=ship.stations.at(-1),top=deck+ship.freight.carrier.wheel+.015
  near(wheelHeight(hinge-crestRun),top)
  assert(wheelHeight(hinge)<top-.07)
  for(let z=hinge-1,last=0;z<hinge+4;z+=.01){
    const fall=wheelHeight(z)-wheelHeight(z+.01)
    assert(fall>=-1e-9&&Math.abs(fall-last)<.0004,`wheel path breaks at ${z}`)
    last=fall
  }
  near(wheelHeight(side.pickup),ground+ship.freight.carrier.wheel)
})

test('the last upper unit waits in the grapple until the deck unit is locked',()=>{
  const slung=manifest('empty',11/12)
  near(slung.cases.C2Mupper.y,upper+carry)
  near(slung.cranes.C.grip,1)
  near(slung.tiers.C2M,0)
  const seated=manifest('empty',11.60/12)
  near(seated.locks.C2M.turn,1)
  near(seated.cases.C2Mupper.y,upper+carry)
  const done=manifest('empty',11.9/12)
  near(done.tiers.C2M,1)
  near(done.cranes.C.grip,0)
})

test('roof transfer keeps one pressure barrier seated at every intermediate position',()=>{
  assert.deepEqual(roof.map(r=>r.role).sort(),['columns','filler','inner','inner','outer','outer','platen'])
  const d=ship.roofLift
  const s={id:'rescue',mode:'walk',zone:'deck',position:[0,1.54,roofStation]}
  assert.ok(roofNear(s)&&!roofNear({...s,ghost:true})&&!roofNear({...s,seat:'captain'}))
  const p={set(x,y,z){Object.assign(this,{x,y,z})}}
  s.zone='roof'
  for(const up of [true,false]){
    s.roofUp=up
    for(let j=0;j<=1400;j++){
      const t=s.roofProgress=up?j/1400:1-j/1400
      const g=cycle(t)
      assert.ok(g.inner===0||(g.outer===0&&g.release===0&&g.pressure===1))
      if(g.release>0)near(g.pressure,0)
      if(g.outer>0)near(g.release,d.unseat)
      if(g.travel>d.lock){near(g.outer,d.stroke);near(g.columns,1)}
      if(g.travel>0&&g.travel<d.lock)near(g.inner,d.stroke)
      ride(s,p,0,0,1.54)
      near(p.y,g.travel+1.54)
    }
    if(up){
      near(p.y,1.54+d.roof)
      ride(s,p,8,9,1.54)
      assert.equal(p.x,1.46);assert.equal(p.z,33.36)
    }
  }
  assert.equal(s.zone,'deck')
  near(p.y,1.54)
})
