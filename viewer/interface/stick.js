// The stick and the canvas can own different fingers. Either can go down first.
export function attachStick(stick, on, send) {
  const knob = stick.firstElementChild
  const doc = stick.ownerDocument
  let pointer = null
  let cx, cy, travel, x = 0, z = 0

  function move(event) {
    if (pointer !== event.pointerId) return
    event.preventDefault()
    event.stopPropagation()
    const dx = event.clientX - cx
    const dz = event.clientY - cy
    const distance = Math.hypot(dx, dz)
    const force = Math.min(1, Math.max(0, (distance / travel - .1) / .9))
    const nextX = force ? dx / distance * force : 0
    const nextZ = force ? dz / distance * force : 0
    if (nextX === x && nextZ === z) return
    x = nextX
    z = nextZ
    knob.style.transform = `translate(${x * travel}px,${z * travel}px)`
    send([x, z])
  }

  function release(event) {
    if (pointer === null || (event?.pointerId != null && event.pointerId !== pointer)) return
    const id = pointer
    pointer = null
    if (stick.hasPointerCapture?.(id)) stick.releasePointerCapture(id)
    stick.classList.remove('iv-engaged')
    knob.style.transform = ''
    x = z = 0
    send([0, 0])
  }

  on(stick, 'pointerdown', event => {
    if (pointer !== null || event.button !== 0) return
    const bounds = stick.getBoundingClientRect()
    if (!bounds.width) return
    pointer = event.pointerId
    cx = bounds.left + bounds.width / 2
    cy = bounds.top + bounds.height / 2
    travel = bounds.width * .325
    stick.setPointerCapture(pointer)
    stick.classList.add('iv-engaged')
    move(event)
  })
  on(stick, 'pointermove', move)
  on(stick, 'pointerup', release)
  on(stick, 'pointercancel', release)
  on(stick, 'lostpointercapture', release)
  on(doc.defaultView, 'blur', release)
  on(doc.defaultView, 'resize', release)
  on(doc, 'visibilitychange', release)
  return release
}

// Keep horizontal navigation on the view label. A swipe that ends on the
// button can also generate a click, which must not reopen the picker.
export function attachViewSwipe(button, on, open, step) {
  const caption = button.querySelector('.iv-caption')
  let finger = null
  let dragged = false
  let startX, startY

  function reset() {
    if (finger === null) return
    const id = finger
    finger = null
    if (button.hasPointerCapture?.(id)) button.releasePointerCapture(id)
    caption.style.transform = ''
    delete button.dataset.swipe
  }

  function direction(event) {
    const dx = event.clientX - startX
    const dy = event.clientY - startY
    if (Math.hypot(dx, dy) > 10) dragged = true
    return Math.abs(dx) >= 40 && Math.abs(dx) >= 1.7 * Math.abs(dy) ? -Math.sign(dx) : 0
  }

  on(button, 'pointerdown', event => {
    if (finger !== null) return
    dragged = false
    if (event.pointerType !== 'touch' || event.button !== 0) return
    finger = event.pointerId
    startX = event.clientX
    startY = event.clientY
    button.setPointerCapture?.(finger)
  })
  on(button, 'pointermove', event => {
    if (event.pointerId !== finger) return
    const delta = direction(event)
    if (!dragged) return
    const offset = Math.max(-10, Math.min(10, (event.clientX - startX) / 5))
    caption.style.transform = `translateX(${offset}px)`
    if (delta) button.dataset.swipe = delta > 0 ? 'next' : 'prev'
    else delete button.dataset.swipe
  })
  on(button, 'pointerup', event => {
    if (event.pointerId !== finger) return
    const delta = direction(event)
    reset()
    if (delta) step(delta)
  })
  for (const type of ['pointercancel', 'lostpointercapture']) {
    on(button, type, event => { if (event.pointerId === finger) reset() })
  }
  on(button, 'click', event => {
    const suppress = dragged && (event.pointerType === 'touch' || event.detail > 0)
    dragged = false
    if (!suppress) open()
  })
  on(button.ownerDocument.defaultView, 'blur', reset)
  return reset
}
