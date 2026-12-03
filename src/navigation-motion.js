const motion = matchMedia('(prefers-reduced-motion: no-preference)')
const indicatorPositions = new WeakMap()

// The Transitions.dev tab pill follows the actual navigation item on either axis.
export function slideNavigation(container, active, animate = true) {
  const previous = indicatorPositions.get(container)
  let pill = container.querySelector(':scope > .t-tabs-pill')
  if (!pill) {
    pill = document.createElement('span')
    pill.className = 't-tabs-pill'
    pill.setAttribute('aria-hidden', 'true')
    container.prepend(pill)
  }
  pill.hidden = !active || !active.offsetWidth
  if (pill.hidden) { indicatorPositions.delete(container); return }
  const next = {transform:'translate('+active.offsetLeft+'px,'+active.offsetTop+'px)', width:active.offsetWidth+'px', height:active.offsetHeight+'px'}
  for (const animation of pill.getAnimations()) animation.cancel()
  Object.assign(pill.style,next)
  if (previous && previous.transform !== next.transform && animate && motion.matches) {
    pill.animate([previous,next],{duration:250,easing:'cubic-bezier(0.22, 1, 0.36, 1)'})
  }
  indicatorPositions.set(container,next)
}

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
      if(event.target.closest('.t-mslider,input,textarea'))return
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
