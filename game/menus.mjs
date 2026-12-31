// Deep Survey Service · SC-07. The ship and all lighting behind this overlay are live.
const insignia = `<svg class="drm-crest" viewBox="0 0 56 52" aria-hidden="true" fill="none">
  <path d="M9 30a20 20 0 0 1 26-23M47 22a20 20 0 0 1-26 23" stroke="currentColor" stroke-width="2"/>
  <path d="M39 12C47 9 52 9 53 11C56 18 9 46 3 41C1 39 4 35 12 29" stroke="currentColor" stroke-width="2"/>
  <path d="M28 1L32 20L44 24L32 28L28 46L24 28L12 24L24 20Z" fill="currentColor"/>
  <path d="M44 1L46 6L51 8L46 10L44 15L42 10L37 8L42 6Z" fill="var(--drm-gold)"/>
</svg>`

// Custom lettering keeps the title's optical margins independent of loaded fonts.
const wordmark = `<h1 class="drm-lockup">
  <span class="drm-sr">Intrepid </span>
  <svg class="drm-name" viewBox="0 0 521 88" fill="currentColor" fill-rule="evenodd" aria-hidden="true">
    <path d="M0 0H19V88H0Z"/>
    <path d="M31 88V0H49L86 54V0H104V88H86L49 34V88Z"/>
    <path d="M113 0H181V17H157V88H137V17H113Z"/>
    <path d="M190 88V0H246L260 14V46L247 59L265 88H243L226 60H209V88Z
      M209 17V44H236L241 39V22L236 17Z"/>
    <path d="M273 0H335L327 17H292V36H325V52H292V71H335V88H273Z"/>
    <path d="M345 88V0H400L414 14V48L400 62H364V88Z
      M364 17V45H390L395 40V22L390 17Z"/>
    <path d="M424 0H443V88H424Z"/>
    <path d="M455 88V0H504L521 17V71L504 88Z
      M474 17V71H495L502 64V24L495 17Z"/>
  </svg>
  <span class="drm-sub"><span>Dead Reckoning</span></span>
</h1>`

const mast = `<header class="drm-mast">${insignia}Deep Survey Service <span>SC-07</span></header>`
const icon = paths => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none"
  stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${paths}</svg>`
const arrow = icon('<path d="M2 12H21M15 6L21 12L15 18"/>')
const external = icon('<path d="M5 19L19 5M6 5H19V18"/>')
const speaker = icon(`<path d="M3 9H7L13 4V20L7 15H3Z"/>
  <path class="drm-on" d="M16 8Q19 12 16 16"/>
  <path class="drm-on drm-wave" d="M19 5Q25 12 19 19"/>
  <path class="drm-off" d="M17 10L22 15M22 10L17 15"/>`)
const quality = icon(`<path d="M2 8L12 3L22 8L12 13ZM2 12L12 17L22 12"/>
  <path class="drm-detail" d="M2 16L12 21L22 16"/>`)

const settings = `<div class="drm-settings">
  <button type="button" data-action="mute" aria-label="Sound">${speaker}Sound <b></b></button>
  <button type="button" data-action="quality">${quality}Quality <b></b></button>
</div>`
const credits = `<nav class="drm-links" aria-label="About Intrepid">
  <a href="../">Ship file &amp; credits ${external}</a>
  <a href="../viewer/">3D viewer ${external}</a>
</nav>`

function choices(...items) {
  return `<div class="drm-choices">${items.filter(Boolean).map(([action, label]) =>
    `<button type="button" data-action="${action}"><span>${label}</span>${arrow}</button>`
  ).join('')}</div>`
}

const help = ['help', 'Help & controls']
const mainMenu = ['title', 'Main menu']
const sandbox = ['sandbox', 'Sandbox']
const newMission = ['start', 'New mission']

function title(saved) {
  return `${mast}<div class="drm-center">${wordmark}
    ${choices(saved && ['continue', 'Continue'], saved ? newMission : ['start', 'Start mission'], sandbox, help)}
  </div><footer>${settings}${credits}</footer>`
}

const nonnegative = value => Number.isFinite(value) ? Math.max(0, value) : 0
const two = value => String(Math.floor(value)).padStart(2, '0')
function elapsed(value) {
  const t = nonnegative(value)
  return [t / 3600, t / 60 % 60, t % 60].map(two).join(':')
}

function pause(s) {
  return `${mast}<div class="drm-center">
    <div>
      <p class="drm-kicker">${s?.mode === 'sandbox' ? 'Sandbox' : 'Mission time'} <span>${elapsed(s?.time)}</span></p>
      <h1>Paused</h1>
      <p class="drm-objective"></p>
    </div>
    ${choices(['resume', 'Resume'], help, mainMenu)}
  </div><footer>${settings}</footer>`
}

function debrief(won, s) {
  const stats = s?.stats
  const free = s?.mode === 'sandbox'
  const rescued = nonnegative(stats?.rescued)
  const jumps = Math.floor(nonnegative(stats?.jumps))
  const hull = Math.min(100, Math.round(nonnegative(s?.damage?.hull)))
  const tonnes = (nonnegative(s?.power?.propellant) / 1000).toFixed(1)
  const outcome = won ? 'Mission complete' : free ? 'Flight ended' : 'Mission failed'
  const message = won
    ? rescued ? 'Welcome home, Intrepid. Medical is waiting at the airlock.' : 'Earth has your signal. Welcome back, Intrepid.'
    : s?.damage?.breach ? 'Hull breach. Dispatch the repair robot early to keep the drive online.'
      : 'Transmission ended at hull failure. Your flight recorder survived.'
  const fields = [
    [won ? 'Rescued' : 'Recovered', two(rescued)],
    ['Scans', two(nonnegative(stats?.scans))],
    ['Hull', `${hull}<small>%</small>`]
  ]
  return `${mast}<div class="drm-center">
    <div>
      <p class="drm-kicker">${outcome} <span>${two(jumps)} ${jumps === 1 ? 'jump' : 'jumps'}</span></p>
      <h1>${won ? 'Home safe' : 'Signal lost'}</h1>
      <p class="drm-objective">${message}</p>
    </div>
    <section class="drm-log" aria-label="Mission debrief">
      <dl>${fields.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
      <dl>
        <div><dt>Flight time</dt><dd>${elapsed(s?.time)}</dd></div>
        <div><dt>Propellant</dt><dd>${tonnes} t</dd></div>
        <div><dt>Probes left</dt><dd>${two(nonnegative(s?.survey?.probes))}</dd></div>
      </dl>
    </section>
    ${won ? choices(mainMenu, newMission, sandbox)
      : choices(free ? ['sandbox', 'Restart sandbox'] : ['retry', 'Retry mission'], mainMenu)}
  </div>`
}

const controls = [
  ['Flight', [
    ['W S', 'Thrust / reverse'], ['A D', 'Yaw'], ['↑ ↓', 'Pitch'], ['← →', 'Yaw'],
    ['Q E', 'Roll'], ['Shift', 'Boost']
  ]],
  ['Navigation', [
    ['T', 'Target objective'], ['Tab', 'Cycle contacts'], ['G', 'Flight assist'],
    ['X', 'Full brake'], ['N', 'Nav chart'], ['J', 'Jump']
  ]],
  ['Operations', [
    ['F', 'Scan · hold'], ['B', 'Launch probe'], ['I', 'Interact / rescue'],
    ['Space', 'Fire guns'], ['R', 'Fire missile']
  ]],
  ['Ship', [
    ['V', 'Change view'], ['C', 'Leave / take seat'], ['P', 'Engineering'],
    ['H', 'Repair robot'], ['Esc', 'Pause']
  ]]
]

function guide(back) {
  return `<header class="drm-guide-head">${insignia}<h1>Flight controls</h1>
    <button type="button" data-action="${back}">${arrow}${back === 'resume' ? 'Resume' : 'Back'}</button>
  </header>
  <div class="drm-keys">${controls.map(([name, rows]) => `<section>
    <h2>${name}</h2><dl>${rows.map(([keys, label]) => `<div>
      <dt>${keys.split(' ').map(key => `<kbd>${key}</kbd>`).join('')}</dt><dd>${label}</dd>
    </div>`).join('')}</dl></section>`).join('')}
  </div>
  <div class="drm-notes">
    <p><b>Approach</b> Press T to select the objective, then G to match speed. Manual flight cancels assist.</p>
    <p><b>Rescue</b> Hold F to scan within 1,500 m. Press I within 400 m of the pod at less than 25 m/s.</p>
    <p><b>Jump</b> Press J within 650 m of the exit buoy at less than 45 m/s.</p>
  </div>`
}

const labels = {
  title: 'Intrepid · Dead Reckoning', pause: 'Flight paused', help: 'Flight controls',
  won: 'Mission complete', lost: 'Signal lost'
}

// Optional third argument routes selection cues to the shell's existing audio graph.
// The shell owns gameplay input, audio contexts and storage.
export function createMenus(root, dispatch, onSelect = null) {
  const doc = root.ownerDocument
  const layer = doc.createElement('section')
  const style = doc.createElement('style')
  const frame = doc.createElement('div')
  layer.className = 'drm'
  layer.hidden = true
  layer.setAttribute('role', 'dialog')
  layer.setAttribute('aria-modal', 'true')
  style.textContent = styles
  frame.className = 'drm-frame'
  layer.append(style, frame)
  root.append(layer)

  let page, back, previousFocus, markup, current, muted, disposed = false
  let items = [], lastCue = -Infinity, rendering = false

  function highlight(item) {
    const next = item?.closest('.drm-choices') ? item : items[0]
    if (next === current) return
    current?.removeAttribute('data-current')
    current = next
    current?.setAttribute('data-current', '')
  }

  function cue() {
    if (rendering || muted || !onSelect) return
    const now = performance.now()
    if (now - lastCue < 65) return
    lastCue = now
    onSelect({type: 'select'})
  }

  function show(next, s, info = {}) {
    if (disposed || !Object.hasOwn(labels, next)) return
    if (layer.hidden) previousFocus = doc.activeElement
    if (next === 'help') {
      // A second 'help' toggles back into Pause without putting the ship in motion.
      const from = info.returnTo ?? page
      if (from !== 'help') back = from === 'pause' ? 'help' : from === 'resume' ? 'resume' : 'title'
    } else back = next === 'pause' ? 'resume' : null
    muted = !!info.muted
    const html = next === 'title' ? title(info.saved) : next === 'pause' ? pause(s)
      : next === 'help' ? guide(back) : debrief(next === 'won', s)
    const changed = next !== page
    if (changed || markup !== html) {
      const focus = changed ? (page === 'help' ? 'help' : null) : doc.activeElement?.dataset?.action
      rendering = true
      layer.dataset.page = page = next
      layer.setAttribute('aria-label', labels[next])
      layer.hidden = false
      frame.innerHTML = markup = html
      items = [...frame.querySelectorAll('button, a[href]')]
      const selected = items.find(item => focus && item.dataset.action === focus) ?? items[0]
      highlight(selected)
      layer.scrollTop = 0
      selected.focus({preventScroll: true})
      rendering = false
    }
    if (page === 'pause') {
      frame.querySelector('.drm-objective').textContent = s?.mission?.objective || s?.mission?.title || ''
    }
    if (page === 'title' || page === 'pause') {
      const sound = frame.querySelector('[data-action="mute"]')
      sound.setAttribute('aria-pressed', String(!muted))
      sound.querySelector('b').textContent = muted ? 'Off' : 'On'
      sound.title = muted ? 'Enable sound' : 'Mute sound'
      const graphics = frame.querySelector('[data-action="quality"]')
      const high = info.quality === 'high'
      graphics.dataset.quality = high ? 'high' : 'balanced'
      graphics.querySelector('b').textContent = high ? 'High' : 'Balanced'
      graphics.title = high ? 'Switch to balanced quality' : 'Switch to high quality'
    }
  }

  function hide() {
    if (layer.hidden) return
    const restore = layer.contains(doc.activeElement)
    layer.hidden = true
    page = back = null
    if (restore && previousFocus?.isConnected) previousFocus.focus({preventScroll: true})
    previousFocus = null
  }

  function keydown(e) {
    if (layer.hidden || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return
    e.stopPropagation()
    const key = e.key
    if (key === 'Escape' && back) {
      e.preventDefault()
      if (!e.repeat) dispatch({type: back})
      return
    }
    // Native buttons and links handle Enter/Space, including assistive input.
    if (key === 'Enter' || key === ' ') {
      if (e.repeat) e.preventDefault()
      return
    }
    if (page === 'help' && key !== 'Tab') return // Keep native scrolling on short screens.
    const index = items.indexOf(doc.activeElement)
    let to
    if (key === 'Tab') to = index + (e.shiftKey ? -1 : 1)
    else if (key === 'ArrowDown' || key === 'ArrowRight') to = index + 1
    else if (key === 'ArrowUp' || key === 'ArrowLeft') to = index - 1
    else if (key === 'Home') to = 0
    else if (key === 'End') to = items.length - 1
    else return
    e.preventDefault()
    items[(to + items.length) % items.length].focus()
  }

  const itemAt = target => target?.closest?.('button, a[href]')
  const listeners = {
    keydown,
    pointerdown(e) {
      // Clicking empty sky should leave the menu reachable from the keyboard.
      if (e.pointerType === 'mouse' && !itemAt(e.target)) e.preventDefault()
    },
    click(e) {
      if (layer.hidden || e.defaultPrevented) return
      const type = itemAt(e.target)?.dataset.action
      if (type) {
        cue()
        dispatch({type})
      }
    },
    pointerover(e) {
      if (layer.hidden || e.pointerType === 'touch') return
      const item = itemAt(e.target)
      if (!item || item === itemAt(e.relatedTarget)) return
      highlight(item)
      cue()
    },
    pointerout(e) {
      if (e.pointerType !== 'touch' && !itemAt(e.relatedTarget)) highlight(doc.activeElement)
    },
    focusin(e) {
      if (layer.hidden) return
      const item = itemAt(e.target)
      if (!item) return
      highlight(item)
      if (item.matches(':focus-visible')) cue()
    }
  }
  for (const [type, fn] of Object.entries(listeners)) layer.addEventListener(type, fn)
  function dispose() {
    hide()
    disposed = true
    for (const [type, fn] of Object.entries(listeners)) layer.removeEventListener(type, fn)
    layer.remove()
  }
  return {show, hide, dispose}
}

const styles = `
.drm {
  --drm-ink: #060f19;
  --drm-paper: #f5f2e8;
  --drm-fog: #bacbd3;
  --drm-ice: #76e3df;
  --drm-gold: #ffc068;
  --drm-line: rgb(190 221 235 / 25%);
  --drm-accent: var(--drm-ice);
  --drm-left: max(env(safe-area-inset-left, 0px), clamp(24px, 5.8vw, 160px));
  --drm-column: clamp(285px, min(32.5vw, 74vh), 670px);
  --drm-rail: min(100%, clamp(270px, 25.5vw, 450px));
  --drm-fade: max(40%, 370px);
  --drm-step: clamp(45px, 7.25vh, 70px);
  --drm-mono: var(--game-mono, monospace);
  position: absolute;
  inset: 0;
  overflow: hidden auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--drm-fog) transparent;
  pointer-events: auto;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  color: var(--drm-paper);
  font: 500 clamp(14px, 1.1vw, 18px)/1.45 var(--game-sans, Arial, sans-serif);
  font-variant-numeric: tabular-nums;
  background: linear-gradient(90deg, #030b15ef, #030b15ce 43%, #030b1599 72%, #030b1557 88%, transparent)
    left top / var(--drm-fade) 100% no-repeat;
}
.drm, .drm *, .drm *::before, .drm *::after { box-sizing: border-box }
.drm[hidden] { display: none !important }
.drm :is(h1, h2, p, dl, dd) { margin: 0 }
.drm :is(button, a) {
  min-height: 36px;
  margin: 0;
  border: 0;
  border-radius: 0;
  padding: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  text-decoration: none;
  text-transform: inherit;
  touch-action: manipulation;
  cursor: pointer;
  transition: color .14s ease, transform .14s ease;
}
.drm :is(button, a):focus-visible { outline: 2px solid var(--drm-ice); outline-offset: 3px }
.drm :is(button, a):active { transform: translateY(1px) }
.drm svg { display: block; flex: none; pointer-events: none }
.drm .drm-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%) }
.drm-frame {
  display: flex;
  flex-direction: column;
  gap: clamp(20px, 3.1vh, 46px);
  width: min(var(--drm-column), calc(100% - var(--drm-left) - 18px));
  min-height: 100%;
  margin-left: var(--drm-left);
  padding-block: max(env(safe-area-inset-top, 0px), 6.4vh) max(env(safe-area-inset-bottom, 0px), 4.7vh);
}
.drm-mast, .drm-guide-head { display: flex; align-items: center; gap: 1em }
.drm-mast {
  font-size: clamp(11px, .87vw, 15px);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: .19em;
  white-space: nowrap;
}
.drm-crest { width: clamp(36px, 3.6vw, 64px); color: var(--drm-paper) }
.drm-mast span {
  padding-left: 1em;
  border-left: 1px solid var(--drm-line);
  color: var(--drm-ice);
  font: 600 1.12em/1.15 var(--drm-mono);
  letter-spacing: .1em;
}
.drm-center {
  display: flex;
  flex-direction: column;
  gap: clamp(30px, 7.5vh, 100px);
  margin-block: auto;
  animation: drm-arrive .45s cubic-bezier(.2,.68,.2,1) both;
}
.drm .drm-lockup { container-type: inline-size; font-size: inherit; line-height: 1 }
.drm-name { width: 100%; height: auto; filter: drop-shadow(0 2px 8px rgb(0 0 0 / 38%)) }
.drm-sub {
  display: flex;
  align-items: center;
  gap: .9em;
  margin-top: 4.1cqw;
  font-size: 5.1cqw;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: .42em;
  white-space: nowrap;
  color: var(--drm-gold);
  text-shadow: 0 1px 7px #030810;
}
.drm-sub span { margin-right: -.42em }
.drm-sub::before, .drm-sub::after { content: ''; flex: 1; height: 1px; background: currentColor }
.drm-choices { display: grid; gap: 4px; width: var(--drm-rail) }
.drm .drm-choices button {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: var(--drm-step);
  padding: .5em 2.6em .5em 1.2em;
  color: #d7e1e2;
  font-weight: 700;
  font-size: clamp(15px, 1.22vw, 21px);
  text-align: left;
  text-transform: uppercase;
  letter-spacing: .14em;
}
.drm-choices button::before, .drm-choices button::after {
  content: '';
  position: absolute;
  z-index: -1;
  inset: 0 10px 0 0;
  background: var(--drm-gold);
  opacity: 0;
  transform: scaleX(.93);
  transform-origin: left;
  clip-path: polygon(0 0, 100% 0, calc(100% - var(--drm-step) * .33) 100%, 0 100%);
  transition: opacity .14s, transform .25s cubic-bezier(.2,.68,.2,1);
}
.drm-choices button::after {
  inset: 0 0 0 auto;
  width: calc(5px + var(--drm-step) * .33);
  clip-path: polygon(calc(100% - 5px) 0, 100% 0, 5px 100%, 0 100%);
  transform: translateX(-8px);
}
.drm-choices button span::before {
  content: '';
  position: absolute;
  left: 0;
  top: calc(50% - .35em);
  width: 2px;
  height: .7em;
  background: var(--drm-line);
}
.drm-choices svg { width: 1.4em; opacity: 0; transform: translateX(-8px); transition: .2s ease-out }
.drm .drm-choices button[data-current] { color: var(--drm-ink); outline: none }
.drm-choices [data-current]::before, .drm-choices [data-current]::after,
.drm-choices [data-current] svg { opacity: 1; transform: none }
.drm-choices [data-current] span::before { display: none }
.drm-settings, .drm-links {
  display: flex;
  align-items: center;
  gap: clamp(18px, 2vw, 36px);
  color: var(--drm-fog);
  font-size: clamp(12px, .95vw, 16px);
  font-weight: 600;
  letter-spacing: .045em;
}
.drm-settings button, .drm-links a, .drm-guide-head button {
  display: inline-flex;
  gap: .48em;
  align-items: center;
  white-space: nowrap;
}
.drm-settings b { color: var(--drm-paper); font-weight: 700 }
.drm-settings svg { width: 1.5em; margin-right: .2em; color: var(--drm-ice) }
.drm-settings :is(svg, b, .drm-detail, .drm-wave) { transition: color .15s, opacity .2s, transform .2s }
.drm-settings [data-quality="balanced"] .drm-detail { opacity: .28 }
.drm-settings button:hover .drm-wave { transform: translateX(1px) }
.drm-settings button:hover .drm-detail { opacity: 1; transform: translateY(1px) }
.drm-settings [aria-pressed="false"] :is(svg, b) { color: var(--drm-fog) }
.drm-settings [aria-pressed="true"] .drm-off, .drm-settings [aria-pressed="false"] .drm-on { display: none }
.drm-links { color: #a8bcc9; font-weight: 500 }
.drm-links svg { width: 1em; transition: transform .16s }
.drm-links a:hover svg { transform: translate(1px,-1px) }
.drm :is(.drm-settings, .drm-links, .drm-guide-head) :is(a, button):is(:hover, :focus-visible),
.drm .drm-settings button:is(:hover, :focus-visible) :is(b, svg) { color: var(--drm-gold) }

.drm:not([data-page="title"]) {
  --drm-fade: max(46%, calc(var(--drm-left) + var(--drm-column) + 96px));
  background-image: linear-gradient(90deg, #030b15fa, #030b15e8 62%, #030b15a6 82%, transparent);
}
.drm[data-page="lost"] { --drm-accent: #ff9282 }
.drm .drm-kicker {
  display: flex;
  align-items: center;
  gap: 1em;
  margin-bottom: 1.1em;
  color: var(--drm-accent);
  text-transform: uppercase;
  letter-spacing: .15em;
  font: 600 clamp(11px, .92vw, 15px)/1.4 var(--drm-mono);
}
.drm-kicker::before {
  content: '';
  width: .65em;
  height: .65em;
  transform: rotate(45deg);
  background: currentColor;
}
.drm-kicker::after { content: ''; flex: 1; height: 1px; background: var(--drm-line) }
.drm-kicker span { order: 1; color: var(--drm-fog); letter-spacing: .07em }
.drm h1 {
  font-size: clamp(42px, min(5.15vw, 10vh), 104px);
  text-transform: uppercase;
  letter-spacing: -.035em;
  font-weight: 700;
  line-height: .97;
}
.drm .drm-objective {
  margin-top: 1em;
  color: #cddbe0;
  max-width: 38ch;
  overflow-wrap: anywhere;
  text-wrap: pretty;
}
.drm-objective:empty { display: none }
.drm:is([data-page="won"], [data-page="lost"]) .drm-center { gap: clamp(20px, 4vh, 60px) }
.drm-log dl:first-child {
  display: grid;
  grid-template-columns: 1.2fr 1fr 1fr;
  border-block: 1px solid var(--drm-line);
  padding-block: clamp(12px, 2vh, 26px);
}
.drm-log dl:first-child > div + div { border-left: 1px solid var(--drm-line); padding-left: 18% }
.drm-log dt, .drm-keys h2 {
  font: 600 clamp(11px, .86vw, 15px)/1.5 var(--drm-mono);
  letter-spacing: .1em;
  text-transform: uppercase;
  color: var(--drm-fog);
}
.drm-log dl:first-child dd {
  font: 700 clamp(32px, 3vw, 56px)/1.05 var(--game-sans, Arial, sans-serif);
  letter-spacing: -.015em;
}
.drm-log dl:first-child div:first-child dd { color: var(--drm-accent) }
.drm-log small { font-size: .6em; padding-left: .08em }
.drm-log dl + dl { display: grid; gap: .2em; padding-top: .85em }
.drm-log dl + dl > div { display: flex; justify-content: space-between; align-items: baseline }
.drm-log dl + dl dd { font: 500 .98em/1.5 var(--drm-mono) }

.drm[data-page="help"] { --drm-column: clamp(460px, 34vw, 670px) }
.drm[data-page="help"] .drm-frame { justify-content: safe center; gap: clamp(17px, 3vh, 38px); padding-block: 4vh }
.drm-guide-head h1 { font-size: clamp(24px, 2.15vw, 37px); letter-spacing: .015em }
.drm .drm-guide-head button {
  margin-left: auto;
  padding-inline: .35em;
  color: var(--drm-gold);
  font-weight: 700;
  letter-spacing: .05em;
}
.drm-guide-head button svg { width: 1.25em; transform: rotate(180deg) }
.drm-keys { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: clamp(18px, 2vw, 38px) }
.drm-keys h2 { color: var(--drm-ice); padding-bottom: .55em; border-bottom: 1px solid var(--drm-line) }
.drm-keys dl { margin-top: .5em }
.drm-keys dl > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: .6em;
  min-height: clamp(25px, 4vh, 42px);
}
.drm-keys dt { order: 1; display: flex; gap: 4px }
.drm-keys kbd {
  text-align: center;
  font: 500 .9em/1.45 var(--drm-mono);
  color: var(--drm-paper);
  min-width: 1.8em;
  padding-inline: .4em;
  border: 1px solid #afc8d54d;
  border-bottom-width: 2px;
  background: #162538;
  border-radius: 3px;
}
.drm-notes { display: grid; gap: .45em; color: var(--drm-fog); font-size: .98em; text-wrap: pretty }
.drm-notes b { margin-right: .35em; color: var(--drm-gold) }

@media (max-width: 980px) {
  .drm { --drm-left: max(env(safe-area-inset-left, 0px), 4.5vw) }
  .drm-mast { letter-spacing: .12em; gap: .8em }
  .drm-settings, .drm-links { gap: 16px }
  .drm .drm-choices button { padding-right: 2.2em; letter-spacing: .115em }
}
@media (max-width: 660px) and (orientation: portrait) {
  .drm { --drm-left: max(env(safe-area-inset-left, 0px), 6vw); --drm-column: min(80vw, 370px) }
  .drm[data-page="title"] {
    background: linear-gradient(180deg, #030b15e6 0%, #030b1570 21%, transparent 39%,
      transparent 45%, #030b15b8 69%, #030b15eb 100%);
  }
  .drm-frame { padding-block: max(env(safe-area-inset-top, 0px), 4vh) max(env(safe-area-inset-bottom, 0px), 3vh) }
  .drm[data-page="title"] .drm-center { flex: 1; justify-content: space-between }
  .drm[data-page="title"] .drm-lockup { margin-top: 3vh }
  .drm-sub { font-size: 5.5cqw; letter-spacing: .34em }
  .drm[data-page="help"] .drm-frame { padding-top: max(env(safe-area-inset-top, 0px), 12px) }
}
@media (max-width: 510px), (max-height: 640px) {
  .drm-guide-head {
    position: sticky;
    top: 0;
    padding-block: .6em;
    background: #050e19;
    gap: .5em;
  }
}
@media (max-width: 510px) {
  .drm[data-page="help"] { background: #030b15ec }
  .drm-guide-head h1 { font-size: clamp(18px, 5vw, 24px) }
  .drm-keys { grid-template-columns: 1fr }
  .drm-keys dl > div { min-height: 32px }
  .drm-kicker span { letter-spacing: normal }
  .drm-log dt { letter-spacing: .05em }
}
@media (max-height: 640px) {
  .drm { --drm-step: clamp(36px, 7.7vh, 45px) }
  .drm-frame { gap: 14px; padding-block: 3vh }
  .drm .drm-center { gap: clamp(20px, 5vh, 34px) }
  .drm-crest { width: 32px }
  .drm .drm-choices button { font-size: 14px }
  .drm .drm-objective { margin-top: .5em }
  .drm:is([data-page="won"], [data-page="lost"]) .drm-center { gap: 14px }
  .drm-log dl:first-child { padding-block: 8px }
  .drm-keys { row-gap: 12px }
}
@media (max-height: 460px) {
  .drm { --drm-column: 254px }
  .drm .drm-mast { font-size: 10px; letter-spacing: .08em; gap: .7em }
  .drm .drm-frame { gap: 8px; padding-block: 8px }
  .drm .drm-center { gap: 14px }
  .drm-choices { gap: 1px }
  .drm-crest { width: 28px }
  .drm h1 { font-size: 36px }
  .drm-guide-head h1 { font-size: 21px }
}
@media (max-width: 355px) {
  .drm { --drm-column: 88vw }
  .drm .drm-mast { font-size: 10px; gap: .65em; letter-spacing: .06em }
  .drm-settings, .drm-links { font-size: 11px; gap: 12px }
  .drm .drm-choices button { font-size: 13px }
  .drm-guide-head .drm-crest { display: none }
  .drm .drm-kicker { letter-spacing: .05em; gap: .55em }
  .drm h1 { font-size: 34px }
  .drm-guide-head h1 { font-size: 18px }
}
@keyframes drm-arrive {
  from { opacity: 0; transform: translateY(7px) }
  to { opacity: 1; transform: translateY(0) }
}
@media (prefers-reduced-motion: reduce) {
  .drm *, .drm *::before, .drm *::after { animation: none !important; transition: none !important }
}
@media (forced-colors: active) {
  .drm .drm-choices button[data-current] { outline: 2px solid Highlight }
}
`
