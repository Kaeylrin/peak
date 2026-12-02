export function setupTaskTooltips(page) {
  const tip = document.createElement('div')
  tip.className = 't-tt task-tooltip'
  tip.setAttribute('aria-hidden', 'true')
  document.body.append(tip)

  let activeButton
  const trigger = (element) => element.closest('button[data-tooltip]:not(:disabled)')

  function hide() {
    activeButton = null
    tip.removeAttribute('data-show')
  }

  function show(button) {
    if (button === activeButton) return
    activeButton = button
    tip.textContent = button.dataset.tooltip
    const bounds = button.getBoundingClientRect()
    const { offsetWidth: width, offsetHeight: height } = tip
    const center = bounds.left + (bounds.width - width) / 2
    const left = Math.max(8, Math.min(center, document.documentElement.clientWidth - width - 8))
    const top = bounds.top - height - 6
    tip.style.left = left + 'px'
    tip.style.top = (top >= 8 ? top : bounds.bottom + 6) + 'px'
    tip.dataset.show = 'true'
  }

  page.addEventListener('pointermove', (event) => {
    const button = trigger(event.target)
    if (event.pointerType !== 'touch' && button) show(button)
  })
  page.addEventListener('pointerout', (event) => {
    if (activeButton && activeButton.contains(event.target) && !activeButton.contains(event.relatedTarget) &&
        !activeButton.matches(':focus-visible')) hide()
  })
  page.addEventListener('focusin', (event) => {
    const button = trigger(event.target)
    if (button?.matches(':focus-visible')) show(button)
  })
  page.addEventListener('focusout', hide)
  page.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hide()
  })
  document.addEventListener('click', hide, true)
  window.addEventListener('scroll', hide, true)
  window.addEventListener('resize', hide)
  return hide
}
