import test from 'node:test'
import assert from 'node:assert/strict'
import { initCampaign, tickCampaign } from '../campaign.mjs'
import { initContacts } from '../contacts.mjs'
import { initDamage, tickDamage } from '../damage.mjs'
import { byId } from '../math.mjs'

const interact = { type: 'interact', id: 'pod' }
const reload = s => JSON.parse(JSON.stringify({ ...s, events: [] }))
const cues = (s, type) => s.events.filter(e => e.type === type)
const drones = s => s.entities.filter(e => e.kind === 'drone' && e.hostile && !e.dead)

function start(mode = 'campaign') {
  const s = {
    mode, seed: 7, time: 0, place: 'berth', landed: true, view: 'cockpit', target: '',
    entities: [], events: [], paused: false, nav: { destination: 'rings', jumping: false },
    flight: { p: [0, 0, 0], v: [0, 0, 0], q: [0, 0, 0, 1], speed: 0, assist: false },
    power: { drive: 360, shields: 250, weapons: 200, services: 40 },
    combat: { bolts: [], incoming: [] }, survey: { active: [], probes: 6 },
    stats: { kills: 0, rescued: 0, scans: 0, jumps: 0, missiles: 0, damage: 0, repairs: 0, distance: 0 },
  }
  initDamage(s)
  initContacts(s)
  initCampaign(s)
  return s
}

function tick(s, ...actions) {
  s.events = []
  s.time += 1 / 60
  tickDamage(s, 1 / 60, { actions })
  tickCampaign(s, 1 / 60, { actions })
  for (const line of [s.mission.objective, s.mission.hint]) {
    assert.ok(line.length > 0 && line.length <= 85, line)
  }
}

function contact(id, p, kind = 'beacon', r = 15) {
  return { id, kind, p, v: [0, 0, 0], r, name: id, hostile: false, scanned: false, dead: false }
}

// The shell loads sectors before the story tick. Supply just the contacts it needs.
function launch(s) {
  s.place = 'orbit'
  s.view = 'chase'
  s.landed = false
  s.entities = [contact('gate', [0, 0, -5000]), contact('buoy', [500, 500, -2000], 'buoy')]
  tick(s, { type: 'takeoff' })
}

function rings(s) {
  s.place = 'rings'
  s.entities = [
    contact('relay', [300, 160, -4300]), contact('wreck', [-2900, 400, -9400], 'derelict'),
    contact('pod', [2200, -480, -15700], 'pod'), contact('gate', [3100, -150, -21100]),
    contact('cache', [1800, 80, -8700], 'cache'),
  ]
  tick(s)
}

function clearWreck(s) {
  byId(s, 'relay').scanned = true
  tick(s)
  byId(s, 'wreck').scanned = true
  tick(s)
  assert.equal(s.mission.title, 'Contact')
  assert.equal(drones(s).length, 3)
  for (const drone of drones(s)) drone.dead = true
  tick(s)
  assert.equal(s.mission.title, 'Damage Control')
  assert.equal(s.damage.breach, true)
  assert.equal(cues(s, 'checkpoint').length, 0)
}

function approach(s, id, range, speed = 0) {
  const [x, y, z] = byId(s, id).p
  s.flight.p = [x, y, z + range]
  s.flight.speed = speed
  s.flight.v = [0, 0, -speed]
}

function earth(s, radius = 150) {
  s.place = 'earth'
  s.entities = [contact('station', [0, 0, -5600], 'station', radius)]
  s.flight.p = [0, 0, 0]
  tick(s)
  assert.equal(s.target, 'station')
  assert.equal(s.mission.jumpTo, '')
  assert.equal(cues(s, 'checkpoint').length, 1)
}

test('orders follow actual departures and arrivals, with either probe or cockpit scans', () => {
  const s = start()
  assert.equal(s.mission.title, 'Departure')
  assert.equal(s.mission.stage, 0)
  assert.equal(s.mission.jumpTo, '')
  tick(s, { type: 'takeoff' })
  assert.equal(s.mission.phase, 'launch')
  launch(s)
  assert.equal(s.mission.title, 'The Crossing')
  assert.equal(s.target, 'gate')
  assert.equal(s.mission.jumpTo, 'rings')
  assert.equal(cues(s, 'checkpoint').length, 1)
  s.nav.jumping = true
  tick(s)
  assert.equal(s.mission.phase, 'outbound')
  s.nav.jumping = false
  rings(s)
  assert.equal(s.mission.title, 'Dead Reckoning')
  assert.equal(s.mission.jumpTo, '')
  assert.equal(s.target, 'relay')
  s.survey.active.push({ target: 'relay' })
  tick(s)
  assert.match(s.mission.hint, /Probe/)
  s.target = 'cache'
  tick(s)
  assert.equal(s.target, 'cache')
  assert.equal(s.mission.targetId, 'relay')
  byId(s, 'relay').scanned = true
  tick(s)
  assert.equal(s.target, 'wreck')
  assert.equal(cues(s, 'checkpoint').length, 1)
  s.survey.probes = 0
  tick(s)
  assert.match(s.mission.hint, /hold F/)
  assert.doesNotMatch(s.mission.hint, /probe/)
  assert.equal(cues(s, 'objective').length, 0)
})

test('an early wreck scan waits for the relay and the pilot, then spawns just one wave', () => {
  let s = start()
  launch(s)
  rings(s)
  byId(s, 'wreck').scanned = true
  tick(s, interact)
  assert.equal(s.target, 'relay')
  assert.equal(drones(s).length, 0)
  s.view = 'walk'
  byId(s, 'relay').scanned = true
  tick(s)
  assert.equal(cues(s, 'checkpoint').length, 0)
  tick(s)
  assert.equal(drones(s).length, 0)
  s.view = 'cockpit'
  tick(s)
  assert.equal(cues(s, 'checkpoint').length, 0)
  assert.equal(byId(s, s.target).kind, 'drone')
  s = reload(s)
  tick(s)
  assert.equal(drones(s).length, 3)
  const manual = drones(s).find(e => e.id !== s.target)
  s.target = manual.id
  tick(s)
  assert.equal(s.target, manual.id)
  assert.equal(s.mission.targetId, manual.id)
  manual.dead = true
  tick(s)
  assert.ok(drones(s).some(e => e.id === s.target))
  assert.equal(s.target, s.mission.targetId)
  assert.equal(s.mission.phase, 'contact')
})

test('assist can brake on its own and a probe about to trigger combat keeps the earlier save', () => {
  const s = start()
  launch(s)
  s.flight.assist = true
  approach(s, 'gate', 600, 100)
  tick(s)
  assert.match(s.mission.hint, /Assist braking/)
  assert.doesNotMatch(s.mission.hint, /Hold X/)
  rings(s)
  s.survey.active.push({ target: 'wreck' })
  byId(s, 'relay').scanned = true
  tick(s)
  assert.equal(s.target, 'wreck')
  assert.equal(cues(s, 'checkpoint').length, 0)
  assert.match(s.mission.hint, /Probe outbound/)
})

test('six acts can be won without optional records, with strict rescue and docking limits', () => {
  let s = start()
  launch(s)
  rings(s)
  s.entities = s.entities.filter(e => e.id !== 'cache')
  clearWreck(s)
  s = reload(s)
  tick(s, { type: 'repair' })
  assert.equal(s.damage.bot, true)
  tick(s, interact)
  assert.match(s.mission.hint, /Patch/)
  assert.equal(s.stats.rescued, 0)
  assert.equal(s.mission.jumpTo, '')
  for (let i = 0; i < 75 * 60 && s.damage.breach; i++) tick(s)
  assert.equal(s.stats.repairs, 1)
  assert.equal(s.mission.title, 'Extraction')
  assert.equal(s.target, 'pod')
  assert.equal(cues(s, 'checkpoint').length, 1)
  approach(s, 'pod', 400)
  tick(s, interact)
  approach(s, 'pod', 399, 25)
  tick(s, interact)
  assert.match(s.mission.hint, /brake/)
  approach(s, 'pod', 399, 24.99)
  s.target = 'wreck'
  tick(s, interact)
  s.target = 'pod'
  tick(s, { type: 'interact', id: 'wreck' })
  s.view = 'walk'
  tick(s, interact)
  assert.equal(s.stats.rescued, 0)
  assert.equal(s.mission.jumpTo, '')
  s.view = 'cockpit'
  tick(s, interact, interact)
  assert.equal(cues(s, 'dock').length, 1)
  assert.equal(cues(s, 'checkpoint').length, 1)
  assert.equal(byId(s, 'pod').dead, true)
  assert.equal(s.target, 'gate')
  assert.equal(s.mission.jumpTo, 'earth')
  s = reload(s)
  tick(s, interact)
  assert.equal(s.stats.rescued, 1)
  earth(s)
  approach(s, 'station', 650)
  tick(s)
  assert.equal(s.mission.result, 'playing')
  approach(s, 'station', 390, 25)
  tick(s)
  assert.equal(s.mission.result, 'playing')
  approach(s, 'station', 390)
  tick(s)
  assert.equal(s.mission.result, 'won')
  assert.equal(cues(s, 'win').length, 1)
  assert.equal(cues(s, 'dock').length, 1)
  tick(s)
  assert.equal(s.events.length, 0)
})

test('optional recordings survive reloads and change the ending without diverting the pilot', () => {
  for (const buoy of [false, true]) {
    let s = start()
    launch(s)
    byId(s, 'buoy').scanned = buoy
    tick(s)
    assert.equal(s.mission.buoy, buoy)
    rings(s)
    tick(s, { type: 'breach' })
    const damage = s.stats.damage
    clearWreck(s)
    assert.equal(s.stats.damage, damage)
    s.view = 'walk'
    tick(s, { type: 'manualRepair' })
    for (let i = 0; i < 12 * 60 && s.damage.breach; i++) tick(s)
    assert.equal(s.target, 'pod')
    assert.match(s.mission.hint, /Press C/)
    s.view = 'cockpit'
    approach(s, 'pod', 135)
    tick(s, interact)
    byId(s, 'cache').scanned = true
    tick(s)
    assert.equal(s.mission.cache, true)
    assert.equal(s.target, 'gate')
    assert.equal(cues(s, 'log').length, 1)
    s = reload(s)
    tick(s)
    assert.equal(s.events.length, 0)
    earth(s, 500)
    approach(s, 'station', 500 + 240)
    tick(s)
    assert.equal(s.mission.result, 'won')
    assert.match(cues(s, 'win')[0].text, buoy ? /Six years/ : /film/)
  }
})

test('sandbox, paused games and hull loss never advance the story', () => {
  const free = start('sandbox')
  const original = structuredClone(free.mission)
  assert.equal(free.events.length, 0)
  launch(free)
  rings(free)
  for (const e of free.entities) e.scanned = true
  tick(free, interact)
  assert.deepEqual(free.mission, original)
  assert.equal(free.events.length, 0)
  const s = start()
  s.paused = true
  launch(s)
  assert.equal(s.mission.phase, 'launch')
  s.paused = false
  s.damage.hits.push({ amount: 500, p: s.flight.p, source: 'collision' })
  tick(s)
  assert.equal(s.mission.result, 'lost')
  assert.equal(s.mission.phase, 'launch')
  assert.equal(cues(s, 'checkpoint').length, 0)
})
