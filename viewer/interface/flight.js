// Mouse, keyboard and multi-touch all send the same continuous axes.
export function attachFlight({ ui, on, action, canvas, closePanel, locations, resetStick }) {
  const find = selector => ui.querySelector(selector)
  const panel = find('.iv-seating')
  const seat = find('.iv-sit')
  const sitLabel = seat.querySelector('b')
  const bridge = find('.iv-stations')
  const title = find('.iv-seat-name')
  const pilot = find('.iv-pilot')
  const chase = find('[data-tool="chase"]')
  const choose = find('.iv-choose-sky')
  const axes = find('.iv-flight')
  const horizon = find('.iv-attitude i')
  const readouts = [...axes.querySelectorAll('output')]
  const reset = find('[data-tool="reset"]')
  const resetTitle = reset.title, resetLabel = reset.getAttribute('aria-label')
  const win = ui.ownerDocument.defaultView
  const active = new Map()
  const focus = () => canvas.focus({ preventScroll: true })
  const enter = (command, id) => {
    closePanel()
    resetStick()
    action(command, id)
    focus()
  }
  on(chase, 'click', () => enter('chase'))
  on(pilot, 'click', () => enter('pilot'))
  on(seat, 'click', () => enter('seat'))
  on(choose, 'click', locations)
  on(bridge, 'change', () => enter('seat', bridge.value))
  function release(button) {
    if (!active.delete(button)) return
    action('flight', [button.dataset.steer, false])
    button.classList.remove('iv-held')
  }
  function cancel() {
    for (const button of active.keys()) release(button)
  }
  for (const button of axes.querySelectorAll('[data-steer]')) {
    function engage(id) {
      if (active.has(button)) return
      active.set(button, id)
      action('flight', [button.dataset.steer, true])
      button.classList.add('iv-held')
    }
    on(button, 'pointerdown', event => {
      if (event.button !== 0) return
      event.preventDefault()
      button.setPointerCapture?.(event.pointerId)
      engage(event.pointerId)
    })
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      on(button, type, event => {
        if (active.get(button) === event.pointerId) release(button)
      })
    }
    on(button, 'keydown', event => {
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault()
        if (!event.repeat) engage(event.key)
      }
    })
    on(button, 'keyup', event => {
      if (active.get(button) === event.key) release(button)
    })
    on(button, 'blur', () => release(button))
  }
  on(win, 'blur', cancel)
  on(ui.ownerDocument, 'visibilitychange', cancel)
  let lastSeat, lastFocus, lastGround, lastChase
  const sign = value => (value > 0 ? '+' : '') + value + '°'
  const write = (output, value) => {
    if (output.textContent !== value) output.textContent = value
  }
  function update(state) {
    const here = state.seat, nearby = state.seatFocus
    const sitting = !!here
    if (lastChase !== !!state.chase) {
      lastChase = !!state.chase
      const label = lastChase ? 'In seat' : 'Chase'
      chase.title = label + ' (Y)'
      chase.setAttribute('aria-label', label)
      chase.setAttribute('aria-pressed', String(lastChase))
      chase.querySelector('.iv-long').textContent = label
      chase.querySelector('.iv-short').textContent = label
    }
    if (here !== lastSeat || nearby !== lastFocus || lastGround !== state.landed) {
      if (here !== lastSeat || lastGround !== state.landed) cancel()
      lastSeat = here
      lastFocus = nearby
      lastGround = state.landed
      ui.classList.toggle('iv-seated', sitting)
      pilot.setAttribute('aria-pressed', String(sitting))
      chase.hidden = !here || !!here.pod || !!state.landed
      panel.hidden = !here && !nearby
      bridge.hidden = !here?.station
      if (here?.station) bridge.value = here.id
      title.hidden = !here || !!here.station
      title.textContent = here?.title ?? ''
      choose.hidden = !here || !!here.pod || !state.landed
      axes.hidden = !here || !!here.pod || state.landed
      sitLabel.textContent = here ? 'Stand' : 'Sit · ' + (nearby?.title ?? '')
      reset.title = sitting ? 'Reset heading and view (R)' : resetTitle
      reset.setAttribute('aria-label', sitting ? 'Reset heading and view' : resetLabel)
    }
    if (here && !here.pod && state.instruments && !state.landed) {
      const { pitch, bank, heading } = state.instruments
      write(readouts[0], sign(pitch))
      write(readouts[1], String(heading).padStart(3, '0') + '°')
      write(readouts[2], sign(bank))
      horizon.style.transform = 'rotate(' + -bank + 'deg) translateY(' + Math.max(-16, Math.min(16, pitch * .44)) + 'px)'
    }
  }
  return { update, cancel }
}
