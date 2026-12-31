import test from 'node:test'
import assert from 'node:assert/strict'
import { paintHUD } from '../hud.mjs'

const near = (a, b) => Math.abs(a - b) < 1e-6
const amber = '#ffc068', cyan = '#76e3df', coral = '#ff8277'

// Record paths in CSS pixels. No canvas package, Three, DOM or game shell.
function canvas() {
  const stack = [], labels = [], paths = [], arcs = [], clips = []
  let path = []
  function point(x, y) {
    const { ox, oy, scaleX, rotation } = c
    const a = scaleX * Math.cos(rotation), b = scaleX * Math.sin(rotation)
    const p = [ox + a * x - b * y, oy + b * x + a * y]
    assert.ok(p.every(Number.isFinite), 'non-finite canvas position')
    return p
  }
  const c = {
    ox: 0, oy: 0, scaleX: 1, rotation: 0, globalAlpha: .4, font: 'original',
    save() { stack.push({ ...this }) },
    restore() { assert.ok(stack.length); Object.assign(this, stack.pop()) },
    scale(x, y) { assert.equal(x, y); this.scaleX *= x },
    translate(x, y) { [this.ox, this.oy] = point(x, y) },
    rotate(angle) { this.rotation += angle },
    setLineDash(dash) { this.dash = dash },
    beginPath() { path = [] },
    moveTo(x, y) { path.push(point(x, y)) },
    lineTo(x, y) { path.push(point(x, y)) },
    arc(x, y, r, a, b) {
      assert.ok(r > 0 && Number.isFinite(b - a))
      arcs.push({ center: point(x, y), r, sweep: b - a })
    },
    rect(x, y, w, h) { path.push([...point(x, y), ...point(x + w, y + h)]) },
    clip(rule) { clips.push({ rule, rects: path }) },
    roundRect(x, y, w, h) { this.rect(x, y, w, h) },
    fillRect(x, y, w, h) { point(x, y); point(x + w, y + h) },
    stroke() { paths.push({ color: this.strokeStyle, points: path, dash: this.dash }) },
    fill() {},
    strokeText() {},
    measureText(s) { return { width: s.length * 7 } },
    fillText(value, x, y) {
      assert.doesNotMatch(value, /NaN|Infinity|undefined/)
      labels.push({ value, point: point(x, y), color: this.fillStyle })
    },
  }
  return { c, labels, paths, clips, arcs, stack }
}

function fixture() {
  const e = {
    id: 'relay', kind: 'buoy', name: 'Relay 09', r: 8, p: [-200, 100, -1000], v: [0, 0, 0],
    dead: false, scanned: false, hostile: false,
  }
  const m = { id: e.id, x: 520, y: 300, visible: true, behind: false, angle: -2.678,
    range: 1024.7, closing: -3.9, selected: true, objective: true }
  const s = {
    view: 'chase', landed: false, entities: [e], target: e.id,
    flight: { p: [0, 0, 0], v: [20, 0, 0], q: [0, 0, 0, 1], speed: 20, thrust: .42, assist: true },
    nav: { jumping: false, progress: 0, destination: 'rings' },
    damage: { hull: 92, shield: 17, breach: false, bot: false, repair: 0 },
    combat: { lock: 0, heat: .24, missiles: 67, bolts: [], incoming: [] },
    power: { weapons: 200 }, survey: { active: [], progress: 0, probes: 5, hint: '' },
  }
  return { s, e, m, markers: [m] }
}

function paint({ s, markers }, w = 1280, h = 720) {
  const out = canvas()
  paintHUD(out.c, w, h, s, markers)
  assert.equal(out.stack.length, 0)
  assert.equal(out.c.scaleX, 1)
  assert.equal(out.c.globalAlpha, .4)
  assert.equal(out.c.font, 'original')
  out.text = out.labels.map(a => a.value)
  return out
}

function allows(clips, x, y) {
  return clips.every(({ rects, rule }) => {
    const n = rects.filter(([l, t, r, b]) => x >= l && x < r && y >= t && y < b).length
    return rule === 'evenodd' ? n % 2 : n
  })
}

test('uses live telemetry without changing simulation, projections or canvas state', () => {
  const f = fixture()
  f.s.survey.progress = .37
  const before = structuredClone(f)
  const { text, labels, arcs } = paint(f)
  assert.deepEqual(f, before)
  for (const value of ['ASSIST', '20.0', '42%', '92%', '17%', '24%', '67', '5',
    'RELAY 09', '1.02 km', 'OPENING', '3.9 m/s', 'SCANNING', '37%']) assert.ok(text.includes(value), value)
  assert.equal(labels.find(t => t.value === '17%').color, coral)
  assert.ok(arcs.some(a => near(a.sweep, .37 * 2 * Math.PI)))
  f.s.flight.speed = 60
  const ticks = paint(f).labels.filter(t => t.point[0] < 200)
  assert.ok(ticks.some(t => t.value === '50' && t.point[1] > 360))
  assert.ok(ticks.some(t => t.value === '100' && t.point[1] < 360))
})

test('tracks relative radial speed without a projection and honours survey status', () => {
  const f = fixture()
  f.markers = []
  f.s.flight.p = [100, 0, -600]
  f.e.p = [404, 0, -600]
  f.e.v = [12, 9, 0]
  f.s.survey.hint = 'Align with target'
  const { text } = paint(f)
  for (const value of ['304 m', 'CLOSING', '8.0 m/s', f.s.survey.hint]) assert.ok(text.includes(value))
  f.s.survey.active.push({ target: f.e.id })
  assert.ok(paint(f).text.includes('PROBE EN ROUTE'))
  f.e.scanned = true
  assert.ok(paint(f).text.includes('SCANNED'))
  f.e.dead = true
  assert.ok(!paint(f).text.includes('RANGE'))
})

test('gate and pod limits use ship speed independently of range rate', () => {
  const f = fixture()
  f.s.target = f.m.id = f.e.id = 'gate'
  Object.assign(f.m, { range: 620, closing: 2 })
  f.s.flight.speed = 45
  const gate = paint(f)
  assert.ok(gate.labels.some(t => t.value === '≤650 m' && t.color === cyan))
  assert.ok(gate.labels.some(t => t.value === '<45 m/s' && t.color === amber))
  f.s.target = f.m.id = f.e.id = f.e.kind = 'pod'
  f.m.range = 400
  f.s.flight.speed = 24.9
  const pod = paint(f)
  assert.ok(pod.labels.some(t => t.value === '<400 m' && t.color === amber))
  assert.ok(pod.labels.some(t => t.value === '<25 m/s' && t.color === cyan))
  f.s.survey.progress = .999
  assert.ok(paint(f).text.includes('99%'))
})

test('compass, pitch rungs and right bank follow the ship-to-world quaternion', () => {
  const f = fixture()
  const q = t => Math.sin(t * Math.PI / 360)
  assert.ok(paint(f).text.includes('000°'))
  f.s.flight.q = [0, -q(90), 0, q(90)]
  assert.ok(paint(f).text.includes('090°'))
  f.s.flight.q = [q(10), 0, 0, q(170)]
  assert.ok(paint(f).labels.some(t => t.value === '+10' && near(t.point[1], 361)))
  f.s.flight.q = [0, 0, -q(45), q(135)]
  const level = paint(f).labels.find(t => t.value === '0' && t.point[0] > 640)
  assert.ok(level.point[1] < 360)
  f.s.flight.q = [q(90), 0, 0, q(90)]
  assert.ok(paint(f).text.includes('+90'))
  assert.ok(!paint(f).text.some(t => t.endsWith('°')))
})

test('lead subtracts own motion, honours projected intercepts and distinguishes lock from scan', () => {
  const f = fixture()
  Object.assign(f.e, { kind: 'drone', hostile: true, v: [120, 30, 0] })
  Object.assign(f.s.combat, { lock: .6, heat: .95, missiles: 0 })
  const { arcs, text, paths, labels } = paint(f)
  assert.ok(text.includes('LOCK') && text.includes('60%') && text.includes('1 s'))
  assert.ok(!text.includes('SCANNING'))
  assert.ok(labels.some(t => t.value === '0' && t.color === coral))
  assert.ok(paths.some(p => p.dash.length && p.color === cyan))
  assert.deepEqual(arcs.find(a => a.r === 6).center, [580, 282])
  f.e.v = [...f.s.flight.v]
  assert.ok(!paint(f).text.includes('1 s'))
  f.s.combat.lock = 1
  f.m.lead = { x: 490, y: 270 }
  const exact = paint(f)
  assert.deepEqual(exact.arcs.find(a => a.r === 6).center, [490, 270])
  assert.ok(exact.text.includes('LOCKED') && !exact.text.includes('1 s'))
  f.m.lead.behind = true
  assert.ok(!paint(f).arcs.some(a => a.r === 6))
})

test('warns for inbound shots in the moving ship frame, excludes misses and expired rounds', () => {
  const f = fixture()
  const bolt = { enemy: true, kind: 'round', p: [300, 0, 0], v: [-180, 0, 0], ttl: 2 }
  f.s.combat.bolts = [bolt]
  assert.ok(paint(f).text.includes('INCOMING'))
  for (const change of [{ enemy: false }, { ttl: 0 }, { ttl: 1 }, { v: [100, 0, 0] },
    { v: [20, 0, 0] }, { p: [300, 80, 0] }]) {
    f.s.combat.bolts = [{ ...bolt, ...change }]
    assert.ok(!paint(f).text.includes('INCOMING'))
  }
  f.s.combat.bolts = [{ ...bolt, kind: 'missile', p: [0, 0, 600], v: [20, 0, -400] }]
  assert.ok(paint(f).text.includes('MISSILE  AFT'))
  f.s.combat.bolts = []
  f.s.combat.incoming = [{ from: [0, 0, -1000], to: [0, 0, 0], damage: 1 }]
  assert.ok(paint(f).text.includes('INCOMING'))
})

test('offscreen and rear chevrons use screen bearings and avoid the target readout and log', () => {
  const f = fixture()
  f.s.flight.assist = false
  Object.assign(f.m, { visible: false, behind: true, x: Infinity, y: NaN })
  for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    f.m.angle = angle
    const arrows = paint(f).paths.filter(p => p.color === amber && p.points.length === 3)
    assert.equal(arrows.length, 2)
    const [[a, b], [x, y], [u, v]] = arrows[0].points
    assert.ok(near(x - (a + u) / 2, 10 * Math.cos(angle)))
    assert.ok(near(y - (b + v) / 2, 10 * Math.sin(angle)))
    assert.ok(y < 648 && (y < 360 || Math.abs(x - 640) > 80))
    if (angle === 0) assert.ok(x > 640 && x < 1036)
  }
})

test('a contact just under the sight brackets the message area at its actual elevation', () => {
  const f = fixture()
  f.s.flight.assist = false
  Object.assign(f.m, { x: 640, y: 372, angle: Math.PI / 2 })
  const { paths } = paint(f)
  const tips = paths.filter(p => p.color === amber && p.points.length === 3).map(p => p.points[1])
  assert.ok(tips.some(([x, y]) => x < 560 && near(y, 372)))
  assert.ok(tips.some(([x, y]) => x > 720 && near(y, 372)))
  f.m.y = 360
  f.s.survey.progress = 1
  assert.ok(paint(f).arcs.some(a => near(a.sweep, Math.PI)))
})

test('selected brackets win crowded projections, with no false bearing for an overlapping drone', () => {
  const f = fixture()
  const drone = { ...f.e, id: 'drone', kind: 'drone', hostile: true }
  const other = { ...f.m, id: drone.id, selected: false, objective: false }
  f.s.entities.unshift(drone)
  f.markers.unshift(other)
  const crowded = paint(f).paths
  assert.ok(crowded.some(p => p.color === amber && p.points.length === 16))
  assert.ok(!crowded.some(p => p.color === coral))
  other.x = 820
  assert.ok(paint(f).paths.some(p => p.color === coral))
  other.visible = false
  other.angle = Math.PI
  assert.ok(paint(f).paths.some(p => p.color === coral && p.points[1][0] < 640))
  drone.dead = true
  assert.ok(!paint(f).paths.some(p => p.color === coral))
})

test('active repair, weapon power loss and long target text share a bounded readout', () => {
  const f = fixture()
  Object.assign(f.s.damage, { breach: true, bot: true, repair: .32 })
  f.s.power.weapons = 0
  f.e.name = 'Outer Caldera long-range communications and survey array'
  f.s.survey.hint = 'Align the ship with the selected contact before initiating a scan'
  const { text } = paint(f)
  assert.ok(text.includes('REPAIR  32%') && text.includes('WEAPONS OFF'))
  const truncated = text.filter(t => t.endsWith('…'))
  assert.equal(truncated.length, 2)
  assert.ok(truncated.every(t => t.length * 7 <= 182))
})

test('shell reservations stay in CSS pixels across display scales, including overlapping corners', () => {
  const f = fixture()
  f.s.combat.incoming.push({ from: [0, 0, -100] })
  for (const [w, h] of [[1280, 720], [1920, 1080], [1024, 576], [667, 375], [390, 844], [320, 480]]) {
    const { clips, labels } = paint(f, w, h)
    assert.ok(!allows(clips, Math.min(399, w - 1), 147) && !allows(clips, w - 1, 64))
    assert.ok(!allows(clips, w / 2 + 79, h / 2 + 1) && !allows(clips, 2, h - 71))
    assert.ok(allows(clips, w / 2 - 81, h / 2 + 1) && allows(clips, 2, h - 73))
    for (const name of ['RANGE', 'THRUST', 'INCOMING', 'RELAY 09']) {
      const { point } = labels.find(t => t.value === name)
      assert.ok(allows(clips, ...point), name + ' clipped at ' + w + '×' + h)
    }
  }
})

test('berth, jump, walk and sector changes never retain a previous combat picture', () => {
  const f = fixture()
  f.e.hostile = true
  f.s.combat.lock = 1
  assert.ok(paint(f).text.includes('LOCKED'))
  f.s.landed = true
  const berthed = paint(f)
  assert.ok(berthed.text.includes('SECURED') && !berthed.text.includes('LOCKED'))
  f.s.landed = false
  Object.assign(f.s.nav, { jumping: true, progress: .48 })
  const transit = paint(f)
  assert.ok(transit.text.includes('RINGS') && transit.text.includes('48%') && !transit.text.includes('RANGE'))
  f.s.nav.jumping = false
  f.s.entities = []
  assert.ok(!paint(f).text.includes('RELAY 09'))
  f.s.view = 'walk'
  assert.deepEqual(paint(f).paths, [])
})
