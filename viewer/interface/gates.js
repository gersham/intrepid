import { nextRow, normalize, reveal } from './navigation.js'

const none = []
const localView = state => state.mode === 'walk' || (state.mode === 'orbit' && !!state.missionFocus) ||
  (['refuel','canisters'].includes(state.id) && state.mode === 'orbit' && state.landed)
const fraction = gate => Number.isFinite(gate.progress)
  ? Math.max(0, Math.min(1, gate.progress)) : Number(gate.open)

// The target drives the action, while the switch follows the physical door.
// Keep unavailable rows focusable so their interlock messages remain readable.
function bindGate(button, local = false) {
  const label = button.querySelector('strong')
  const reason = button.querySelector('.iv-reason')
  const status = button.querySelector('.iv-state')
  let title, open, blocked, progress, moving, countdown, pending
  return (gate, amount) => {
    const busy = !!gate.pending || amount !== Number(gate.open)
    if (progress !== amount) {
      progress = amount
      button.style.setProperty('--opening', String(amount))
    }
    const left = gate.autoClose && gate.open && !busy ? Math.ceil(gate.autoClose - gate.held) : null
    if (busy !== moving || pending !== gate.pending || gate.open !== open || left !== countdown) {
      countdown = left
      moving = busy
      button.setAttribute('aria-busy', String(busy))
      if (status) status.textContent = gate.deploy ? (busy ? (gate.open ? 'Deploying' : 'Returning') : gate.open ? 'Deployed' : 'Stowed') : gate.pending ? 'Cycling' : busy ? (gate.open ? 'Opening' : 'Closing') : left === null ? (gate.open ? 'Open' : 'Closed') : left > 0 ? left + 's' : 'Held'
    }
    if (open === gate.open && title === gate.title && blocked === gate.blocked && pending === gate.pending) return
    pending = gate.pending
    title = gate.title
    open = gate.open
    blocked = gate.blocked
    const command = gate.id==='separate' ? (open?'Return pod':'Separate pod') :
      gate.deploy ? (open?'Stow ':'Deploy ')+title : (pending ? 'Cancel cycle · ' : open ? 'Close ' : gate.mate ? 'Cycle to ' : 'Open ') + title
    label.textContent = local && !blocked ? command : title
    reason.hidden = !blocked && !pending
    reason.textContent = blocked || (pending ? 'Sealing and equalizing' : '')
    button.setAttribute('aria-pressed', String(open))
    button.setAttribute('aria-disabled', String(!!blocked))
    button.title = blocked || command + (local ? ' (I)' : '')
  }
}

export function createGates({ panel, near, canvas, on, read, action }) {
  const doc = panel.ownerDocument
  const list = panel.querySelector('.iv-scroll')
  const count = panel.querySelector('.iv-open-count')
  const search = panel.querySelector('input')
  const group = panel.querySelector('select')
  const commands = panel.querySelectorAll('[data-isolate]')
  const matches = panel.querySelector('.iv-matches')
  const empty = panel.querySelector('.iv-empty')
  const clear = empty.querySelector('button')
  const close = panel.querySelector('.iv-close')
  const showLocal = bindGate(near, true)
  const headings = new Map()
  let rows, visible, tabStop, openCount, total, localId, pressedId

  function setTabStop(row) {
    if (tabStop === row) return
    if (tabStop) tabStop.button.tabIndex = -1
    tabStop = row
    if (row) row.button.tabIndex = 0
  }

  function filter() {
    const words = normalize(search.value).split(/\s+/).filter(Boolean)
    const shown = new Set()
    visible = []
    for (const row of rows.values()) {
      const include = (!group.value || group.value === row.group) && words.every(word => row.terms.includes(word))
      row.button.hidden = !include
      if (!include) continue
      shown.add(row.group)
      visible.push(row)
    }
    for (const [name, heading] of headings) heading.hidden = !shown.has(name)
    setTabStop(visible[0])
    list.scrollTop = 0
    list.hidden = !visible.length
    empty.hidden = !!visible.length
    empty.querySelector('span').textContent = rows.size ? 'No matching doors' : 'No door controls available'
    clear.hidden = !rows.size
    matches.textContent = visible.length === 1 ? '1 door' : visible.length + ' doors'
  }

  function build(gates) {
    const focused = list.contains(doc.activeElement) ? doc.activeElement.dataset.gate : null
    const groups = new Map()
    for (const gate of gates) {
      if (!groups.has(gate.group)) groups.set(gate.group, [])
      groups.get(gate.group).push(gate)
    }
    rows = new Map()
    headings.clear()
    list.replaceChildren()
    group.replaceChildren(group.firstElementChild)
    for (const [name, entries] of groups) {
      const option = doc.createElement('option')
      option.value = option.textContent = name
      group.append(option)
      const heading = doc.createElement('h3')
      heading.id = 'iv-door-group-' + headings.size
      heading.textContent = name
      headings.set(name, heading)
      list.append(heading)
      for (const { id, title, kind, mark } of entries) {
        const button = doc.createElement('button')
        button.type = 'button'
        button.className = 'iv-gate'
        button.dataset.gate = id
        button.tabIndex = -1
        const ref = 'iv-gate-' + rows.size
        button.innerHTML = `<span class="iv-gate-label"><strong></strong><span class="iv-reason" id="${ref}-reason"></span></span>
          <span class="iv-state" id="${ref}-state"></span><span class="iv-switch" aria-hidden="true"></span>`
        button.setAttribute('aria-label', title)
        button.setAttribute('aria-describedby', heading.id + ' ' + ref + '-state ' + ref + '-reason')
        if (mark) {
          const tag = doc.createElement('small')
          tag.className = 'iv-door-tag'
          tag.textContent = mark
          button.prepend(tag)
        }
        const terms = normalize([name, title, id, kind, mark].join(' '))
        rows.set(id, { group: name, title, kind, button, terms, paint: bindGate(button) })
        list.append(button)
      }
    }
    search.disabled = !rows.size
    group.disabled = !rows.size
    for (const button of commands) button.disabled = !rows.size
    filter()
    if (focused) reveal(visible.includes(rows.get(focused)) ? rows.get(focused).button : tabStop?.button || close)
  }

  function update(state) {
    const gates = state.gates || none
    const local = localView(state) && state.gateFocus && gates.find(gate => gate.id === state.gateFocus)
    localId = local?.id
    if (near.hidden === !!local) {
      if (!local && doc.activeElement === near) canvas.focus({ preventScroll: true })
      near.hidden = !local
    }
    if (local) showLocal(local, fraction(local))
    if (panel.hidden) return
    if (rows?.size !== gates.length || gates.some(gate => {
      const row = rows.get(gate.id)
      return !row || row.group !== gate.group || row.title !== gate.title || row.kind !== gate.kind
    })) build(gates)
    let fullyOpen = 0
    for (const gate of gates) {
      const amount = fraction(gate)
      rows.get(gate.id).paint(gate, amount)
      if (amount === 1) fullyOpen++
    }
    if (openCount !== fullyOpen || total !== gates.length) {
      count.textContent = fullyOpen + ' / ' + gates.length + ' open'
      total = gates.length
      openCount = fullyOpen
    }
  }

  function operate(id) {
    const gate = read().gates?.find(gate => gate.id === id)
    if (!gate || gate.blocked) return false
    action('gate', gate.id)
    return true
  }
  // Another finger can keep the stick moving through a doorway during a tap.
  on(near, 'pointerdown', () => { pressedId = localId })
  on(near, 'pointercancel', () => { pressedId = undefined })
  on(near, 'click', event => {
    const id = (event.detail || event.pointerType) && pressedId ? pressedId : localId
    pressedId = undefined
    const state = read()
    if (!id || id !== localId || id !== state.gateFocus || !localView(state) || state.locked) return
    if (operate(id)) canvas.focus({ preventScroll: true })
  })
  for (const button of commands) {
    on(button, 'click', () => action('isolate', button.dataset.isolate === 'true'))
  }
  on(list, 'click', event => {
    const button = event.target.closest('[data-gate]')
    if (button && !button.hidden) operate(button.dataset.gate)
  })
  on(list, 'focusin', event => setTabStop(rows.get(event.target.dataset.gate)))
  on(list, 'keydown', event => {
    const row = nextRow(event, visible, rows.get(event.target.dataset.gate))
    if (row) reveal(row.button)
  })
  on(group, 'change', filter)
  on(search, 'input', filter)
  on(search, 'keydown', event => {
    if (event.isComposing || event.metaKey || event.ctrlKey || event.altKey) return
    if (['Enter', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault()
      if (visible.length) reveal(visible.at(event.key === 'ArrowUp' ? -1 : 0).button)
    }
  })
  function reset() {
    if (!search.value && !group.value) return
    search.value = group.value = ''
    filter()
  }
  on(clear, 'click', () => {
    reset()
    search.focus({ preventScroll: true })
  })
  on(panel, 'keydown', event => {
    if (event.key !== 'Escape' || event.isComposing || !search.value) return
    event.preventDefault()
    search.value = ''
    filter()
    search.focus({ preventScroll: true })
  })
  function open() {
    const state = read()
    update(state)
    const local = localView(state) && rows.get(state.gateFocus)
    list.scrollTop = 0
    reveal(local?.button || visible[0]?.button || close)
  }
  return { open, reset, update }
}
