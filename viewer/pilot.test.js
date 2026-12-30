// Integrated WebGL flight checks. Use the same events and buttons as the viewer.
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { seats } from './control/seats.js'
import { viewHash, viewRoute } from './routes.js'
import { byId } from './presets.js'
import { environments } from './environments.js'

export function pilotTest({ model, controls, camera, stage, action, state }, canvas, snap, frame) {
  const doc = canvas.ownerDocument, win = doc.defaultView
  const button = selector => {
    const el = doc.querySelector(selector)
    assert.ok(el, selector)
    for (let n = el; n; n = n.parentElement) assert.ok(!n.hidden, selector + ' hidden')
    return el
  }
  const key = (code, down) => win.dispatchEvent(new win.KeyboardEvent(down ? 'keydown' : 'keyup', {
    code: 'Key' + code, key: code.toLowerCase(), bubbles: true, cancelable: true
  }))
  const press = code => { key(code, true); key(code, false) }
  const advance = (ticks, shot) => {
    for (let i = 0; i < ticks; i++) {
      model.update(1/60, state)
      controls.update(1/60, state)
      Object.assign(state, controls.read())
    }
    if (shot) {
      frame(performance.now())
      stage.render(ticks/60, state)
      snap(shot)
    }
  }
  const expectSeat = id => {
    assert.equal(state.seat?.id, id)
    assert.equal(viewRoute(viewHash(byId.get(state.id), state)).seat?.id, id)
    assert.ok(camera.position.distanceTo(new Vector3(...state.seat.eye)) < .001)
  }
  action('id', 'bridge?env=warp')
  button('.iv-pilot').click()
  advance(60, 'captain-warp')
  expectSeat('captain')
  assert.equal(state.environment, 'warp')
  button('.iv-stations')
  assert.equal(model.consoles.length, 3)
  for(const unit of model.consoles){
    assert.ok(!stage.scene.getObjectByName('Early depth / ' + unit.name))
    assert.ok(Math.abs(unit.node.position.y + (unit.seat === 'captain' ? .17 : 0)) < 1e-5)
  }
  const pilotPosition = camera.position.clone()
  key('E', true)
  key('W', true)
  key('A', true)
  advance(33)
  key('E', false)
  key('W', false)
  key('A', false)
  advance(50, 'captain-turned')
  assert.ok(state.instruments.pitch > 5 && state.instruments.heading > 300 && state.instruments.bank > 12)
  assert.ok(state.attitude.angleTo(camera.quaternion) > .25)
  assert.ok(camera.position.distanceTo(pilotPosition) < 1e-5)
  const sky = stage.scene.getObjectByName('Orbital sky')
  const turned = sky.material.uniforms.bodyToWorld.value.clone()
  press('R')
  advance(1, 'captain-centred')
  assert.equal(state.attitude.w, 1)
  assert.ok(!turned.equals(sky.material.uniforms.bodyToWorld.value))
  expectSeat('captain')
  press('Y')
  advance(4, 'chase-warp')
  expectSeat('captain')
  assert.ok(state.chase)
  assert.equal(viewRoute(viewHash(byId.get(state.id),state)).chase, true)
  key('E', true)
  advance(38, 'chase-bank')
  key('E', false)
  assert.ok(state.instruments.bank > 20)
  assert.ok(camera.position.distanceTo(pilotPosition) < 1e-5)
  button('[data-tool="chase"]').click()
  assert.ok(!state.chase)
  press('R')
  advance(1)
  const select = button('.iv-stations')
  select.value = 'helm'
  select.dispatchEvent(new win.Event('change'))
  action('environment', 'rocky')
  advance(80, 'helm-rocky')
  expectSeat('helm')
  const contact = (code, type, pointerId) => button('[data-steer="Key'+code+'"]').dispatchEvent(
    new win.PointerEvent(type, { button: 0, pointerId, pointerType: 'touch', bubbles: true, cancelable: true }))
  contact('Q', 'pointerdown', 11)
  contact('D', 'pointerdown', 12)
  advance(34)
  contact('D', 'pointerup', 12)
  contact('Q', 'pointercancel', 11)
  advance(64, 'helm-banked')
  assert.ok(state.instruments.bank < -20 && state.instruments.heading > 10)
  const q = state.attitude.clone()
  advance(50)
  assert.ok(q.angleTo(state.attitude) < .001)
  select.value = 'operations'
  select.dispatchEvent(new win.Event('change'))
  advance(60, 'operations-rocky')
  expectSeat('operations')
  action('environment', 'berth')
  key('W', true)
  advance(100, 'operations-berth')
  key('W', false)
  assert.equal(state.attitude.w, 1)
  assert.equal(doc.querySelector('.iv-flight').hidden, true)
  button('.iv-choose-sky').click()
  button('[data-environment="rocky"]').click()
  expectSeat('operations')
  button('.iv-sit').click()
  assert.ok(!state.seat)
  assert.ok(insideDeck())
  function insideDeck() { return state.position[2] > 30 && state.position[2] < 38.4 && state.position[0] === 0 }

  // Hit the installed captain's couch with a ray from the normal walking view.
  action('id', 'command')
  advance(6, 'captain-approach')
  const before = camera.position.clone()
  const hit = new Vector3(0, 1.18, 37.20).project(camera)
  assert.ok(Math.abs(hit.x) <= 1 && Math.abs(hit.y) <= 1)
  const event = { clientX: (1+hit.x)*canvas.width/2, clientY: (1-hit.y)*canvas.height/2, button: 0,
    bubbles: true, pointerId: 13, pointerType: 'mouse' }
  for (const kind of ['pointerdown', 'pointerup']) canvas.dispatchEvent(new win.PointerEvent(kind, event))
  advance(80, 'captain-rocky')
  expectSeat('captain')
  press('X')
  assert.ok(!state.seat)
  assert.ok(camera.position.distanceTo(before) < .0001)
  action('id', 'helm')
  assert.equal(state.seatFocus?.id, 'helm')
  press('X')
  advance(60)
  expectSeat('helm')
  for (const { id } of environments) {
    action('environment', id)
    advance(100, 'pilot-' + id)
    expectSeat('helm')
    if (id !== 'berth') {
      key('S', true); advance(20); key('S', false)
      assert.ok(state.instruments.pitch < -5)
    }
  }
  const views = new Set(['crash05','jump01','chair01','chair09','sofa01','dining02','bench03','stool01'])
  const starts = [...byId.values()].filter(p => p.mode === 'walk' && p.group !== 'Landed')
  for (const seat of seats) {
    const route = viewHash(starts[0], { seat, environment: 'rocky' })
    action('id', route)
    advance(100, views.has(seat.id) || process.env.ALLSEATS ? 'seat-' + seat.id : null)
    expectSeat(seat.id)
    if (seat.fitting) {
      assert.equal(state.pose[seat.fitting], 1)
      press('U')
      assert.equal(state[seat.fitting], true)
    }
    press('X')
    assert.ok(!state.seat)
  }
  action('id', 'bridge?env=rocky&seat=captain&chase=1')
  advance(64, 'chase-rocky')
  expectSeat('captain')
  assert.ok(state.chase)
  action('environment','berth')
  advance(2, 'chase-parked')
  expectSeat('captain')
  assert.ok(!state.chase && doc.querySelector('[data-tool="chase"]').hidden)
  press('Y')
  assert.ok(!state.chase)
  action('id', 'bridge?seat=captain&env=earth')
  advance(10, 'captain-earth')
  action('id', 'orbit')
  assert.ok(!state.seat)
  action('reset')
  console.log('Verified', seats.length, 'seats, mesh selection, folding interlocks, live helm, all locations, keyboard and two-touch flight.')
}
