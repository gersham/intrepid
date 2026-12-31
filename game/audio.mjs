import { clamp, len, seedRandom, sub, unrotate } from './math.mjs'

// The hull conducts low frequencies. The tactical receiver puts the shorter
// transients at the contact's bearing, even in vacuum.
function bearing(e, s) {
  const origin = e.type === 'fire' || e.type === 'missile' || e.type === 'shield' || e.type === 'damage'
  const p = origin ? e.from ?? e.p ?? e.to : e.p ?? e.to ?? e.from
  const f = s.flight
  if (!p || !f?.p || !f.q) return { pan: 0, level: 1, colour: 1 }
  const v = unrotate(f.q, sub(p, f.p))
  const distance = len(v)
  const back = Math.max(0, v[2]) / Math.max(1, distance)
  const level = 1 / (1 + distance / 1800)
  return {
    pan: .88 * v[0] / Math.max(5, distance),
    level: .14 + .86 * level,
    colour: (.43 + .57 * level) * (1 - .36 * back)
  }
}

// A single procedural noise field. Sum progressively slower pressure changes
// for roughly equal energy per octave. Warm the filters with the tail so the
// loop seam sounds like any other pair of adjacent noise values.
function pressureField(ctx, random) {
  const buffer = ctx.createBuffer(1, 4 * 24000, 24000)
  const x = buffer.getChannelData(0)
  for (let i = 0; i < x.length; ++i) x[i] = random() * 2 - 1
  let a = 0, b = 0, c = 0, d = 0, e = 0
  for (let i = -4096; i < x.length; ++i) {
    const n = x[i < 0 ? x.length + i : i]
    a += (n - a) / 2
    b += (n - b) / 8
    c += (n - c) / 32
    d += (n - d) / 128
    e += (n - e) / 512
    if (i >= 0) x[i] = .12 * (.6 * n + a + 2 * b + 4 * c + 8 * d + 16 * e)
  }
  return buffer
}

const gaps = {
  fire: .06, incoming: .09, missile: .18, impact: .055, blast: .12, shield: .1,
  scan: .32, probe: .3, jump: 1, arrival: 1, repair: .6, objective: .4,
  damage: .17, takeoff: 1, dock: .9, alarm: 2.4, select: .09, win: 2, loss: 2, radio: 1.6
}
const priority = new Set(['alarm', 'damage', 'jump', 'arrival', 'takeoff', 'dock', 'win', 'loss'])
const pressureDoor = /bridge|lock|workshop|eng|lounge|mess|spine|plant|drive|jump|torch|cargo/i

// The same pumps and fans run throughout the ship. Compartment insulation
// and the width of the enclosure change what reaches the listener.
const exterior = { hull: 1,   pump: .16, fan: .035, ventHz: 832, echo: .024 }
const bridge =   { hull: .54, pump: .16, fan: .12,  ventHz: 832, echo: .098 }
const racks =    { hull: .42, pump: .11, fan: .18,  ventHz: 1210, echo: .071 }
const plant =    { hull: .87, pump: .42, fan: .21,  ventHz: 475, echo: .098 }
const bay =      { hull: .74, pump: .16, fan: .12,  ventHz: 246, echo: .17 }
const quarters = { hull: .29, pump: .07, fan: .057, ventHz: 316, echo: .041 }

function compartment(s) {
  if (s.view === 'chase') return exterior
  if (s.view !== 'walk') return bridge
  if (/eng|workshop|plant|torch|drive|jump|service|tube|shaft/i.test(s.room)) return plant
  if (/vehicle|cargo|stairs|landing|^bay$/i.test(s.room)) return bay
  if (/lounge|cabin|office|med|capt|guest|crew|mess|ensuite|pod/i.test(s.room)) return quarters
  if (/avionics|core|lab|robot/i.test(s.room)) return racks
  return bridge
}

function createMixer(ctx) {
  const random = seedRandom(0x5c0709)
  const noise = pressureField(ctx, random)
  const voices = new Set(), loops = [], due = new Map(), targets = new WeakMap()
  const master = ctx.createGain(), sum = ctx.createWaveShaper()
  // Smooth saturation on simultaneous hits, unity slope for quiet machinery.
  sum.curve = Float32Array.from({ length: 513 }, (_, i) => {
    const x = i / 256 - 1
    return x - x * x * x / 3
  })
  master.gain.value = 0
  sum.connect(master)
  master.connect(ctx.destination)

  function steer(source, pan) {
    if (!ctx.createStereoPanner) {
      source.connect(sum)
      return null
    }
    const node = ctx.createStereoPanner()
    node.pan.value = pan
    source.connect(node)
    node.connect(sum)
    return node
  }

  // Two early reflections off the pressure shell. Only short effects feed
  // this path, with a higher return in the open hold than in padded cabins.
  const walls = ctx.createGain(), lining = ctx.createBiquadFilter()
  walls.gain.value = 0
  lining.type = 'lowpass'
  lining.frequency.value = 2200
  walls.connect(lining)
  for (const side of [-1, 1]) {
    const echo = ctx.createDelay(.04)
    echo.delayTime.value = .019 + side * .007
    lining.connect(echo)
    steer(echo, side * .72)
  }

  function slew(param, value, seconds = .11) {
    const last = targets.get(param)
    if (last === value || (value && Math.abs(last - value) < Math.max(.0005, Math.abs(value) * .003))) return
    targets.set(param, value)
    param.setTargetAtTime(value, ctx.currentTime, seconds)
  }

  // Offset, speed and filter each layer independently so no common beat
  // develops. Flight changes the existing filters without restarting a loop.
  function bed(rate, q, side) {
    const source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain()
    source.buffer = noise
    source.loop = true
    source.playbackRate.value = rate
    band.type = 'bandpass'
    band.Q.value = q
    gain.gain.value = 0
    source.connect(band)
    band.connect(gain)
    const panner = steer(gain, side)
    source.start(ctx.currentTime, random() * noise.duration)
    loops.push(source)
    return (hz, level, pan = side) => {
      slew(band.frequency, hz)
      slew(gain.gain, level)
      if (panner) slew(panner.pan, pan, .16)
    }
  }
  const keel = bed(.813, .9, 0), pump = bed(1.077, 2.1, -.31), duct = bed(.957, .98, .38)
  const torch = bed(1.137, .68, -.26), wash = bed(.883, .74, .33), leak = bed(1.023, 1.23, -.52)

  // Frequencies in Hz, duration and offsets in seconds. A thud is a short
  // falling pressure pulse. All other voices are swept bands of turbulence.
  function burst(from, to, duration, peak, {
    pan = 0, endPan = pan, delay = 0, attack = .004, q = 1, thud = false
  } = {}) {
    if (voices.size >= 32) return
    const t = ctx.currentTime + delay, end = t + duration
    const source = thud ? ctx.createOscillator() : ctx.createBufferSource()
    const body = thud ? source : ctx.createBiquadFilter()
    const envelope = ctx.createGain(), gain = envelope.gain
    const variation = .94 + random() * .12
    if (!thud) {
      source.buffer = noise
      body.type = 'bandpass'
      body.Q.value = q
      source.connect(body)
    }
    body.frequency.setValueAtTime(from * variation, t)
    body.frequency.exponentialRampToValueAtTime(to * variation, t + duration * (thud ? .32 : .84))
    gain.setValueAtTime(0, t)
    gain.linearRampToValueAtTime(peak, t + attack)
    gain.exponentialRampToValueAtTime(peak * .36, t + attack + (duration - attack) * .34)
    gain.exponentialRampToValueAtTime(peak * .006, end - .004)
    gain.linearRampToValueAtTime(0, end)
    body.connect(envelope)
    envelope.connect(walls)
    const panner = steer(envelope, pan)
    if (panner && endPan !== pan) {
      panner.pan.setValueAtTime(pan, t)
      panner.pan.linearRampToValueAtTime(endPan, t + .7 * duration)
    }
    voices.add(source)
    source.onended = () => {
      voices.delete(source)
      source.disconnect()
      if (!thud) body.disconnect()
      envelope.disconnect()
      panner?.disconnect()
    }
    if (thud) source.start(t)
    else source.start(t, random() * (noise.duration - duration))
    source.stop(end)
  }

  function knock(level, pan, delay = 0, mass = 1) {
    burst(173 / mass, 49 / mass, .19 * mass, .135 * level, { pan, delay, thud: true })
    burst(640 / mass, 185 / mass, .15 * mass, .92 * level, { pan, delay, q: .68 })
  }

  function latch(level, pan, delay = 0) {
    burst(3100, 1370, .058, .69 * level, { pan, delay, q: 1.5, attack: .001 })
    burst(950, 570, .11, .88 * level, { pan, delay: delay + .042, q: 3.6 })
  }

  function seal(level, pan, delay = 0) {
    burst(2400, 530, .53, .48 * level, { pan, endPan: pan * .3, delay, attack: .053 })
    latch(level, pan, delay + .28)
  }

  function ready(key, gap) {
    if (ctx.currentTime < due.get(key)) return false
    due.set(key, ctx.currentTime + gap)
    return true
  }

  let barrel = 1, duckUntil = 0
  function event(e, s) {
    let key = e.type
    if (key === 'fire' && e.enemy) key = 'incoming'
    if (key === 'log' && e.speaker) key = 'radio'
    if (!Object.hasOwn(gaps, key) || (voices.size >= 23 && !priority.has(key)) || !ready(key, gaps[key])) return
    const { pan, level, colour } = bearing(e, s)
    const force = .68 + clamp(e.amount ?? 12, 0, 40) * .018
    switch (key) {
      case 'fire': {
        barrel = -barrel
        const side = pan || barrel * .27
        knock(.82, side, 0, .73)
        burst(3900, 740, .157, 1.15, { pan: side, endPan: 0, attack: .001 })
        burst(1450, 1180, .062, .36, { pan: side, delay: .079, q: 3 })
        break
      }
      case 'incoming':
        burst(2550 * colour, 420, .28, 1.55 * level, { pan, endPan: pan * .38, q: 2.3 })
        burst(530 * colour, 104, .2, 1.1 * level, { pan })
        break
      case 'missile':
      case 'probe': {
        if (e.enemy) {
          burst(1480 * colour, 275, .83, 1.58 * level, { pan, endPan: pan * .18, attack: .18 })
          break
        }
        const power = key === 'probe' ? .56 : 1
        latch(power, pan)
        knock(power, pan, .075)
        burst(440, 2200, .79, 1.15 * power, { pan, endPan: pan * .2, attack: .11, delay: .074, q: .65 })
        break
      }
      case 'impact':
        burst(3600 * colour, 380, .17, 1.52 * level, { pan, attack: .001 })
        knock(.74 * level, pan, .012, .65)
        break
      case 'blast':
        knock(1.85 * level, pan, 0, 1.31)
        burst(2100 * colour, 110, 1.25, 2.45 * level, { pan, endPan: pan * .5, q: .62 })
        burst(215, 48, 1.63, 2.1 * level, { pan, delay: .07, attack: .086 })
        break
      case 'shield':
        burst(580 * colour, 4080, .216, 2.15 * force, { pan, endPan: -pan * .45, q: 4 })
        burst(810, 105, .47, 1.52 * force, { pan, endPan: -pan, q: 2.3, delay: .035 })
        break
      case 'damage':
        knock(1.64 * force, pan, 0, 1.1)
        burst(890, 170, .64, 1.56 * force, { pan, q: .65 })
        latch(.78, -pan, .146)
        break
      case 'alarm':
        duckUntil = ctx.currentTime + .63
        for (const delay of [0, .255]) {
          burst(970, 685, .23, 1.42, { delay, attack: .028, q: 6 })
          burst(381, 245, .19, .72, { delay, attack: .018, q: 2 })
        }
        break
      case 'scan':
        burst(770, 3840, .43, .9, { pan: -.55, endPan: .55, q: 3.5, attack: .081 })
        latch(.54, pan, .29)
        break
      case 'repair':
        burst(610, 1370, .45, .66, { pan: -.32, q: 4, attack: .047 })
        seal(.92, .28, .17)
        break
      case 'select':
        burst(1840, 945, .07, .61, { pan: pan * .37, q: 1.9, attack: .001 })
        break
      case 'objective':
        latch(.68, -.23)
        burst(540, 1090, .21, .5, { pan: .18, attack: .033, delay: .09 })
        break
      case 'radio':
        // Receiver opens on a crew transmission. Ordinary log lines stay quiet.
        burst(2590, 1250, .156, .35, { pan: -.21, attack: .011, q: .73 })
        burst(940, 560, .06, .34, { pan: -.21, delay: .127 })
        break
      case 'takeoff':
        latch(1, -.55)
        latch(.83, .55, .094)
        knock(1.46, 0, .17, 1.35)
        burst(96, 510, 1.97, 1.64, { attack: .33, delay: .12, q: .58 })
        break
      case 'jump':
        burst(146, 2800, 1.36, 1.48, { pan: -.78, endPan: .76, attack: .41 })
        burst(262, 49, 1.68, 1.81, { pan: .5, endPan: -.54, attack: .51, q: .7 })
        knock(1.74, 0, .5, 1.38)
        break
      case 'arrival':
        knock(1.86, 0, 0, 1.45)
        burst(3280, 86, 1.44, 1.55, { pan: .67, endPan: -.55, q: .68 })
        seal(.59, -.4, .48)
        break
      case 'dock':
        knock(1, -.24, 0, 1.16)
        knock(.72, .24, .12, .93)
        seal(1, 0, .23)
        break
      case 'win':
        seal(.95, -.36)
        burst(1600, 180, 1.57, .76, { pan: .31, attack: .31, delay: .22 })
        break
      case 'loss':
        knock(1.47, 0, 0, 1.36)
        burst(1680, 52, 2.2, 1.56, { pan: -.42, endPan: .64, q: .71 })
        latch(.75, .4, .38)
        break
    }
  }

  let view, room, lastX, lastZ, stride = 0, foot = 1
  function walk(s, dt, space) {
    const walking = s.view === 'walk', eye = walking && s.walkEye
    const changed = view !== s.view
    if (view && changed && (walking || view === 'walk') && ready('harness', .48)) {
      latch(.84, walking ? -.33 : .33)
      burst(1150, 294, .32, .37, { attack: .055, delay: .024 })
    }
    view = s.view
    if (!eye) {
      lastX = undefined
      return
    }
    const [x, , z] = eye
    const distance = lastX === undefined ? 0 : Math.hypot(x - lastX, z - lastZ)
    if (changed || lastX === undefined || distance > 1.6 || dt > .4) {
      stride = 0 // Seat and station cuts are not footsteps.
    } else {
      if (room !== s.room && (pressureDoor.test(room) || pressureDoor.test(s.room)) && ready('door', .91)) {
        seal(.66, clamp(x / 6, -.65, .65))
      }
      const pace = clamp(distance / Math.max(.008, dt) / 4.8, 0, 1)
      const step = .63 + .59 * pace
      stride += distance
      if (stride >= step && distance > .0001 && ready('boot', .155)) {
        stride %= step
        foot = -foot
        const side = .17 * foot, weight = (.47 + pace * .28) * (space === quarters ? .63 : 1)
        knock(weight, side, 0, space === bay ? .98 : .76)
        burst(2150, 772, .125, weight * .53, { pan: side, delay: .044, attack: .012 })
      }
    }
    // Walk may update this array in place.
    lastX = x
    lastZ = z
    room = s.room
  }

  let nextMix = 0, nextDetail = 0, burning = false, breached
  function update(s, dt) {
    const space = compartment(s)
    walk(s, dt, space)
    const now = ctx.currentTime
    if (now < nextMix) return
    nextMix = now + .045
    const f = s.flight ?? {}, damage = s.damage ?? {}
    const { hull } = space
    const docked = s.landed || s.place === 'berth'
    const jump = s.nav?.jumping || s.place === 'warp'
    const progress = s.nav?.jumping ? clamp(s.nav.progress ?? 0, 0, 1) : jump ? .45 + .27 * Math.sin(now * .55) : 0
    const field = jump ? .54 + .46 * Math.sin(progress * Math.PI) : 0
    const dust = s.place === 'rings' || s.place === 'belt'
    const traffic = s.place === 'orbit' || s.place === 'earth'
    const intake = /^(atmosphere|jovian|rocky)$/.test(s.place)
    const dynamic = intake ? clamp((f.speed ?? 0) / 470, 0, 1) : 0
    const turn = f.omega && !docked && !jump ? clamp(len(f.omega) * 1.7, 0, 1) : 0
    const thrust = docked || jump ? 0 : Math.sqrt(clamp(f.thrust ?? 0, 0, 1))
    const stress = 1 - clamp(damage.drive ?? 1, 0, 1)
    const airflow = docked ? .092 : intake ? .14 + dynamic * (s.place === 'jovian' ? .43 : .29) : 0
    const finished = s.mission?.result === 'won' || s.mission?.result === 'lost'
    // Fade to the silence just before translation. The arrival shock is dry
    // and immediate while the machinery spins back up underneath it.
    const clearance = now < duckUntil ? .53 : 1
    const bedLevel = finished ? .09 : clearance * (1 - .98 * clamp((progress - .87) / .1, 0, 1))
    const drive = bedLevel * hull
    const flutter = Math.sin(now * 2.13) * .045 + Math.sin(now * 5.93) * (.025 + .15 * stress)
    const drift = Math.sin(now * .71)
    const airPan = turn ? clamp((f.omega[1] - f.omega[2]) * 1.5, -.74, .74) : .33
    const survey = s.survey?.progress ?? 0
    const scanning = survey > 0 && survey < 1
    const receiver = dust ? .043 + .016 * drift : traffic ? .022 : 0
    keel(52 + 31 * thrust + 19 * field, drive * (.19 + 1.25 * thrust + field + .18 * dynamic) * (1 + flutter))
    pump((space === plant ? 151 : 185) + 44 * thrust + 8 * drift,
      bedLevel * (space.pump + .21 * stress + .13 * thrust))
    duct(space.ventHz + 23 * drift, bedLevel * space.fan)
    torch(jump ? 260 + progress * 1630 : 287 + 355 * thrust,
      drive * (.64 * thrust + .23 * turn + .62 * field), jump ? .82 * Math.sin(8 * progress) : -.26)
    wash(jump ? 1870 - 1320 * progress : 1020 + 780 * dynamic + turn * 730,
      drive * (airflow + .23 * thrust + .24 * turn + .31 * field), jump ? -.78 * Math.sin(8 * progress) : airPan)
    leak(damage.breach ? 2570 + 180 * drift : scanning ? 1180 + 1960 * survey : 1460,
      bedLevel * (damage.breach ? .234 + .04 * drift : scanning ? .139 : receiver + .089 * (s.combat?.heat ?? 0)))
    slew(walls.gain, space.echo)
    if (finished) return

    // Ignition hysteresis avoids chatter when flight assist trims velocity.
    if (!burning && thrust > .49) {
      burning = true
      if (ready('ignite', 1.35)) {
        knock(.63 * hull, 0, 0, 1.17)
        burst(145, 624, .66, .83 * hull, { attack: .087, q: .71 })
      }
    } else if (burning && thrust < .15) {
      burning = false
      if (!jump && !docked && ready('vent', 1.6)) burst(1540, 326, .47, .48 * hull, { attack: .031 })
    }
    if (breached === false && damage.breach) {
      burst(3500, 970, 1.28, .85, { pan: -.45, attack: .022, q: .7 })
    } else if (breached && !damage.breach && ready('repair', .6)) {
      seal(.91, -.45)
    }
    breached = !!damage.breach
    if ((breached || damage.hull < 25) && ready('danger', damage.hull < 25 ? 4.2 : 8.7)) {
      event({ type: 'alarm' }, s)
    }

    // Brief irregular sounds of other systems at work, driven by the
    // audio clock so stalled frames can never queue up a backlog.
    if (now >= nextDetail && !jump && voices.size < 12) {
      const side = random() * 1.5 - .75
      if (nextDetail) {
        if (damage.bot || (damage.repair > 0 && damage.repair < 1)) {
          burst(870, 405, .48, .39, { pan: side, attack: .05, q: 3.7 })
          latch(.33, side, .32)
        } else if (dust && !docked) {
          burst(2850, 640, .089, .26, { pan: side })
          burst(1760, 470, .067, .16, { pan: side * .7, delay: random() * .14 })
        } else if (space === plant || docked || random() < .38) {
          burst(870, 254, 1.23, space === quarters ? .066 : .165, { pan: side, attack: .23 })
        } else if (space !== quarters) latch(.18, side)
      }
      nextDetail = now + (damage.bot || dust ? 2.7 : 5) + random() * 6
    }
  }

  function silence() {
    slew(master.gain, 0, .006)
    const stop = ctx.currentTime + (ctx.state === 'running' ? .04 : 0)
    for (const source of voices) source.stop(stop)
    due.clear()
    view = lastX = breached = undefined
    nextDetail = nextMix = duckUntil = 0
  }
  function dispose() {
    for (const source of [...loops, ...voices]) source.stop()
    voices.clear()
    master.disconnect()
  }
  return { update, event, silence, dispose, fadeIn: () => slew(master.gain, .84, .022) }
}

// Only the shell handles gestures, visibility and the sound preference.
// Pause and mute are independent. No node, timer or context before unlock.
export function createAudio() {
  let ctx, mixer, timer, muted = false, paused = false, active = false, disposed = false

  async function suspend() {
    try { await ctx.suspend() } catch { return }
    // The device can still report 'running' during an in-flight suspend.
    // Honour a resume or unmute that arrived in that window.
    if (active && ctx?.state === 'suspended') wake()
  }

  function wake() {
    if (!ctx || muted || paused) return
    clearTimeout(timer)
    try {
      if (ctx.state !== 'running') ctx.resume().catch(() => {})
      if (active) return
      mixer ??= createMixer(ctx)
      mixer.fadeIn()
      active = true
    } catch {
      // Sound must never prevent flight on an unsupported audio device.
      dispose()
    }
  }

  function hush() {
    if (!active) return
    active = false
    mixer.silence()
    timer = setTimeout(suspend, 75)
  }

  function unlock() {
    if (disposed) return
    if (!ctx) {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext
      if (!Context) return
      try { ctx = new Context({ latencyHint: 'interactive' }) } catch { return }
      if (muted || paused) suspend()
    }
    wake()
  }

  function update(s, dt = 0) {
    if (paused !== !!s.paused) {
      paused = !!s.paused
      if (paused) hush()
      else wake()
    }
    if (active && ctx.state === 'running') mixer.update(s, dt)
  }

  function event(e, s = {}) {
    if (active && !s.paused && ctx.state === 'running') mixer.event(e, s)
  }

  function mute(value) {
    if (muted === !!value) return
    muted = !!value
    if (muted) hush()
    else wake()
  }

  function dispose() {
    if (disposed) return
    disposed = true
    active = false
    clearTimeout(timer)
    mixer?.dispose()
    ctx?.close().catch(() => {})
    ctx = mixer = undefined
  }

  return { unlock, update, event, mute, dispose }
}
