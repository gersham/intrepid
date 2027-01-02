// Metres in the viewer frame (starboard, up, aft). Every pose is a pure
// function of the loading position, including reverse playback and seeking.
import ship from '../../ship.json' with { type:'json' }

const { side, centre, pairs, box:[,length,height], seat, carry } = ship.freight
const deck = ship.bayElevation, ground = ship.groundElevation
const mid = (ship.bayWidth / 2 + ship.cargoEdge) / 2
const transfer = centre.stations.at(-1)
const lift = deck + height + 2 * seat + carry
const low = deck + seat, high = low + height + seat
const rest = deck + ship.bayHeight - side.hoist + .06
const home = side.stations[1]
const middle = bay => bay === 'C' ? 0 : bay === 'P' ? -mid : mid
const clamped = t => Math.max(0, Math.min(1, t))
const mix = (a,b,t) => a + (b-a)*t
export const loadNames = { apc:'Survey team + 4 TEU', trade:'APC + 8 TEU', empty:'Clear deck', freight:'24 containers' }
export const validLoad = key => typeof key === 'string' && Object.hasOwn(loadNames,key)
export const handlingTime = 144
export const pickOrder = {}
export function ease(t,a=0,b=1) {
  const u=clamped((t-a)/(b-a))
  return u*u*(3-2*u)
}
// One lift per door. The two trolleys may share the central bridge,
// or one may run straight through to a wing stack while the other crosses.
// Place the middle lane before the near lane closes its way in.
const slots = new Map()
for (const bay of ['P','S','C']) {
  const main=bay==='C'
  const list=pickOrder[bay]=[]
  for (const [j,z] of (main?centre:side).stations.entries()) {
    const lanes=main?centre.lanes:[middle(bay)]
    for (const [i,x] of lanes.entries()) {
      const slot=bay+(j+1)+(main?'LMR'[i]:'')
      const stack=[{slot,tier:'lower',x,y:low,z},{slot,tier:'upper',x,y:high,z}]
      slots.set(slot,stack)
      list.push(...stack)
    }
  }
}
const runs=pairs.flatMap(([p,s])=>[0,1].map(t=>[slots.get(p)[t],slots.get(s)[t]]))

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

// The cross-rail links are fixed. Only when both bridges are docked
// can a trolley leave a wing. Its spreader retains the same four pins all
// the way from the apron to the destination. The empty trolley retraces
// the route at full lift before the wing bridge can depart.
function transferPair(state,pair,t,round) {
  const extension=(round===0?ease(t,0,.077):1)-(round===runs.length-1?ease(t,.951,1):0)
  const out=ease(t,.08,.196), take=ease(t,.196,.286)
  const grip=ease(t,.286,.305)-ease(t,.79,.806)
  const up=ease(t,.305,.397), arrive=ease(t,.397,.544)
  const cross=ease(t,.55,.639)-ease(t,.897,.972)
  const run=ease(t,.645,.693)-ease(t,.844,.891)
  const down=ease(t,.693,.772), clear=ease(t,.806,.844)
  const row=pair.find(b=>b.slot.startsWith('C'))?.z??transfer
  const bridge=state.bridges.C=mix(transfer,row,run)
  state.route=pair.map(b=>b.slot)
  state.operation=t<.196?'Reach':t<.397?'Hoist':t<.55?'Receive':
    t<.645&&pair.some(b=>b.slot[0]==='C')?'Traverse':
    t<.693?'Travel':t<.79?'Secure':'Return'
  for(const [index,item] of pair.entries()){
    const {slot,tier,x,y,z}=item, bay=index?'S':'P'
    const main=slot[0]==='C'
    const bottom=ground+(tier==='upper'?.126:.006)
    const to=main?transfer:z
    const back=main?ease(t,.973,1):ease(t,.844,.95)
    const wing=state.bridges[bay]=mix(home,side.pickup,out)+(to-side.pickup)*arrive+(home-to)*back
    const cx=mix(middle(bay),x,cross)
    const cz=wing+(main?bridge-transfer:0)
    const head=mix(rest,bottom+height,take)+(lift-bottom)*up+(y-lift)*down+(rest-y-height)*clear
    state.cranes[bay]={x:cx,y:head,z:cz,extension,grip}
    if(t<.305)active(state,item,middle(bay),bottom,side.pickup)
    else if(t<.772)active(state,item,cx,head-height,cz)
    else active(state,item,x,y,z)
    lock(state,item,t,.693,.772,.79)
    if(t>=.79)state.count++
  }
}

export function manifest(load='apc',progress=null) {
  const cycle=progress!=null
  const state={cases:{},locks:{},tiers:{},bridges:{C:transfer,P:home,S:home},cranes:{},
    vehicle:!cycle&&(load==='apc'||load==='trade'),field:!cycle&&load==='apc',count:0}
  for(const bay of ['P','S']){
    state.cranes[bay]={x:middle(bay),y:rest,z:home,extension:0}
    if(state.vehicle)for(const item of pickOrder[bay]){
      if(item.z+length/2>=ship.cargoAccess)continue
      if(state.field&&ship.vehicleBays.slots.includes(item.slot)){
        state.locks[item.slot]={rise:1,turn:1}
        continue
      }
      stored(state,item)
      state.count++
    }
  }
  if(!cycle&&load!=='freight')return state
  const p=(cycle?clamped(progress):1)*runs.length
  const round=Math.floor(p)
  for(let j=0;j<round;j++)for(const item of runs[j])stored(state,item)
  state.count=round*2
  if(round<runs.length)transferPair(state,runs[round],p-round,round)
  return state
}

// One form of the kinematics for rendering and offline geometry checks.
export function transform(r,state) {
  const {role,bay,pivot:[u,h,v],slot}=r
  const crane=state.cranes[bay]
  let x=u,y=h,z=v,angle=0,scale=1,turn=0
  if(role==='vehicles')return state.field?{x,y,z}:null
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
  } else if(role==='bridge'){
    z=state.bridges[bay]
  } else {
    z=crane.z
    x=crane.x
    if(role==='spreader'){
      y=crane.y
      turn=(crane.grip||0)*Math.PI/2
    }
    if(role==='ropes')scale=1+(rest-crane.y)/r.length
  }
  return {x,y,z,angle,scale,turn}
}
