const effects = new WeakMap()

export function showEmptyField(field) {
  const wrapper = field.closest('.t-input-wrap')
  if (!wrapper || field.value.trim()) return false
  wrapper.querySelector('.t-error-msg').textContent = wrapper.dataset.emptyMessage
  wrapper.classList.add('is-error')
  field.setAttribute('aria-invalid', 'true')
  field.classList.remove('is-shaking')
  void field.offsetWidth
  field.classList.add('is-shaking')
  field.focus({ preventScroll: true })
  return true
}

export function resetFieldEffects(field) {
  const wrapper = field.closest('.t-input-wrap.is-error')
  if (wrapper) {
    wrapper.classList.remove('is-error')
    wrapper.querySelector('.t-error-msg').textContent = ''
    field.removeAttribute('aria-invalid')
    field.classList.remove('is-shaking')
  }
  effects.get(field)?.()
}

function wordGlow(input, text, scrollLeft) {
  const canvas = document.createElement('canvas').getContext('2d')
  if (!canvas) return ''
  const style = getComputedStyle(input)
  canvas.font = style.font
  const color = document.documentElement.dataset.theme === 'dark' ? '255,255,255' : '0,0,0'
  const spread = Number(style.getPropertyValue('--glow-spread')) || 1.5
  let x = parseFloat(style.paddingLeft) - scrollLeft
  const layers = []
  for (const part of text.match(/\s+|\S+/g) || []) {
    const width = canvas.measureText(part).width
    if (x > input.clientWidth) break
    if (part.trim() && x + width > 0) {
      layers.push('radial-gradient(ellipse ' + Math.max(8, width * .45 * spread) +
        'px 8px at ' + (x + width / 2) + 'px 100%, rgba(' + color + ',.55), transparent)')
    }
    x += width
  }
  return layers.join(', ')
}

export function dissolveInput(input, text, scrollLeft = 0) {
  if (!input || !text || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  effects.get(input)?.()
  const field = input.closest('.t-clear')
  const style = getComputedStyle(field)
  const token = (name) => style.getPropertyValue(name).trim()
  const duration = (name) => {
    const value = token(name)
    const parsed = parseFloat(value)
    return Number.isFinite(parsed) ? Math.max(0, parsed * (value.endsWith('ms') ? 1 : 1000)) : 0
  }
  const layer = document.createElement('div')
  layer.className = 't-clear-layer'
  layer.setAttribute('aria-hidden', 'true')
  layer.innerHTML = '<span class="t-clear-mirror"></span><span class="t-clear-placeholder"></span><span class="t-clear-glow"></span>'
  const [mirror, placeholder, glow] = layer.children
  mirror.textContent = text
  mirror.style.marginLeft = -scrollLeft + 'px'
  placeholder.textContent = input.placeholder
  glow.style.backgroundImage = wordGlow(input, text, scrollLeft)
  field.append(layer)
  field.classList.add('is-clearing')
  const blur = 'blur(' + token('--clear-blur') + ')'
  const animations = [
    mirror.animate([{ opacity: 1 }, { opacity: 0, filter: blur, translate: '0 ' + token('--clear-out-fly') }],
      { duration: duration('--clear-out-dur'), easing: token('--clear-out-ease'), fill: 'both' }),
    placeholder.animate([{ opacity: 0, filter: blur, translate: '0 -' + token('--clear-in-fly') }, { opacity: 1 }],
      { duration: duration('--clear-in-dur'), easing: token('--clear-in-ease'), fill: 'both' }),
    glow.animate([{ opacity: 0 }, { opacity: Number(token('--glow-opacity')), offset: Number(token('--glow-peak-at')) }, { opacity: 0 }],
      { duration: Math.max(0, duration('--clear-dur') - duration('--glow-delay')), delay: duration('--glow-delay') }),
  ]
  const cleanup = () => {
    if (effects.get(input) !== cleanup) return
    effects.delete(input)
    animations.forEach((animation) => animation.cancel())
    layer.remove()
    field.classList.remove('is-clearing')
  }
  effects.set(input, cleanup)
  void Promise.allSettled(animations.map((animation) => animation.finished)).then(cleanup)
}
