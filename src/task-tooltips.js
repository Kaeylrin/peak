export function setupTaskTooltips(scope = document) {
  const tip = document.createElement('div')
  tip.className = 't-tt task-tooltip'
  tip.setAttribute('aria-hidden', 'true')
  document.body.append(tip)

  let activeButton
  const trigger = (element) => element.closest('[data-tooltip],a.brand[aria-label],button:is(.icon-btn,.tool,.t-toggle,.note-format,.cb)[aria-label]')

  function hide() {
    activeButton = null
    tip.removeAttribute('data-show')
  }

  function show(button) {
    if (button === activeButton || button.disabled) return
    activeButton = button
    tip.textContent = button.dataset.tooltip || button.title || button.getAttribute('aria-label')
    button.removeAttribute('title')
    const container = button.closest('dialog[open]') || document.body
    if(tip.parentElement!==container)container.append(tip)
    const bounds = button.getBoundingClientRect()
    const { offsetWidth: width, offsetHeight: height } = tip
    const center = bounds.left + (bounds.width - width) / 2
    const left = Math.max(8, Math.min(center, document.documentElement.clientWidth - width - 8))
    const top = bounds.top - height - 6
    tip.style.left = left + 'px'
    tip.style.top = (top >= 8 ? top : bounds.bottom + 6) + 'px'
    tip.dataset.show = 'true'
  }

  scope.addEventListener('pointermove', (event) => {
    const button = trigger(event.target)
    if (event.pointerType !== 'touch' && button) show(button)
  })
  scope.addEventListener('pointerout', (event) => {
    if (activeButton && activeButton.contains(event.target) && !activeButton.contains(event.relatedTarget) &&
        !activeButton.matches(':focus-visible')) hide()
  })
  scope.addEventListener('focusin', (event) => {
    const button = trigger(event.target)
    if (button?.matches(':focus-visible')) show(button)
  })
  scope.addEventListener('focusout', hide)
  scope.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hide()
  })
  document.addEventListener('click', hide, true)
  window.addEventListener('scroll', hide, true)
  window.addEventListener('resize', hide)
  return hide
}
