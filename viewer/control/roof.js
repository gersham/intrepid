// DR-01 personnel lock. Both gates can be closed at once. The outer
// weather doors cannot release until the inner pressure seat is home.
import design from '../../ship.json' with {type:'json'}
import {ease} from './freight.js'
const {roofLift:d,crossroads:{rescue:axis}}=design
export const roofStation=axis
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))

export function cycle(t) {
  const first=ease(t,.08,.35), last=ease(t,.76,1)
  const take=first-ease(t,.35,.44)
  return {
    travel:d.lock*first+(d.roof-d.lock)*last,
    columns:1+take*d.lock/.016,
    filler:.12*ease(t,.44,.51),
    inner:d.stroke*(ease(t,0,.07)-ease(t,.445,.51)),
    pressure:1-ease(t,.51,.60),
    release:d.unseat*ease(t,.60,.65), outer:d.stroke*ease(t,.65,.74)
  }
}

export function roofNear(s) {
  if(s.id==='rescuelid'&&s.mode==='orbit')return true
  if(s.mode!=='walk'||s.ghost||s.seat||s.climb||!s.position)return false
  if(s.zone==='roof')return true
  return s.zone==='deck'&&Math.hypot(s.position[0],s.position[2]-axis)<.56
}

export function roofLabel(s) {
  const t=s.roofProgress||0, up=s.roofUp
  if(t===0&&!up)return 'Ride to roof'
  if(t===1&&up)return 'Return to deck'
  if(t<.07)return up?'Opening inner gate':'Sealing deck'
  if(t<.35)return up?'Rising to lock':'Lowering to deck'
  if(t<.51)return up?'Sealing inner gate':'Opening inner gate'
  if(t<.60)return up?'Venting lock':'Pressurising lock'
  if(t<.75)return up?'Opening roof':'Sealing roof'
  return up?'Rising to roof':'Entering lock'
}

// The flat centre strip is the safe walking area. The open weather doors
// flank the platform, so leave it fore or aft, clear of their drive shoes.
export function ride(s,p,dx,dz,eye) {
  const t=s.roofProgress??0
  if(t<=0&&!s.roofUp){
    s.zone='deck'
    p.set(0,eye,axis)
    return
  }
  if(t<1||!s.roofUp){
    p.set(0,cycle(t).travel+eye,axis)
    return
  }
  const z=clamp(p.z+dz,26.98,33.36)
  const x=clamp(p.x+dx,-1.46,1.46)
  // Stand on the two shallow hatch leaves when crossing the coaming.
  const dist=Math.hypot(x,z-axis)
  const level=5.082+(z-29)*(.508/13)
  const cover=Math.hypot(Math.abs(x)-d.stroke,z-axis)
  const top=level+d.unseat*(1-ease(cover,.52,.72))*ease(Math.abs(x),.55,.69)
  p.set(x,eye+mixHeight(d.roof,top,ease(dist,.52,.72)),z)
}
const mixHeight=(a,b,t)=>a+(b-a)*t
