// Frame samples for Blender. Keep routing, coupling, locks and timing in one
// place so the landed master can be compared directly with a viewer seek.
import { readFileSync } from 'node:fs'
import { handlingTime, manifest, transform } from '../viewer/control/freight.js'

const {fps, rig}=JSON.parse(readFileSync(0,'utf8'))
const n=handlingTime*fps
const survey=manifest()
const states=Array.from({length:n+1},(_,i)=>manifest('empty',i/n))
function sample(rule,state){
  const p=transform(rule,state)
  // Blender X starboard, Y forward, Z up. No change in handedness.
  return p?[p.x,-p.z,p.y,p.angle??0,p.scale??1,p.turn??0]:null
}
const same=(a,b)=>a===b||(a&&b&&a.every((x,j)=>Math.abs(x-b[j])<1e-9))
const tracks={}
for(const [key,rule] of Object.entries(rig)){
  const values=states.map(s=>sample(rule,s))
  // Keep both ends of every dwell and sample the moving hardware at 24 Hz.
  const keys=values.flatMap((value,i)=>i>0&&i<n&&same(value,values[i-1])&&same(value,values[i+1])?[]:[[i,value]])
  tracks[key]={initial:sample(rule,survey),keys}
}
process.stdout.write(JSON.stringify({frames:n,tracks}))
