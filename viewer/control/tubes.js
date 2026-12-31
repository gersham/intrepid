// Approaches start inside stores. Each hatch faces the picking aisle.
import ship from '../../ship.json' with { type: 'json' }
import { commandGate } from './gates.js'

const t = ship.tubes
import {tubeContains, tubeEye} from './trunks.js'
export {tubeContains,moveTube} from './trunks.js'
const clamp = (x, l, h) => Math.max(l, Math.min(h, x))
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x) }
const eye = level => level === 'deck' ? 1.54 : t[level] + .747
export const shafts = [-1, 1].flatMap(side => t.ladders.map((z, index) => {
  const name = (side < 0 ? 'P' : 'S') + (index + 1)
  return { side, name, x: side * t.x, z, approach: z+(index?-1:1)*1.393, gate: 'shaft' + name,
    preset: 'ladder' + name[0].toLowerCase() + (index ? 'a' : '') }
}))

export function ladderAt(s, p) {
  if (s.mode !== 'walk' || s.ghost || s.seat || s.climb) return null
  const inTube = s.zone === 'tube'
  if (!inTube && s.zone !== 'deck') return null
  for (const shaft of shafts) {
    if (Math.sign(p.x) !== shaft.side) continue
    const offset = Math.abs(p.z - shaft.z)
    if (inTube ? offset <= .79 && Math.abs(p.x-shaft.x)<.22 :
        Math.abs(p.x-shaft.x)<.384 && offset<=1.716 &&
        (offset<.36 || (p.z-shaft.z)*(shaft.approach-shaft.z)>0)) return shaft
  }
  return null
}

export function arriveTube(s, p, level) {
  if ((level !== 'lower' && level !== 'upper') || !tubeContains(p.x, p.z,level)) return false
  s.zone = 'tube'
  s.tubeLevel = level
  p.y = tubeEye(level,p.z)
  return true
}

export function beginClimb(s, p, level, yaw, pitch, reduced) {
  const shaft = ladderAt(s, p)
  if (!shaft || !['upper','lower','deck'].includes(level)) return false
  const origin = s.zone === 'tube' ? s.tubeLevel : 'deck'
  if (level === origin) return false
  const out = level === 'deck', entering = origin === 'deck'
  const gate = (out || entering) && shaft.gate
  if (gate) {
    const hatch = s.gateIndex?.[gate]
    if (!hatch || (!hatch.open && !commandGate(s, gate, true))) return false
    hatch.held = 0
    s.gatesChanged = true
  }
  const turnTo = out ? (shaft.approach>shaft.z ? Math.PI : 0) : 0
  const turn = Math.atan2(Math.sin(turnTo - yaw), Math.cos(turnTo - yaw))
  const time = Math.abs(eye(level) - p.y) / 1.35
  s.climb = { shaft, gate, origin, level, x: p.x, y: p.y, z: p.z, yaw, turn, pitch,
    elapsed: 0, duration: reduced ? 0 : .7 + time + (out ? .63 : .18) }
  return true
}

// Centre on the approach before crossing a sill. Move vertically only on
// the ladder axis, then step into the supply aisle when returning to deck.
export function advanceClimb(s, p, dt) {
  const c = s.climb
  const { shaft, gate, level } = c
  if (gate && s.gateIndex[gate].progress < 1) return
  c.elapsed += dt
  const t = c.duration === 0 ? 1 : Math.min(1, c.elapsed / c.duration)
  const out = level === 'deck', arrive = out ? .76 : .93
  const lift = smooth((t - .235) / (arrive - .235))
  const step = out ? smooth((t - arrive) / (1 - arrive)) : 0
  p.x = c.x + (shaft.x - c.x) * smooth(t / .099)
  p.z = c.z + (shaft.z - c.z) * smooth((t - .099) / .136) + step * (shaft.approach-shaft.z)
  p.y = c.y + (eye(level) - c.y) * lift
  const yaw = c.yaw + c.turn * smooth((t - .365) / .591)
  const pitch = c.pitch + (-.098 - c.pitch) * smooth(t) +
    Math.sign(eye(level) - c.y) * .445 * Math.sin(Math.PI * lift)
  if (t === 1) {
    s.climb = null
    s.zone = out ? 'deck' : 'tube'
    s.tubeLevel = out ? null : level
    s.id = out ? shaft.preset : level === 'upper' ? 'overhead' : 'bilge'
    s.gatesChanged = true
    if (gate) s.gateIndex[gate].held = 0
  }
  return { yaw, pitch }
}
