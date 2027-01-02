// Landed routes join the inset deck outline at the two real openings.
// Keep apron, lift and ramp separate in the overlap under the nose and tail.
import ship from '../../ship.json' with {type:'json'}
import {inside, move, floorHeight, walkLoad} from './deck.js'
import {rampHeight,rampFoot} from './ramp.js'

const {lift, groundElevation: ground, bayElevation:bay, cargoHatches:hatches} = ship
const floor = floorHeight()
const hinge = ship.stations.at(-1)
const toe = hinge + Math.sqrt(ship.ramp[1]**2 - (ground-bay)**2)
const aim = lift.station
const lip = aim - lift.radius
const lowerDoor = lift.clearDoor/2 - .239
// The rails are outside the running surface. Reserve room for a walker's
// shoulders along the exposed sides of the leaf.
export const rampLane = ship.ramp[0]/2-.275
const ramSweep = ship.rampSkinWidth/2+.275
const deckEnd = hinge-.67
const padEnd = hinge+rampFoot+.04
const door = lip - lift.stepProjection
const travel = lift.travel
const carRadius = lift.radius-.66
const deckHeight = travel+ground+.36
// Bound the walking area at the raised perimeter drains and approach lamps.
const worldBounds = {left:-25.15,right:25.15,fore:-28.16,aft:111.66}
// Walking height clears the gloves. Lower orbits need the full reach of
// the ramp watch, the load inspector's terminal and the raised signal hand.
// Each row gives the centre and half-span in the two deck axes.
const crew = [
  [-3.786,hinge+5.952,.50,.47],
  [4.068,hinge+8.69,.55,.40],
  [-8.25,13.24,.36,.45],
  [-7.89,13.15,.36,.42]
]
const pallets = [[10.62,hinge+8.83,21],[-10.52,hinge+8.87,-16],[-9.67,14.43,12]].map(([x,z,deg])=>{
  const a=deg*Math.PI/180
  return {x,z,c:Math.cos(a),s:Math.sin(a)}
})
// The surface party and freight are asymmetric. Keep their actual positions
// for low camera orbits as well as for walking between them.
export const apronObjects = [
  ...crew.map(([x,z,halfX,halfZ])=>({x,z,c:1,s:0,halfX,halfZ,height:2})),
  ...pallets.map(p=>({...p,halfX:.85,halfZ:.58,height:p.x<0?1.52:.96}))
]
const clamp = (x,l,h)=>Math.min(h,Math.max(l,x))
const ease = x=>{ x=clamp(x,0,1);return x*x*(3-2*x) }
const skids = ship.landingGear.map(([x,z],index)=>{
  const w=index ? ship.mainGear.halfPad : ship.noseGear.halfLength
  const d=index ? ship.mainGear.halfLength : ship.noseGear.halfPad
  return [x,z,w+.32,d+.32]
})
// The low service runs begin behind the nose well, independently of
// where the trunnions sit inside it.
const serviceStart = ship.noseGear.wellAft+.63
const hatchAngle = hatches.swing * Math.PI / 180
const [pinX,pinZ] = hatches.pivot
const hatchReach = Math.hypot(pinX-hatches.inner, pinZ-hatches.face+.36)

export function onPlatform(x,z) {
  return Math.hypot(x,z-aim)<=carRadius && inside(x,z)
}

export function canCycle(s) {
  if(s.mode!=='walk')return true
  if(s.ghost)return false
  const [x,,z]=s.position
  if(s.zone==='apron'){
    const r=Math.hypot(x,z-aim)
    return r>lift.radius+lift.stepProjection+.31 && r<7
  }
  if(s.zone==='ramp')return false
  return onPlatform(x,z)
}

// The local C/T controls appear near the stern. The full Doors panel can
// also command a clear loading area from elsewhere on a landed ship.
export function canSwing(s,remote=false) {
  if(s.handling)return false
  if(s.mode!=='walk')return true
  if(s.ghost||s.zone==='ramp'||s.zone==='car')return false
  const [x,,z]=s.position
  return (remote||z>hinge-6) && (z<deckEnd || z>hinge+rampFoot+.4 || Math.abs(x)>ramSweep)
}

// Reserve the swept sector of both doors for a complete opening or reversal.
// The cargo sills are 2.5 m above the apron. Only the ramp is a walkable exit.
export function canCargo(s,remote=false) {
  if(s.handling)return false
  if(!s.landed)return false
  if(s.mode!=='walk')return true
  if(s.ghost||s.zone==='ramp'||s.zone==='car')return false
  const [x,,z]=s.position
  if(!remote&&z<ship.cargoAccess-1)return false
  const u=pinX-Math.abs(x), v=z-pinZ
  const clearance=.42
  return z<hatches.face-.47-clearance || v*Math.cos(hatchAngle)-u*Math.sin(hatchAngle)>clearance ||
    Math.hypot(u,v)>hatchReach+clearance
}

export function clearPad(x,z) {
  if(x<worldBounds.left||x>worldBounds.right||z<worldBounds.fore||z>worldBounds.aft)return false
  for(const [cx,cz] of crew)if(Math.hypot(x-cx,z-cz)<.739)return false
  for(const pallet of pallets){
    const dx=x-pallet.x,dz=z-pallet.z
    const u=pallet.c*dx+pallet.s*dz,v=pallet.c*dz-pallet.s*dx
    if(Math.abs(u)<1.126&&Math.abs(v)<.85)return false
  }
  for(const [cx,cz,w,d] of skids)if(Math.abs(x-cx)<w&&Math.abs(z-cz)<d)return false
  // Keep people clear of low-slung pipes, both telescopic rams and the
  // full path of the lift car, including when it is above their heads.
  if(z>serviceStart&&z<hinge-4.73&&Math.abs(x)<2.57)return false
  if(z>hinge-.16&&z<padEnd&&Math.abs(x)<ramSweep)return false
  if(Math.hypot(x,z-aim)<lift.radius+.54)return false
  return true
}

function crossing(s,p,x,z) {
  const w=Math.abs(x)
  const lower=s.gateIndex?.lower
  const down=s.lift&&s.lockProgress>=1&&(!lower||(lower.open&&lower.progress===1))
  const open=s.ramp&&s.rampProgress>=1
  if(s.zone==='deck'){
    if(s.lift && onPlatform(p.x,p.z))s.zone='car'
    else if(open && p.z<deckEnd && z>=deckEnd && w<rampLane) s.zone='ramp'
    else if(open && p.z>=deckEnd && p.z<hinge && w<rampLane && z>=deckEnd) s.zone='ramp'
    else return false
  }
  if(s.zone==='ramp'){
    if(z<deckEnd && inside(x,z,walkLoad(s)))return 'deck'
    if(z>=padEnd && clearPad(x,z))return 'apron'
    if(w<=rampLane && z>=deckEnd && z<=padEnd)return 'ramp'
  }else if(s.zone==='car'){
    if(!s.lift&&s.lockProgress===0&&inside(x,z))return 'deck'
    if(down && z<door-.31 && clearPad(x,z))return 'apron'
    if(onPlatform(x,z) || (down&&w<lowerDoor&&z<=aim))return 'car'
  }else if(s.zone==='apron'){
    if(down && w<lowerDoor && p.z<=door-.31 && z>=door-.31)return 'car'
    if(open && w<rampLane && p.z>=padEnd && z<padEnd)return 'ramp'
    if(clearPad(x,z))return 'apron'
  }
  return null
}

export function standingHeight(s,x,z) {
  if(s.zone==='apron')return ground
  if(s.zone==='car'){
    const platform=deckHeight-(s.lockHeight||0)
    if(s.lockProgress!==1)return platform
    return ground+lift.stepHeight*ease((z-door+.16)/.32)+(platform-ground-lift.stepHeight)*ease((z-lip+.16)/.32)
  }
  if(s.zone==='ramp')return bay+rampHeight(z-hinge)
  return floor(x,z)
}

// Even a full sprint on a slow frame must not jump across a sill or an interlock.
export function stepSurface(s,p,dx,dz) {
  if(!s.zone)s.zone='deck'
  if(s.zone==='car'&&!s.lift&&s.lockProgress===0)s.zone='deck'
  if(s.zone==='deck'&&s.lift&&onPlatform(p.x,p.z))s.zone='car'
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.044))
  const stride=(vx,vz)=>{
    const next=crossing(s,p,p.x+vx,p.z+vz)
    if(next===false){
      move(p,vx,vz,s.gates,walkLoad(s))
      return true
    }
    if(!next)return false
    p.x+=vx
    p.z+=vz
    s.zone=next
    return true
  }
  for(let j=0;j<n;j++){
    if(!stride(dx/n,dz/n)){
      if(dx)stride(dx/n,0)
      if(dz)stride(0,dz/n)
    }
  }
  return standingHeight(s,p.x,p.z)
}

