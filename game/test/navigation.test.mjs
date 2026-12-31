import test from 'node:test'
import assert from 'node:assert/strict'
import { courseHazard, initNavigation, jumpStatus, tickNavigation } from '../navigation.mjs'

const jump = { type: 'jump' }
const step = (s, ...actions) => tickNavigation(s, 1 / 60, { actions })

function atGate() {
  const s = {
    mode: 'campaign', place: 'orbit', view: 'cockpit', landed: false,
    flight: { p: [0, 0, -4350], v: [0, 0, 0], speed: 0 },
    entities: [{ id: 'gate', kind: 'buoy', p: [0, 0, -5000] }],
    mission: { jumpTo: 'rings' }, stats: { jumps: 0 }, events: [],
    power: { drive: 360, diamond: 10.4, propellant: 1115140 },
    damage: { drive: 1, breach: false }
  }
  initNavigation(s)
  return s
}

test('a live exit buoy authorizes a jump on the 3D boundary without a target lock', () => {
  const s = atGate()
  assert.deepEqual(s.nav, { destination: 'rings', jumping: false, progress: 0 })
  s.flight.p = [-250, 600, -5000]
  s.flight.speed = 44.999
  s.power.drive = 100
  s.power.propellant = 0 // The jump field replaces the torches.
  s.damage.drive = 0.5
  const before = structuredClone(s)
  assert.equal(jumpStatus(s).ok, true)
  assert.deepEqual(s, before)
  step(s, jump)
  assert.equal(s.nav.jumping, true)
  assert.deepEqual(s.power, before.power)
  assert.deepEqual(s.entities, before.entities)
})

test('the plot and a rejected jump give the same actionable reason, once per tick', () => {
  for (const [change, hint] of [
    [s => { s.landed = true }, /launch/i],
    [s => { s.view = 'walk' }, /helm/i],
    [s => { s.mission.jumpTo = '' }, /orders/i],
    [s => { s.mission.jumpTo = s.place }, /course/i],
    [s => { s.mission.jumpTo = 'unknown' }, /course/i],
    [s => { s.mission.jumpTo = ['rings'] }, /course/i],
    [s => { s.entities[0].dead = true }, /signal/i],
    [s => { s.entities[0].id = 'buoy' }, /signal/i],
    [s => { s.flight.p[1] = 1 }, /650 m/],
    [s => { s.flight.speed = 45 }, /45 m\/s/],
    [s => { s.flight.v = [0, -27, -36] }, /45 m\/s/],
    [s => { s.damage.drive = 0.49 }, /repair/i],
    [s => { s.damage.breach = true }, /breach/i],
    [s => { s.power.drive = 99 }, /100 GW/],
    [s => { s.power.diamond = 0 }, /fuel/i]
  ]) {
    const s = atGate()
    change(s)
    const status = jumpStatus(s)
    assert.equal(status.ok, false)
    assert.match(status.reason, hint)
    step(s, jump, jump)
    assert.deepEqual(s.events, [{ type: 'log', tone: 'warn', text: status.reason }])
    assert.equal(s.nav.jumping, false)
    assert.equal(s.stats.jumps, 0)
    assert.equal(s.place, 'orbit')
  }
})

test('the plot flags intervening solids with hull clearance and ignores apparent overlaps at other heights', () => {
  const s = atGate()
  const [gate] = s.entities
  const wreck = { kind: 'derelict', p: [0, 0, -4800], r: 40 }
  const rock = { kind: 'rock', p: [0, 83, -4500], r: 50 }
  s.entities.push(wreck, rock,
    { kind: 'rock', p: [0, 0, -4200], r: 25 },
    { kind: 'rock', p: [0, 0, -5300], r: 50 },
    { kind: 'cache', p: [0, 0, -4400], r: 20 })
  assert.equal(courseHazard(s,gate), rock)
  rock.p[1]++
  assert.equal(courseHazard(s,gate), wreck)
  assert.equal(courseHazard(s,wreck), undefined)
  wreck.dead = true
  assert.equal(courseHazard(s,gate), undefined)
})

test('sandbox transfers belong to core and an old destination cannot authorize a jump', () => {
  const s = atGate()
  s.mode = 'sandbox'
  s.mission.jumpTo = ''
  const before = structuredClone(s)
  step(s, { type: 'travel', place: 'moon' })
  assert.deepEqual(s, before)
  step(s, jump)
  assert.equal(s.place, 'orbit')
  assert.equal(s.nav.jumping, false)
  assert.equal(s.events[0].tone, 'warn')
  assert.match(s.events[0].text, /choose a sector/i)
})

test('exactly 360 ticks per leg, with a locked course across saves and repeated commands', () => {
  let s = atGate()
  for (const [leg, to] of ['rings', 'earth'].entries()) {
    const from = s.place
    s.mission.jumpTo = to
    step(s, { type: 'travel', place: 'moon' })
    assert.equal(s.place, from)
    assert.equal(s.nav.destination, to)
    assert.equal(s.nav.jumping, false)
    step(s, jump, jump)
    assert.equal(jumpStatus(s).ok, false)
    assert.equal(s.events.filter(e => e.type === 'jump').length, 1)
    assert.equal(s.events.filter(e => e.type === 'arrival').length, 0)
    assert.deepEqual(s.events[0].p, s.flight.p)
    assert.notEqual(s.events[0].p, s.flight.p)
    s.events = []
    s.mission.jumpTo = 'moon'
    for (let tick = 2; tick < 360; tick++) {
      step(s, jump)
      assert.equal(s.place, from)
      assert.equal(s.nav.jumping, true)
      assert.ok(Math.abs(s.nav.progress - tick / 360) < 1e-9)
      if (tick === 180) s = JSON.parse(JSON.stringify(s))
    }
    assert.deepEqual(s.events, [])
    step(s, jump)
    assert.equal(s.place, to)
    assert.equal(s.stats.jumps, leg + 1)
    assert.equal(s.landed, false)
    assert.equal(s.nav.jumping, false)
    assert.equal(s.nav.progress, 0)
    assert.equal(s.events.filter(e => e.type === 'arrival').length, 1)
    s.events = []
    step(s)
    assert.deepEqual(s.events, [])
  }
})
