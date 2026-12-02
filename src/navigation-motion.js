const motion = matchMedia('(prefers-reduced-motion: no-preference)')

export function revealNavigation(panel) {
  if (!panel || !motion.matches) return
  if (panel.classList.contains('t-route-enter')) {
    panel.classList.remove('t-route-enter')
    void panel.offsetWidth
  }
  panel.classList.add('t-route-enter')
}

export function setupFloatingCards() {
  const cards = document.querySelectorAll('.t-tilt')
  const pointer = matchMedia('(hover: hover) and (pointer: fine)')
  const observer = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) target.toggleAttribute('data-floating', isIntersecting)
    })
    : null

  for (const card of cards) {
    if (observer) observer.observe(card)
    else card.setAttribute('data-floating', '')
    const surface = card.querySelector('.t-tilt-card')
    card.addEventListener('pointermove', (event) => {
      if (!motion.matches || !pointer.matches || event.pointerType === 'touch') return
      const bounds = card.getBoundingClientRect()
      const x = (event.clientX - bounds.left) / bounds.width - 0.5
      const y = (event.clientY - bounds.top) / bounds.height - 0.5
      surface.style.setProperty('--tilt-rx', (-y * 9) + 'deg')
      surface.style.setProperty('--tilt-ry', (x * 9) + 'deg')
      card.classList.add('is-hover')
    })
    card.addEventListener('pointerleave', () => {
      surface.style.removeProperty('--tilt-rx')
      surface.style.removeProperty('--tilt-ry')
      card.classList.remove('is-hover')
    })
  }
}
