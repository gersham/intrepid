import './interface.css'
import './driving.css'
import {vehicleById, vehicleFocus} from '../control/vehicles.js'
import { attachFlight } from './flight.js'
import { roofNear, roofLabel, roofStation } from '../control/roof.js'
import { canCycle, canSwing } from '../control/surface.js'
import { template, icon } from './markup.js'
import { compartment, createLocator, deckBounds } from './deck.js'
import { attachDeployments } from './deployments.js'
import { missionPanel } from './mission.js'
import { createGates } from './gates.js'
import { createLocations } from './locations.js'
import { createPicker } from './picker.js'
import { drawingHash } from '../drawings.js'
import { tankInspection, vesselFor, vessels } from '../tanks.js'
import { attachStick, attachViewSwipe } from './stick.js'
import { walkLoad } from '../control/deck.js'

const nextHoist = {hoists:['gantry','Gantry'],gantry:['crossrail','Aisle'],crossrail:['hoists','Stern']}

const twoDigits = n => String(n).padStart(2, '0')
const press = (button, value) => button.setAttribute('aria-pressed', String(value))
const focus = node => node.focus({ preventScroll: true })

export function createUI({ root, canvas, presets, state, plan, action }) {
  const doc = root.ownerDocument
  const win = doc.defaultView
  const listeners = new win.AbortController()
  const on = (node, type, callback) => node.addEventListener(type, callback, { signal: listeners.signal })
  const ui = doc.createElement('div')
  ui.className = 'iv'
  ui.innerHTML = template
  root.append(ui)
  const find = selector => ui.querySelector(selector)
  const all = selector => [...ui.querySelectorAll(selector)]
  const transfer=find('.iv-transfer')
  const runHoist=find('[data-run-hoist]'),seekHoist=find('.iv-transfer input')
  const tally=find('.iv-transfer output'),changeHoist=find('[data-change-hoist]')
  const modeLabel=find('[data-transfer-mode]'),routeLabel=find('[data-transfer-route]')
  on(runHoist,'click',()=>action('runHoist',!state.loadingRun))
  on(seekHoist,'input',()=>action('hoistSeek',Number(seekHoist.value)/1440))
  on(changeHoist,'click',()=>action('id',nextHoist[state.id][0]))
  const surface = find('.iv-surface')
  const brand = find('.iv-brand')
  const status = find('.iv-status')
  const picker = find('#iv-picker')
  const guide = find('#iv-guide')
  const locations = find('#iv-locations')
  const doors = find('#iv-doors')
  const mission = find('#iv-mission')
  const plans = all('[data-plan]')
  // Carry the briefing's revision back to the chart table. The drawing
  // and its selected tank remain in the fragment, as in the printed links.
  const planRevision = /^\?v=[a-f0-9]{7,64}$/i.test(win.location.search) ? win.location.search : ''
  const chooser = find('.iv-choose')
  const help = find('.iv-help')
  const location = find('.iv-location')
  const doorButton = find('.iv-doors')
  const triggers = new Map([[picker, chooser], [guide, help], [locations, location], [doors, doorButton], [mission, find('.iv-mission')]])
  const full = find('.iv-full')
  const previous = find('.iv-prev')
  const nextView = find('.iv-next')
  const level = find('.iv-level select')
  const tank = find('#iv-tank')
  on(tank, 'change', () => action('tank', tank.value))
  const range = find('#iv-cut')
  const readout = find('.iv-section output')
  const locator = find('.iv-locator')
  const locate = createLocator(locator, plan)
  const modes = all('[data-mode]')
  const contextual = all('[data-in]')
  const landedHints = all('[data-landed]')
  const sound = all('.iv-sound')
  const volume = find('#iv-volume')
  const percentage = find('.iv-audio output')
  for (const button of sound) on(button,'click',()=>action('sound',!state.sound))
  on(volume,'input',()=>action('volume',Number(volume.value)/100))
  const quality = all('[data-quality]')
  const tools = Object.fromEntries(all('[data-tool]').map(button => [button.dataset.tool, button]))
  const fps = find('.iv-fps')
  const progress = find('.iv-track')
  const bar = progress.firstElementChild
  const percent = find('.iv-percent')
  const resetStick = attachStick(find('.iv-stick'), on, value => action('joystick', value))
  const labelled = canvas.hasAttribute('aria-label')
  if (!labelled) canvas.setAttribute('aria-label', 'Intrepid 3D viewer. Press V for views, O for doors or ? for controls.')
  full.hidden = find('.iv-full-hint').hidden = doc.fullscreenEnabled === false
  tools.lock.hidden = find('.iv-lock-hint').hidden = typeof canvas.requestPointerLock !== 'function'

  const visits = new Map()
  const catalog = createPicker({ picker, presets, chart: locator.querySelector('.iv-chart'), on, select })
  const updateDeployments = attachDeployments({ ui, tools, on, read: () => state, toggle })
  const gates = createGates({ panel: doors, near: tools.gate, canvas, on, read: () => state, action })
  const ladder = find('.iv-ladder')
  const ladderName = ladder.querySelector('.iv-ladder-name')
  const climbButtons = all('[data-climb]')
  const hatch = find('[data-ladder-gate]')
  for (const button of climbButtons) on(button,'click',()=>{
    action('climb', button.dataset.level)
    focus(canvas)
  })
  on(hatch, 'click', () => {
    if (state.ladder) action('gate',state.ladder.gate)
    focus(canvas)
  })
  function paintLadder(state) {
    const shaft = state.climb?.shaft || state.ladder
    if (ladder.hidden === !!shaft) ladder.hidden = !shaft
    if (!shaft) return
    const here = state.tubeLevel || 'deck'
    const title = state.climb ? shaft.name + ' · Climbing' : 'Ladder ' + shaft.name
    if (ladderName.textContent !== title) ladderName.textContent = title
    for (const b of climbButtons) {
      const up = b.dataset.climb === 'up'
      const to = up ? 'upper' : 'lower'
      const hide=!!state.climb || here === to
      if(b.hidden!==hide)b.hidden=hide
      if(b.tabIndex!==(state.locked?-1:0))b.tabIndex=state.locked?-1:0
      const next = here !== 'deck' ? 'deck' : to
      if (b.dataset.level !== next) {
        b.dataset.level = next
        b.querySelector('span').textContent = (up ? '↑ ' : '↓ ') +
          ({upper:'Overhead', lower:'Bilge', deck:'Crew deck'})[next]
      }
    }
    const door = state.gateIndex?.[shaft.gate]
    const hideDoor = !!state.climb || here !== 'deck' || !door
    if (hatch.hidden !== hideDoor) hatch.hidden = hideDoor
    if (!hatch.hidden) {
      const text = (door.open ? 'Close' : 'Open') + ' hatch'
      const label = hatch.querySelector('span')
      if (label.textContent !== text) label.textContent = text
      if(hatch.disabled!==!!door.blocked)hatch.disabled=!!door.blocked
      if(hatch.tabIndex!==(state.locked?-1:0))hatch.tabIndex=state.locked?-1:0
    }
  }
  const settings = createLocations({ panel: locations, trigger: location, on, select: id => {
    closePanel()
    focus(canvas)
    action('environment', id)
  } })
  const { byId, views } = catalog
  const ride=find('[data-board-vehicle]')
  on(ride,'click',()=>action('drive',vehicleFocus(state)))
  const paintMission=missionPanel({panel:mission, on, action:(key,value)=>{
    if(key==='drive')closePanel()
    action(key,value)
  }, select: id=>select(byId.get(id))})
  const flight = attachFlight({ ui, on, action, canvas, closePanel, resetStick, locations: () => togglePanel(locations) })
  const last = {} // Copy scalar values, since the driver can reuse its state object.
  let panel = null
  let active
  let mapOn = true
  let disposed = false
  let fpsTime = -Infinity

  function closePanel(restore = false) {
    if (!panel) return
    const trigger = triggers.get(panel)
    panel.hidden = true
    if (panel === picker) catalog.reset()
    if (panel === doors) gates.reset()
    panel = null
    trigger.setAttribute('aria-expanded', 'false')
    if (restore) focus(trigger)
  }

  function togglePanel(next, searching = false) {
    if (ui.hidden || surface.hidden || state.locked) return
    if (searching && next === panel) return catalog.open(active, true)
    if (next === panel) return closePanel(true)
    closePanel()
    resetStick()
    panel = next
    panel.hidden = false
    triggers.get(panel).setAttribute('aria-expanded', 'true')
    if (panel === picker && active) catalog.open(active, searching)
    else if (panel === locations) settings.open()
    else if (panel === doors) gates.open()
    else {
      if(panel===mission)paintMission(state)
      panel.querySelector('.iv-scroll').scrollTop = 0
      focus(panel.querySelector('.iv-close'))
      fpsTime = -Infinity
    }
  }

  function dismiss(event) {
    if (!panel) return
    const trigger = triggers.get(panel)
    if (!panel.contains(event.target) && !trigger.contains(event.target)) closePanel()
  }

  on(doc, 'pointerdown', dismiss)
  on(doc, 'focusin', dismiss)
  on(find('.iv-stick'), 'pointerdown', () => closePanel())
  const resetSwipe = attachViewSwipe(chooser, on, () => togglePanel(picker), step)
  for (const button of all('.iv-close')) on(button, 'click', () => closePanel(true))

  // Keep native scrolling and list navigation local while a panel has focus.
  // Leave the global view and display shortcuts to the driver.
  for (const [overlay, trigger] of triggers) {
    if (overlay !== picker) on(trigger, 'click', () => togglePanel(overlay))
    on(overlay, 'keydown', event => {
      if (/^(Arrow|Key[WASDEQ]$|Equal$|Minus$|Numpad(Add|Subtract)$)/.test(event.code)) {
        event.stopPropagation()
      }
    })
  }
  on(doc, 'keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
        ui.hidden || surface.hidden || state.locked || event.repeat || event.isComposing) return
    if (event.key === 'Escape' && panel) {
      event.preventDefault()
      closePanel(true)
      return
    }
    if (event.target.closest?.('input, textarea, select, [contenteditable]')) return
    const key = event.key?.toLowerCase()
    if (key === '/' || key === '?' || key === 'v' || key === 'o' || key === 'm') {
      event.preventDefault()
      togglePanel(key === '?' ? guide : key === 'o' ? doors : key === 'm' ? mission : picker, key === '/')
    }
  })

  function select(view) {
    if (!view) return
    closePanel()
    resetStick()
    focus(canvas)
    action('id', view.id)
  }

  for (const view of views) {
    if (!visits.has(view.mode)) visits.set(view.mode, view)
  }
  for (const id of ['orbit', 'deckplan', 'bridge']) {
    const view = byId.get(id)
    if (view) visits.set(view.mode, view)
  }
  for (const button of modes) {
    const mode = button.dataset.mode
    button.hidden = !visits.has(mode)
    on(button, 'click', () => {
      if (mode === 'walk' && state.seat) {
        closePanel()
        action('seat')
        focus(canvas)
      } else if (state.mode === mode) togglePanel(picker)
      else if (mode === 'walk' && byId.has(active?.walkTo)) select(byId.get(active.walkTo))
      else if (mode === 'walk' && state.landed && byId.has('ride')) select(byId.get('ride'))
      else select(visits.get(mode))
    })
  }

  function step(direction) {
    if (active) select(views[(active.index + direction + views.length) % views.length])
  }
  previous.hidden = nextView.hidden = views.length < 2
  on(previous, 'click', () => step(-1))
  on(nextView, 'click', () => step(1))
  on(brand, 'click', () => {
    focus(canvas)
    action('home')
  })
  on(full, 'click', () => action('fullscreen', !state.fullscreen))
  on(find('.iv-retry'), 'click', () => win.location.reload())
  for (const button of quality) {
    on(button, 'click', () => action('quality', button.dataset.quality))
  }
  function toggle(key) {
    action(key, !state[key])
    if (state.mode === 'walk') focus(canvas)
  }
  for (const key of ['doors', 'spin', 'ghost', 'lift', 'ramp', 'turret']) {
    on(tools[key], 'click', () => toggle(key))
  }
  on(tools.lock, 'click', () => {
    focus(canvas)
    action('lock', true)
  })
  on(tools.reset, 'click', () => {
    resetStick()
    focus(canvas)
    action('reset')
  })
  // Horizontal planes through the occupied decks and beneath the launch covers.
  // Keep landmarks on the same 5 cm grid as the manual control.
  const levels = new Map()
  for (const [name, y] of [
    ['Vehicle bay', deckBounds(plan).floor + 1.75],
    ['Lower tubes', plan.tubes?.lower + .85],
    ['Crew deck', 1.75],
    ['Upper tubes', plan.tubes?.upper + .85],
    ['Magazine', plan.magazine?.roof - .25]
  ]) {
    if (!Number.isFinite(y) || y < -3 || y > 6) continue
    const height = Math.round(y * 20) / 20
    levels.set(height, name)
    const option = doc.createElement('option')
    option.value = String(height)
    option.textContent = name
    level.append(option)
  }
  on(level, 'change', () => {
    if (level.value) action('section', Number(level.value))
    focus(canvas)
  })
  on(range, 'input', () => action('section', range.valueAsNumber))
  on(range, 'keydown', event => {
    if (event.key === 'Escape') focus(canvas)
  })
  on(tools.map, 'click', () => {
    mapOn = !mapOn
    press(tools.map, mapOn)
    locator.hidden = !mapOn
    if (mapOn) locate(state.position, state.yaw, state.zone, state.load)
  })
  press(tools.map, mapOn)

  function showTank(changed) {
    const view = tankInspection(state)
    tank.parentElement.hidden = !view
    if (!view) return
    if (changed) {
      tank.replaceChildren()
      const option = (text, value) => {
        const o = doc.createElement('option')
        o.value = value
        o.textContent = text
        tank.append(o)
      }
      option('Tanks', '')
      for (const c of vessels) if (view.tanks.has(c.group)) option(c.id, c.id)
    }
    const cell = vesselFor(view, state.tank)
    const number = n => Math.round(n).toLocaleString('en-US')
    const fill = cell && (cell.carbon
      ? number(cell.carbon) + ' kg C · ' + number(cell.water) + ' L'
      : number(cell.water) + ' L crew water')
    const size = cell && cell.volume.toFixed(2) + ' m³'
    const title = cell ? cell.id + ' · ' + cell.bank : view.title
    tank.value = cell?.id || ''
    find('.iv-category b').textContent = cell?.id || view.group
    find('.iv-category span').textContent = size || twoDigits(active.index + 1) + ' / ' + twoDigits(views.length)
    find('.iv-title').textContent = fill || view.title
    chooser.setAttribute('aria-label', 'Choose view, ' + title + (cell ? ', ' + fill : ''))
    guide.querySelector('h3').textContent = title
    const load = cell && (cell.carbon ? number(cell.carbon) + ' kg graphite and ' + number(cell.water) + ' L of torch water' : number(cell.water) + ' L of crew water')
    guide.querySelector('.iv-intro p').textContent = cell
      ? size + ' internal. Reference load of ' + load + '. Select Tanks to clear the outline. ' + view.note
      : view.note
  }

  function showView() {
    active?.button.removeAttribute('aria-current')
    active = byId.get(state.id) ?? visits.get(state.mode) ?? views[0]
    for (const button of modes) press(button, !state.seat && state.mode === button.dataset.mode)
    for (const el of contextual) el.hidden = !el.dataset.in.split(' ').includes(state.mode)
    locator.hidden = state.mode !== 'walk' || !mapOn
    tools.doors.parentElement.hidden = state.mode === 'walk' || !!tankInspection(state)
    if (!active) return
    visits.set(active.mode, active)
    active.button.setAttribute('aria-current', 'true')
    find('.iv-category b').textContent = active.group
    find('.iv-category span').textContent = twoDigits(active.index + 1) + ' / ' + twoDigits(views.length)
    find('.iv-title').textContent = active.title
    chooser.setAttribute('aria-label', 'Choose view, ' + active.title)
    previous.dataset.hint = views.at(active.index - 1).title
    nextView.dataset.hint = views[(active.index + 1) % views.length].title
    previous.setAttribute('aria-label', 'Previous view, ' + previous.dataset.hint)
    nextView.setAttribute('aria-label', 'Next view, ' + nextView.dataset.hint)
    guide.querySelector('h3').textContent = active.title
    const note = guide.querySelector('.iv-intro p')
    note.hidden = !active.note
    note.textContent = active.note || ''
    if (active.mode === 'walk') {
      const room = compartment(...active.eye,undefined,state.load)
      const hint = active.id === 'junction' || room === 'Junction' ? 'Stand on the circular lift for roof access. Follow either side passage aft to enter the bridge.'
        : active.tube ? 'Follow the grating forward to cross at avionics. At a ladder use E to climb or Q to descend.'
        : room.endsWith('bay lock') ? 'Each door waits until the other is sealed. Press I to cycle.'
        : room === 'Bridge' ? 'The bridge exits are on the port and starboard walls.'
        : active.id === 'stairs' || room === 'Workshop' ? 'Both stairways descend toward the centre. Turn aft at the landing to enter the vehicle bay.'
        : room.endsWith(' cargo') || /vehicle bay$/i.test(room) ? 'Pass between the columns to reach the centre aisle. The stairs and bay locks are forward.' : ''
      guide.querySelector('.iv-map-note').textContent = hint
        ? 'Bow is up on the map. ' + hint : 'The map follows you with the bow at the top.'
    }
  }

  function update(next) {
    if (disposed) return
    state = next
    const sheet = drawingHash(state)
    if (last.sheet !== sheet) {
      for (const link of plans) link.setAttribute('href', '../plans.html' + planRevision + sheet)
      last.sheet = sheet
    }
    const blocked = !!(state.loading || state.error)
    const changed = last.id !== state.id || last.mode !== state.mode || last.seat !== state.seat
    if (changed || blocked !== last.blocked || last.locked !== state.locked) {
      if (panel?.contains(doc.activeElement)) focus(canvas)
      closePanel()
      resetStick()
      resetSwipe()
      if (changed) showView()
      surface.classList.toggle('iv-captured', state.locked)
      tools.gate.tabIndex = state.locked ? -1 : 0
      brand.disabled = state.locked
      surface.hidden = blocked
      status.hidden = !blocked
      last.id = state.id
      last.seat = state.seat
      last.mode = state.mode
      last.locked = state.locked
      last.blocked = blocked
    }
    if (changed || last.tank !== state.tank) {
      showTank(changed)
      last.tank = state.tank
    }
    if (last.error !== state.error) {
      const failure = find('.iv-failure')
      failure.hidden = !state.error
      find('.iv-loading').hidden = !!state.error
      failure.querySelector('p').textContent = state.error || ''
      last.error = state.error
    }
    if (blocked) {
      const n = Math.round(Math.max(0, Math.min(1, state.progress || 0)) * 100)
      if (last.progress !== n) {
        progress.setAttribute('aria-valuenow', String(n))
        bar.style.transform = `scaleX(${n / 100})`
        percent.textContent = n + '%'
        last.progress = n
      }
      return
    }
    if (last.fullscreen !== state.fullscreen) {
      const label = state.fullscreen ? 'Exit full screen' : 'Full screen'
      full.dataset.hint = label + ' (F)'
      full.setAttribute('aria-label', label)
      full.innerHTML = icon(state.fullscreen ? 'exit' : 'expand')
      last.fullscreen = state.fullscreen
    }
    if (last.sound !== state.sound || last.volume !== state.volume || last.soundAvailable !== state.soundAvailable) {
      const available=state.soundAvailable!==false
      const title=available?(state.sound?'Mute':'Enable')+' ship ambience (N)':'Audio unavailable'
      for(const b of sound){
        b.disabled=!available
        b.title=title
        press(b,!!state.sound)
        b.innerHTML=icon(state.sound?'sound':'silent')
      }
      volume.disabled=!available
      volume.value=String(Math.round((state.volume??.54)*100))
      percentage.textContent=available && state.sound ? volume.value+'%' : 'Off'
      last.sound=state.sound
      last.volume=state.volume
      last.soundAvailable=state.soundAvailable
    }
    if (last.quality !== state.quality) {
      for (const button of quality) press(button, state.quality === button.dataset.quality)
      last.quality = state.quality
    }
    const walk = state.mode === 'walk'
    if (transfer.hidden === !!state.handling) transfer.hidden = !state.handling
    if (state.handling) {
      const command = state.loadingRun ? 'Pause' : state.handlingAt >= 1 ? 'Replay' : 'Start'
      const next = nextHoist[state.id][1]
      const at = String(Math.round(state.handlingAt * 1440))
      if (runHoist.textContent !== command) runHoist.textContent = command
      if (changeHoist.textContent !== next) changeHoist.textContent = next
      if (seekHoist.value !== at) seekHoist.value = at
      const count=state.tally?.count??0
      const opening=state.rampProgress>0?'Sealing':state.pose?.cargo<1?'Opening':''
      const label=opening||count+' / 24'
      if(tally.value!==label)tally.value=label
      const [port,starboard]=state.tally?.route||[]
      const phase=opening||state.tally?.operation||(count===24?'Secured':'Stand by')
      const route=port?'P → '+port+'   S → '+starboard:count===24?'12 stacks locked':'Freight doors'
      if(modeLabel.textContent!==phase||routeLabel.textContent!==route){
        modeLabel.textContent=phase
        routeLabel.textContent=route
        seekHoist.setAttribute('aria-valuetext',phase+' · '+route)
      }
    }
    const load=state.handling?'empty':state.load||'apc'
    if(last.payload!==load){
      ui.dataset.load=load
      last.payload=load
    }
    const roof=roofNear(state)
    const liftHere = walk && (roof||canCycle(state))
    const showLift = walk ? liftHere : state.mode === 'orbit'&&!state.handling
    const showRamp = !!state.landed && canSwing(state)
    const hideGhost = !!(state.seat || state.climb || state.zone === 'tube' || state.zone === 'pod' || state.landed && walk && state.zone !== 'deck')
    if (tools.lift.parentElement.hidden === showLift) tools.lift.parentElement.hidden = !showLift
    if (tools.ramp.parentElement.hidden === showRamp) tools.ramp.parentElement.hidden = !showRamp
    if (tools.ghost.hidden !== hideGhost) tools.ghost.hidden = hideGhost
    if (last.landed !== !!state.landed) {
      for (const hint of landedHints) hint.hidden = !state.landed
      ui.classList.toggle('iv-landed', !!state.landed)
    }
    const rampReady = !!(state.landed && state.ramp && (state.rampProgress ?? 1) >= 1)
    if (last.rampReady !== rampReady) ui.classList.toggle('iv-ramp-ready', last.rampReady = rampReady)
    updateDeployments(state)
    if (last.landed !== !!state.landed || last.ramp !== !!state.ramp) {
      last.ramp=!!state.ramp
      press(tools.ramp,last.ramp)
      const label=last.ramp?'Raise ramp':'Lower ramp'
      tools.ramp.title=label+' (T)'
      tools.ramp.setAttribute('aria-label',label)
      tools.ramp.querySelector('.iv-long').textContent=label
    }
    const offPlate=roof&&state.zone==='roof'&&state.roofProgress===1&&Math.hypot(state.position[0],state.position[2]-roofStation)>.53
    const roofText=roof?(offPlate?'Return to lift':roofLabel(state)):''
    if (last.landed !== !!state.landed || last.lift !== !!state.lift || last.liftHere!==liftHere || last.roofText!==roofText||last.roofUp!==state.roofUp) {
      last.roofText=roofText
      last.roofUp=state.roofUp
      tools.lift.disabled=!!offPlate
      last.liftHere=liftHere
      last.landed=!!state.landed
      last.lift=!!state.lift
      press(tools.lift, roof?!!state.roofUp:last.lift)
      const label=roof?roofText:!last.landed&&!liftHere?'Show boarding lift':last.lift?'Raise boarding lift':'Lower boarding lift'
      tools.lift.title=label+' (L)'
      tools.lift.setAttribute('aria-label',label)
      tools.lift.querySelector('.iv-long').textContent=roof?roofText:!last.landed&&!liftHere?'Boarding lift':last.lift?'Raise lift':'Lower lift'
      tools.lift.querySelector('.iv-short').textContent=roof?(offPlate?'To lift':state.roofUp?'Down':'Roof'):'Lift'
    }
    if (last.doors !== state.doors) {
      press(tools.doors, state.doors)
      tools.doors.title = (state.doors ? 'Close' : 'Open') + ' launch covers (B)'
      tools.doors.firstElementChild.outerHTML = icon(state.doors ? 'opened' : 'doors')
      last.doors = state.doors
    }
    const showTrial = state.mode === 'orbit' && !state.landed
    if (tools.turret.parentElement.hidden === showTrial) tools.turret.parentElement.hidden = !showTrial
    if (last.turret !== !!state.turret) {
      press(tools.turret, last.turret = !!state.turret)
      tools.turret.title = (state.turret ? 'Remove' : 'Try') + ' the twin foredeck turret'
    }
    if (last.spin !== state.spin) press(tools.spin, last.spin = state.spin)
    if (last.ghost !== state.ghost) press(tools.ghost, last.ghost = state.ghost)
    if (last.section !== state.section) {
      range.value = String(state.section)
      const meters = (state.section > 0 ? '+' : '') + state.section.toFixed(2) + ' m'
      readout.textContent = meters
      const named = levels.get(state.section)
      level.value = named ? String(state.section) : ''
      range.setAttribute('aria-valuetext', named ? named + ', ' + meters : meters)
      range.style.setProperty('--cut', ((state.section + 3) / 9 * 100) + '%')
      last.section = state.section
    }
    if (ui.hidden) return
    flight.update(state)
    settings.update(state)
    gates.update(state)
    if(panel===mission)paintMission(state)
    const unit=vehicleById[vehicleFocus(state)]
    const hideRide=!unit||!tools.gate.hidden
    if(ride.hidden!==hideRide)ride.hidden=hideRide
    if(unit&&ride.dataset.unit!==unit.id){
      ride.dataset.unit=unit.id
      ride.querySelector('span').textContent='Drive '+unit.title
    }
    paintLadder(state)
    if (!locator.hidden) locate(state.position, state.yaw, state.zone, walkLoad(state))
    if (panel === guide) {
      const now = win.performance.now()
      if (now - fpsTime > 500) {
        const value = state.fps > 0 ? Math.round(state.fps) + ' fps' : ''
        if (value !== fps.textContent) fps.textContent = value
        fpsTime = now
      }
    }
  }

  function hide(hidden) {
    if (disposed) return
    if (hidden) {
      if (ui.contains(doc.activeElement)) focus(canvas)
      closePanel()
      resetStick()
      resetSwipe()
      flight.cancel()
    }
    ui.hidden = hidden
    if (!hidden) update(state)
  }

  function dispose() {
    if (disposed) return
    disposed = true
    flight.cancel()
    listeners.abort()
    resetStick()
    resetSwipe()
    if (!labelled) canvas.removeAttribute('aria-label')
    ui.remove()
  }

  update(state)
  return { update, hide, dispose, ui, closePanel }
}
