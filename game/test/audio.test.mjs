import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createAudio } from '../audio.mjs'

// Keep a trace of node connections and AudioParam automation. The clock
// advances explicitly and the tests never open an audio device.
function param() {
  const calls = []
  function record(value, time) {
    assert.ok(Number.isFinite(value) && Number.isFinite(time))
    assert.ok(!calls.length || time >= calls.at(-1).time)
    calls.push({ value, time })
    this.value = value
  }
  return {
    calls, setValueAtTime: record, linearRampToValueAtTime: record,
    exponentialRampToValueAtTime(value, time) {
      assert.ok(value > 0 && this.value > 0)
      record.call(this, value, time)
    },
    setTargetAtTime(value, time, constant) {
      assert.ok(constant > 0)
      record.call(this, value, time)
    }
  }
}

function node(fields) {
  return {
    ...fields, outputs: [],
    connect(to) { this.outputs.push(to); return to },
    disconnect() { this.outputs.length = 0 }
  }
}

class Context {
  currentTime = 0
  state = 'suspended'
  resumes = 0
  suspends = 0
  closes = 0
  destination = {}
  buffers = []
  gains = []
  sources = []
  async resume() { ++this.resumes; this.state = 'running' }
  async suspend() { ++this.suspends; this.state = 'suspended' }
  async close() { ++this.closes; this.state = 'closed' }
  createBuffer(channels, length, rate) {
    assert.equal(channels, 1)
    const data = new Float32Array(length)
    const buffer = { duration: length / rate, getChannelData: () => data }
    this.buffers.push(buffer)
    return buffer
  }
  createGain() {
    const gain = node({ gain: param() })
    this.gains.push(gain)
    return gain
  }
  createBiquadFilter() { return node({ frequency: param(), Q: param() }) }
  createWaveShaper() { return node({}) }
  createDelay() { return node({ delayTime: param() }) }
  createStereoPanner() { return node({ pan: param() }) }
  createOscillator() { return this.source({ frequency: param() }) }
  createBufferSource() { return this.source({ playbackRate: param() }) }
  source(fields) {
    const source = node({
      ...fields,
      start(time, offset = 0) {
        assert.equal(this.startAt, undefined)
        assert.ok(time >= 0 && offset >= 0)
        if (this.buffer) assert.ok(offset < this.buffer.duration)
        this.startAt = time
        this.offset = offset
      },
      stop(time = 0) {
        assert.notEqual(this.startAt, undefined)
        this.endAt = time
      }
    })
    this.sources.push(source)
    return source
  }
  advance(dt) {
    this.currentTime += dt
    for (const source of this.sources) {
      if (!source.ended && source.endAt <= this.currentTime) {
        source.ended = true
        source.onended?.()
      }
    }
  }
  get master() { return this.gains.find(n => n.outputs.includes(this.destination)).gain }
  get beds() { return this.sources.filter(source => source.loop).map(voice) }
  get shots() { return this.sources.filter(source => !source.loop && !source.ended) }
}

function voice(source) {
  const filter = source.buffer ? source.outputs[0] : source
  const envelope = filter.outputs[0]
  return {
    gain: envelope.gain, frequency: filter.frequency,
    pan: envelope.outputs.find(out => out.pan)?.pan
  }
}

function setup(t, Device = Context) {
  const prev = globalThis.AudioContext
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const contexts = []
  globalThis.AudioContext = class extends Device {
    constructor() { super(); contexts.push(this) }
  }
  const audio = createAudio()
  t.after(() => {
    if (prev) globalThis.AudioContext = prev
    else delete globalThis.AudioContext
    audio.dispose()
  })
  const s = {
    paused: false, view: 'cockpit', place: 'orbit', room: 'bridge',
    flight: { p: [20, 8, 150], q: [0, 0, 0, 1], omega: [0, 0, 0], speed: 0, thrust: 0 },
    nav: { jumping: false, progress: 0 }, damage: { drive: 1, shield: 100, hull: 100 },
    mission: { result: 'playing' }
  }
  return { audio, s, contexts }
}

test('only a gesture can open audio, even if the saved mute setting changes', t => {
  const { audio, s, contexts } = setup(t)
  audio.update(s, .016)
  audio.event({ type: 'takeoff' }, s)
  audio.mute(true)
  audio.mute(false)
  assert.equal(contexts.length, 0)
  audio.mute(true)
  audio.unlock()
  assert.equal(contexts[0].buffers.length, 0)
  audio.mute(false)
  audio.unlock()
  audio.unlock()
  const [ctx] = contexts
  assert.equal(contexts.length, 1)
  assert.equal(ctx.resumes, 1)
  assert.ok(ctx.master.value > 0)
  assert.equal(ctx.buffers.length, 1)
  audio.event({ type: 'jump' }, s)
  audio.dispose()
  audio.dispose()
  audio.unlock()
  audio.update(s)
  assert.equal(contexts.length, 1)
  assert.equal(ctx.closes, 1)
  assert.ok(ctx.sources.every(source => source.endAt === 0))
})

test('a failed device or denied resume leaves flight playable and the next gesture can retry', async t => {
  let attempts = 0
  const { audio, s, contexts } = setup(t, class extends Context {
    constructor() { super(); if (++attempts === 1) throw new Error('Unavailable') }
    async resume() {
      if (++attempts === 3) throw new Error('Denied')
      return super.resume()
    }
  })
  audio.unlock()
  audio.update(s)
  assert.equal(contexts.length, 0)
  audio.unlock()
  await Promise.resolve()
  const [ctx] = contexts
  audio.event({ type: 'fire' }, s)
  assert.equal(ctx.shots.length, 0)
  audio.unlock()
  audio.event({ type: 'fire' }, s)
  assert.ok(ctx.shots.length > 0)
})

test('a missing API stays silent and a prefixed mono device can still play cues', t => {
  const { audio, s, contexts } = setup(t, class extends Context { createStereoPanner = undefined })
  const previous = globalThis.webkitAudioContext
  t.after(() => {
    if (previous) globalThis.webkitAudioContext = previous
    else delete globalThis.webkitAudioContext
  })
  const Device = globalThis.AudioContext
  delete globalThis.AudioContext
  delete globalThis.webkitAudioContext
  audio.unlock()
  audio.event({ type: 'damage' }, s)
  assert.equal(contexts.length, 0)
  globalThis.webkitAudioContext = Device
  audio.unlock()
  audio.update(s, .1)
  audio.event({ type: 'blast', p: [34, 0, 0] }, s)
  assert.ok(contexts[0].shots.length > 0)
  assert.equal(voice(contexts[0].shots[0]).pan, undefined)
})

test('pause and mute fade, cancel scheduled shots, and suspend once unless quickly resumed', t => {
  const { audio, s, contexts } = setup(t)
  audio.unlock()
  const [ctx] = contexts
  audio.event({ type: 'jump' }, s)
  assert.ok(ctx.shots.some(source => source.startAt > .4))
  s.paused = true
  audio.update(s)
  assert.equal(ctx.master.value, 0)
  ctx.advance(.06)
  t.mock.timers.tick(60)
  assert.equal(ctx.shots.length, 0)
  s.paused = false
  audio.update(s)
  t.mock.timers.tick(100)
  assert.equal(ctx.suspends, 0)
  audio.mute(true)
  s.paused = true
  audio.update(s)
  audio.mute(false)
  audio.unlock()
  audio.event({ type: 'blast' }, s)
  t.mock.timers.tick(100)
  assert.equal(ctx.suspends, 1)
  assert.equal(ctx.shots.length, 0)
  assert.equal(ctx.state, 'suspended')
  s.paused = false
  audio.update(s)
  assert.equal(ctx.state, 'running')
  assert.equal(ctx.buffers.length, 1)
  audio.mute(true)
  audio.dispose()
  t.mock.timers.tick(150)
  assert.equal(ctx.suspends, 1)
})

test('unmuting while suspend is in flight still wakes the device', async t => {
  let suspended
  const { audio, contexts } = setup(t, class extends Context {
    suspend() {
      return new Promise(resolve => {
        suspended = () => { this.state = 'suspended'; resolve() }
      })
    }
  })
  audio.unlock()
  const [ctx] = contexts
  audio.mute(true)
  t.mock.timers.tick(100)
  audio.mute(false)
  suspended()
  await Promise.resolve()
  assert.equal(ctx.state, 'running')
  assert.ok(ctx.master.value > 0)
})

test('one compact noise field feeds a fixed set of smoothly changing machinery layers', t => {
  const { audio, s, contexts } = setup(t)
  audio.unlock()
  const [ctx] = contexts
  const data = ctx.buffers[0].getChannelData(0)
  assert.ok(data.byteLength < 512 * 1024)
  let energy = 0, delta = 0, sum = 0
  for (let i = 0; i < data.length; ++i) {
    sum += data[i]
    energy += data[i] ** 2
    delta += (data[i] - data.at(i - 1)) ** 2
  }
  assert.ok(Math.abs(sum / data.length) < .02)
  assert.ok(energy / data.length > .005 && energy / data.length < .15 && delta < energy)
  assert.ok(ctx.beds.length > 1 && ctx.beds.length <= 8)
  const levels = () => ctx.beds.map(b => b.gain.value)
  function mix() { ctx.advance(.06); audio.update(s, .06); return levels() }
  const idle = mix()
  const writes = ctx.beds.map(b => b.gain.calls.length)
  for (let i = 0; i < 20; i++) audio.update(s, 1 / 60)
  assert.deepEqual(ctx.beds.map(b => b.gain.calls.length), writes)
  s.flight.thrust = 1
  const burn = mix()
  assert.ok(Math.max(...burn) > Math.max(...idle) * 2)
  assert.ok(ctx.shots.length > 0)
  s.nav.jumping = true
  s.nav.progress = .5
  const transit = mix()
  assert.notDeepEqual(transit, burn)
  s.nav.progress = .99
  assert.ok(Math.max(...mix()) < .05)
  s.nav.jumping = false
  s.place = 'jovian'
  s.flight.speed = 480
  const air = mix()
  assert.notDeepEqual(air, burn)
  s.damage.breach = true
  assert.notDeepEqual(mix(), air)
  assert.equal(ctx.beds.length, idle.length)
  assert.ok(ctx.sources.every(src => !src.buffer || src.buffer === ctx.buffers[0]))
})

// Estimate steady-state band energy on the procedural source at its own
// rate. This checks the pitch/level balance independently of an audio device.
function bandEnergy(source) {
  const x = source.buffer.getChannelData(0)
  const { frequency, gain } = voice(source)
  const w = 2 * Math.PI * frequency.value * source.buffer.duration / (x.length * source.playbackRate.value)
  const alpha = Math.sin(w) / (2 * source.outputs[0].Q.value)
  const feed = alpha / (1 + alpha), a = 2 * Math.cos(w) / (1 + alpha), b = (alpha - 1) / (1 + alpha)
  let y1 = 0, y2 = 0, energy = 0
  for (let i = 2; i < x.length; i++) {
    const y = feed * (x[i] - x[i - 2]) + a * y1 + b * y2
    energy += y * y
    y2 = y1
    y1 = y
  }
  return gain.value ** 2 * energy / x.length
}

test('burn adds structural bass and a separate midrange exhaust with mix headroom', t => {
  const { audio, s, contexts } = setup(t)
  audio.unlock()
  const [ctx] = contexts
  function levels(thrust) {
    s.flight.thrust = thrust
    ctx.advance(.1)
    audio.update(s, .1)
    let low = 0, mid = 0
    for (const src of ctx.sources.filter(source => source.loop)) {
      if (voice(src).frequency.value < 120) low += bandEnergy(src)
      else mid += bandEnergy(src)
    }
    return { low, mid, rms: ctx.master.value * Math.sqrt((low + mid) / 2) }
  }
  const idle = levels(0), cockpit = levels(1)
  s.view = 'chase'
  const chase = levels(1)
  assert.ok(idle.rms > .001 && idle.rms < .025)
  assert.ok(cockpit.low > 8 * idle.low && cockpit.mid > 2 * idle.mid)
  assert.ok(cockpit.rms > idle.rms * 2 && chase.rms > cockpit.rms && chase.rms < .13)
})

test('berth inhibits the torches, manoeuvring jets follow yaw, and trimming avoids ignition chatter', t => {
  const { audio, s, contexts } = setup(t)
  audio.unlock()
  const [ctx] = contexts
  function tick(thrust, yaw) {
    s.flight.thrust = thrust
    s.flight.omega[1] = yaw
    ctx.advance(.06)
    audio.update(s, .06)
    return ctx.beds.map(b => b.pan.value)
  }
  s.landed = true
  tick(1, .5)
  assert.equal(ctx.shots.length, 0)
  s.landed = false
  const left = tick(0, -.5), right = tick(0, .5)
  assert.ok(left.some((pan, i) => pan < -.5 && right[i] > .5))
  tick(.41, 0)
  const lit = ctx.sources.length
  assert.ok(ctx.shots.length > 0)
  for (const thrust of [.1, .41, .06, .7]) tick(thrust, 0)
  assert.equal(ctx.sources.length, lit)
})

test('all contract cues have finite attack and release, release their nodes and leave game state intact', t => {
  const { audio, s, contexts } = setup(t)
  const before = structuredClone(s)
  audio.unlock()
  const [ctx] = contexts
  audio.event({ type: 'log', text: 'radio' }, s)
  audio.event({ type: 'checkpoint' }, s)
  assert.equal(ctx.shots.length, 0)
  for (const type of ['fire', 'missile', 'impact', 'blast', 'shield', 'scan', 'probe', 'jump', 'arrival',
    'repair', 'objective', 'damage', 'takeoff', 'dock', 'alarm', 'select', 'win', 'loss']) {
    audio.event({ type, p: [0, 0, 0], amount: 0 }, s)
    const voices = ctx.shots
    assert.ok(voices.length > 0 && voices.length < 9, type)
    for (const source of voices) {
      const { gain, frequency, pan } = voice(source)
      assert.ok(source.endAt > source.startAt && source.endAt < ctx.currentTime + 3)
      if (source.buffer) assert.ok(source.offset + source.endAt - source.startAt <= source.buffer.duration)
      assert.ok(frequency.calls.every(({ value }) => value > 0 && value < 8000))
      assert.ok(Math.abs(pan.value) <= 1)
      assert.equal(gain.calls[0].value, 0)
      assert.ok(gain.calls[1].value > 0)
      assert.deepEqual(gain.calls.at(-1), { value: 0, time: source.endAt })
    }
    ctx.advance(3)
    assert.ok(voices.every(source => source.outputs.length === 0))
  }
  assert.deepEqual(s, before)
})

test('incoming fire follows the origin, ship rotation and range, separate from player fire', t => {
  const { audio, s, contexts } = setup(t)
  audio.unlock()
  const [ctx] = contexts
  function shot(x) {
    ctx.advance(.5)
    audio.event({ type: 'fire', enemy: true, from: [x, 8, 150], to: s.flight.p }, s)
    const { pan, gain } = voice(ctx.shots[0])
    return { side: pan.calls[0].value, peak: gain.calls[1].value }
  }
  const close = shot(60)
  assert.ok(close.side > .5)
  assert.ok(shot(3020).peak < close.peak * .6)
  s.flight.q = [0, 1, 0, 0]
  assert.ok(shot(60).side < -.5)
  const incoming = ctx.shots.length
  audio.event({ type: 'fire' }, s)
  assert.ok(ctx.shots.length > incoming)
})

test('shield hits sweep away from the attacker and use the delivered amount', t => {
  const { audio, s, contexts } = setup(t)
  audio.unlock()
  const [ctx] = contexts
  function hit(amount) {
    ctx.advance(.6)
    audio.event({ type: 'shield', p: s.flight.p, from: [-100, 8, 150], amount }, s)
    return voice(ctx.shots[0])
  }
  const light = hit(2)
  assert.ok(light.pan.calls[0].value < 0 && light.pan.value > 0)
  assert.ok(hit(32).gain.calls[1].value > light.gain.calls[1].value)
})

test('crew radio is keyed by speaker, and a breach ducks the bed until the warning clears', t => {
  const { audio, s, contexts } = setup(t)
  audio.unlock()
  const [ctx] = contexts
  const mix = () => { ctx.advance(.1); audio.update(s, .1) }
  mix()
  audio.event({ type: 'log', speaker: 'Engineering' }, s)
  const count = ctx.shots.length
  assert.ok(count > 0)
  audio.event({ type: 'log', speaker: 'Bridge' }, s)
  assert.equal(ctx.shots.length, count)
  ctx.advance(.4)
  s.damage.breach = true
  mix()
  const vent = ctx.shots.find(src => src.endAt > ctx.currentTime + 1)
  assert.ok(vent)
  const levels = () => ctx.beds.map(b => b.gain.value)
  const normal = levels()
  mix()
  assert.ok(levels().every((gain, i) => gain <= normal[i] * .65))
  ctx.advance(1.4)
  mix()
  assert.equal(ctx.shots.length, 0)
  s.damage.breach = false
  mix()
  assert.ok(ctx.shots.some(src => src.startAt > ctx.currentTime + .2))
  ctx.advance(1)
  mix()
  assert.equal(ctx.shots.length, 0)
})

test('walking uses deck displacement, ignores cuts and lifts, and changes sound across a seal', t => {
  const { audio, s, contexts } = setup(t)
  audio.unlock()
  const [ctx] = contexts
  s.view = 'walk'
  s.walkEye = [0, 1.62, 35]
  function move(dx = 0) {
    s.walkEye[0] += dx
    ctx.advance(.1)
    audio.update(s, .1)
  }
  move()
  const bridge = ctx.beds.map(b => b.gain.value)
  s.walkEye[1] += 1
  move()
  s.walkEye[2] = 53
  move()
  assert.equal(ctx.shots.length, 0)
  for (let i = 0; i < 5; i++) move(.2)
  const first = voice(ctx.shots[0]).pan.value
  for (let i = 0; i < 5; i++) move(.2)
  assert.ok(first * voice(ctx.shots[0]).pan.value < 0)
  ctx.advance(.4)
  s.room = 'engineering'
  move()
  assert.notDeepEqual(ctx.beds.map(b => b.gain.value), bridge)
  assert.ok(ctx.shots.some(source => source.startAt > ctx.currentTime + .2))
  ctx.advance(1)
  move()
  assert.equal(ctx.shots.length, 0)
})

test('a burst of simultaneous hits cannot drown out the alarm or create unbounded voices', t => {
  const { audio, s, contexts } = setup(t)
  audio.unlock()
  const [ctx] = contexts
  for (let i = 0; i < 80; i++) {
    for (const type of ['fire', 'impact', 'blast', 'shield', 'missile']) audio.event({ type }, s)
    if (i % 20 === 0) ctx.advance(.061)
  }
  const before = ctx.shots.length
  s.damage.hull = 17
  audio.update(s, .016)
  assert.ok(ctx.shots.length > before && ctx.shots.length <= 32)
  const count = ctx.sources.length
  for (let i = 0; i < 100; i++) audio.event({ type: 'alarm' }, s)
  assert.equal(ctx.sources.length, count)
  ctx.advance(5)
  audio.update(s, .016)
  assert.ok(ctx.shots.length > 0 && ctx.shots.length <= 4)
})
