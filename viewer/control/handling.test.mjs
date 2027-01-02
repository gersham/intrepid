import test from 'node:test'
import assert from 'node:assert/strict'
import ship from '../../ship.json' with {type:'json'}
import meta from '../payload/manifest.json' with {type:'json'}
import {handlingTime,manifest,pickOrder,transform} from './freight.js'
import {cycle,roofNear,roofStation,ride} from './roof.js'

const {loadRig,roof}=meta
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} expected ${b}`)
const {seat,box:[w,l,h],side,centre,carry}=ship.freight
const ground=ship.groundElevation,deck=ship.bayElevation
const low=deck+seat, upper=low+seat+h
const seatRigs=loadRig.filter(r=>r.role==='seat')
const byRole=(role,bay)=>loadRig.filter(r=>r.role===role&&r.bay===bay)

test('field saddles and ISO stacks share deck pins without mixing payloads',()=>{
  assert.deepEqual(Object.values(pickOrder).map(a=>a.length),[6,6,12])
  assert.equal(seatRigs.length,12)
  const empty=manifest('empty'), loaded=manifest('freight'), patrol=manifest('apc')
  assert.equal(loaded.count,24)
  near(upper+h-deck,5.302)
  assert.ok(patrol.vehicle&&!loaded.vehicle&&!empty.vehicle)
  assert.equal(Object.keys(empty.cases).length,0)
  const trade=manifest('trade')
  assert.ok(patrol.field&&trade.vehicle&&!trade.field&&!loaded.field&&!empty.field)
  assert.equal(patrol.count,4)
  assert.equal(Object.keys(patrol.cases).length,4)
  assert.equal(trade.count,8)
  const rigs=loadRig.filter(r=>r.role==='vehicles')
  assert.deepEqual(rigs.map(r=>r.slot).sort(),ship.vehicleBays.slots)
  for(const rig of rigs){
    const {x,y,z}=transform(rig,patrol)
    assert.deepEqual([x,y,z],rig.pivot)
    for(const state of [trade,loaded,empty,manifest('apc',.4)])assert.equal(transform(rig,state),null)
  }
  assert.deepEqual(Object.keys(patrol.locks),['P1','P2','S1','S2'])
  assert.deepEqual(Object.keys(patrol.tiers),['P2','S2'])
  assert.deepEqual(Object.keys(trade.tiers),Object.keys(patrol.locks))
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
      assert.deepEqual(transform(rig,patrol),patrol.tiers[r.slot]?transform(rig,loaded):null)
      assert.deepEqual(transform(rig,trade),occupied?transform(rig,loaded):null)
    }
  }
  for(const bay of ['P','S','C']){
    assert.equal(byRole('bridge',bay).length,1)
    for(const role of ['spreader','trolley','ropes'])assert.equal(byRole(role,bay).length,bay==='C'?0:1)
    if(bay!=='C')near(loaded.cranes[bay].y-.06,deck+ship.bayHeight-side.hoist)
  }
  assert(!loadRig.some(r=>['loader','rod','bogie'].includes(r.role)))
})

test('both halves of each folding support meet at the elbow throughout extension and retraction',()=>{
  for (const bay of ['P','S']) {
    const [root]=byRole('stay',bay), [arm]=byRole('jack',bay), [tip]=byRole('extension',bay)
    const folded=Math.acos(root.span/(2*root.link))
    for(let n=0;n<=120;n++) {
      const state={cranes:{[bay]:{extension:n/120}}}
      const fixed=transform(root,state), end=transform(arm,state), rail=transform(tip,state)
      near(end.z,rail.z);near(end.y,rail.y)
      near(fixed.z,root.pivot[2])
      near(fixed.z+root.link*Math.cos(folded+fixed.angle),end.z-arm.link*Math.cos(folded-end.angle))
      near(fixed.y-root.link*Math.sin(folded+fixed.angle),end.y-arm.link*Math.sin(folded-end.angle))
    }
  }
})

test('both doors feed the centre without a ramp, a disconnected hoist or a crossing conflict',()=>{
  const frames=handlingTime*30, mid=(ship.bayWidth/2+ship.cargoEdge)/2
  const at=centre.stations.at(-1), passed=new Map(), crossed=new Set()
  const [fore,aft]=ship.vehicleBays.columns.slice(-2)
  const pad=ship.vehicleBays.columnFoot[1]/2
  const {inner,outer,station}=ship.cargoHatches
  let previous
  for(let n=0;n<=frames;n++){
    const state=manifest('empty',n/frames)
    assert.ok(!state.vehicle)
    const boxes=Object.entries(state.cases)
    for(let j=0;j<boxes.length;j++){
      const [id,b]=boxes[j], x=Math.abs(b.x)
      assert(b.y>=ground && b.y<=upper+carry+1e-6)
      if(b.z+l/2>ship.stations.at(-1)){
        near(x,mid)
        if(Math.abs(b.z-station)<l/2){
          assert(x-w/2>inner&&x+w/2<outer&&b.y>deck)
          const door=b.x<0?'P':'S'
          if(passed.has(id))assert.equal(passed.get(id),door)
          passed.set(id,door)
        }
      }
      if(Math.abs(x-ship.bayWidth/2)<w/2){
        near(b.z,at)
        assert(b.z-l/2>fore+pad&&b.z+l/2<aft-pad)
        near(b.y,upper+carry)
        crossed.add(id)
      }
      const last=previous?.cases[id]
      if(last)assert(Math.hypot(b.x-last.x,b.y-last.y,b.z-last.z)<.64,'jump in '+id+' at '+n)
      else {near(x,mid);near(b.z,side.pickup)}
      for(let k=0;k<j;k++){
        const [key,other]=boxes[k]
        if(Math.abs(other.x-b.x)<w && Math.abs(other.z-b.z)<l)
          assert.ok(Math.abs(other.y-b.y)>=h+seat-1e-6,`${id} / ${key} at ${n}`)
      }
    }
    for(const r of loadRig){
      const p=transform(r,state)
      if(!p)continue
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
        const slot=state.route[r.bay==='P'?0:1]
        assert.ok(boxes.some(([id,b])=>id.startsWith(slot)&&Math.hypot(p.x-b.x,p.y-b.y-h,p.z-b.z)<1e-5),`spreader ${r.bay} at ${n}`)
      }
    }
    for(const bay of ['P','S']){
      const c=state.cranes[bay], x=Math.abs(c.x)
      if(c.z>ship.cargoEnd-1)near(c.extension,1)
      if(x>centre.lanes.at(-1)+1e-6 && x<mid-1e-6){
        // All four joints remain aligned until the last wheel clears.
        near(c.z,at);near(state.bridges.C,at);near(state.bridges[bay],at)
      } else if(x<mid-1e-6)near(c.z,state.bridges.C)
      else near(c.z,state.bridges[bay])
      const prev=previous?.cranes[bay]
      if(prev)assert(Math.hypot(c.x-prev.x,c.y-prev.y,c.z-prev.z)<.64,`detached ${bay} hoist at ${n}`)
    }
    previous=state
  }
  assert.equal(passed.size,24)
  for(const bay of ['P','S']){
    const incoming=[...passed].filter(([,door])=>door===bay).map(([id])=>id)
    assert.equal(incoming.length,12)
    assert.equal(incoming.filter(id=>id.startsWith('C')).length,6)
  }
  assert.deepEqual([...crossed].sort(),pickOrder.C.map(b=>b.slot+b.tier).sort())
})

test('each pair seats its lower tier before the upper, including the last centre pocket',()=>{
  for(let i=0;i<12;i++){
    const pair=ship.freight.pairs[Math.floor(i/2)]
    const half=manifest('empty',(i+.59)/12), locked=manifest('empty',(i+.796)/12)
    assert.deepEqual(half.route,pair)
    assert.equal(half.count,2*i);assert.equal(locked.count,2*i+2)
    for(const slot of pair){
      if(i%2){
        near(half.locks[slot].turn,1)
        near(half.tiers[slot],0)
        near(locked.tiers[slot],1)
      }else{
        assert(!half.cases[slot+'upper'])
        near(locked.locks[slot].turn,1)
      }
    }
  }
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
