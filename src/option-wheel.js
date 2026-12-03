const reduced = matchMedia('(prefers-reduced-motion: reduce)')

export function mountOptionWheel(pane, change) {
  let value, target, drag, dragged = false
  function position(choice) {
    return choice.offsetTop - (pane.clientHeight - choice.offsetHeight) / 2
  }
  function select(choice, behavior) {
    const next = Number(choice.dataset.value)
    if (value !== next) {
      pane.querySelector('[aria-selected="true"]')?.setAttribute('aria-selected', 'false')
      choice.setAttribute('aria-selected', 'true')
      pane.setAttribute('aria-activedescendant', choice.id)
      value = next
      change(value)
    }
    if (behavior) {
      target = position(choice)
      pane.scrollTo({ top: target, behavior })
    }
  }
  function centered() {
    const row = pane.firstElementChild
    const index = Math.round(pane.scrollTop / row.offsetHeight)
    return pane.children[Math.min(pane.children.length - 1, Math.max(0, index))]
  }
  const smooth = () => reduced.matches ? 'instant' : 'smooth'
  pane.addEventListener('scroll', () => {
    if (!pane.isConnected) return
    if (target !== undefined) {
      if (Math.abs(target - pane.scrollTop) < 2) target = undefined
      return
    }
    select(centered())
  }, { passive: true })
  pane.addEventListener('wheel', () => { target = undefined }, { passive: true })
  pane.addEventListener('pointerdown', (event) => {
    target = undefined
    dragged = false
    if (event.pointerType === 'mouse' && event.button === 0) {
      event.preventDefault()
      pane.focus({ preventScroll: true })
      const listeners = new AbortController()
      drag = { id: event.pointerId, y: event.clientY, top: pane.scrollTop, listeners }
      const { signal } = listeners
      window.addEventListener('pointermove', move, { signal })
      window.addEventListener('pointerup', release, { signal })
      window.addEventListener('pointercancel', release, { signal })
      window.addEventListener('blur', release, { signal })
    }
  })
  function move(event) {
    if (drag?.id !== event.pointerId) return
    if (!pane.isConnected) { release(event); return }
    const dy = drag.y - event.clientY
    if (!dragged && Math.abs(dy) < 5) return
    if (!dragged) {
      dragged = true
      pane.dataset.dragging = ''
    }
    pane.scrollTop = drag.top + dy
  }
  function release(event) {
    if (!drag || (event.type !== 'blur' && drag.id !== event.pointerId)) return
    drag.listeners.abort()
    drag = undefined
    if (!dragged) return
    if (!pane.isConnected) return
    const choice = centered()
    delete pane.dataset.dragging
    select(choice, smooth())
  }
  pane.addEventListener('click', (event) => {
    if (dragged) { dragged = false; return }
    const choice = event.target.closest('[data-value]')
    if (choice) select(choice, smooth())
  })
  pane.addEventListener('keydown', (event) => {
    const selected = pane.querySelector('[aria-selected="true"]')
    const rows = [...pane.children]
    const index = rows.indexOf(selected)
    const keys = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: rows.length - 1, PageUp: index - 5, PageDown: index + 5 }
    if (!Object.hasOwn(keys, event.key)) return
    event.preventDefault()
    select(rows[Math.max(0, Math.min(rows.length - 1, keys[event.key]))], smooth())
  })
  return function paint(options, selected) {
    pane.replaceChildren(...options.map(([key, label]) => {
      const row = document.createElement('div')
      row.id = 'wheel-' + pane.dataset.wheel + '-' + key
      row.dataset.value = key
      row.setAttribute('role', 'option')
      row.setAttribute('aria-selected', String(key === selected))
      row.textContent = label
      return row
    }))
    value = selected
    const choice = pane.querySelector('[aria-selected="true"]')
    pane.setAttribute('aria-activedescendant', choice.id)
    target = position(choice)
    pane.scrollTo({ top: target, behavior: 'instant' })
  }
}
