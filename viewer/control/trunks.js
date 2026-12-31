// Shared physical centre lines, in the same frame as the deck plan. Each
// branch is orthogonal. Elevation is taken from the actual inclined grating.
import ship from '../../ship.json' with {type:'json'}
const t=ship.tubes, r=t.width/2, half=r-.4
const sides=[-1,1]
const cross=[[-t.x,t.cross],[t.x,t.cross]]
export const trunks={
  lower:[cross,...sides.map(i=>[[i*t.x,t.cross],[i*t.x,t.end]])],
  upper:[cross,...sides.map(i=>[[i*t.x,t.cross],[i*t.x,t.tailBend],[i*t.tailX,t.tailBend],[i*t.tailX,t.tail]]),
         [[t.bowX,t.cross],[t.bowX,t.bowBend],[0,t.bowBend],[0,t.bow]]]
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const ramp=(a,b,z)=>clamp((z-a)/(b-a),0,1)
export function tubeFloor(level,z){
  if(level==='lower')return t.lower
  return t.upper + (t.elbowHeight-t.upper)*ramp(t.end,t.tailBend-r,z)
    + (t.tailHeight-t.elbowHeight)*ramp(t.tailBend+r,t.tailRise,z)
}
export function tubeEye(level,z) {
  // Crouch before the low truss so the rising grating and the overhead
  // cable supports stay clear even at the edges of the permitted lane.
  const bend = level === 'upper' ? ramp(t.tailBend-r,t.tailBend+r,z) : 0
  return tubeFloor(level,z) + .747*(1 - (1-t.tailScale)*bend)
}
function bounds(level,d){
  // The last point of each longitudinal branch is a bulkhead, not a
  // turning square. Keep the eye and near plane back from the end plate.
  return trunks[level].flatMap((line,j)=>line.slice(1).map(([x,z],k)=>{
    const [u,v]=line[k], end=j!==0 && k===line.length-2
    const back=d===r?0:.34
    return [Math.min(x,u)-d,Math.max(x,u)+d,
      Math.min(z,v)+(end&&z<v?back:-d),Math.max(z,v)-(end&&z>v?back:-d)]
  }))
}
const walk={upper:bounds('upper',half),lower:bounds('lower',half)}
const plan={upper:bounds('upper',r),lower:bounds('lower',r)}
export function tubeContains(x,z,level='upper',physical=false) {
  return (physical?plan:walk)[level].some(([x0,x1,a,b])=>x>=x0&&x<=x1&&z>=a&&z<=b)
}
export function moveTube(p,dx,dz,level) {
  // Slide along the walls, without cutting a corner through the tanks.
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.06))
  for(let j=0;j<n;j++){
    for(const [key,delta] of [['x',dx/n],['z',dz/n]]) {
      if(!delta)continue
      let dest=p[key]
      for(const [x0,x1,z0,z1] of walk[level]){
        if(p.x<x0||p.x>x1||p.z<z0||p.z>z1)continue
        const at=key==='x'?clamp(p.x+delta,x0,x1):clamp(p.z+delta,z0,z1)
        if((at-dest)*delta>0)dest=at
      }
      p[key]=dest
    }
  }
  p.y=tubeEye(level,p.z)
}
