import test from 'node:test'
import assert from 'node:assert/strict'
import { initCampaign, tickCampaign } from '../campaign.mjs'
import { initDamage, tickDamage } from '../damage.mjs'
import { initNavigation, tickNavigation } from '../navigation.mjs'
import { initSurvey, tickSurvey } from '../survey.mjs'
import { byId } from '../math.mjs'

const dt = 1 / 60
const recover = { type: 'interact', id: 'pod' }
const reload = s => JSON.parse(JSON.stringify({ ...s, events: [] }))
const count = (s, type) => s.events.filter(e => e.type === type).length

function start(mode = 'campaign') {
  const s = {
    mode, seed: 7, time: 0, place: 'berth', landed: true, view: 'cockpit', target: '',
    entities: [], events: [], paused: false,
    flight: { p: [0, 0, 0], v: [0, 0, 0], q: [0, 0, 0, 1], speed: 0, assist: false },
    power: { drive: 360, shields: 250, services: 40, diamond: 10.4, propellant: 800000 },
    stats: { kills: 0, rescued: 0, scans: 0, jumps: 0, missiles: 0, damage: 0, repairs: 0, distance: 0 },
    voyage: { docked: false, landedAt: '', outside: false },
    approach: { active: false, hint: 'Match the docking lights.' },
    trade: { credits: 140, cell: false },
    scoop: { active: false, complete: false, hint: 'Stay in the stream.' },
    evidence: { vesper: false, nacre: false, found: {}, next: '' },
  }
  initDamage(s)
  initNavigation(s)
  initSurvey(s)
  initCampaign(s)
  return s
}

// Keep the navigation, instruments and hull live. Supply the sector contacts
// and completed docking, transaction and ground results at their API boundary.
function load(s, place) {
  const ids = {
    orbit: ['station', 'buoy'], jovian: ['stream', 'station'], rocky: ['site'], moon: ['site'],
    rings: ['relay', 'wreck', 'pod', 'cache'], earth: ['station'],
  }
  s.place = place
  s.landed = false
  s.view = 'chase'
  s.target = ''
  s.entities = [...ids[place], 'gate'].map((id, i) => ({
    id, name: id, kind: id, p: [0, 0, -4000 - i * 2000], v: [0, 0, 0],
    r: id === 'station' ? 220 : 15, hostile: false, scanned: false, dead: false,
  }))
  Object.assign(s.flight, { p: [0, 0, 0], v: [0, 0, 0], speed: 0, assist: false })
}

function tick(s, actions = [], scan = false) {
  s.events = []
  s.time += dt
  const place = s.place
  const input = { actions, scan }
  tickNavigation(s, dt, input)
  if (place !== s.place) load(s, s.place)
  tickDamage(s, dt, input)
  tickSurvey(s, dt, input)
  tickCampaign(s, dt, input)
  for (const line of [s.mission.objective, s.mission.hint]) {
    assert.ok(line && line.length <= 85, line)
  }
}

function until(s, done, seconds, scan = false) {
  for (let i = 0; i < seconds * 60 && !done(); i++) tick(s, [], scan)
  assert.ok(done(), `${s.place} · ${s.mission.phase} · ${s.mission.hint}`)
}

function near(s, id, range = 300, speed = 0) {
  const [x, y, z] = byId(s, id).p
  s.flight.p = [x, y, z + range]
  s.flight.speed = speed
  s.flight.v = [0, 0, -speed]
}

function observe(s, id, probe = false) {
  s.target = id
  near(s, id, probe ? 4800 : 1000)
  if (probe) tick(s, [{ type: 'probe' }])
  until(s, () => byId(s, id).scanned, 12, !probe)
}

function jump(s, destination) {
  assert.equal(s.mission.jumpTo, destination)
  assert.equal(s.mission.targetId, 'gate')
  near(s, 'gate')
  tick(s, [{ type: 'jump' }])
  assert.equal(s.nav.jumping, true)
  until(s, () => !s.nav.jumping, 8)
  assert.equal(s.place, destination)
  assert.equal(s.mission.jumpTo, '')
}

function orbit(s) {
  load(s, 'orbit')
  tick(s, [{ type: 'takeoff' }])
  assert.equal(s.mission.phase, 'exchange')
  assert.equal(s.target, 'station')
}

function pelagos(s) {
  s.voyage.docked = true
  tick(s)
  assert.equal(s.mission.phase, 'cell')
  s.trade.cell = true
  tick(s)
  assert.equal(s.mission.phase, 'undock')
  assert.equal(s.mission.jumpTo, '')
  s.voyage.docked = false
  tick(s)
  assert.equal(s.mission.phase, 'outbound')
  jump(s, 'jovian')
  assert.equal(s.mission.stage, 1)
  assert.equal(s.target, 'stream')
}

function land(s) {
  s.landed = true
  s.voyage.landedAt = s.place
  tick(s)
}

function launch(s) {
  s.landed = false
  s.voyage.landedAt = ''
  tick(s)
}

function surface(s, world, ids) {
  assert.equal(s.target, 'site')
  assert.equal(s.mission.phase, world)
  land(s)
  assert.equal(s.mission.phase, world + 'Field')
  s.voyage.outside = true
  s.view = 'walk'
  for (const id of ids) {
    s.evidence.next = id
    tick(s)
    assert.match(s.mission.objective, /Inspect/)
    assert.equal(s.mission.jumpTo, '')
    s.evidence.found[id] = true
  }
  s.evidence[world] = true
  s.evidence.next = 'lift'
  tick(s)
  assert.equal(s.mission.phase, world + 'Return')
  assert.equal(s.mission.jumpTo, '')
  s.voyage.outside = false
  s.view = 'cockpit'
  tick(s)
  assert.equal(s.mission.phase, world + 'Launch')
  assert.equal(s.mission.jumpTo, '')
  launch(s)
}

function followKit(s, extra = false) {
  s.scoop.complete = true
  tick(s)
  jump(s, 'rocky')
  assert.equal(s.mission.stage, 2)
  surface(s, 'vesper', extra ? ['mast', 'fossil', 'resonator'] : ['resonator'])
  jump(s, 'moon')
  assert.equal(s.mission.stage, 3)
  surface(s, 'nacre', extra ? ['airlock', 'quarters', 'lab', 'recorder'] : ['recorder'])
  jump(s, 'rings')
  assert.equal(s.mission.stage, 4)
  assert.equal(s.target, 'relay')
}

test('takeoff, docking, a cell purchase and a completed scoop each require their real outcome', () => {
  const s = start()
  assert.equal(s.mission.stage, 0)
  tick(s, [{ type: 'takeoff' }])
  assert.equal(s.mission.phase, 'launch')
  orbit(s)
  tick(s, [{ type: 'dock' }, { type: 'buy', id: 'cell' }])
  assert.equal(s.mission.phase, 'exchange')
  assert.equal(s.mission.jumpTo, '')
  s.approach.active = true
  s.voyage.docked = true
  tick(s)
  assert.equal(s.mission.hint, s.approach.hint)
  assert.equal(s.mission.phase, 'exchange')
  s.approach.active = false
  tick(s)
  assert.equal(s.mission.phase, 'cell')
  s.voyage.docked = false
  tick(s)
  assert.equal(s.mission.phase, 'exchange')
  pelagos(s)
  s.scoop.active = true
  s.scoop.complete = true
  tick(s)
  assert.equal(s.mission.hint, s.scoop.hint)
  assert.equal(s.mission.jumpTo, '')
  s.scoop.active = s.scoop.complete = false
  tick(s)
  assert.equal(s.mission.phase, 'scoop')
  s.scoop.complete = true
  tick(s)
  assert.equal(s.target, 'gate')
  assert.equal(s.mission.jumpTo, 'rocky')
})

test('leaving a field site early is recoverable, and a second landing never erases the evidence', () => {
  let s = start()
  orbit(s)
  pelagos(s)
  s.scoop.complete = true
  tick(s)
  jump(s, 'rocky')
  land(s)
  launch(s)
  assert.equal(s.target, 'site')
  assert.equal(s.mission.jumpTo, '')
  surface(s, 'vesper', ['resonator'])
  assert.equal(s.mission.jumpTo, 'moon')
  s.approach.active = true
  tick(s)
  assert.equal(s.mission.jumpTo, '')
  s.approach.active = false
  land(s)
  assert.equal(s.mission.phase, 'vesperLaunch')
  s.voyage.outside = true
  s.view = 'walk'
  tick(s)
  s = reload(s)
  tick(s)
  assert.equal(s.mission.phase, 'vesperReturn')
  assert.equal(count(s, 'log'), 0)
  assert.equal(s.mission.jumpTo, '')
})

test('an optional port call suspends the outbound course and restores it on undocking', () => {
  let s = start()
  orbit(s)
  pelagos(s)
  s.scoop.complete = true
  tick(s)
  assert.equal(s.mission.jumpTo, 'rocky')
  s.target = 'station'
  s.flight.assist = true
  tick(s)
  assert.equal(s.target, 'station')
  assert.match(s.mission.hint, /trade/)
  s.approach.active = true
  s.approach.hint = 'A long instruction from the approach overlay. '.repeat(3)
  tick(s)
  assert.equal(s.mission.jumpTo, '')
  s.approach.active = false
  s.voyage.docked = true
  tick(s)
  assert.equal(s.mission.targetId, '')
  assert.equal(s.mission.jumpTo, '')
  s = reload(s)
  tick(s)
  assert.equal(s.events.length, 0)
  s.voyage.docked = false
  tick(s)
  assert.equal(s.target, 'gate')
  assert.equal(s.mission.jumpTo, 'rocky')
  assert.equal(s.stats.jumps, 1)
})

test('five jumps, no side tasks or combat, one breach, a rescue and a real Meridian docking', () => {
  let s = start()
  orbit(s)
  pelagos(s)
  followKit(s)
  observe(s, 'relay')
  assert.equal(s.target, 'wreck')
  assert.equal(count(s, 'checkpoint'), 1)
  observe(s, 'wreck', true)
  assert.equal(s.mission.phase, 'repair')
  assert.equal(count(s, 'checkpoint'), 0)
  assert.ok(s.damage.breach)
  assert.ok(!s.entities.some(e => e.hostile))
  const hull = s.damage.hull
  s = reload(s)
  tick(s, [{ type: 'repair' }, { type: 'isolate' }, recover])
  assert.equal(s.damage.hull, hull)
  assert.equal(s.stats.rescued, 0)
  assert.equal(s.mission.jumpTo, '')
  until(s, () => !s.damage.breach, 75)
  assert.equal(s.stats.repairs, 1)
  assert.equal(s.target, 'pod')
  assert.equal(count(s, 'checkpoint'), 1)
  near(s, 'pod', 400)
  tick(s, [recover])
  near(s, 'pod', 399, 25)
  tick(s, [recover])
  assert.match(s.mission.hint, /brake/)
  near(s, 'pod', 399, 24.99)
  s.target = 'wreck'
  tick(s, [recover])
  s.target = 'pod'
  tick(s, [{ type: 'interact', id: 'wreck' }])
  s.view = 'walk'
  tick(s, [recover])
  assert.equal(s.stats.rescued, 0)
  assert.equal(s.mission.jumpTo, '')
  s.view = 'cockpit'
  tick(s, [recover, recover])
  assert.ok(byId(s, 'pod').dead)
  assert.equal(s.target, 'gate')
  s = reload(s)
  tick(s, [recover])
  assert.equal(s.stats.rescued, 1)
  jump(s, 'earth')
  assert.equal(s.stats.jumps, 5)
  assert.equal(s.mission.stage, 5)
  assert.equal(s.target, 'station')
  near(s, 'station')
  tick(s, [{ type: 'dock' }])
  assert.equal(s.mission.result, 'playing')
  s.approach.active = s.voyage.docked = true
  tick(s)
  assert.equal(s.mission.result, 'playing')
  s.approach.active = false
  tick(s)
  assert.equal(s.mission.phase, 'complete')
  assert.equal(s.mission.result, 'won')
  assert.match(s.mission.hint, /Mara/)
  assert.equal(count(s, 'win'), 1)
  assert.equal(count(s, 'dock'), 0)
  assert.equal(s.stats.kills, 0)
  tick(s)
  assert.equal(s.events.length, 0)
})

test('optional records, trade, free exploration and the decision to listen alter the ending', () => {
  for (const listen of [true, false]) {
    let s = start()
    orbit(s)
    observe(s, 'buoy', true)
    assert.ok(s.mission.buoy)
    assert.equal(s.target, 'buoy')
    assert.equal(s.mission.targetId, 'station')
    pelagos(s)
    s.target = 'station'
    tick(s)
    assert.equal(s.target, 'station')
    assert.equal(s.mission.targetId, 'stream')
    s.voyage.docked = true
    tick(s)
    assert.ok(s.mission.anchorage)
    s.trade.credits += 57
    s.voyage.docked = false
    tick(s)
    assert.equal(s.target, 'stream')
    followKit(s, true)
    observe(s, 'cache')
    assert.ok(s.mission.cache)
    s = reload(s)
    tick(s)
    assert.equal(count(s, 'log'), 0)
    observe(s, 'wreck')
    assert.equal(s.mission.phase, 'relay')
    assert.equal(s.damage.breach, false)
    tick(s, [{ type: 'breach' }])
    const hull = s.damage.hull
    observe(s, 'relay')
    assert.equal(count(s, 'checkpoint'), 0)
    tick(s)
    assert.equal(s.mission.phase, 'repair')
    assert.equal(s.damage.hull, hull)
    s.view = 'walk'
    tick(s, [{ type: 'manualRepair' }])
    until(s, () => !s.damage.breach, 12)
    assert.equal(s.target, 'pod')
    assert.match(s.mission.hint, /Press C/)
    s.view = 'cockpit'
    near(s, 'pod')
    tick(s, [recover])
    jump(s, 'earth')
    if (listen) {
      near(s, 'station', 4800)
      tick(s, [{ type: 'probe' }])
      assert.match(s.mission.hint, /listening/)
      until(s, () => s.mission.reply, 12)
    }
    assert.equal(s.mission.reply, listen)
    s.voyage.docked = true
    tick(s)
    assert.equal(s.mission.result, 'won')
    assert.match(s.mission.hint, listen ? /Pelagos/ : /First contact/)
    assert.match(s.mission.debrief, /7\/7 .*197 cr/)
  }
})

test('sandbox, pause and hull loss never advance the story', () => {
  const free = start('sandbox')
  const original = structuredClone(free.mission)
  assert.equal(free.events.length, 0)
  load(free, 'rings')
  for (const e of free.entities) e.scanned = true
  tick(free, [recover])
  assert.deepEqual(free.mission, original)
  assert.equal(free.events.length, 0)
  const s = start()
  s.paused = true
  load(s, 'orbit')
  tick(s)
  assert.equal(s.mission.phase, 'launch')
  s.paused = false
  s.damage.hits.push({ amount: 500, p: s.flight.p, source: 'collision' })
  tick(s)
  assert.equal(s.mission.result, 'lost')
  assert.equal(s.mission.phase, 'launch')
  assert.equal(count(s, 'checkpoint'), 0)
})
