import { add, clamp, dot, forward, len, mul, sub, unrotate } from './math.mjs'

// Deep Survey Service • SC–07. The scales move under fixed indices. Selected
// tracks retain their amber corners even when marked as hostile in coral.
const CYAN = '#76e3df', IVORY = '#f3eedc', AMBER = '#ffc068', CORAL = '#ff8277'
const MUTED = '#a1bfc3', INK = 'rgba(3,12,23,.82)', GLASS = 'rgba(4,17,30,.70)'
const MONO = 'ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace'
const SANS = 'Arial, sans-serif'
const DEG = Math.PI / 180, TURN = 2 * Math.PI
const finite = Number.isFinite
const fraction = n => clamp(n || 0, 0, 1)
const percent = n => Math.round(100 * fraction(n)) + '%'
const progressText = n => n >= 1 ? '100%' : Math.min(99, Math.round(100 * fraction(n))) + '%'
const bearing = n => String((Math.round(n) + 360) % 360).padStart(3, '0')
const speed = n => Math.abs(n).toFixed(Math.abs(n) < 25 ? 1 : 0)
const distance = m => m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(m < 10000 ? 2 : 1) + ' km'

function label(c, value, x, y, size, color, align = 'left', font = MONO, limit = 0) {
  c.font = '600 ' + size + 'px ' + font
  c.textAlign = align
  const width = limit && c.measureText(value).width
  if (width > limit) {
    let n = Math.floor(value.length * limit / width)
    while (n > 1 && c.measureText(value.slice(0, n) + '…').width > limit) n--
    value = value.slice(0, n).trimEnd() + '…'
  }
  c.lineWidth = 2.5
  c.strokeStyle = INK
  c.strokeText(value, x, y)
  c.fillStyle = color
  c.fillText(value, x, y)
}

function stroke(c, color, width) {
  if (width >= 1.5) {
    c.lineWidth = width + 2
    c.strokeStyle = INK
    c.stroke()
  }
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}

function line(c, color, width, x, y, ...points) {
  c.beginPath()
  c.moveTo(x, y)
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  stroke(c, color, width)
}

function arc(c, color, width, x, y, radius, start = 0, end = TURN) {
  c.beginPath()
  c.arc(x, y, radius, start, end)
  stroke(c, color, width)
}

function glass(c, x, y, w, h) {
  c.fillStyle = GLASS
  c.beginPath()
  c.roundRect(x, y, w, h, 6)
  c.fill()
}

function gauge(c, x, y, w, amount, color) {
  c.fillStyle = INK
  c.fillRect(x - .5, y - .5, w + 1, 5)
  c.fillStyle = 'rgba(126,177,185,.32)'
  c.fillRect(x, y, w, 4)
  c.fillStyle = color
  c.fillRect(x, y, w * fraction(amount), 4)
  c.fillStyle = INK
  for (let i = 1; i < 10; i++) c.fillRect(x + i * w / 10, y, 1.5, 4)
}

// Keep the shell's exclusions in CSS pixels even when the instruments scale.
// The final clip also protects against a banked ladder crossing the log.
function layout(c, width, height) {
  const scale = clamp(Math.min(width / 1280, height / 720), .78, 1.35)
  c.scale(scale, scale)
  const w = width / scale, h = height / scale, cx = w / 2, cy = h / 2
  const top = 148 / scale, bottom = h - 72 / scale, gutter = 80 / scale
  const log = [cx - gutter, cy, cx + gutter, h]
  const blocks = [
    [0, 0, Math.min(w, 400 / scale), top],
    [Math.max(0, w - 315 / scale), 0, w, 65 / scale],
    log,
  ]
  c.beginPath()
  c.rect(0, 0, w, bottom)
  c.clip()
  for (const [l, t, r, b] of blocks) {
    c.beginPath()
    c.rect(0, 0, w, h)
    c.rect(l, t, r - l, b - t)
    c.clip('evenodd')
  }
  const pad = clamp(w * .028, 14, 48)
  const lane = cx - gutter - pad - 12
  const compact = lane < 203 || bottom - top < 285
  const axis = compact ? top + 57 : clamp(cy, top + 90, bottom - 166)
  return { w, h, cx, cy, bottom, pad, gutter, lane, compact, axis, scale, blocks, log }
}

function compass(c, l, q) {
  const { cx, blocks } = l
  const span = Math.min(178, cx - blocks[0][2] - 18)
  if (span < 36) return
  const [x,,z] = forward(q)
  if (Math.hypot(x, z) < 1e-6) return // Heading is undefined at either pole.
  const yaw = Math.atan2(x, -z) / DEG
  for (let deg = Math.floor(yaw / 5) * 5 - 40; deg <= yaw + 40; deg += 5) {
    const dx = (deg - yaw) * 4.5
    if (Math.abs(dx) > span || Math.abs(dx) < 37) continue
    c.globalAlpha = .85 - .55 * (dx / span) ** 2
    const major = deg % 15 === 0
    line(c, CYAN, 1.2, cx + dx, 26, cx + dx, major ? 36 : 31)
    if (major && Math.abs(dx) > 47) label(c, bearing(deg), cx + dx, 47, 11, IVORY, 'center')
  }
  c.globalAlpha = 1
  glass(c, cx - 31, 17, 62, 28)
  label(c, bearing(yaw) + '°', cx + 2, 32, 17, IVORY, 'center')
  line(c, CYAN, 1.7, cx - 4, 51, cx, 47, cx + 4, 51)
  blocks.push([cx - span - 12, 0, cx + span + 12, 59])
}

function attitude(c, l, q) {
  const { cx, cy, h, compact, gutter } = l
  if (!compact && cx - l.pad > 416) {
    const up = unrotate(q, [0, 1, 0])
    const pitch = Math.asin(clamp(-up[2], -1, 1)) / DEG
    const roll = Math.atan2(up[0], up[1])
    const inner = Math.max(96, gutter + 8), spacing = clamp(h / 98, 5, 10)
    c.save()
    c.translate(cx, cy)
    c.rotate(roll)
    for (let angle = -90; angle <= 90; angle += 5) {
      const delta = pitch - angle
      if (Math.abs(delta) >= 17) continue
      const y = delta * spacing
      const major = angle % 10 === 0, horizon = angle === 0
      const outer = inner + (horizon ? 60 : major ? 35 : 14)
      c.globalAlpha = (horizon ? .78 : major ? .58 : .35) * Math.min(1, (17 - Math.abs(delta)) / 7)
      // Broken rungs below the plane. Each end hook points towards level.
      for (const sign of [-1, 1]) {
        c.beginPath()
        c.moveTo(sign * inner, y)
        if (angle < 0) {
          c.lineTo(sign * (inner + (outer - inner) * .42), y)
          c.moveTo(sign * (inner + (outer - inner) * .58), y)
        }
        c.lineTo(sign * outer, y)
        if (major) c.lineTo(sign * outer, y + Math.sign(angle) * 6)
        stroke(c, CYAN, horizon ? 1.6 : 1.1)
        if (major) {
          c.save()
          c.translate(sign * (outer + 18), y)
          if (Math.abs(roll) > Math.PI / 2) c.rotate(Math.PI)
          label(c, (angle > 0 ? '+' : '') + angle, 0, 1, 11, CYAN, 'center')
          c.restore()
        }
      }
    }
    c.restore()
  }
  // An open sight leaves the contact visible and the lower message lane free.
  for (const side of [-1, 1]) {
    line(c, IVORY, 1.8, cx + side * 31, cy - 2, cx + side * 15, cy - 2, cx + side * 10, cy - 7)
  }
  line(c, IVORY, 2, cx, cy - 3, cx, cy - 1)
  line(c, CYAN, 1.6, cx, cy - 20, cx, cy - 15)
}

function tachometer(c, l, s) {
  const { pad: x, axis: y, compact, blocks } = l
  const { speed: v, thrust, assist } = s.flight
  const mode = s.landed ? 'SECURED' : assist ? 'ASSIST' : 'MANUAL'
  const color = assist ? AMBER : CYAN
  if (!compact && !s.landed) {
    // Ten metres per second per graduation. The fixed index reads between ticks.
    for (let i = Math.max(0, Math.floor(v / 10) - 7); i <= v / 10 + 7; i++) {
      const dy = (v - 10 * i) * 1.22
      if (Math.abs(dy) > 83) continue
      const major = i % 5 === 0
      c.globalAlpha = .85 - .66 * (dy / 83) ** 2
      line(c, CYAN, 1.2, x + 127, y + dy, x + (major ? 140 : 133), y + dy)
      if (major) label(c, String(10 * i), x + 146, y + dy + 1, 11, IVORY)
    }
    c.globalAlpha = 1
    line(c, color, 1.8, x + 115, y - 5, x + 121, y, x + 115, y + 5)
  }
  glass(c, x, y - 22, 111, 44)
  label(c, mode, x + 6, y - 36, 11, color, 'left', SANS)
  label(c, speed(v), x + 8, y + 1, 26, IVORY)
  label(c, 'm/s', x + 102, y + 5, 12, CYAN, 'right')
  if (!s.landed) {
    label(c, 'THRUST', x + 5, y + 38, 10, MUTED, 'left', SANS)
    label(c, percent(thrust), x + 106, y + 38, 12, CYAN, 'right')
    gauge(c, x + 5, y + 50, 101, thrust, CYAN)
  }
  blocks.push([x - 4, y - 86, x + (compact ? 116 : 174), y + 86])
}

function systems(c, l, s) {
  const { w, pad, lane, bottom, compact, blocks } = l
  const { hull, shield, breach, bot, repair } = s.damage
  const { heat, missiles } = s.combat
  const width = Math.min(218, lane), y = bottom - 23
  if (width < 92 || (compact && y < l.axis + 116)) return
  const right = w - pad - width
  function row(x, y, name, level, color) {
    label(c, name, x, y, 11, MUTED, 'left', SANS)
    if (width > 138) gauge(c, x + 58, y - 3, width - 105, level, color)
    label(c, percent(level), x + width, y, 13, color, 'right')
  }
  row(pad, y - 23, 'SHIELD', shield / 100, shield <= 20 ? CORAL : CYAN)
  row(pad, y, 'HULL', hull / 100, hull <= 35 ? CORAL : IVORY)
  if (breach || bot) {
    const warning = bot || repair > 0 ? 'REPAIR  ' + progressText(repair) : 'HULL BREACH'
    label(c, warning, pad, y - 49, 12, breach ? CORAL : AMBER)
  }
  row(right, y - 23, 'HEAT', heat, heat >= .85 ? CORAL : AMBER)
  label(c, 'MISSILES', right, y, 11, MUTED, 'left', SANS)
  label(c, String(missiles), right + 66, y, 14, missiles > 0 ? IVORY : CORAL)
  if (width >= 170) {
    label(c, 'PROBES', right + width - 74, y, 11, MUTED, 'left', SANS)
    label(c, String(s.survey.probes), right + width, y, 14, CYAN, 'right')
  }
  if (s.power.weapons === 0) label(c, 'WEAPONS OFF', w - pad, y - 49, 12, CORAL, 'right')
  blocks.push([0, y - 58, pad + width + 6, bottom], [right - 6, y - 58, w, bottom])
}

function telemetry(s, e, m) {
  const offset = sub(e.p, s.flight.p)
  const r = len(offset)
  const range = finite(m?.range) ? m.range : r
  const closing = finite(m?.closing) ? m.closing : -dot(offset, sub(e.v, s.flight.v)) / (r || 1)
  const scanning = s.survey.progress > 0 && !e.scanned
  const lock = e.hostile && !scanning
  const probe = s.survey.active.some(p => p.target === e.id)
  // Navigation and campaign enforce these approach limits using ship speed.
  // Leave permission to jump or start a rescue to those modules.
  if (!lock && !scanning && !probe && !s.survey.hint && !e.scanned) {
    if (e.id === 'gate') return { range, closing, limits: { task: 'JUMP', radius: '≤650 m', inRange: range <= 650, max: 45 } }
    if (e.kind === 'pod') return { range, closing, limits: { task: 'RESCUE', radius: '<400 m', inRange: range < 400, max: 25 } }
  }
  let status, level, color
  if (lock) {
    level = fraction(s.combat.lock)
    status = level === 1 ? 'LOCKED' : level ? 'LOCK' : 'NO LOCK'
    color = level === 1 ? AMBER : CORAL
  } else {
    level = e.scanned ? 1 : fraction(s.survey.progress)
    status = e.scanned ? 'SCANNED' : scanning ? 'SCANNING' : probe ? 'PROBE EN ROUTE'
      : s.survey.hint || (range > 1500 ? 'SCAN LIMIT  1.50 km'
        : dot(offset, forward(s.flight.q)) < r * Math.cos(40 * DEG) ? 'ALIGN TO SCAN' : 'IN SCAN CONE')
    color = CYAN
  }
  return { range, closing, status, level, color, lock }
}

function trackReadout(c, l, e, data, shipSpeed) {
  const { w, axis, pad, blocks } = l
  const { range, closing, status, level, color, lock } = data
  const width = Math.min(208, w - pad * 2 - 129), x = w - pad - width, y = axis
  if (width < 159) return
  const a = x + 13, b = x + width - 13
  glass(c, x, y - 63, width, 130)
  line(c, AMBER, 1.8, a, y - 64, a + 26, y - 64)
  const mark = e.hostile ? CORAL : AMBER
  line(c, mark, 1.7, a, y - 42, a + 5, y - 47, a + 10, y - 42, a + 5, y - 37, a, y - 42)
  label(c, (e.name || e.id).toUpperCase(), a + 18, y - 41, 13, AMBER, 'left', SANS, b - a - 18)
  label(c, 'RANGE', a, y - 12, 11, MUTED, 'left', SANS)
  label(c, distance(range), b, y - 13, 19, IVORY, 'right')
  const radial = Math.abs(closing) < .05 ? 'RADIAL' : closing > 0 ? 'CLOSING' : 'OPENING'
  label(c, radial, a, y + 11, 11, MUTED, 'left', SANS)
  label(c, speed(closing) + ' m/s', b, y + 11, 14, IVORY, 'right')
  if (data.limits) {
    const { task, radius, inRange, max } = data.limits
    label(c, task, a, y + 42, 11, MUTED, 'left', SANS)
    label(c, radius, b - 71, y + 42, 12, inRange ? CYAN : AMBER, 'right')
    label(c, '<' + max + ' m/s', b, y + 42, 12, shipSpeed < max ? CYAN : AMBER, 'right')
  } else {
    const progress = lock || (level > 0 && level < 1)
    label(c, status, a, y + 39, 11, color, 'left', SANS, b - a - (progress ? 38 : 0))
    if (progress) label(c, progressText(level), b, y + 39, 12, color, 'right')
    gauge(c, a, y + 51, b - a, level, color)
  }
  blocks.push([x - 4, y - 67, w, y + 70])
}

function transit(c, l, nav) {
  const { w, axis, pad } = l
  if (w < 360) return
  const x = w - pad - 186
  glass(c, x, axis - 36, 186, 72)
  label(c, 'TRANSIT', x + 13, axis - 17, 11, CYAN, 'left', SANS)
  label(c, progressText(nav.progress), x + 173, axis - 17, 12, CYAN, 'right')
  label(c, nav.destination.toUpperCase(), x + 13, axis + 3, 16, IVORY)
  gauge(c, x + 13, axis + 18, 160, nav.progress, CYAN)
}

function chevron(c, x, y, angle, color, double, aft) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  line(c, color, 2.2, -4, -8, 6, 0, -4, 8)
  if (double) line(c, color, 1.6, -10, -7, -1, 0, -10, 7)
  if (aft) line(c, color, 1.6, -15, -4, -15, 4)
  c.restore()
}

// The shot queue can already be drained by the time we paint. Also test
// hostile trajectories in the ship's moving frame, limited by remaining TTL.
function incoming(c, l, s) {
  const { p, v, q } = s.flight
  let threat, missile = false, soonest = Infinity
  for (const bolt of s.combat.bolts) {
    if (!bolt.enemy || bolt.ttl <= 0) continue
    const d = sub(bolt.p, p), dv = sub(bolt.v, v)
    const t = -dot(d, dv) / dot(dv, dv)
    if (!(t > 0) || t >= soonest) continue
    const guided = bolt.kind === 'missile'
    if (!guided && len(add(d, mul(dv, Math.min(t, bolt.ttl)))) > 45) continue
    threat = d
    missile = guided
    soonest = t
  }
  const shot = s.combat.incoming?.[0]
  if (!threat && shot?.from) threat = sub(shot.from, p)
  if (!threat) return
  const [x, y, z] = unrotate(q, threat)
  const angle = Math.hypot(x, y) < Math.abs(z) * .05 ? (z > 0 ? Math.PI / 2 : -Math.PI / 2) : Math.atan2(-y, x)
  const title = (missile ? 'MISSILE' : 'INCOMING') + (z > 0 ? '  AFT' : '')
  const slots = [
    [l.cx, l.cy - Math.min(154, l.cy * .46)],
    [l.blocks[0][2] + 91, l.blocks[1][3] + 35],
    [l.cx, l.axis + 92], [l.cx, l.cy - 44], [l.w - l.pad - 82, l.axis + 92],
  ]
  const slot = slots.find(([a, b]) => clear(l, a, b, 81, 17))
  if (!slot) {
    // Narrow portrait screens may only have room for a stacked warning.
    const a = (l.cx - l.gutter) / 2, b = l.bottom - 96
    chevron(c, a, b, angle, CORAL, true, z > 0)
    label(c, missile ? 'MISSILE' : 'INCOMING', a, b + 20, 11, CORAL, 'center')
    l.blocks.push([0, b - 16, l.cx - l.gutter, b + 28])
    return
  }
  const [a, b] = slot
  glass(c, a - 79, b - 15, 158, 30)
  chevron(c, a - 57, b, angle, CORAL, true, false)
  label(c, title, a + 12, b + 1, 13, CORAL, 'center')
  l.blocks.push([a - 81, b - 17, a + 81, b + 17])
}

function overlaps([left, top, right, bottom], x, y, rx, ry) {
  return x + rx > left && x - rx < right && y + ry > top && y - ry < bottom
}

function clear(l, x, y, rx, ry = rx, sight = false) {
  if (!(x >= rx && x <= l.w - rx && y >= ry && y <= l.bottom - ry)) return false
  for (const block of l.blocks) {
    // At the sight the upper half of the brackets is intentionally open below.
    if (block === l.log && sight && y <= l.cy + ry * .35) continue
    if (overlaps(block, x, y, rx, ry)) return false
  }
  return true
}

// Work inwards from the edge on the supplied bearing. A target occluded by
// shell text gets the same cue, without projecting a false contact over it.
function edge(c, l, m, x, y, color, selected) {
  const visible = m.visible && !m.behind && finite(x) && finite(y)
  if (visible && y >= l.cy && y < l.bottom - 18 && Math.abs(x - l.cx) < l.gutter + 21) {
    // Bracket the log at the actual elevation of a hidden contact. A pair
    // straddling the centreline means the pilot is already aligned in yaw.
    const sides = selected && Math.abs(x - l.cx) < 12 ? [-1, 1] : [x < l.cx ? -1 : 1]
    let placed = false
    for (const side of sides) {
      const a = l.cx + side * (l.gutter + 21)
      if (!clear(l, a, y, 18)) continue
      chevron(c, a, y, side < 0 ? 0 : Math.PI, color, selected, false)
      l.blocks.push([a - 14, y - 14, a + 14, y + 14])
      placed = true
    }
    if (placed) return
  }
  const angle = finite(m.angle) ? m.angle : Math.atan2(y - l.cy, x - l.cx)
  const dx = Math.cos(angle), dy = Math.sin(angle)
  const reach = Math.min((l.cx - 23) / Math.abs(dx),
    (dy < 0 ? l.cy - 23 : l.bottom - l.cy - 23) / Math.abs(dy),
    visible ? Math.hypot(x - l.cx, y - l.cy) : Infinity)
  for (let d = reach; d > 22; d -= 14) {
    let a = l.cx + dx * d
    const b = l.cy + dy * d
    const besideLog = b > l.cy - 18 && Math.abs(a - l.cx) < l.gutter + 21
    if (besideLog) a = l.cx + (dx < 0 ? -1 : 1) * (l.gutter + 21)
    if (!clear(l, a, b, 18)) continue
    chevron(c, a, b, angle, color, selected, m.behind)
    l.blocks.push([a - 14, b - 14, a + 14, b + 14])
    return
  }
}

function brackets(c, l, x, y, r, e, data) {
  // Four open, clipped corners keep the target silhouette readable at lock.
  c.beginPath()
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      c.moveTo(x + sx * (r - 11), y + sy * r)
      c.lineTo(x + sx * (r - 4), y + sy * r)
      c.lineTo(x + sx * r, y + sy * (r - 4))
      c.lineTo(x + sx * r, y + sy * (r - 11))
    }
  }
  stroke(c, AMBER, 1.9)
  if (e.hostile) line(c, CORAL, 1.8, x - 5, y - r - 3, x, y - r + 1, x + 5, y - r - 3)
  if (data.level > 0) {
    const overLog = y + r > l.cy && Math.abs(x - l.cx) < l.gutter + r
    const start = overLog ? Math.PI : -Math.PI / 2
    arc(c, data.color, 1.9, x, y, r - 4, start, start + (overLog ? Math.PI : TURN) * data.level)
  }
}

function symbol(c, x, y, e, objective) {
  if (e.hostile) {
    line(c, CORAL, 1.9, x - 8, y - 2, x, y - 8, x + 8, y - 2)
    line(c, CORAL, 1.9, x - 3, y + 6, x + 3, y + 6)
  } else {
    const r = objective ? 10 : 6
    c.globalAlpha = objective ? 1 : .72
    line(c, CYAN, 1.5, x - r, y, x, y - r, x + r, y, x, y + r, x - r, y)
    if (objective) line(c, CYAN, 1.5, x - 5, y - 13, x + 5, y - 13)
    if (e.scanned) arc(c, CYAN, 1.5, x, y, 1)
    c.globalAlpha = 1
  }
}

function lead(c, l, f, e, m, x, y, r) {
  // A shell-projected intercept, when available, uses its exact camera and
  // ballistics. Otherwise show a labelled one-second relative motion vector.
  // Never imply a muzzle velocity that the combat module hasn't supplied.
  let a, b
  if (m.lead !== undefined) {
    if (!m.lead || m.lead.behind || m.lead.visible === false) return
    a = m.lead.x / l.scale
    b = m.lead.y / l.scale
  } else {
    const p = unrotate(f.q, sub(e.p, f.p)), v = unrotate(f.q, sub(e.v, f.v))
    const next = add(p, v)
    if (p[2] >= -1 || next[2] >= -1) return
    const u = -p[0] / p[2], t = p[1] / p[2]
    // Calibrate the angular scale against the projected contact where possible.
    const focal = ((x - l.cx) * u + (y - l.cy) * t) / (u * u + t * t)
    const k = focal > .3 * l.h && focal < 2 * l.h ? focal : l.cy / Math.tan(30 * DEG)
    a = x + k * (-next[0] / next[2] - u)
    b = y + k * (next[1] / next[2] - t)
  }
  const d = Math.hypot(a - x, b - y)
  if (d < 7 || !clear(l, a, b, 11, 11, true)) return
  if (!m.lead && !clear(l, a, b - 16, 11, 6)) return
  if (d > r + 14) {
    const dx = (a - x) / d, dy = (b - y) / d
    c.save()
    c.setLineDash([2, 5])
    line(c, CYAN, 1.1, x + dx * r, y + dy * r, a - dx * 9, b - dy * 9)
    c.restore()
  }
  arc(c, CYAN, 1.7, a, b, 6)
  line(c, CYAN, 1.6, a - 10, b, a - 6, b)
  line(c, CYAN, 1.6, a + 6, b, a + 10, b)
  if (!m.lead) label(c, '1 s', a, b - 16, 10, CYAN, 'center')
  l.blocks.push([a - 11, b - 22, a + 11, b + 11])
}

function contacts(c, l, s, markers) {
  const entities = new Map()
  for (const e of s.entities) if (!e.dead) entities.set(e.id, e)
  const target = markers.find(m => m.selected) || markers.find(m => m.id === s.target)
  const selected = entities.get(target?.id ?? s.target)
  let data
  if (selected) {
    data = telemetry(s, selected, target)
    trackReadout(c, l, selected, data, s.flight.speed)
  }
  incoming(c, l, s)
  const firstSymbol = l.blocks.length
  const tracks = []
  for (const m of markers) {
    const e = entities.get(m.id)
    if (!e) continue
    const priority = m === target ? 3 : m.objective ? 2 : e.hostile ? 1 : 0
    if (!priority && (!m.visible || m.behind || e.kind === 'rock')) continue
    tracks.push({ m, e, priority })
  }
  tracks.sort((a, b) => b.priority - a.priority || a.m.range - b.m.range)
  for (const { m, e, priority } of tracks) {
    const x = m.x / l.scale, y = m.y / l.scale
    const chosen = m === target
    const r = chosen ? clamp(10 + l.h * e.r / Math.max(1, data.range), 18, 52) : m.objective ? 14 : 9
    const inView = m.visible && !m.behind
    if (!inView || !clear(l, x, y, r + 3, r + 3, true)) {
      if (!priority) continue
      // A contact behind another symbol is still on screen. Suppress the
      // lower-priority glyph instead of inventing another turning cue.
      if (inView && l.blocks.some((b, i) => i >= firstSymbol && overlaps(b, x, y, r + 3, r + 3))) continue
      edge(c, l, m, x, y, chosen ? AMBER : e.hostile ? CORAL : CYAN, chosen)
      continue
    }
    if (chosen) {
      if (e.hostile) lead(c, l, s.flight, e, m, x, y, r)
      brackets(c, l, x, y, r, e, data)
    } else symbol(c, x, y, e, m.objective)
    l.blocks.push([x - r, y - r, x + r, y + r])
  }
}

export function paintHUD(c, w, h, s, markers = []) {
  if (s.view === 'walk' || !(w > 0 && h > 220)) return
  c.save()
  try {
    c.lineJoin = c.lineCap = 'round'
    c.textBaseline = 'middle'
    c.globalAlpha = 1
    c.setLineDash([])
    const l = layout(c, w, h)
    tachometer(c, l, s)
    systems(c, l, s)
    if (s.nav.jumping) {
      transit(c, l, s.nav)
    } else if (!s.landed) {
      compass(c, l, s.flight.q)
      attitude(c, l, s.flight.q)
      contacts(c, l, s, markers)
    }
  } finally {
    c.restore()
  }
}
