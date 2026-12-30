// The tube levels share a footprint. A stair or a lift must never win a
// floor-height lookup when a traveller is in the overhead or bilge.
import ship from '../../ship.json' with { type: 'json' }
import { commandGate } from './gates.js'

const t = ship.tubes
const sideRun = t.x, cross = t.cross
// Leave space for the 135 mm pipe stand-offs, rung sleeves and the shoulders
// of a crawling operator. Clip to a union of runs, including the two elbows.
const half = t.width / 2 - .4
const limit = sideRun + half
const clamp = (x, l, h) => Math.max(l, Math.min(h, x))
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x) }
const eye = level => level === 'deck' ? 1.54 : t[level] + .747
export const shafts = [-1, 1].flatMap(side => t.ladders.map((z, index) => {
  const name = (side < 0 ? 'P' : 'S') + (index + 1)
  return { side, name, x: side * t.x, z, gate: 'shaft' + name,
    preset: 'ladder' + name[0].toLowerCase() + (index ? 'a' : '') }
}))

export function tubeContains(x, z) {
  return Math.abs(x) <= limit && z >= cross - half && z <= t.end - .34 &&
    (z <= cross + half || Math.abs(x) >= sideRun - half)
}

export function moveTube(p, dx, dz, level) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / .065))
  for (let k = 0; k < n; ++k) {
    const x = clamp(p.x + dx/n, -limit, limit)
    p.x = p.z <= cross + half ? x : Math.sign(p.x) * Math.max(sideRun - half, Math.abs(x))
    p.z = clamp(p.z + dz/n, cross - half,
      Math.abs(p.x) >= sideRun - half ? t.end - .34 : cross + half)
  }
  p.y = eye(level)
}

export function ladderAt(s, p) {
  if (s.mode !== 'walk' || s.ghost || s.seat || s.climb) return null
  const inTube = s.zone === 'tube'
  if (!inTube && s.zone !== 'deck') return null
  for (const shaft of shafts) {
    if (Math.sign(p.x) !== shaft.side) continue
    const offset = Math.abs(p.z - shaft.z)
    if (inTube ? offset <= .79 : Math.abs(p.x) >= 4.07 && Math.abs(p.x) <= 6.12 && offset <= .414) return shaft
  }
  return null
}

export function arriveTube(s, p, level) {
  if ((level !== 'lower' && level !== 'upper') || !tubeContains(p.x, p.z)) return false
  s.zone = 'tube'
  s.tubeLevel = level
  p.y = eye(level)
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
  const turnTo = out ? -shaft.side * Math.PI / 2 : 0
  const turn = Math.atan2(Math.sin(turnTo - yaw), Math.cos(turnTo - yaw))
  const time = Math.abs(eye(level) - p.y) / 1.35
  s.climb = { shaft, gate, origin, level, x: p.x, y: p.y, z: p.z, yaw, turn, pitch,
    elapsed: 0, duration: reduced ? 0 : .7 + time + (out ? .63 : .18) }
  return true
}

// Centre on the approach before crossing a sill. Move vertically only on
// the ladder axis, then step off inboard when returning to the main deck.
export function advanceClimb(s, p, dt) {
  const c = s.climb
  const { shaft, gate, level } = c
  if (gate && s.gateIndex[gate].progress < 1) return
  c.elapsed += dt
  const t = c.duration === 0 ? 1 : Math.min(1, c.elapsed / c.duration)
  const out = level === 'deck', arrive = out ? .76 : .93
  const lift = smooth((t - .235) / (arrive - .235))
  const step = out ? smooth((t - arrive) / (1 - arrive)) : 0
  p.z = c.z + (shaft.z - c.z) * smooth(t / .099)
  p.x = c.x + (shaft.x - c.x) * smooth((t - .099) / .136) +
    step * (shaft.side * ship.bayStairs.entry - shaft.x)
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
