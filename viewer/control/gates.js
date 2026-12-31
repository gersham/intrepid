// SC-07 door controller. Position is shared by the drawing, clearance sweep,
// click targets and rendered leaves. Commands can reverse a moving panel.
import plan from '../../model/plan.json' with {type: 'json'}
import ship from '../../ship.json' with {type: 'json'}
import {canCargo, canSwing} from './surface.js'

import {covers, equipment, fitted, defaultPacks, missionBlock, resetIncompatible} from './mission.js'

const {lift, cargoHatches:h, ramp, stations} = ship
const clamp = x => Math.max(0,Math.min(1,x))
const smooth = t => t*t*(3-2*t)
const aft = [-1,1].map(side=>({
  id:side<0?'cargoP':'cargoS',title:side<0?'Port cargo hatch':'Starboard cargo hatch',
  group:'External access',kind:'cargo',x:side*(h.inner+h.outer)*.5,y:h.sill,
  z:h.face,width:h.outer-h.inner,axis:'x',closed:true
}))
const fuel = [-1,1].flatMap(side=>{
  const tag=side<0?'P':'S',label=side<0?'Port':'Starboard'
  const cover=(id,name,d)=>({
    id:id+tag,title:label+' '+name,group:'External access',kind:'fuel',
    x:side*d.offset,y:d.height,z:d.station,width:d.length,span:d.width,
    axis:'z',closed:true,duration:d.duration
  })
  return [cover('fuel','fuel cover',ship.fuelPorts),cover('react','diamond rod cover',ship.reactantPorts)]
})
const schedule = [...plan.gates,
  {id:'lower',title:'Lift · ground exit',kind:'lift',group:'Forward deck',
    x:0,y:-lift.travel,z:lift.station-lift.radius,width:lift.clearDoor,axis:'x',closed:true},
  {id:'ramp',title:'Vehicle ramp',kind:'ramp',group:'External access',
    x:0,y:ship.bayElevation,z:stations.at(-1),width:ramp[0],axis:'x',closed:true},
  ...aft,...fuel,...covers,...equipment]
const bank = {cargo:'cargo',doors:'cover'}
const holdSeconds = 20
const cycleSeconds = 1.35
const mateOf = (s,g) => g.mate && s.gateIndex[g.mate]
const interior = g => g.kind==='pressure'||g.kind==='interior'
const atDeck = s => s.mode==='walk' && !s.ghost && (!s.zone || s.zone==='deck')
const plane = (g,x,z) => g.axis==='x'?z-g.z:x-g.x
const across = (g,x,z) => Math.abs(g.axis==='x'?x-g.x:z-g.z)
const occupied = (g,x,z) => across(g,x,z)<g.width*.5+.18 &&
  (g.id==='upper'?z>3.01&&z<4.11:Math.abs(plane(g,x,z))<.314)
export function initializeGates(s) {
  if(s.gates)return
  s.packs??={...defaultPacks}
  s.gates=schedule.map((g,index)=>{
    const mark=interior(g)?(g.kind==='pressure'?'P':'D')+String(index+1).padStart(2,'0'):''
    const open=g.kind==='cargo'?!!(s.landed&&s.cargo):g.kind==='cover'?!!s.doors&&fitted(s,g):
      g.id==='ramp'?!!s.landed&&s.ramp!==false:g.id==='lower'?!!(s.landed&&s.lift):
      g.id==='upper'?!s.landed||!s.lift:!g.closed
    // The upper gate includes the two curved entrance leaves on the car.
    const line=g.id==='upper'?3.566:g.axis==='x'?g.z:g.x
    const clearance=g.id==='upper'?.514:.29
    return {...g,mark,open,progress:+open,time:+open,held:0,pending:false,equalize:0,autoClose:interior(g)?holdSeconds:0,blocked:'',line,clearance,
      passage:interior(g)||g.id==='upper'}
  })
  s.gateIndex=Object.fromEntries(s.gates.map(g=>[g.id,g]))
  s.gateFocus=''
}

export function setBank(s,key,value) {
  s[key]=!!value && s.gates.some(g=>g.kind===bank[key]&&fitted(s,g))
  for(const g of s.gates)if(g.kind===bank[key])g.open=s[key]&&fitted(s,g)
}

function blocked(g,s) {
  if(g.kind==='mission'||g.kind==='cover')return missionBlock(s,g)
  const [x,,z]=s.position??[]
  const deck=atDeck(s)
  const opposite=mateOf(s,g)
  if(g.id===s.climb?.gate)return 'Ladder in use'
  if(opposite&&!g.open&&!g.pending&&deck&&occupied(opposite,x,z))return 'Clear the other threshold'
  if(g.kind==='fuel')return s.landed?'':'Land first'
  if(g.id==='ramp'||g.kind==='cargo'){
    if(s.handling)return 'Cranes in use'
    if(!s.landed)return 'Land first'
    if(s.mode==='walk'&&(s.ghost||s.zone==='car'))return 'Return to the deck'
    const clear=g.id==='ramp'?canSwing(s,true):canCargo(s,true)
    return clear?'':'Stand clear at the stern'
  }
  if(g.kind==='lift'){
    const top=g.id==='upper'
    if(top?(s.lift||s.lockProgress>0):(!s.landed||!s.lift||s.lockProgress!==1))
      return top?'Return the lift to the deck':'Lower the lift first'
    if(!top&&g.open&&s.mode==='walk'&&s.zone==='car'&&z<1.09)return 'Clear the lift threshold'
  }
  if(g.passage&&g.open&&deck&&occupied(g,x,z))return 'Clear the threshold'
  const side=g.id.slice(-1)
  if(g.kind==='external'&&!g.open){
    const safe=['inner','lock'].every(key=>{
      const pair=s.gateIndex[key+side]
      return !pair.open&&pair.progress===0
    })
    if(!safe)return 'Seal both inner hatches first'
  }
  if(!g.open&&/^(inner|lock)[PS]$/.test(g.id)){
    const outer=s.gateIndex['outer'+side]
    if(outer.open||outer.progress>0)return 'Seal the outer hatch first'
  }
  return ''
}

function sealFuel(s) {
  if(s.landed)return
  for(const g of s.gates)if(g.kind==='fuel'&&(g.open||g.time)){
    g.open=false
    g.progress=g.time=0
    s.gatesChanged=true
  }
}

// Update after camera movement, including a map jump directly to a sill.
// Occupied thresholds stay open. An airlock may never vent into the ship.
export function refreshGates(s) {
  sealFuel(s)
  let best=Infinity
  const fx=Math.sin(s.yaw??0),fz=-Math.cos(s.yaw??0)
  const [x,y,z]=s.position??[]
  const local=s.mode==='walk'&&!s.ghost&&!s.seat&&!s.climb&&s.zone!=='tube'
  s.gateFocus=''
  for(const g of s.gates){
    if(atDeck(s)&&g.passage&&!g.open&&across(g,x,z)<g.width*.5+.18&&
      Math.abs((g.axis==='x'?z:x)-g.line)<g.clearance-.001&&!blocked(g,s)){
      // Relocation directly to a threshold is an instantaneous cut. Seat
      // the opposite leaf before opening a door around the new arrival.
      const mate=mateOf(s,g)
      if(mate){
        mate.open=mate.pending=g.pending=false
        mate.time=mate.progress=mate.equalize=g.equalize=0
      }
      g.open=true
      g.progress=g.time=1
      g.held=0
      g.manual=false
      s.gatesChanged=true
    }
    g.blocked=blocked(g,s)
    if(g.kind==='mission'){
      if(local&&g.id==='podHatch'&&Math.abs(y-1.49)<.78&&Math.hypot(x,z-g.z)<1.63&&!g.blocked)s.gateFocus=g.id
      continue
    }
    if(g.kind==='fuel'){
      if(local&&s.zone==='apron'&&s.landed&&Math.hypot(x-g.x,z-g.z)<1.9)s.gateFocus=g.id
      continue
    }
    if(!local||g.kind==='cover'||Math.abs(y-g.y-1.6)>1.38)continue
    const d=Math.hypot(plane(g,x,z),Math.max(0,across(g,x,z)-g.width*.48))
    if(d>2.48)continue
    const ahead=((g.x-x)*fx+(g.z-z)*fz)/Math.max(.01,Math.hypot(g.x-x,g.z-z))
    // A side door can be physically closer at a junction. Prefer the
    // opening actually intersected by the traveller's forward sightline.
    const normal=g.axis==='x'?fz:fx
    const along=Math.abs(normal)>.02?-plane(g,x,z)/normal:Infinity
    const aimed=along>=0&&along<=2.55&&across(g,x+fx*along,z+fz*along)<g.width*.5+.07
    const score=d+(1-ahead)*1.31+(aimed?0:.85)+(g.blocked?1.7:0)
    if(score<best){
      best=score
      s.gateFocus=g.id
    }
  }
  if(local&&s.ladder)s.gateFocus=s.ladder.gate
  if(s.mode==='orbit'&&s.missionFocus)s.gateFocus=s.missionFocus
  if(s.landed&&s.id==='canisters'&&s.mode==='orbit')s.gateFocus='reactS'
  if(s.landed&&s.id==='refuel'&&s.mode==='orbit')s.gateFocus='fuelS'
}

export function commandGate(s,id,open) {
  const g=s.gateIndex[id]
  if(!Object.hasOwn(s.gateIndex,id)||(g.open||g.pending)===open||blocked(g,s))return false
  g.releaseAfterSeal=false
  g.held=0
  const request=open??!(g.open||g.pending)
  g.pending=false
  g.equalize=0
  const opposite=mateOf(s,g)
  if(request&&opposite){
    // Either side may request a cycle. A second request reverses it.
    opposite.open=opposite.pending=false
    opposite.equalize=opposite.held=0
    if(g.progress===0&&(!g.open)){
      g.pending=true
      g.equalize=cycleSeconds
      return true
    }
  }
  g.open=request
  if(g.kind==='cargo')s.cargo=s.gates.some(o=>o.kind==='cargo'&&o.open)
  if(g.kind==='cover')s.doors=s.gates.some(o=>o.kind==='cover'&&o.open)
  if(id==='ramp')s.ramp=g.open
  if(g.kind==='lift')g.manual=!g.open
  return true
}

export function isolate(s,secure) {
  // Seal any open outer collar before releasing either inner door.
  for(const g of s.gates)if(g.kind==='external')commandGate(s,g.id,false)
  for(const g of s.gates)if(interior(g)||g.id==='upper'){
    g.releaseAfterSeal=!secure&&/^(inner|lock)[PS]$/.test(g.id)&&!!blocked(g,s)&&!g.open
    commandGate(s,g.id,!secure&&!g.id.startsWith('stair'))
  }
}

// Launch covers and freight hatches support both bank commands and
// independent operation. The bank indicator stays lit for a partial opening.
export function advanceGates(s,dt,snap=false,elapsed=dt) {
  if(!s.landed)s.cargo=false
  resetIncompatible(s)
  sealFuel(s)
  for(const [key,kind] of Object.entries(bank)){
    if(!!s[key]!==s.gates.some(g=>g.kind===kind&&g.open))setBank(s,key,s[key])
  }
  // Resolve both locks against the previous frame before moving any
  // leaves. Results are independent of port/starboard iteration order.
  for(const g of s.gates)if(g.pending){
    const opposite=mateOf(s,g)
    if(opposite.open){g.pending=false;g.equalize=0;continue}
    if(opposite.progress>0&&!snap)continue
    g.equalize=snap?0:Math.max(0,g.equalize-dt)
    if(g.equalize===0){
      g.pending=false
      g.open=true
      g.held=0
      s.gatesChanged=true
    }
  }
  for(const g of s.gates){
    if(g.kind==='lift'||g.kind==='ramp')continue
    if(g.releaseAfterSeal&&commandGate(s,g.id,true))s.gatesChanged=true
    const duration=g.duration|| (g.kind==='fuel'?ship.fuelPorts.duration:g.kind==='cargo'?3.8:g.kind==='cover'?1/.63:g.kind==='external'?1.84:
      g.kind==='pressure'?1.16:.83)
    let motion=dt
    if(g.autoClose&&g.open&&!snap){
      // Only count time spent fully retracted. Use real seconds even when
      // animation steps are capped for a slow frame or a background tab.
      const fullyOpen=g.time===1?elapsed:Math.max(0,dt-(1-g.time)*duration)
      const remaining=g.autoClose-g.held
      g.held=Math.min(g.autoClose,g.held+fullyOpen)
      if(g.held>=g.autoClose-1e-9&&commandGate(s,g.id,false)){
        // A blocked threshold stays armed and retries as soon as it clears.
        motion=Math.min(dt,Math.max(0,fullyOpen-remaining))
        s.gatesChanged=true
      }
    }
    g.time=snap||(!s.landed&&g.kind==='cargo')?+g.open:clamp(g.time+(g.open?motion:-motion)/duration)
    g.progress=smooth(g.time)
  }
}

// The lift cycle owns both doors during travel. An operator can seal or
// reopen a door at its landing without cycling the entire lift.
export function liftGates(s,dt,close,exit,snap) {
  const {upper,lower}=s.gateIndex
  for(const g of [upper,lower]){
    const top=g===upper
    const docked=top?!s.lift&&s.lockProgress===0:s.lift&&s.lockProgress===1
    const automatic=top?1-close:exit
    if(!docked){
      g.open=top?!s.lift:s.lift
      g.progress=g.open||snap?automatic:Math.min(g.progress,automatic)
      g.time=g.progress
      continue
    }
    g.open=!g.manual
    g.time=snap?+g.open:clamp(g.time+(g.open?dt:-dt)/.91)
    g.progress=smooth(g.time)
  }
}

export function cycleGates(s) {
  for(const g of s.gates)if(g.kind==='lift')g.manual=false
}

export function gateAtPoint(s,p) {
  // A ray must first hit visible metal, then fall on a jamb, button or sill.
  let near=null,best=Infinity
  for(const g of s.gates){
    if(g.id==='podHatch'&&Math.abs(p.y)<.13&&Math.hypot(p.x,p.z-g.z)<.693)return g.id
    if(g.kind==='fuel'&&s.landed&&Math.abs(p.y-g.y)<.25&&
      Math.abs(p.x-g.x)<g.span/2&&Math.abs(p.z-g.z)<g.width/2)return g.id
    if(!g.passage&&g.kind!=='external')continue
    const depth=Math.abs(plane(g,p.x,p.z)), span=across(g,p.x,p.z)
    const h=p.y-g.y
    if(depth>(g.id==='upper'?.77:.32)||h<-.11||h>2.34||span>g.width/2+.22)continue
    const d=depth+Math.abs(span-g.width/2)*.15
    if(d<best){near=g.id;best=d}
  }
  return near
}

// Share only a safe, stationary pose. Restore external openings last, and
// never let a link open both ends of a pressure chamber at the same time.
export function restoreGates(s,changes) {
  const gates=s.gates
  for(const g of gates) {
    g.held=g.equalize=0
    g.pending=false
    g.releaseAfterSeal=false
    if(g.kind==='external')g.open=false
    if(interior(g))g.open=changes.get(g.id)??!g.closed
    if(g.kind==='cover')g.open=fitted(s,g)&&(changes.get(g.id)??!!s.doors)
    if(g.kind==='fuel')g.open=s.landed&&!!changes.get(g.id)
    if(g.kind==='cargo')g.open=s.landed&&(changes.get(g.id)??!!s.cargo)
    if(g.kind==='ramp')g.open=s.ramp=s.landed&&(changes.get(g.id)??!!s.ramp)
    if(g.kind==='lift'){
      g.manual=changes.get(g.id)===false
      g.open=!g.manual&&(g.id==='upper'?!s.lift:s.lift)
    }
  }
  for(const side of ['P','S']){
    const inner=s.gateIndex['baylock'+side],stair=s.gateIndex['stair'+side]
    // Prefer the inner gate for contradictory links. A lone stairhead
    // instruction implies a sealed inner door, just like a local cycle.
    if(stair.open&&inner.open){
      if(changes.get(inner.id))stair.open=false
      else inner.open=false
    }
    if(!changes.get('outer'+side))continue
    const pair=[s.gateIndex['inner'+side],s.gateIndex['lock'+side]]
    if(pair.every(g=>!g.open))s.gateIndex['outer'+side].open=true
  }
  s.doors=gates.some(g=>g.kind==='cover'&&g.open)
  s.cargo=gates.some(g=>g.kind==='cargo'&&g.open)
  s.snapGates=true
}
