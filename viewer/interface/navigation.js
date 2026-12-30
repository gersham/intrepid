export const normalize = text => text.normalize('NFKD').toLowerCase()
  .replace(/[\p{M}'’]/gu, '').replace(/[\s/–-]+/g, ' ').trim()

export function reveal(button) {
  button.focus({ preventScroll: true })
  button.scrollIntoView?.({ block: 'nearest' })
}

// Navigate the displayed order, including lists narrowed by a search.
export function nextRow(event, rows, current) {
  if (!current || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
  let next
  switch (event.key) {
    case 'ArrowUp': next = rows.at(rows.indexOf(current) - 1); break
    case 'ArrowDown': next = rows[(rows.indexOf(current) + 1) % rows.length]; break
    case 'Home': next = rows[0]; break
    case 'End': next = rows.at(-1); break
    case 'PageUp':
    case 'PageDown': {
      if (!current.group) return
      const groups = [...new Set(rows.map(row => row.group))]
      const offset = event.key === 'PageUp' ? -1 : 1
      const group = groups.at((groups.indexOf(current.group) + offset) % groups.length)
      next = rows.find(row => row.group === group)
      break
    }
    default: return
  }
  event.preventDefault()
  event.stopPropagation()
  return next
}
