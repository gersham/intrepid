import test from 'node:test'
import assert from 'node:assert/strict'
import {initializeGates,refreshGates,commandGate,isolate,advanceGates,setBank,restoreGates} from './gates.js'
import {fitPack,missionView,orbits,portProbes,starboardProbes,probeSkin} from './mission.js'
import {inside,move} from './deck.js'
import {stepSurface} from './surface.js'
import {viewRoute,viewHash} from '../routes.js'
import {environments} from '../environments.js'

function fixture(extra={}) {
  const s={landed:false,mode:'cutaway',zone:'deck',position:[0,10,30],...extra}
  initializeGates(s)
  refreshGates(s)
  return s
}

test('all pressure and privacy openings have two-way walking clearance and stop a sprint during closure',()=>{
  const s=fixture()
  assert.equal(new Set(s.gates.map(g=>g.id)).size,87)
  assert.ok(!s.gates.some(g=>g.id==='holdP'||g.id==='holdS'))
  assert.equal(s.gates.filter(g=>g.kind==='pressure').length,33)
  for(const g of s.gates.filter(g=>g.passage)){
    const axis=g.axis==='x'?'z':'x'
    const go=(p,v)=>move(p,axis==='z'?0:v,axis==='x'?0:v,s.gates)
    for(const sign of [-1,1]){
      const p={x:g.x,z:g.z,[axis]:g.line-sign*.42}
      assert(inside(p.x,p.z),g.id)
      g.time=g.progress=0
      g.open=false
      go(p,sign*8)
      assert(Math.abs(sign*(g.line-p[axis])-g.clearance)<.001||
        (g.id==='upper'&&Math.abs(sign*(g.line-p[axis])-.42)<.001),g.id+' closed')
      s.mode='walk'
      s.position=[p.x,g.y+1.54,p.z]
      refreshGates(s)
      if(g.id==='upper'){
        // This doorway has two planes. Start beyond both leaves to walk through it.
        p[axis]=g.line-sign*.64
      }else assert.equal(g.open,false,g.id+' should resist a bump')
      s.mode='cutaway'
      g.progress=.83
      g.open=true
      go(p,sign*4)
      assert(sign*(g.line-p[axis])>=g.clearance-.001,g.id+' travel')
      g.progress=g.time=1
      go(p,sign*.86)
      assert(sign*(p[axis]-g.line)>.21,g.id+' retracted')
      s.mode='walk'
      s.position=[g.x,g.y+1.54,g.z]
      refreshGates(s)
      assert.match(g.blocked,/threshold/i,g.id)
      assert(!commandGate(s,g.id),g.id+' closes on walker')
      s.mode='cutaway'
    }
  }
})

test('interlocks wait for both inner hatches, including on simultaneous reversals',()=>{
  for(const side of ['P','S']){
    const s=fixture(),o='outer'+side,a='inner'+side,b='lock'+side
    const act=id=>commandGate(s,id)
    assert(!act(o))
    assert(act(a))
    advanceGates(s,1.5)
    assert(!act(o))
    assert(act(b))
    advanceGates(s,.5)
    assert(!act(o))
    const y=s.gateIndex[b].progress
    assert(act(b))
    advanceGates(s,.1)
    assert(s.gateIndex[b].progress>y)
    assert(act(b))
    advanceGates(s,.1)
    assert(Math.abs(s.gateIndex[b].progress-y)<1e-7)
    advanceGates(s,1.3)
    assert(act(o))
    assert(!act(a)&&!act(b))
    advanceGates(s,2)
    const route=viewRoute(viewHash(viewRoute('#docking').preset,s))
    const shared=fixture()
    restoreGates(shared,route.changes)
    assert(shared.gateIndex[o].open)
    assert(!shared.gateIndex[a].open&&!shared.gateIndex[b].open)
    isolate(s,false)
    for(let i=0;i<80;i++){
      advanceGates(s,.05)
      if(s.gateIndex[o].progress>0)assert(!s.gateIndex[a].open&&!s.gateIndex[b].open)
    }
    assert(!s.gateIndex[o].open)
    assert(s.gateIndex[a].open&&s.gateIndex[b].open)
    restoreGates(s,viewRoute('#docking?open='+o+',__proto__').changes)
    assert(!s.gateIndex[o].open)
  }
})

test('isolation protects an occupied doorway and map arrivals cannot strand a walker',()=>{
  const s=fixture({mode:'walk',position:[-4.55,1.54,41.46]})
  isolate(s,true)
  advanceGates(s,2)
  assert(s.gateIndex.fwdP.open)
  assert(s.gates.filter(g=>g.kind==='pressure'&&g.open).length===1)
  s.position=[4.55,1.54,55.34]
  refreshGates(s)
  assert(s.gateIndex.aftS.open)
  assert(s.gatesChanged)
  assert(commandGate(s,'fwdP',false))
  s.position=[-4.55,1.54,40.738]
  s.yaw=Math.PI
  refreshGates(s)
  assert.equal(s.gateFocus,'fwdP')
  s.ghost=true
  refreshGates(s)
  assert.equal(s.gateFocus,'')
})

test('cargo and launch leaves can be operated independently, then together',()=>{
  const s=fixture({mode:'orbit',landed:false,cargo:false,doors:false})
  assert(!commandGate(s,'cargoP'))
  s.landed=true
  for(const [key,ids] of [['cargo',['cargoP','cargoS']],['doors',['lid1','lid2','lid3','lid4']]]){
    for(const id of ids){
      assert(commandGate(s,id))
      advanceGates(s,4)
      assert(s[key])
      assert.deepEqual(ids.map(k=>s.gateIndex[k].progress),ids.map(k=>Number(k===id)))
      assert(commandGate(s,id))
      advanceGates(s,4)
      assert(!s[key])
    }
    setBank(s,key,true)
    advanceGates(s,4)
    assert(ids.every(id=>s.gateIndex[id].progress===1))
    setBank(s,key,false)
    advanceGates(s,4)
    assert(ids.every(id=>s.gateIndex[id].progress===0))
  }
})

test('a landed walk obeys compartment doors and the fore lift sill',()=>{
  const s=fixture({mode:'walk',landed:true,ramp:true,position:[0,1.54,7]})
  const p={x:0,z:7}
  assert(commandGate(s,'fore'))
  advanceGates(s,1.4)
  stepSurface(s,p,0,9)
  assert(Math.abs(p.z-9.71)<.001)
  s.zone='car'
  s.lift=true
  s.lockProgress=1
  s.lockHeight=4.68
  s.position=[0,-3.1,2]
  p.z=2
  stepSurface(s,p,0,-4)
  assert.equal(s.zone,'car')
  assert(p.z>1)
  s.gateIndex.lower.open=true
  s.gateIndex.lower.progress=1
  stepSurface(s,p,0,-4)
  assert.equal(s.zone,'apron')
})

test('all ten environments and door states survive shared camera links',()=>{
  assert.deepEqual(environments.map(e=>e.id).sort(),['atmosphere','belt','berth','deep','earth','jovian','moon','rings','rocky','warp'])
  for(const {id} of environments){
    const s=fixture({mode:'walk',environment:id,landed:id==='berth',ramp:id==='berth'})
    commandGate(s,'mess')
    commandGate(s,'storeP1')
    const hash=viewHash(viewRoute('#grating').preset,s)
    const route=viewRoute(hash)
    assert.equal(route.environment||'earth',id)
    const newState=fixture()
    restoreGates(newState,route.changes)
    assert(!newState.gateIndex.mess.open)
    assert(newState.gateIndex.storeP1.open)
    assert(!newState.gateIndex.storeP2.open)
  }
  assert.equal(viewRoute('#deckplan?env=bogus').environment,undefined)
})

test('shared views keep each launch cover independent from every camera group',()=>{
  for (const id of ['orbit','stern','magazine','deckplan','bridge','surface','walkout']) {
    const preset=viewRoute('#'+id).preset
    const defaults={mode:preset.mode,landed:preset.group==='Landed',doors:id==='magazine'}
    for(let mask=0;mask<16;mask++){
      const s=fixture(defaults)
      const lids=s.gates.filter(g=>g.kind==='cover')
      lids.forEach((g,i)=>commandGate(s,g.id,!!(mask&(1<<i))))
      const hash=viewHash(preset,s)
      const route=viewRoute(hash)
      const next=fixture({...defaults,...route.pose})
      restoreGates(next,route.changes)
      for (const g of lids) assert.equal(next.gateIndex[g.id].open,g.open,hash+' '+g.id)
    }
  }
})

test('a link to a landed camera keeps both cargo hatches independent of the ramp',()=>{
  for(const id of ['surface','hatches','loadingplan','receiving','walkout','deckplan','grating']){
    const preset=viewRoute('#'+id).preset
    const defaults={mode:preset.mode,landed:true,environment:'berth',ramp:true,position:[0,-.96,73.2],
      cargo:['hatches','loadingplan','receiving'].includes(id)}
    for(let mask=0;mask<8;mask++){
      const s=fixture(defaults)
      const ids=['ramp','cargoP','cargoS']
      ids.forEach((key,i)=>{
        const target=!!(mask&(1<<i))
        commandGate(s,key,target)
        assert.equal(s.gateIndex[key].open,target)
      })
      const hash=viewHash(preset,s)
      const route=viewRoute(hash)
      const next=fixture({...defaults,...route.pose})
      restoreGates(next,route.changes)
      for(const key of ids)assert.equal(next.gateIndex[key].open,s.gateIndex[key].open,hash+' '+key)
    }
  }
})

test('global controls can operate a clear stern from the bridge but respect the swept areas',()=>{
  const s=fixture({mode:'walk',position:[0,1.6,34.1],landed:true,ramp:true,cargo:false})
  for(const id of ['ramp','cargoP','cargoS']){
    assert(commandGate(s,id))
    advanceGates(s,8)
  }
  assert.equal(s.ramp,false)
  assert.equal(s.cargo,true)
  s.position=[0,-1,75]
  s.zone='ramp'
  for(const id of ['ramp','cargoP','cargoS'])assert.equal(commandGate(s,id),false)
  s.position=[-7.055,-1,81.4]
  s.zone='deck'
  assert.equal(commandGate(s,'cargoP'),false)
  s.landed=false
  s.position=[0,1.6,34.1]
  for(const id of ['ramp','cargoP','cargoS'])assert.equal(commandGate(s,id),false)
})

test('each interior door gets 20 full seconds at the open stop, even on a slow display',()=>{
  const s=fixture({landed:true,ramp:true,cargo:true,doors:true})
  const {fwdP:a,fwdS:b}=s.gateIndex
  isolate(s,true)
  advanceGates(s,2)
  assert(commandGate(s,a.id,true))
  advanceGates(s,1.16)
  assert.equal(a.held,0)
  advanceGates(s,.05,false,6)
  assert(commandGate(s,b.id,true))
  advanceGates(s,1.16)
  advanceGates(s,.066,false,12.839)
  assert(a.open&&b.open)
  advanceGates(s,.001)
  assert(!a.open&&b.open&&s.gatesChanged)
  advanceGates(s,1.16)
  assert.equal(a.progress,0)
  assert(commandGate(s,a.id,true))
  advanceGates(s,6)
  assert(a.open&&!b.open)
  assert.equal(a.held,4.84)
  restoreGates(s,new Map())
  advanceGates(s,0,true)
  assert.equal(a.held,0)
  isolate(s,false)
  advanceGates(s,1.2)
  advanceGates(s,.066,false,20)
  advanceGates(s,1.2)
  for(const g of s.gates){
    if(['pressure','interior'].includes(g.kind))assert(!g.open&&g.progress===0,g.id)
    else if(g.kind==='fuel'||g.kind==='mission')assert(!g.open&&!g.progress,g.id)
    else if(g.kind==='cover')assert.equal(g.open,s.packs[g.bay]==='missiles',g.id)
    else if(g.kind!=='external'&&g.id!=='lower')assert(g.open,g.id)
  }
  assert(commandGate(s,'outerP',true))
  advanceGates(s,25)
  assert(s.gateIndex.outerP.open)
})

test('a timed door waits for a clear opening, manual reversal starts a fresh hold',()=>{
  const s=fixture({mode:'walk'})
  const g=s.gateIndex.fwdP
  s.position=[g.x,g.y+1.6,g.z]
  advanceGates(s,21)
  refreshGates(s)
  assert(g.open&&g.progress===1&&g.blocked)
  s.position=[0,1.6,25]
  advanceGates(s,.05)
  assert(!g.open&&g.progress<1)
  assert(commandGate(s,g.id,true))
  advanceGates(s,.05)
  advanceGates(s,19.999)
  assert(g.open)
  advanceGates(s,.002)
  assert(!g.open)
})


test('each aft lock seals before equalising, supports cancellation, and preserves the other lock',()=>{
  for(const side of ['P','S']){
    const s=fixture(),inner=s.gateIndex['baylock'+side],outer=s.gateIndex['stair'+side]
    const other=s.gateIndex['baylock'+(side==='S'?'P':'S')]
    assert.equal(inner.mate,outer.id)
    assert.equal(outer.mate,inner.id)
    const tick=(n,dt=.025)=>{
      for(let j=0;j<n;j++){
        advanceGates(s,dt)
        refreshGates(s)
        assert.equal(inner.progress*outer.progress,0,'Both leaves moved away from their seats')
        assert(!(inner.open&&outer.open))
      }
    }
    assert(inner.open&&!outer.open)
    assert(commandGate(s,outer.id))
    assert(!inner.open&&outer.pending)
    tick(22)
    assert(inner.progress>0&&outer.equalize===1.35)
    assert(commandGate(s,inner.id,true))
    tick(66)
    assert(inner.progress===1&&!outer.pending)
    assert(commandGate(s,outer.id))
    tick(89)
    assert(!inner.progress&&!outer.progress&&outer.pending&&other.open)
    assert(commandGate(s,outer.id))
    assert(!outer.pending)
    tick(66)
    assert(!inner.progress&&!outer.progress)
    commandGate(s,outer.id,true)
    tick(104)
    assert(outer.progress===1&&other.progress===1)
    Object.assign(s,{mode:'walk',zone:'deck',position:[outer.x,1.54,outer.z]})
    assert(!commandGate(s,inner.id,true))
    tick(900)
    assert(outer.open&&outer.held===20)
    s.position[2]-=.83
    tick(55)
    assert(!outer.open&&!outer.progress)
    commandGate(s,inner.id,true)
    tick(14)
    isolate(s,true)
    tick(120)
    assert(!inner.pending&&!outer.pending&&!inner.progress&&!outer.progress)
    // Mix global and local commands while both sides are moving.
    for(let j=0;j<151;j++){
      if(j%11===0)isolate(s,j%22===0)
      else commandGate(s,(j%3?inner:outer).id)
      tick(j%13+1,.066)
    }
    isolate(s,false)
    tick(174)
    assert(inner.progress===1&&!outer.progress)
  }
})

test('shared links restore only a single open end and retain the requested cycle destination',()=>{
  for(const side of ['P','S']){
    const i='baylock'+side,o='stair'+side
    const s=fixture()
    for(const [options,expected] of [['open='+i+','+o,i],['open='+o,o],['shut='+i+','+o,null]]){
      restoreGates(s,viewRoute('#'+i+'?'+options).changes)
      advanceGates(s,0,true)
      for(const id of [i,o])assert.equal(s.gateIndex[id].progress,Number(id===expected),options)
    }
    restoreGates(s,new Map())
    advanceGates(s,0,true)
    commandGate(s,o,true)
    advanceGates(s,.33)
    assert(s.gateIndex[o].pending)
    const route=viewRoute(viewHash(viewRoute('#'+i).preset,s))
    const next=fixture()
    restoreGates(next,route.changes)
    advanceGates(next,0,true)
    assert(next.gateIndex[o].progress===1&&!next.gateIndex[i].progress)
  }
})


test('an opening straight ahead wins over a nearer door off to the side',()=>{
  const s=fixture({mode:'walk',position:[-4.529,1.395,39.734],yaw:Math.PI-.016})
  assert.equal(s.gateFocus,'fwdP')
  s.yaw=Math.PI/2
  refreshGates(s)
  assert.equal(s.gateFocus,'coreP')
})


test('plug covers are independent, stay open during a fill and never follow a link into flight',()=>{
  const route=viewRoute('#refuel?open=fuelS'), options={id:'refuel',landed:true,mode:'orbit',environment:'berth',ramp:true}
  const s=fixture(options)
  assert.equal(s.gateFocus,'fuelS')
  restoreGates(s,route.changes)
  advanceGates(s,0,true)
  const {fuelS:a,fuelP:b}=s.gateIndex
  assert.equal(a.progress,1)
  assert.equal(b.progress,0)
  advanceGates(s,120)
  assert.equal(a.progress,1)
  assert(commandGate(s,'fuelP'))
  advanceGates(s,.62)
  const before=b.progress
  assert(before>0&&before<1)
  assert(commandGate(s,'fuelP'))
  advanceGates(s,.18)
  assert(b.progress<before&&b.progress>0)
  advanceGates(s,2)
  assert.equal(b.progress,0)
  const saved=viewRoute(viewHash(route.preset,s))
  assert.equal(saved.changes.get('fuelS'),true)
  assert(!saved.changes.has('fuelP'))
  s.landed=false
  refreshGates(s)
  assert.equal(s.gateFocus,'')
  assert.equal(a.time,0)
  assert.equal(a.progress,0)
  restoreGates(s,route.changes)
  advanceGates(s,0,true)
  for(const g of [a,b]){
    assert(!commandGate(s,g.id))
    assert(!g.open)
    assert.equal(g.progress,0)
    assert.equal(g.blocked,'Land first')
  }
  s.landed=true
  s.zone='apron'
  s.mode='walk'
  s.position=[b.x,-4.95,b.z]
  refreshGates(s)
  assert.equal(s.gateFocus,'fuelP')
  assert(commandGate(s,'fuelP'))
  advanceGates(s,1)
  s.landed=false
  advanceGates(s,.001)
  assert(!b.open&&!b.progress)
})

test('each bank launches only its own probes above the sealed deck, including shared views',()=>{
  assert.deepEqual(portProbes,['orb1','orb3','orb5'])
  assert.deepEqual(starboardProbes,['orb2','orb4','orb6'])
  for(const [id,bank] of [['orbitalrack',[]],['orbitalout',portProbes],['orbitalprobe',starboardProbes],['orbitalpair',orbits]]){
    const s=fixture(),route=viewRoute('#'+id)
    missionView(s,route.preset,route.changes,true)
    for(const key of orbits){
      const g=s.gateIndex[key]
      assert.equal(g.open,bank.includes(key))
      assert(g.y>2.62&&g.z>4&&g.z<16)
      assert.equal(g.x,(portProbes.includes(key)?-1:1)*probeSkin(g.z))
    }
    assert(commandGate(s,'orb5',!s.gateIndex.orb5.open))
    const shared=viewRoute(viewHash(route.preset,s))
    const copy=fixture()
    missionView(copy,shared.preset,shared.changes,true)
    for(const key of orbits)assert.equal(copy.gateIndex[key].open,s.gateIndex[key].open,key)
  }
})

test('each mission bay can exchange its own four covers for a sensor cartridge, including on shared links',()=>{
  const s=fixture({doors:true,lift:false})
  const lids=bay=>s.gates.filter(g=>g.bay===bay)
  assert.deepEqual(s.packs,{A:'missiles',B:'survey',C:'missiles'})
  assert(lids('B').every(g=>!g.open&&g.blocked))
  assert(fitPack(s,'B','missiles'))
  setBank(s,'doors',true)
  advanceGates(s,4)
  for(const bay of ['A','B','C']){
    assert.equal(lids(bay).length,4)
    assert(lids(bay).every(g=>g.open&&g.progress===1))
  }
  assert(!fitPack(s,'D','survey'))
  assert(!fitPack(s,'A','unknown'))
  assert(!fitPack(s,'C','missiles'))
  assert(fitPack(s,'C','survey'))
  assert(s.doors&&lids('A').every(g=>g.open))
  for(const g of lids('C')){
    assert(!commandGate(s,g.id,true))
    assert(!g.open&&!g.progress&&!g.time)
  }
  assert(commandGate(s,'lid3',false))
  assert(commandGate(s,'orb2',true))
  const hash=viewHash(viewRoute('#magazine').preset,s)
  const route=viewRoute(hash)
  assert.deepEqual(route.pose.packs,s.packs)
  assert.equal(route.changes.get('lid3'),false)
  assert.equal(route.changes.get('orb2'),true)
  const copy=fixture({doors:true,lift:false,...route.pose})
  restoreGates(copy,route.changes)
  missionView(copy,route.preset,route.changes,true)
  advanceGates(copy,0,true)
  for(const g of s.gates)assert.equal(copy.gateIndex[g.id].open,g.open,g.id)
  assert(fitPack(s,'A','survey'))
  assert(fitPack(s,'B','survey'))
  setBank(s,'doors',true)
  assert(!s.doors)
  assert(fitPack(s,'B','missiles'))
  setBank(s,'doors',true)
  assert(lids('A').every(g=>!g.open)&&lids('B').every(g=>g.open))
  assert.equal(viewRoute('#bays?bayA=bad&bayD=survey').pose.packs,undefined)
})

test('bridge hatch, separation, return and the landed mounts keep their interlocks through reversal',()=>{
  const s=fixture()
  const {guard,podHatch,separate}=s.gateIndex
  assert(!commandGate(s,'guard'))
  assert(commandGate(s,'podHatch'))
  advanceGates(s,.9)
  assert(!commandGate(s,'separate'))
  assert(commandGate(s,'podHatch',false))
  assert(!commandGate(s,'separate'))
  advanceGates(s,1)
  assert(commandGate(s,'separate'))
  advanceGates(s,2)
  assert(!commandGate(s,'podHatch'))
  assert(commandGate(s,'separate',false))
  advanceGates(s,.5)
  assert(!commandGate(s,'podHatch'))
  advanceGates(s,2)
  assert(commandGate(s,'podHatch',true))
  const route=viewRoute('#eject?open=guard,podHatch')
  missionView(s,route.preset,route.changes,true)
  assert.equal(separate.progress,1)
  assert(!podHatch.open&&!podHatch.time&&!guard.open)
  s.landed=true
  advanceGates(s,.1)
  assert(!separate.open&&!separate.progress)
  assert(!commandGate(s,'separate'))
  assert(commandGate(s,'guard'))
  advanceGates(s,2)
  assert(guard.progress>0&&guard.progress<1)
  s.landed=false
  advanceGates(s,.01)
  assert(!guard.open&&!guard.progress)
})

test('the open or moving bridge hatch keeps a walker off the drop, including at a sprint',()=>{
  const s=fixture({mode:'walk'})
  const g=s.gateIndex.podHatch
  const lip=g.width/2+.2
  s.position=[0,1.6,g.z]
  assert(!commandGate(s,g.id,true))
  for(const side of [-1,1]){
    const p={x:0,z:g.z+side*.93}
    assert(inside(p.x,p.z))
    s.position=[0,1.6,p.z]
    assert(commandGate(s,g.id,true))
    advanceGates(s,1)
    move(p,0,-side*3,s.gates)
    assert(Math.abs((p.z-g.z)*side-lip)<.00011)
    s.position=[p.x,1.6,p.z]
    advanceGates(s,.05)
    assert(g.open)
    assert(commandGate(s,g.id,false))
    move(p,0,-side*3,s.gates)
    assert(Math.abs((p.z-g.z)*side-lip)<.00011)
    advanceGates(s,2)
    move(p,0,-side*.45,s.gates)
    assert(Math.abs(p.z-g.z)<lip-.4)
  }
})
