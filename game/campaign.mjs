import { spawnWave } from './contacts.mjs'
import { breach } from './damage.mjs'
import { byId, dist } from './math.mjs'

const HELM = 'Mara · Helm'
const OPS = 'Orr · Ops'
const acts = ['Departure', 'The Crossing', 'Dead Reckoning', 'Contact', 'Damage Control', 'Extraction']

// A saved phase is enough to resume play. Never repeat its entry actions on load.
const legs = {
  launch:   { stage: 0, objective: 'Lift off from Caldera 09' },
  outbound: { stage: 1, objective: 'Reach the jump buoy for the rings', targetId: 'gate', jumpTo: 'rings', save: true },
  relay:    { stage: 2, objective: 'Scan the relay for a bearing', targetId: 'relay', save: true },
  wreck:    { stage: 2, objective: 'Scan the wreck for a launch record', targetId: 'wreck', save: true },
  contact:  { stage: 3, objective: 'Destroy the sentry drones' },
  repair:   { stage: 4, objective: 'Seal the hull breach' },
  pod:      { stage: 5, objective: 'Recover Kit Vale’s escape pod', targetId: 'pod', save: true },
  homeward: { stage: 5, objective: 'Jump home with Kit', targetId: 'gate', jumpTo: 'earth', save: true },
  station:  { stage: 5, objective: 'Bring Kit to Earth station', targetId: 'station', save: true },
}

function radio(s, speaker, text, tone = 'info') {
  s.events.push({ type: 'log', speaker, text, tone })
}

const probing = (s, id) => s.survey.active.some(probe => probe.target === id)

function enter(s, phase, targetId = legs[phase].targetId || '') {
  const { stage, objective, jumpTo = '', save } = legs[phase]
  Object.assign(s.mission, { phase, stage, title: acts[stage], objective, targetId, jumpTo })
  s.target = targetId
  s.events.push({ type: 'objective', text: objective })
  // Don't overwrite a quiet save with an encounter about to start on its own.
  const imminent = phase === 'wreck' && (byId(s, 'wreck')?.scanned || probing(s, 'wreck'))
  if (save && !s.damage.breach && !imminent) s.events.push({ type: 'checkpoint' })
}

export function initCampaign(s) {
  s.mission = {
    stage: 0, title: 'Sandbox', objective: 'Explore at your own pace',
    hint: 'N opens the chart. Select a contact and press G to fly to it.',
    targetId: '', jumpTo: '', result: 'playing', buoy: false, cache: false,
  }
  if (s.mode === 'sandbox') return
  enter(s, 'launch')
  s.mission.hint = guidance(s)
  radio(s, OPS, 'Surveyor Kit Vale is missing in the rings. Five clicks on the rescue band.')
}

// Optional records can arrive by probe while the pilot is tracking another contact.
function readRecords(s) {
  const m = s.mission
  if (s.place === 'orbit' && !m.buoy && byId(s, 'buoy')?.scanned) {
    m.buoy = true
    radio(s, OPS, 'Mara, this buoy logged five clicks six years ago. Your dad flew that survey.')
  }
  if (s.place === 'rings' && !m.cache && byId(s, 'cache')?.scanned) {
    m.cache = true
    radio(s, OPS, 'An old Vale survey film. Your dad taps the hull. The ice flashes blue in reply.', 'good')
  }
}

function threat(s) {
  let best, range = Infinity
  for (const e of s.entities) {
    if (e.dead || !e.hostile || e.kind !== 'drone') continue
    if (e.id === s.target) return e
    const d = dist(s.flight.p, e.p)
    if (d < range) {
      best = e
      range = d
    }
  }
  return best
}

function fight(s) {
  const next = threat(s)
  if (next) {
    // Keep a live manual selection. Replace a destroyed target immediately.
    const selected = byId(s, s.target)
    if (!selected || selected.dead) s.target = next.id
    s.mission.targetId = next.id
    return
  }
  if (!s.damage.breach) breach(s)
  enter(s, 'repair')
  radio(s, OPS, 'I’m warming the med bay. Get that seam tight before we open up for Kit.', 'warn')
}

function recover(s, input) {
  const pod = byId(s, 'pod')
  if (!pod || pod.dead || s.view === 'walk') return
  const range = dist(s.flight.p, pod.p)
  if (s.target === pod.id && range < 400 && s.flight.speed < 25 &&
      input.actions?.some(a => a?.type === 'interact' && a.id === pod.id)) {
    pod.dead = true
    s.stats.rescued++
    s.events.push({ type: 'dock', p: pod.p.slice() })
    enter(s, 'homeward')
    radio(s, 'Kit Vale', 'Mara? My radio burned up on impact. How did the ice know Dad’s knock?', 'good')
  } else if (range < 900 && !s.mission.sighted) {
    s.mission.sighted = true
    radio(s, HELM, 'There’s a glove against the glass. Captain, it’s waving.')
  }
}

// Flight assist stops at radius + 240 m. Allow room for large stations.
const dockingRange = station => Math.max(650, station.r + 400)

function dock(s) {
  const station = byId(s, 'station')
  if (!station || station.dead || s.stats.rescued < 1 || s.view === 'walk') return
  if (!(s.flight.speed < 25 && dist(s.flight.p, station.p) < dockingRange(station))) return
  const m = s.mission
  m.result = 'won'
  m.objective = 'Kit Vale is safe at Earth station'
  m.hint = 'Kit and Mara have requested a return flight to listen to the ice.'
  if (m.cache) m.hint = m.buoy
    ? 'Six years of evidence. Earth credits first contact to the Vale family.'
    : 'The Vale film opens the Deep Survey Service’s first contact archive.'
  s.events.push({ type: 'dock', p: station.p.slice() }, { type: 'win', text: m.hint })
}

function scanHint(s, approach = '') {
  if (probing(s, s.target)) return 'Probe outbound. Keep clear while it takes a reading.'
  return approach + (s.survey.probes > 0
    ? 'Aim and hold F inside 1.5 km or send a probe with B inside 6 km.'
    : 'Aim and hold F inside 1.5 km.')
}

function repairHint(s) {
  const progress = Math.floor(s.damage.repair * 100)
  if (s.damage.manual) return `Workshop sealing hull · ${progress}% · C returns you to the pilot’s seat.`
  if (s.view === 'walk') return 'Walk aft to engineering. Use I at the workshop or H for a repair robot.'
  if (!s.damage.bot) return 'H sends Patch, our repair robot. Or press C to walk, then I at the workshop.'
  const status = `Patch · ${progress}% sealed.`
  if (!s.mission.cache && byId(s, 'cache')) {
    if (s.target === 'cache') return `${status} ${scanHint(s)}`
    return `${status} Optional · Press N to find the data cache.`
  }
  return `${status} P opens engineering for pressure and repair status.`
}

function guidance(s) {
  const m = s.mission
  if (m.phase === 'repair') return repairHint(s)
  if (s.view === 'walk') return 'Press C to return to the pilot’s seat.'
  if (m.phase === 'launch') return 'Choose Takeoff to search the rings for missing surveyor Kit Vale.'
  if (s.target !== m.targetId) {
    if ((s.target === 'cache' && !m.cache) || (s.target === 'buoy' && !m.buoy)) {
      return `${scanHint(s)} T to resume.`
    }
    return s.flight.assist
      ? 'Press T to steer flight assist back to the objective.'
      : 'T selects your objective. G flies to the selected contact.'
  }
  if (m.phase === 'contact') return s.flight.assist
    ? 'Tracking. Hold Space to fire. Press R on lock to launch a missile.'
    : 'G to track. Hold Space to fire. Press R on lock to launch a missile.'
  const target = byId(s, m.targetId)
  const range = target ? dist(s.flight.p, target.p) : Infinity
  const approach = s.flight.assist ? 'Assist engaged.' : 'G to approach.'
  const brake = s.flight.assist ? 'Assist braking.' : 'Hold X to brake.'
  switch (m.targetId) {
    case 'gate':
      if (s.damage.breach) return 'H sends a robot to seal the breach before jumping.'
      if (range > 650) {
        if (s.flight.assist && m.jumpTo === 'earth' && !m.cache && byId(s, 'cache')) {
          return 'Optional · N to find the data cache. J to jump at the buoy.'
        }
        if (s.flight.assist && m.jumpTo === 'rings' && !m.buoy && byId(s, 'buoy')) {
          return 'Optional · N to find the survey buoy. J to jump at the exit buoy.'
        }
        return `${approach} Press J within 650 m at less than 45 m/s.`
      }
      if (s.flight.speed >= 45) return `${brake} Press J below 45 m/s to jump.`
      return 'Press J to jump. P opens engineering for power and repairs.'
    case 'relay':
    case 'wreck':
      if (range < 1500 && !probing(s, s.target)) return 'Point the nose at the target and hold F to scan.'
      return scanHint(s, approach + ' ')
    case 'pod':
      if (range >= 400) return `${approach} Use I inside 400 m at less than 25 m/s.`
      if (s.flight.speed >= 25) return `${brake} Press I below 25 m/s, inside 400 m.`
      return 'Press I to bring Kit aboard.'
    case 'station':
      if (target && range < dockingRange(target)) return `${brake} Automatic docking below 25 m/s.`
      return `${approach} The station takes over below 25 m/s at close range.`
  }
}

export function tickCampaign(s, _dt, input = {}) {
  const m = s.mission
  if (s.mode === 'sandbox' || m.result !== 'playing' || s.paused) return
  readRecords(s)
  if (s.nav.jumping || s.place === 'warp') {
    m.hint = 'Jump in progress. Stand by for arrival.'
    return
  }
  switch (m.phase) {
    case 'launch':
      if (s.place === 'orbit' && !s.landed) {
        enter(s, 'outbound')
        radio(s, HELM, 'Three quick, two slow. Dad taught us that knock. My sister’s alive.')
      }
      break
    case 'outbound':
      if (s.place === 'rings') {
        enter(s, 'relay')
        radio(s, OPS, 'Five clicks again. The old relay should have a bearing on the source.')
      }
      break
    case 'relay':
      if (byId(s, 'relay')?.scanned) {
        enter(s, 'wreck')
        radio(s, HELM, !m.cache && byId(s, 'cache')
          ? 'That bearing hits a wreck. Check the pod rails. There’s a loose data cache, too.'
          : 'That line runs straight to a wreck. Check the log for a pod launch.')
      }
      break
    case 'wreck':
      if (byId(s, 'wreck')?.scanned && s.view !== 'walk') {
        spawnWave(s, 3)
        enter(s, 'contact', threat(s)?.id)
        radio(s, OPS, 'Pod rails empty! Our scan woke the wreck’s sentries. Guns up!', 'warn')
      }
      break
    case 'contact':
      fight(s)
      break
    case 'repair':
      if (!s.damage.breach) {
        enter(s, 'pod')
        radio(s, HELM, 'Dead reckoning puts her here. One cold pod, one warm body.', 'good')
      } else if (!m.plotting && s.damage.repair >= 0.2) {
        m.plotting = true
        radio(s, HELM, 'I’ve got a launch time and a velocity. Orr, lend me your pencil.')
      }
      break
    case 'pod':
      recover(s, input)
      break
    case 'homeward':
      if (s.place === 'earth') {
        enter(s, 'station')
        radio(s, HELM, m.cache
          ? 'I knocked back before we jumped. Just like in Dad’s film, the whole ring went blue.'
          : 'I knocked back before we jumped. For a second the whole ring went blue.')
      }
      break
    case 'station':
      dock(s)
      break
  }
  if (m.result === 'playing') m.hint = guidance(s)
}
