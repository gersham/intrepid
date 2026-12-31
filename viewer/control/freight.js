// Metres in the viewer frame (starboard, up, aft). Every pose is a pure
// function of the loading position, including reverse playback and seeking.
import ship from '../../ship.json' with { type:'json' }
import { rampHeight } from './ramp.js'

const { side, centre, carrier, box:[,length,height], seat, carry } = ship.freight
const deck = ship.bayElevation, ground = ship.groundElevation
const mid = (ship.bayWidth / 2 + ship.cargoEdge) / 2
const transfer = centre.stations.at(-1)
const lift = deck + height + 2 * seat + carry
const low = deck + seat, high = low + height + seat
const rail = bay => deck + ship.bayHeight - (bay === 'C' ? centre : side).hoist + .06
const parked = bay => (bay === 'C' ? centre.stations[0] : side.stations[1])
const middle = bay => bay === 'C' ? 0 : bay === 'P' ? -mid : mid
const clamped = t => Math.max(0, Math.min(1, t))
const mix = (a,b,t) => a + (b-a)*t
const ramp = ship.stations.at(-1)
export const loadNames = { apc:'Survey APC + 8 TEU', empty:'Clear deck', freight:'24 containers' }
export const validLoad = key => typeof key === 'string' && Object.hasOwn(loadNames,key)
export const handlingTime = 144
export const pickOrder = {}
export function ease(t,a=0,b=1) {
  const u=clamped((t-a)/(b-a))
  return u*u*(3-2*u)
}
for (const bay of ['P','S','C']) {
  const main=bay==='C'
  const list=pickOrder[bay]=[]
  for (const [j,z] of (main?centre:side).stations.entries()) {
    const row=main?[0,2,1]:[0]
    for (const i of row) {
      const slot=bay+(j+1)+(main?'LMR'[i]:'')
      // The fixed brow admits one level unit. The last top box waits
      // in the slings while the sled places its partner underneath.
      for (const tier of slot==='C2M'?['upper','lower']:['lower','upper'])
        list.push({slot,tier,x:main?centre.lanes[i]:middle(bay),y:tier==='upper'?high:low,z})
    }
  }
}
function stored(state,cell) {
  state.cases[cell.slot+cell.tier]=cell
  state.locks[cell.slot]={rise:1,turn:1}
  if(cell.tier==='upper')state.tiers[cell.slot]=1
}
function active(state,item,x,y,z) {
  state.cases[item.slot+item.tier]={x,y,z}
}
function lock(state,item,t,drop,down,twist) {
  if(item.tier==='lower')state.locks[item.slot]={rise:ease(t,drop-.068,drop),turn:ease(t,down,twist)}
  else state.tiers[item.slot]=ease(t,down,twist)
}

function outrigger(state,bay,item,t,whole) {
  const {x,y,z}=item
  const bottom=ground+(item.tier==='upper'?.126:.006)
  const rest=rail(bay)
  const extension=ease(whole,0,.022)-ease(whole,.981,1)
  const at=mix(parked(bay),side.pickup, ease(t,.135,.26))
    +(z-side.pickup)*ease(t,.49,.69)+(parked(bay)-z)*ease(t,.89,.985)
  const h=mix(rest,bottom+height,ease(t,.26,.375))
    +(lift-bottom)*ease(t,.393,.49)+(y-lift)*ease(t,.705,.81)
    +(rest-y-height)*ease(t,.833,.89)
  state.cranes[bay]={x,y:h,z:at,extension,grip:ease(t,.375,.393)-ease(t,.821,.833)}
  active(state,item,x,t<.393?bottom:t<.81?h-height:y,t<.49?side.pickup:t<.69?at:z)
  lock(state,item,t,.705,.81,.821)
}

function inboard(state,item,t,i) {
  const {x,y,z,tier}=item
  const last=item.slot==='C2M', under=last&&tier==='lower'
  const rest=rail('C')
  const from=deck+carrier.jacking
  const place=under?ease(t,.32,.455):0
  const close=under?ease(t,.461,.519):0
  const retract=under?ease(t,.531,.59):0
  const release=under?ease(t,.61,.663):0
  const forward=ease(t,0,.247), reverse=under?ease(t,.687,.94):ease(t,.436,.877)
  const cz=mix(side.pickup,transfer,forward-reverse)
  // A pair of independent powered side frames follows all six ramp
  // contacts. Lower and withdraw the forks after seating the last case.
  state.loader={z:cz,y:from-(place-release)*(from-low)-.011*(close-release),
    width:carrier.offset+carrier.withdraw*(retract-ease(t,.921,.985))}
  if(under) {
    active(state,item,0,mix(from,low,place),cz<transfer+.001 || t>=.32?transfer:cz)
    const top=mix(lift,high,ease(t,.702,.802))
    active(state, pickOrder.C[i-1],0,top,transfer)
    state.tiers[item.slot]=ease(t,.802,.811)
    state.cranes.C={x:0,grip:1-ease(t,.811,.82),y:top+height+(rest-height-high)*ease(t,.82,.908),
      z:mix(transfer,parked('C'),ease(t,.91,.99))}
    lock(state,item,t,.32,.455,.513)
    return
  }
  const take=ease(t,.181,.315), up=ease(t,.337,.428)
  const run=ease(t,.474,.621), traverse=ease(t,.633,.714)
  const down=last?0:ease(t,.722,.818)
  const home=last?0:ease(t,.904,.999)
  const bx=mix(0,x,traverse),bz=mix(transfer,z,run)
  const carryY=mix(from,lift,up)+(y-lift)*down
  active(state,item,bx,carryY,t<.247?cz:bz)
  const drop=mix(rest,from+height,take)+(carryY-from)
  state.cranes.C={x:bx*(1-home),grip:ease(t,.315,.337)-(last?0:ease(t,.828,.837)),y:drop+(last?0:(rest-y-height)*ease(t,.837,.897)),
    z:mix(parked('C'),transfer,ease(t,0,.178))+(bz-transfer)+(parked('C')-z)*home}
  if(!last)lock(state,item,t,.722,.818,.828)
}

export function manifest(load='apc',progress=null) {
  const cycle=progress!=null
  const state={cases:{},locks:{},tiers:{},cranes:{},vehicle:!cycle&&load==='apc',count:0}
  for (const [bay,order] of Object.entries(pickOrder)) {
    state.cranes[bay]={x:middle(bay),y:rail(bay),z:parked(bay),extension:0}
    if(!cycle&&load!=='freight'){
      // Leave the cross-door and the run to each stern hatch clear.
      if(state.vehicle&&bay!=='C')for(const item of order){
        if(item.z+length/2>=ship.cargoAccess)continue
        stored(state,item)
        state.count++
      }
      continue
    }
    const p=(cycle?clamped(progress):1)*order.length
    const i=Math.floor(p), t=p-i
    for(let j=0;j<i;j++)stored(state,order[j])
    state.count+=i
    if(i===order.length)continue
    const item=order[i]
    if(bay==='C'){
      state.slot=item.slot
      state.tier=item.tier
      if(item.slot==='C2M' && (item.tier==='lower'||t>=.428)) {
        state.locks.C2M={rise:0,turn:0}
        if(item.tier==='lower')state.count--
      }
      inboard(state,item,t,i)
    } else outrigger(state,bay,item,t,progress)
  }
  return state
}

export function wheelHeight(z) {
  // Clearance above the tread bars over the crest and at the rounded toe.
  return deck+rampHeight(z-ramp,carrier.wheel+.015,carrier.wheel)
}

// One form of the kinematics for rendering and offline geometry checks.
export function transform(r,state) {
  const {role,bay,pivot:[u,h,v],slot}=r
  const crane=state.cranes[bay]
  let x=u,y=h,z=v,angle=0,scale=1,turn=0
  if(role==='seat') {
    const lock=state.locks[slot]
    y=deck-r.rise*(1-(lock?.rise||0))
    turn=(lock?.turn||0)*Math.PI/2
  } else if(role==='lower'||role==='upper') {
    const item=state.cases[slot+role]
    if(!item)return null
    return role==='upper'?{...item,turn:(state.tiers[slot]||0)*Math.PI/2}:item
  } else if(role==='extension'||role==='stay'||role==='jack') {
    const d=r.run*crane.extension
    if(role!=='stay')z+=d
    if(role!=='extension'){
      const a=Math.acos((r.span+d)/(2*r.link))-Math.acos(r.span/(2*r.link))
      angle=role==='stay'?a:-a
    }
  } else if(role==='loader'||role==='rod'||role==='bogie') {
    if(!state.loader)return null
    const s=state.loader
    x=s.width*r.side
    z=s.z+(r.axle||0)
    y=s.y
    if(r.stage)y=mix(y,wheelHeight(z)-carrier.wheel+carrier.jacking,r.stage/(carrier.stages-1))
  } else {
    z=crane.z
    if(role!=='bridge')x=crane.x
    if(role==='spreader'){
      y=crane.y
      turn=(crane.grip||0)*Math.PI/2
    }
    if(role==='ropes')scale=1+(rail(bay)-crane.y)/r.length
  }
  return {x,y,z,angle,scale,turn}
}
