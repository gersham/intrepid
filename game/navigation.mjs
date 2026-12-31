import { add, dist, dot, len, mul, norm, sub } from './math.mjs'

export const GATE_RANGE = 650
export const GATE_SPEED = 45
export const TRANSIT_SECONDS = 6

// Both campaign corridors and sandbox transfers end in open flight.
export const SECTORS = Object.freeze({
  orbit: 'Caldera orbit', rings: 'Rings', belt: 'Asteroid belt', moon: 'Moon',
  deep: 'Deep space', earth: 'Earth', jovian: 'Jovian orbit',
  rocky: 'Rocky world', atmosphere: 'Upper atmosphere'
})

export function initNavigation(s) {
  s.nav = { destination: 'rings', jumping: false, progress: 0 }
}

export function shipSpeed(s) {
  // Collisions can change velocity after the flight instruments sampled it.
  return Math.max(s.flight.speed ?? 0, s.flight.v ? len(s.flight.v) : 0)
}

// Check the full line in 3D, not the apparent overlap on the X/Z plot.
// Allow 33 m for the ship. This advisory never changes the helm target.
export function courseHazard(s, target) {
  if (!target) return
  const p = s.flight.p
  const axis = norm(sub(target.p,p))
  let first, nearest = dist(p,target.p)
  for (const e of s.entities) {
    if (e.dead || e === target || (e.kind !== 'rock' && e.kind !== 'derelict')) continue
    const along = dot(sub(e.p,p),axis)
    if (along <= 0 || along >= nearest) continue
    if (dist(e.p,add(p,mul(axis,along))) <= e.r + 33) {
      nearest = along
      first = e
    }
  }
  return first
}

const blocked = reason => ({ ok: false, reason })
const isSector = to => typeof to === 'string' && Object.hasOwn(SECTORS, to)

export function jumpStatus(s) {
  if (s.nav.jumping) return blocked('Transit in progress.')
  if (s.landed) return blocked('Launch from the berth first.')
  if (s.view === 'walk') return blocked('Return to the helm to jump.')
  const to = s.mission?.jumpTo
  if (!isSector(to) || to === s.place) {
    return blocked(s.mode === 'sandbox' ? 'Open the navigation plot to choose a sector.' : 'No outbound course. Follow local orders.')
  }
  if (s.damage.breach) return blocked('Seal the hull breach before jumping.')
  if (!(s.damage.drive >= 0.5)) return blocked('Repair the drive to at least 50%.')
  if (s.power.diamond <= 0) return blocked('Reactor fuel exhausted.')
  if (!(s.power.drive >= 100)) return blocked('Allocate at least 100 GW to drive.')
  const gate = s.entities.find(e => e.id === 'gate' && !e.dead)
  if (!gate) return blocked('No exit buoy signal in this sector.')
  if (!(dist(s.flight.p, gate.p) <= GATE_RANGE)) return blocked(`Approach within ${GATE_RANGE} m of the exit buoy.`)
  if (!(shipSpeed(s) < GATE_SPEED)) return blocked(`Brake below ${GATE_SPEED} m/s to jump.`)
  return { ok: true, reason: 'Inside the corridor. Clear to jump.' }
}

export function tickNavigation(s, dt, input) {
  const nav = s.nav
  if (!nav.jumping) {
    if (isSector(s.mission?.jumpTo)) nav.destination = s.mission.jumpTo
    if (!input?.actions?.some(a => a?.type === 'jump')) return
    const status = jumpStatus(s)
    if (!status.ok) {
      s.events.push({ type: 'log', tone: 'warn', text: status.reason })
      return
    }
    // Lock the course at ignition. A mission update or resuming from a save
    // must not redirect an active jump or fire its departure cues twice.
    nav.jumping = true
    nav.progress = 0
    s.events.push({ type: 'jump', p: [...s.flight.p] },
      { type: 'log', tone: 'info', text: `Jump field engaged for ${SECTORS[nav.destination]}.` })
  }

  nav.progress += dt / TRANSIT_SECONDS
  if (nav.progress < 1 - 1e-10) return
  nav.jumping = false
  nav.progress = 0
  s.place = nav.destination
  s.landed = false
  s.stats.jumps++
  // Core loads the new sector at the local origin. Power owns the field draw.
  s.events.push({ type: 'arrival', p: [0, 0, 0] },
    { type: 'log', tone: 'good', text: `${SECTORS[s.place]} reached. Local navigation restored.` })
}
