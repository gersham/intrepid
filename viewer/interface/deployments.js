import { canCargo } from '../control/surface.js'
import { createPoseDisplay } from './deck.js'
import { icon } from './markup.js'

const cargo = { key: 'cargo', label: 'cargo hatches', short: 'Cargo', icon: 'cargo' }
const fittings = [
  { key: 'bunks', label: 'guest bunks', short: 'Bunks', icon: 'bunks' },
  { key: 'bridgeSeats', label: 'bridge jump seats', short: 'Seats', icon: 'seat' },
  { key: 'shopSeats', label: 'workshop crash seats', short: 'Seats', icon: 'seat' }
]

// Keep the action reversible throughout a cycle. The command determines
// the next verb. Only the model pose determines how far the part has moved.
function bindButton(button, hint) {
  const shortcut = button.getAttribute('aria-keyshortcuts')
  const long = button.querySelector('.iv-long')
  const short = button.querySelector('.iv-short')
  let lastItem, lastTarget, lastProgress, lastMoving
  return (item, active, fraction) => {
    const visible = !!item
    if (button.parentElement.hidden === visible) button.parentElement.hidden = !visible
    if (!item) {
      if (hint && !hint.hidden) hint.hidden = true
      lastItem = null
      return
    }
    if (lastItem !== item) {
      if (lastItem?.icon !== item.icon) button.firstElementChild.outerHTML = icon(item.icon)
      short.textContent = item.short
      if (hint) hint.hidden = false
    }
    if (lastItem !== item || lastTarget !== active) {
      const verb = item === cargo ? (active ? 'Close' : 'Open') : (active ? 'Stow' : 'Lower')
      const label = verb + ' ' + item.label
      button.setAttribute('aria-pressed', String(active))
      button.setAttribute('aria-label', label)
      button.title = label + ' (' + shortcut + ')'
      long.textContent = item === cargo ? verb + ' hatches' : label
      if (hint) hint.firstElementChild.textContent = label
      lastTarget = active
      lastItem = item
    }
    const moving = fraction !== Number(active)
    if (lastMoving !== moving) {
      button.setAttribute('aria-busy', String(moving))
      lastMoving = moving
    }
    if (lastProgress !== fraction) {
      button.style.setProperty('--opening', String(fraction))
      lastProgress = fraction
    }
  }
}

export function attachDeployments({ ui, tools, on, read, toggle }) {
  const pose = createPoseDisplay(ui)
  const showCargo = bindButton(tools.cargo)
  const showFitting = bindButton(tools.fitting, ui.querySelector('.iv-fitting-hint'))
  const available = (state, item) => (state.mode === 'walk' || state.mode === 'cutaway') && item.key === state.fitting
  on(tools.cargo, 'click', () => {
    if (canCargo(read())) toggle('cargo')
  })
  on(tools.fitting, 'click', () => {
    const item = fittings.find(item => available(read(), item))
    if (item) toggle(item.key)
  })

  const items = [cargo, ...fittings]
  return state => {
    pose.doors(state.gateIndex)
    let inReach = false
    for (const item of items) {
      const { key } = item
      const active = !!state[key]
      const value = state.pose?.[key]
      const fraction = item === cargo && !state.landed ? 0 :
        Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : Number(active)
      pose[key](fraction,state.gateIndex)
      if (item === cargo) showCargo(canCargo(state) ? item : null, active, fraction)
      else if (available(state, item)) {
        showFitting(item, active, fraction)
        inReach = true
      }
    }
    if (!inReach) showFitting(null)
  }
}
