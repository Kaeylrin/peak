export function setupTaskReorder(commit, cue) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let drag
  let pending

  document.addEventListener('pointerdown', (event) => {
    const handle = event.target.closest('[data-reorder-handle]')
    if (drag && !drag.item.isConnected) drag = null
    if (!handle || event.button !== 0 || drag) return
    if (pending) { pending(); return }
    const item = handle.closest('.t-reorder-item')
    const list = item.parentElement
    const rows = [...list.children]
    const from = rows.indexOf(item)
    const offsets = rows.map((row) => ({ top: row.offsetTop, height: row.offsetHeight }))
    const gap = parseFloat(getComputedStyle(list).rowGap) || 0
    drag = { item, list, rows, from, to: from, offsets, gap, id: event.pointerId, y: event.clientY, scroll: window.scrollY }
    handle.setPointerCapture(event.pointerId)
    item.classList.add('is-dragging')
    cue('tap')
  })

  document.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return
    const { item, rows, from, offsets, gap } = drag
    const dy = event.clientY - drag.y + window.scrollY - drag.scroll
    const center = offsets[from].top + offsets[from].height / 2 + dy
    item.style.setProperty('--dy', dy + 'px')
    let to = from
    for (const [index, size] of offsets.entries()) {
      const threshold = size.top + size.height / 2
      if (dy > 0 && index > from && center >= threshold) to = index
      if (dy < 0 && index < from && center <= threshold) { to = index; break }
    }
    if (to === drag.to) return
    drag.to = to
    const step = offsets[from].height + gap
    rows.forEach((row, index) => {
      if (index === from) return
      const shift = from < index && index <= to ? -step : to <= index && index < from ? step : 0
      row.style.transform = shift ? 'translateY(' + shift + 'px)' : ''
    })
    cue('wheel')
  })

  function release(event) {
    if (drag?.id !== event.pointerId) return
    const { item, list, offsets, from, to, rows } = drag
    drag = null
    const dropped = event.type === 'pointerup' && item.isConnected
    const rest = offsets[to].top - offsets[from].top + (to > from ? offsets[to].height - offsets[from].height : 0)
    item.classList.remove('is-dragging')
    let timer
    const run = () => {
      clearTimeout(timer)
      pending = null
      for (const row of rows) {
        row.style.removeProperty('transform')
        row.style.removeProperty('--dy')
        row.style.removeProperty('--rest')
      }
      item.classList.remove('is-settling')
      if (dropped && from !== to && list.isConnected) commit(rows.map((row) => row.dataset.reorderId), from, to)
    }
    if (!dropped || reduce.matches) { run(); return }
    item.style.setProperty('--rest', rest + 'px')
    item.classList.add('is-settling')
    const duration = parseFloat(getComputedStyle(item).getPropertyValue('--reorder-drop')) || 260
    pending = run
    timer = setTimeout(run, duration)
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) document.addEventListener(event, release)
}
