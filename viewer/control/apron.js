// Fixed apron obstacles shared by boots, tyres and follow cameras.
import ship from '../../ship.json' with {type:'json'}
import {rampFoot} from './ramp.js'

const {lift}=ship
const hinge=ship.stations.at(-1)
const aim=lift.station
export const ramSweep = ship.rampSkinWidth/2+.275
export const padEnd = hinge+rampFoot+.04
// Bound the walking area at the raised perimeter drains and approach lamps.
const worldBounds = {left:-25.15,right:25.15,fore:-28.16,aft:111.66}
// The Aegis is taller than the undercroft. Use the chine at helmet
// height to keep traffic outside the skids and below the high wing.
export const driveWalls = [
  [-4,-2.8,4,16],[-6,16,6,28],[-9.6,28,9.6,49],
  [-12.8,49,12.8,hinge],[-10,hinge,10,padEnd],
  [-9.8,padEnd,-5.2,84.5],[5.2,padEnd,9.8,84.5]
]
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
const skids = ship.landingGear.map(([x,z],index)=>{
  const w=index ? ship.mainGear.halfPad : ship.noseGear.halfLength
  const d=index ? ship.mainGear.halfLength : ship.noseGear.halfPad
  return [x,z,w+.32,d+.32]
})
// The low service runs begin behind the nose well, independently of
// where the trunnions sit inside it.
const serviceStart = ship.noseGear.wellAft+.63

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
