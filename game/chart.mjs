import { clamp, dist, dot, forward, norm, sub } from './math.mjs'
import { GATE_RANGE, GATE_SPEED, SECTORS, TRANSIT_SECONDS, courseHazard, jumpStatus, shipSpeed } from './navigation.mjs'

const shapes = {
  ship: 'M0 -11 8 8 0 5 -8 8Z M0 5V10',
  gate: 'M-3 -8H-8V8H-3 M3 -8H8V8H3 M-5 0H5 M1 -4 5 0 1 4',
  station: 'M-7 -7H7V7H-7Z M-3 0H3 M0 -3V3',
  beacon: 'M0 -8 7 0 0 8 -7 0Z M0 -2V2',
  buoy: 'M-7 0A7 7 0 1 0 7 0A7 7 0 1 0 -7 0 M0 -10V-4 M0 4V10 M-3 0H3',
  derelict: 'M-8 -1 -2 -7H6L2 -1H-8 M8 1 2 7H-6L-2 1H8',
  pod: 'M-6 -5 -3 -8H3L6 -5V5L3 8H-3L-6 5Z M-3 0H3 M0 -3V3',
  drone: 'M0 -7 9 6 0 3 -9 6Z M0 5V9',
  cache: 'M0 -8 7 -4V4L0 8 -7 4V-4Z M-7 -4 0 0 7 -4 M0 0V8',
  rock: 'M-6 -2 -3 -6 4 -5 6 1 3 6 -5 4Z'
}
const symbol = e => shapes[e.id === 'gate' ? 'gate' : e.kind] || shapes.beacon
const ink = e => e.hostile ? 'var(--danger)' : e.kind === 'rock' ? 'var(--muted)' : 'var(--aqua)'
const name = e => e.name || e.id
const range = n => n >= 1000 ? `${(n / 1000).toFixed(n < 10000 ? 2 : 1)} km` : `${Math.round(n)} m`
const signed = n => n > 0 ? `+${n}` : String(n).replace('-', '−')
const degrees = (x,z) => Math.hypot(x,z) < 1e-6 ? '—' :
  String((360 + Math.round(Math.atan2(x,-z) * 180 / Math.PI)) % 360).padStart(3,'0') + '°'
const escape = str => String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const round = n => Math.round(n * 10) / 10

// X is right, -Z is up. Keep the scale isotropic. A course frame includes
// both endpoints even when the helm is steering away from the contact.
function fit(ship, contacts, w, h) {
  let [left,,top] = ship
  let right = left, bottom = top
  for (const { p: [x,,z] } of contacts) {
    left = Math.min(left,x)
    right = Math.max(right,x)
    top = Math.min(top,z)
    bottom = Math.max(bottom,z)
  }
  const scale = Math.min((w - Math.min(180, w * .34)) / Math.max(1000, right - left),
    (h - Math.min(116, h * .30)) / Math.max(1000, bottom - top))
  return { x: (left + right) / 2, z: (top + bottom) / 2, scale }
}

function gridStep(metres) {
  const unit = 10 ** Math.floor(Math.log10(metres))
  return [1,2,5,10].find(m => m * unit >= metres) * unit
}

function graticule(w, h, sx, sy, scale) {
  const metres = gridStep(clamp(h / 6, 36, 78) / scale)
  const step = metres * scale
  let grid = '', ticks = '', rings = ''
  for (let x = (sx % step + step) % step; x < w; x += step) {
    grid += `M${round(x)} 0V${h}`
    ticks += `M${round(x)} 0v6M${round(x)} ${h}v-6`
  }
  for (let y = (sy % step + step) % step; y < h; y += step) {
    grid += `M0 ${round(y)}H${w}`
    ticks += `M0 ${round(y)}h6M${w} ${round(y)}h-6`
  }
  // Only draw rings that can intersect the glass, even when panned far away.
  const near = Math.hypot(sx - clamp(sx,0,w), sy - clamp(sy,0,h))
  const far = Math.hypot(Math.max(sx,w-sx), Math.max(sy,h-sy))
  for (let i = Math.max(1,Math.ceil(near / step)); i * step < far; i++) {
    rings += `<circle r="${round(i * step)}" opacity="${i === 1 ? .36 : .16}"/>`
  }
  let rose = ''
  for (let a = 0; a < 360; a += 5) {
    const r = a * Math.PI / 180
    const l = a % 30 ? 3 : 8
    rose += `M${round(step*Math.sin(r))} ${round(-step*Math.cos(r))}l${round(-l*Math.sin(r))} ${round(l*Math.cos(r))}`
  }
  return `<g stroke="var(--aqua)" fill="none">
    <path d="${grid}" opacity=".095"/><path d="${ticks}" opacity=".45"/>
    <g transform="translate(${sx} ${sy})">${rings}<path d="${rose}" opacity=".55"/></g>
    <path d="M${sx} 0V${h}M0 ${sy}H${w}" stroke-dasharray="2 5" opacity=".28"/>
  </g>
  <g transform="translate(19 ${h-17})" fill="var(--muted)">
    <path d="M0 -5V0H${round(step)}V-5M${round(step/2)} 0v-3" stroke="currentColor" fill="none"/>
    <text y="-10">${range(metres)}</text>
  </g>`
}

function plot(s, contacts, selected, frame, w, h) {
  const { scale } = frame
  const project = p => [round(w/2 + (p[0] - frame.x)*scale), round(h/2 + (p[2] - frame.z)*scale)]
  const { p, v, q } = s.flight
  const hazard = courseHazard(s,selected)
  const [sx,sy] = project(p)
  const [fx,,fz] = forward(q)
  const heading = Math.atan2(fx,-fz) * 180 / Math.PI
  const visible = (x,y,r) => x > -r && y > -r && x < w+r && y < h+r
  const marks = contacts.map(e => {
    const [x,y] = project(e.p)
    return { e, x, y, r: round((e.r || 0) * scale) }
  })
  const occupied = [[sx-17,sy-17,sx+17,sy+17], [0,h-50,180,h]]
  let vectors = '', outlines = '', course = '', icons = '', labels = ''
  function vector(x,y,velocity,color) {
    const dx = round(velocity[0]*scale*10), dy = round(velocity[2]*scale*10)
    if (Math.hypot(dx,dy) < 12) return
    vectors += `<g stroke="${color}" opacity=".78"><path d="M${x} ${y}l${dx} ${dy}"/>
      <circle cx="${round(x+dx)}" cy="${round(y+dy)}" r="2" fill="${color}"/></g>`
  }
  vector(sx,sy,v,'var(--ivory)')
  if (selected) {
    const [tx,ty] = project(selected.p)
    const dx = tx-sx, dy = ty-sy
    const d = Math.hypot(dx,dy)
    if (d > 30) {
      course = `<g transform="translate(${sx} ${sy}) rotate(${Math.atan2(dy,dx)*180/Math.PI})"
        fill="none" stroke="var(--amber)" stroke-width="1.5">
        <path d="M14 0H${round(d-15)}" stroke-dasharray="8 5" opacity=".82"/>
        <path d="M${round(d/2-4)} -4l5 4 -5 4" /></g>`
    }
    // The drawn approach envelope is the cut through a sphere at ship height.
    const limit = selected.id === 'gate' ? GATE_RANGE : selected.kind === 'pod' ? 400 :
      !selected.hostile && !selected.scanned && selected.kind !== 'rock' ? 1500 : 0
    const radius = Math.sqrt(Math.max(0, limit**2 - (selected.p[1] - p[1])**2)) * scale
    if (radius > 12) course += `<circle cx="${tx}" cy="${ty}" r="${round(radius)}" stroke="var(--amber)"
      fill="var(--amber)" fill-opacity=".035" stroke-dasharray="3 4" stroke-opacity=".7"/>`
  }
  for (const {e,x,y,r} of marks) {
    const color = e === hazard ? 'var(--danger)' : ink(e)
    if (r > 6 && visible(x,y,r)) outlines += `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"
      fill-opacity=".08" stroke="${color}" stroke-opacity=".32"/>`
    if (!visible(x,y,18)) continue
    occupied.push([x-14,y-14,x+14,y+14])
    vector(x,y,e.v,ink(e))
    const active = e === selected
    const order = e.id === s.mission.targetId
    const icon = `<g data-contact="${escape(e.id)}" transform="translate(${x} ${y})" fill="var(--sea)" stroke-width="1.6">
      <title>${escape(name(e))} · ${range(dist(p,e.p))}</title>
      <circle r="18" fill="transparent"/>
      ${active ? '<path d="M-13 -6v-7h7M6 -13h7v7M13 6v7h-7M-6 13h-7v-7" stroke="var(--amber)" fill="none"/>' : ''}
      ${order ? '<path d="M-4 -20h8l-4 5Z" fill="var(--amber)"/>' : ''}
      ${e === hazard ? '<circle r="12" stroke="var(--danger)" fill="none"/>' : ''}
      <path d="${symbol(e)}" stroke="${active && !e.hostile ? 'var(--amber)' : color}"/>
    </g>`
    icons = active ? icons + icon : icon + icons
  }

  // First claim readable label space for the proposed course, then for orders
  // and threats. Contacts without room for a tag remain in the index.
  const important = marks.filter(({e}) => e === selected || e === hazard || e.kind !== 'rock')
  important.sort((a,b) => Number(b.e === selected) - Number(a.e === selected))
  for (const {e,x,y} of important) {
    if (!visible(x,y,0)) continue
    const active = selected === e
    const label = name(e).length > 22 ? name(e).slice(0,21) + '…' : name(e)
    const width = Math.max(active ? 76 : 0, label.length * 7.1) + 6
    const height = active ? 34 : 18
    for (const [lx,ly] of [[x+21,y-height/2],[x-21-width,y-height/2],[x+21,y+16],[x-21-width,y-16-height],
      [x+21,y-16-height],[x-21-width,y+16]]) {
      if (lx < 4 || ly < 4 || lx+width > w-4 || ly+height > h-4) continue
      if (occupied.some(([l,t,r,b]) => lx < r && lx+width > l && ly < b && ly+height > t)) continue
      occupied.push([lx,ly,lx+width,ly+height])
      labels += `<g data-contact="${escape(e.id)}" transform="translate(${round(lx+3)} ${round(ly+13)})"
        fill="${active ? 'var(--amber)' : e === hazard ? 'var(--danger)' : ink(e)}">
        <text>${escape(label)}${active ? `<tspan x="0" dy="15">${range(dist(p,e.p))}</tspan>` : ''}</text></g>`
      break
    }
  }
  const ship = `<g transform="translate(${sx} ${sy}) rotate(${heading})" stroke="var(--ivory)" pointer-events="none">
    <path d="M0 -13V-${Math.max(w,h)}" stroke-dasharray="2 6" opacity=".5"/>
    <path d="${shapes.ship}" stroke-width="1.6" fill="var(--ivory)"/></g>`
  return graticule(w,h,sx,sy,scale) + outlines + course + vectors + icons + ship + labels
}

const css = `
.dr-chart {
  --sea:#071724; --ivory:#f3edda; --aqua:#76e3df; --amber:#ffc068; --danger:#ff8e79;
  --muted:#9db7be; --rule:#74c8ce38; --mono:var(--game-mono,monospace);
  position:absolute; inset:0; display:flex; overflow:auto; padding:clamp(8px,2.5vmin,36px);
  background:linear-gradient(155deg,#020c17dc,#020914a8); color:var(--ivory);
  font:14px/1.3 var(--game-sans,Arial,sans-serif); font-variant-numeric:tabular-nums;
  pointer-events:auto; color-scheme:dark; user-select:none; isolation:isolate;
}
.dr-chart, .dr-chart * { box-sizing:border-box }
.dr-chart [hidden] { display:none!important }
.dr-chart .dc-table {
  margin:auto; width:100%; max-width:1700px; min-width:0; height:100%; min-height:504px; max-height:1050px;
  display:grid; grid-template-rows:auto minmax(0,1fr) auto; grid-template-columns:minmax(0,1fr);
  background:#081724f7; box-shadow:0 24px 90px #0009; border:1px solid #76e3df55; border-top:2px solid var(--aqua);
}
.dr-chart button, .dr-chart select {
  font:600 14px/1.2 var(--game-sans,Arial,sans-serif); letter-spacing:.01em;
  color:var(--ivory); padding:7px 13px; margin:0; cursor:pointer; background:transparent;
  border:1px solid var(--rule); border-radius:0; min-height:36px; min-width:36px; touch-action:manipulation;
}
.dr-chart button:hover:enabled, .dr-chart select:hover:enabled { color:var(--ivory); background:#76e3df1a; border-color:var(--aqua) }
.dr-chart :is(button,select):focus-visible { outline:2px solid var(--amber); outline-offset:-3px }
.dr-chart :is(button,select):disabled { cursor:default; color:#7e949e; background:transparent; border-color:#7897ab30 }
.dr-chart .dc-primary:enabled { background:var(--aqua); color:var(--sea); border-color:var(--aqua) }
.dr-chart .dc-primary:hover:enabled { background:var(--ivory); color:var(--sea) }
.dr-chart .dc-kicker, .dr-chart small {
  font:500 11px/1.3 var(--mono); text-transform:uppercase; letter-spacing:.10em; color:var(--muted);
}
.dr-chart small { display:block; font-size:10px; margin-bottom:4px }
.dr-chart .dc-header, .dr-chart .dc-foot, .dr-chart .dc-bar, .dr-chart .dc-top, .dr-chart .dc-key,
.dr-chart .dc-line, .dr-chart .dc-values, .dr-chart .dc-buttons, .dr-chart .dc-travel {
  display:flex; align-items:center; gap:12px
}
.dr-chart .dc-header, .dr-chart .dc-foot { padding:13px 20px; gap:18px; background:linear-gradient(105deg,#10304477,transparent) }
.dr-chart .dc-header { border-bottom:1px solid var(--rule) }
.dr-chart .dc-header svg { width:46px; height:46px; color:var(--aqua) }
.dr-chart .dc-header h2 { margin:2px 0 0; font:500 clamp(21px,2vw,28px)/1.1 var(--game-sans,Arial,sans-serif); letter-spacing:-.025em }
.dr-chart .dc-sector { margin-left:auto; text-align:right; font-size:17px }
.dr-chart .dc-close { display:flex; align-items:center; gap:16px; font-weight:400 }
.dr-chart .dc-close b { font:21px/1 var(--mono); color:var(--aqua) }
.dr-chart .dc-body { display:grid; min-height:0; grid-template-columns:minmax(0,1fr) clamp(340px,29vw,420px) }
.dr-chart .dc-field, .dr-chart .dc-index { grid-template-columns:minmax(0,1fr) }
.dr-chart .dc-field {
  min-height:0; min-width:0; display:grid; grid-template-rows:auto minmax(0,1fr) auto;
  background:radial-gradient(ellipse at 50% 45%,#103442 0,#0b2332 54%,#071824 100%);
}
.dr-chart .dc-bar, .dr-chart .dc-top, .dr-chart .dc-key { justify-content:space-between; padding:6px 14px; background:#06152244 }
.dr-chart .dc-bar { border-bottom:1px solid var(--rule) }
.dr-chart .dc-bar strong { color:var(--ivory); font-weight:500 }
.dr-chart .dc-buttons { gap:5px }
.dr-chart .dc-bar button, .dr-chart .dc-top button { font:500 12px/1 var(--mono); padding:6px 10px; color:var(--aqua) }
.dr-chart .dc-bar button[aria-pressed=true] { border-color:var(--aqua); background:#76e3df12 }
.dr-chart .dc-bar button[data-cmd=out], .dr-chart .dc-bar button[data-cmd=in] { font-size:19px; padding:6px }
.dr-chart .dc-scope { display:block; width:100%; height:100%; min-height:0; overflow:hidden; color:var(--muted); cursor:grab; touch-action:none }
.dr-chart .dc-scope:active { cursor:grabbing }
.dr-chart .dc-scope text { font:11px var(--mono); paint-order:stroke; stroke:var(--sea); stroke-width:3px; stroke-linejoin:round }
.dr-chart .dc-scope [data-contact] { cursor:pointer }
.dr-chart .dc-scope [data-contact]:hover { color:var(--ivory); filter:brightness(1.4) }
.dr-chart .dc-key { border-top:1px solid var(--rule); color:var(--muted); padding-block:9px; font:12px var(--mono) }
.dr-chart .dc-key b { color:var(--ivory); font-weight:400 }
.dr-chart .dc-index { min-height:0; min-width:0; display:grid; grid-template-rows:auto minmax(0,1fr) auto; border-left:1px solid var(--rule) }
.dr-chart .dc-top { border-bottom:1px solid var(--rule) }
.dr-chart .dc-feed { min-width:0; min-height:0; overflow:auto; scrollbar-width:thin; scrollbar-color:#71b6bc66 transparent; overscroll-behavior:contain }
.dr-chart .dc-row {
  display:flex; gap:10px; align-items:center; width:100%; border:0; border-left:3px solid transparent;
  text-align:left; padding:9px 14px 9px 11px; font-weight:400; min-height:41px;
}
.dr-chart .dc-row svg { flex:none; width:22px; height:22px }
.dr-chart .dc-row span, .dr-chart .dc-line strong, .dr-chart .dc-state { overflow:hidden; text-overflow:ellipsis; white-space:nowrap }
.dr-chart .dc-row b { flex:none; margin-left:auto; color:var(--muted); font:12px var(--mono) }
.dr-chart .dc-row[aria-pressed=true] { background:linear-gradient(90deg,#ffc06820,#ffc0680a); border-color:var(--amber) }
.dr-chart .dc-row[aria-pressed=true], .dr-chart .dc-row[aria-pressed=true] b { color:var(--amber) }
.dr-chart .dc-fix { padding:16px; border-top:1px solid var(--rule); background:#0d2331; min-width:0 }
.dr-chart .dc-state { color:var(--amber) }
.dr-chart .dc-line { justify-content:space-between; margin:5px 0 13px }
.dr-chart .dc-line strong { font-size:20px; font-weight:500; letter-spacing:-.01em }
.dr-chart .dc-line b { flex:none; color:var(--amber); font:16px var(--mono) }
.dr-chart .dc-values { justify-content:space-between; font:14px var(--mono) }
.dr-chart .dc-fix p { margin:12px 0; min-height:2.6em; color:#c6dbdc; font-size:13px; line-height:1.3 }
.dr-chart .dc-fix p[data-warning] { color:var(--danger); overflow-wrap:anywhere }
.dr-chart .dc-fix .dc-buttons button { flex:1 1 0; padding-inline:6px }
.dr-chart .dc-foot { border-top:1px solid var(--rule); min-height:74px }
.dr-chart .dc-foot svg { color:var(--aqua); width:30px; height:30px; flex-shrink:0 }
.dr-chart .dc-status { flex:1; min-width:0 }
.dr-chart .dc-status strong { font-weight:500; font-size:17px; color:var(--aqua) }
.dr-chart .dc-status div { margin-top:3px; color:#c6dbdc; font-size:13px }
.dr-chart .dc-terms { display:flex; gap:clamp(14px,3vw,56px); font:15px var(--mono) }
.dr-chart .dc-terms b { font-weight:400; color:var(--aqua) }
.dr-chart .dc-terms b[data-out] { color:var(--amber) }
.dr-chart .dc-foot button { min-width:118px; min-height:40px }
.dr-chart .dc-travel select { min-width:0; background:var(--sea); height:40px }
.dr-chart .dc-travel option { background:var(--sea) }
@media (max-height:660px), (max-width:960px) {
  .dr-chart { padding:8px }
  .dr-chart .dc-header, .dr-chart .dc-foot { padding:8px 12px; gap:12px }
  .dr-chart .dc-header svg { width:36px; height:36px }
  .dr-chart .dc-body { grid-template-columns:minmax(0,1fr) 305px }
  .dr-chart .dc-fix { padding:11px 13px }
  .dr-chart .dc-line { margin:3px 0 8px }
  .dr-chart .dc-fix p { margin:8px 0 }
  .dr-chart .dc-foot { min-height:60px }
  .dr-chart .dc-foot button { min-width:90px; padding-inline:8px }
  .dr-chart .dc-bar, .dr-chart .dc-key { padding:6px 8px }
  .dr-chart .dc-key { font-size:11px }
  .dr-chart .dc-detail, .dr-chart .dc-foot svg { display:none }
}
@media (max-width:720px) {
  .dr-chart { padding:4px }
  .dr-chart .dc-table { min-height:640px }
  .dr-chart .dc-header { padding:8px; gap:8px }
  .dr-chart .dc-header h2 { font-size:18px }
  .dr-chart .dc-header svg, .dr-chart .dc-close span, .dr-chart .dc-top { display:none }
  .dr-chart .dc-sector { font-size:14px }
  .dr-chart .dc-kicker { font-size:10px; letter-spacing:.06em }
  .dr-chart .dc-close { padding:5px; justify-content:center }
  .dr-chart .dc-body { grid-template-columns:minmax(0,1fr); grid-template-rows:minmax(0,1fr) auto }
  .dr-chart .dc-bar button { padding-inline:6px }
  .dr-chart .dc-index { border:0; border-top:1px solid var(--rule); grid-template-rows:48px auto; grid-template-columns:minmax(0,1fr) }
  .dr-chart .dc-feed { display:flex }
  .dr-chart .dc-row { flex:none; width:auto; gap:6px; padding:6px 10px }
  .dr-chart .dc-row span { max-width:52vw }
  .dr-chart .dc-fix { padding:9px 12px }
  .dr-chart .dc-fix p { min-height:0 }
  .dr-chart .dc-foot { flex-wrap:wrap; padding:8px; gap:8px }
  .dr-chart .dc-terms { gap:10px; margin-right:auto; font-size:12px }
  .dr-chart .dc-terms small { font-size:9px; letter-spacing:0 }
  .dr-chart .dc-status { flex-basis:100% }
  .dr-chart .dc-status strong { font-size:15px }
  .dr-chart .dc-foot button { min-width:65px; font-size:13px }
  .dr-chart .dc-travel { width:100% }
  .dr-chart .dc-travel select { flex:1 }
}
`

const consoleMarkup = `
<style>${css}</style>
<div class="dc-table">
  <div class="dc-header">
    <svg viewBox="-24 -24 48 48" fill="none" stroke="currentColor" aria-hidden="true">
      <circle r="19"/><circle r="14" stroke-dasharray="1 4.5"/>
      <path d="M0 -24V-14M0 24V14M-24 0H-14M24 0H14"/>
      <path d="M0 -11 7 9 0 5 -7 9Z" fill="currentColor" transform="rotate(28)"/>
    </svg>
    <div><div class="dc-kicker">Deep Survey Service &nbsp;/&nbsp; SC–07</div><h2>Navigation plot</h2></div>
    <div class="dc-sector"><small>Sector</small><span data-ui="place"></span></div>
    <button type="button" data-cmd="close" class="dc-close" aria-label="Close navigation plot"><span>Close</span><b>×</b></button>
  </div>
  <div class="dc-body">
    <div class="dc-field">
      <div class="dc-bar">
        <div class="dc-kicker">Hdg <strong data-ui="heading"></strong><span class="dc-detail"> &nbsp; / &nbsp; −Z up &nbsp; +X right</span></div>
        <div class="dc-buttons">
          <button type="button" data-cmd="all" title="Frame all contacts">Fit all</button>
          <button type="button" data-cmd="course" title="Frame ship and plotted contact">Course</button>
          <button type="button" data-cmd="out" aria-label="Zoom out">−</button>
          <button type="button" data-cmd="in" aria-label="Zoom in">+</button>
        </div>
      </div>
      <svg class="dc-scope" data-ui="scope" aria-hidden="true" preserveAspectRatio="none"></svg>
      <div class="dc-key"><span><b>↑</b> −Z &nbsp; <b>→</b> 10 s drift</span>
        <span class="dc-detail">Drag to pan · Wheel to zoom</span><span>Pick a contact</span></div>
    </div>
    <div class="dc-index">
      <div class="dc-top">
        <div class="dc-kicker">Contacts &nbsp; <span data-ui="count"></span></div>
        <button type="button" data-cmd="order">Plot objective</button>
      </div>
      <div class="dc-feed" role="group" aria-label="Local contacts" data-ui="feed"></div>
      <div class="dc-fix">
        <div class="dc-kicker dc-state" data-ui="state"></div>
        <div class="dc-line"><strong data-ui="name"></strong><b data-ui="range"></b></div>
        <div class="dc-values">
          <div><small>Bearing</small><span data-ui="bearing"></span></div>
          <div><small>Height Δ</small><span data-ui="height"></span></div>
          <div><small>Closing</small><span data-ui="closing"></span></div>
        </div>
        <p data-ui="hint"></p>
        <div class="dc-buttons">
          <button type="button" data-cmd="select">Set target</button>
          <button type="button" data-cmd="assist" class="dc-primary">Fly assist</button>
        </div>
      </div>
    </div>
  </div>
  <div class="dc-foot">
    <svg viewBox="-12 -12 24 24" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true">
      <path d="${shapes.gate}"/>
    </svg>
    <div class="dc-status" role="status"><strong data-ui="leg"></strong><div data-ui="reason"></div></div>
    <div class="dc-terms" data-ui="terms">
      <div><small>Exit ≤ ${GATE_RANGE} m</small><b data-ui="gateRange"></b></div>
      <div><small>Speed &lt; ${GATE_SPEED} m/s</small><b data-ui="speed"></b></div>
    </div>
    <button type="button" data-cmd="gate">Plot exit</button>
    <button type="button" data-cmd="depart" class="dc-primary">Jump</button>
    <div class="dc-travel" data-ui="travel" hidden>
      <select aria-label="Sandbox destination" data-ui="sector">
        <option value="">Choose sector</option>
        ${Object.entries(SECTORS).map(([id,label]) => `<option value="${id}">${label}</option>`).join('')}
      </select>
      <button type="button" data-cmd="travel" class="dc-primary">Travel</button>
    </div>
  </div>
</div>`

function guidance(s, e, d) {
  if (s.nav.jumping) return 'Flight controls resume at field release.'
  if (s.landed) return 'Launch to establish a local flight solution.'
  if (s.view === 'walk') return 'Take the helm to fly this course.'
  if (!e) return 'No live contact to plot.'
  if (e.id === 'gate') return `Approach within ${GATE_RANGE} m. Brake below ${GATE_SPEED} m/s for field entry.`
  if (e.hostile) return d > 3200 ? 'Hostile contact beyond gun range.' : 'Hostile in range. Align the nose for a firing solution.'
  if (e.kind === 'pod') {
    if (d >= 400) return 'Close to under 400 m for recovery.'
    if (shipSpeed(s) >= 25) return 'Brake below 25 m/s for recovery.'
    return e.id === s.target ? 'Recovery window open. Press I at the helm.' : 'In recovery range. Set target, then press I.'
  }
  if (e.kind === 'rock') return `Collision hazard. ${range(Math.max(0,d-e.r))} to the surface.`
  if (e.kind === 'station') return 'Match station velocity on final approach.'
  if (e.scanned) return 'Survey complete. Contact logged.'
  if (d > 1500) return 'Close to 1.5 km for a scan, or launch a probe within 6 km.'
  const aligned = dot(norm(sub(e.p,s.flight.p)), forward(s.flight.q)) >= Math.cos(40*Math.PI/180)
  return aligned ? 'In scan cone. Target this contact and hold F at the helm.' : 'In scan range. Turn toward the contact and hold F.'
}

function write(node, value) {
  if (node.textContent !== value) node.textContent = value
}

function solution(ui, cmd, s, e) {
  const delta = e && sub(e.p,s.flight.p)
  const d = e && dist(e.p,s.flight.p)
  const closing = e && dot(sub(s.flight.v,e.v), norm(delta))
  const locked = e && e.id === s.target
  const available = !s.landed && !s.nav.jumping && s.view !== 'walk'
  const type = e && (e.id === 'gate' ? 'Exit buoy' : e.kind)
  const status = e?.hostile ? 'Hostile' : e?.id === s.mission.targetId ? 'Objective' : e?.scanned ? 'Scanned' : ''
  write(ui.state, e ? [type, status, locked ? 'Helm target' : 'Preview'].filter(Boolean).join('  /  ') : 'Standby')
  write(ui.name, e ? name(e) : 'No contact')
  write(ui.range, e ? range(d) : '—')
  write(ui.bearing, e ? degrees(delta[0],delta[2]) : '—')
  write(ui.height, e ? `${signed(Math.round(delta[1]))} m` : '—')
  write(ui.closing, e ? `${signed(round(closing))} m/s` : '—')
  const hazard = available && courseHazard(s,e)
  ui.hint.toggleAttribute('data-warning', Boolean(hazard))
  write(ui.hint, hazard ? `${name(hazard)} blocks the direct course. Steer clear of the marked hazard.` : guidance(s,e,d))
  cmd.course.disabled = !e
  cmd.select.disabled = !e || locked || s.nav.jumping || s.landed
  write(cmd.select, locked ? 'Target set' : s.flight.assist ? 'Redirect assist' : 'Set target')
  cmd.assist.disabled = !available || (!e && !s.flight.assist)
  write(cmd.assist, s.flight.assist ? 'Cancel assist' : 'Fly assist')
}

function departure(ui, cmd, s, gate) {
  const { nav, mission } = s
  const sandbox = s.mode === 'sandbox' && !nav.jumping
  const seat = s.view === 'walk'
  const status = jumpStatus(s)
  const showGate = !sandbox && !s.landed && !seat && !nav.jumping
  const d = gate && dist(gate.p,s.flight.p)
  const speed = shipSpeed(s)
  ui.terms.hidden = !showGate || !gate
  cmd.gate.hidden = !showGate || !gate
  // Preserve the side of each strict/inclusive cut even at display precision.
  write(ui.gateRange, gate ? range(Math.ceil(d)) : '—')
  ui.gateRange.toggleAttribute('data-out', d > GATE_RANGE)
  write(ui.speed, `${Math.floor(speed * 10) / 10} m/s`)
  ui.speed.toggleAttribute('data-out', speed >= GATE_SPEED)
  cmd.depart.hidden = nav.jumping || (sandbox && !s.landed && !seat)
  cmd.depart.disabled = !seat && !s.landed && !status.ok
  write(cmd.depart, seat ? 'Take helm' : s.landed ? 'Launch' : 'Jump')
  ui.travel.hidden = !sandbox || seat
  cmd.travel.disabled = !sandbox || !ui.sector.value || ui.sector.value === s.place
  let leg = SECTORS[mission.jumpTo] ? `Jump to ${SECTORS[mission.jumpTo]}` : 'Local operations'
  let reason = status.reason
  if (nav.jumping) {
    leg = `In transit to ${SECTORS[nav.destination]}`
    reason = `Field release in ${((1 - nav.progress)*TRANSIT_SECONDS).toFixed(1)} s`
  } else if (seat) {
    leg = 'Helm unattended'
    reason = 'Return to the command seat for flight controls.'
  } else if (sandbox) {
    leg = 'Sandbox passage'
    reason = 'Transfer directly to another sector.'
  } else if (s.landed) {
    leg = 'Secured at Caldera 09'
    reason = 'Launch into orbit to acquire the exit buoy.'
  }
  write(ui.leg, leg)
  write(ui.reason, reason)
}

export function createChart(root, dispatch) {
  const panel = root.ownerDocument.createElement('section')
  panel.className = 'dr-chart'
  panel.setAttribute('aria-label','Navigation plot')
  panel.innerHTML = consoleMarkup
  root.append(panel)
  const ui = Object.fromEntries([...panel.querySelectorAll('[data-ui]')].map(el => [el.dataset.ui,el]))
  const cmd = Object.fromEntries([...panel.querySelectorAll('[data-cmd]')].map(el => [el.dataset.cmd,el]))
  let s, place, mode, frame, drag, lastTime, lastControls
  let preview = '', selectedId = '', framing = 'all', disposed = false
  const live = id => s.entities.find(e => e.id === id && !e.dead)
  const priority = e => e.id === s.mission.targetId ? 0 : e.hostile ? 1 : e.kind === 'rock' ? 3 : 2
  const scan = () => s.entities.filter(e => !e.dead).sort((a,b) => priority(a) - priority(b))

  function draw(contacts = scan()) {
    const selected = live(selectedId)
    const w = ui.scope.clientWidth || 800, h = ui.scope.clientHeight || 440
    frame = typeof framing === 'object' ? framing :
      fit(s.flight.p, framing === 'course' && selected ? [selected] : contacts, w,h)
    cmd.all.setAttribute('aria-pressed', String(framing === 'all'))
    cmd.course.setAttribute('aria-pressed', String(framing === 'course'))
    ui.scope.setAttribute('viewBox', `0 0 ${w} ${h}`)
    ui.scope.innerHTML = plot(s,contacts,selected,frame,w,h)
  }

  function refresh() {
    const contacts = scan()
    const order = live(s.mission.targetId)
    const selected = live(preview) || live(s.target) || order || contacts[0]
    const changed = selectedId !== selected?.id
    selectedId = selected?.id || ''
    const [dx,,dz] = forward(s.flight.q)
    write(ui.place, s.landed ? 'Caldera 09' : SECTORS[s.place] || s.place)
    write(ui.heading, degrees(dx,dz))
    write(ui.count, String(contacts.length).padStart(2,'0'))
    cmd.order.disabled = !order
    // Preserve keyboard focus and scroll position while live ranges change.
    let focus
    for (const [i,e] of contacts.entries()) {
      let row = ui.feed.children[i]
      if (!row) {
        row = panel.ownerDocument.createElement('button')
        row.type = 'button'
        row.className = 'dc-row'
        row.innerHTML = '<svg viewBox="-12 -12 24 24" stroke-width="1.6" fill="none" aria-hidden="true"><path/></svg><span></span><b></b>'
        ui.feed.append(row)
      }
      row.dataset.contact = e.id
      row.setAttribute('aria-pressed', String(e === selected))
      row.firstElementChild.setAttribute('stroke', e === selected && !e.hostile ? 'var(--amber)' : ink(e))
      row.firstElementChild.firstElementChild.setAttribute('d', symbol(e))
      write(row.children[1], name(e))
      write(row.children[2], range(dist(e.p,s.flight.p)))
      if (e === selected) focus = row
    }
    while (ui.feed.children.length > contacts.length) ui.feed.lastElementChild.remove()
    if (changed) focus?.scrollIntoView({ block:'nearest', inline:'nearest' })
    solution(ui,cmd,s,selected)
    departure(ui,cmd,s,live('gate'))
    draw(contacts)
  }

  function update(state) {
    if (disposed) return
    const reset = place !== state.place || mode !== state.mode
    // Limit continuous plotting to 15 Hz, but always reflect control changes
    // immediately, even if the shell has paused the simulation clock.
    const controls = [state.target, state.mission.targetId, state.mission.jumpTo, state.view,
      state.landed, state.flight.assist, state.nav.jumping, jumpStatus(state).reason,
      state.entities.length, state.entities.some(e => e.id === selectedId && e.dead)].join('|')
    if (!reset && s === state && controls === lastControls &&
        state.time >= lastTime && state.time - lastTime < 1/15) return
    s = state
    lastTime = s.time
    lastControls = controls
    if (reset) {
      place = s.place
      mode = s.mode
      preview = selectedId = ''
      framing = 'all'
      drag = null
      ui.sector.value = ''
      for (const option of ui.sector.options) option.disabled = option.value === place
    }
    refresh()
  }

  function choose(id, center = false) {
    const e = live(id)
    if (!e) return
    preview = id
    if (center || Math.abs(e.p[0]-frame.x)*frame.scale > ui.scope.clientWidth/2 - 16 ||
        Math.abs(e.p[2]-frame.z)*frame.scale > ui.scope.clientHeight/2 - 16) framing = 'course'
    refresh()
  }

  function zoom(factor, x = 0, y = 0) {
    const scale = clamp(frame.scale * factor, .0001, 2)
    const shift = 1/frame.scale - 1/scale
    framing = { x: frame.x + x*shift, z: frame.z + y*shift, scale }
    draw()
  }

  function finish(...actions) {
    preview = ''
    lastTime = undefined
    ui.sector.value = ''
    for (const action of actions) dispatch(action)
    dispatch({ type:'close' })
  }

  function click(event) {
    const el = event.target.closest('[data-contact],[data-cmd]')
    if (!s || !el || el.disabled) return
    if (el.dataset.contact) return choose(el.dataset.contact)
    const target = live(selectedId)
    switch (el.dataset.cmd) {
      case 'close': return finish()
      case 'all': case 'course': framing = el.dataset.cmd; return draw()
      case 'in': return zoom(1.6)
      case 'out': return zoom(1/1.6)
      case 'order': return choose(s.mission.targetId,true)
      case 'gate': return choose('gate',true)
      case 'select': if (target) finish({ type:'select', id:target.id }); return
      case 'assist': {
        // Assist toggles. An active pilot can be redirected via Select alone.
        const toggle = { type:'assist' }
        if (s.flight.assist || target?.id === s.target) return finish(toggle)
        if (target) finish({ type:'select', id:target.id }, toggle)
        return
      }
      case 'depart':
        if (s.view === 'walk') return finish({ type:'view', view:'cockpit' })
        if (s.landed) return finish({ type:'takeoff' })
        if (jumpStatus(s).ok) return finish({ type:'jump' })
        return refresh()
      case 'travel': {
        const to = ui.sector.value
        if (s.mode === 'sandbox' && !s.nav.jumping && to !== s.place && Object.hasOwn(SECTORS,to)) {
          finish({ type:'travel', place:to })
        }
      }
    }
  }

  const { scope } = ui
  const events = new AbortController()
  const listen = (element, type, handler) => element.addEventListener(type,handler,{ signal:events.signal })
  listen(panel,'click',click)
  listen(ui.sector,'change',() => { if (s) departure(ui,cmd,s,live('gate')) })
  listen(scope,'wheel',event => {
    if (!s || event.ctrlKey) return
    event.preventDefault()
    const box = scope.getBoundingClientRect()
    const delta = event.deltaY * (event.deltaMode ? 16 : 1)
    zoom(Math.exp(-clamp(delta,-240,240)*.003), event.clientX-box.left-box.width/2, event.clientY-box.top-box.height/2)
  })
  listen(scope,'pointerdown',event => {
    if (!s || drag || event.button !== 0) return
    drag = { id:event.pointerId, x:event.clientX, y:event.clientY, frame,
      contact:event.target.closest('[data-contact]')?.dataset.contact }
    scope.setPointerCapture(event.pointerId)
  })
  listen(scope,'pointermove',event => {
    if (drag?.id !== event.pointerId) return
    const dx = event.clientX-drag.x, dy = event.clientY-drag.y
    if (!drag.moved && Math.hypot(dx,dy) < 5) return
    drag.moved = true
    const { x,z,scale } = drag.frame
    framing = { x:x-dx/scale, z:z-dy/scale, scale }
    draw()
  })
  listen(scope,'pointerup',event => {
    if (drag?.id !== event.pointerId) return
    if (!drag.moved && drag.contact) choose(drag.contact)
    drag = null
  })
  listen(scope,'lostpointercapture',() => { drag = null })
  const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    if (s && scope.clientWidth && scope.clientHeight) draw()
  }) : null
  resize?.observe(scope)

  function dispose() {
    disposed = true
    events.abort()
    resize?.disconnect()
    panel.remove()
    s = drag = null
  }
  return { update, dispose }
}
