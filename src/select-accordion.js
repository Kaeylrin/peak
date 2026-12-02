export function setupSelectAccordions(cue) {
  const instances = new WeakMap()
  let open = null

  function setOpen(instance, expanded) {
    instance.root.dataset.open = String(expanded)
    instance.trigger.setAttribute('aria-expanded', String(expanded))
    instance.panel.inert = !expanded
    open = expanded ? instance : null
  }

  function activate(instance, option) {
    const { select, trigger } = instance
    const changed = select.value !== option.dataset.value
    setOpen(instance, false)
    cue('select')
    if (changed) {
      select.value = option.dataset.value
      sync(select)
      select.dispatchEvent(new Event('change', { bubbles: true }))
    }
    document.getElementById(trigger.id)?.focus({ preventScroll: true })
  }

  function sync(select) {
    const instance = instances.get(select)
    if (!instance) return
    const text = select.selectedOptions[0]?.textContent ?? ''
    instance.value.textContent = text
    instance.trigger.setAttribute('aria-label', select.getAttribute('aria-label') + ' · ' + text)
    for (const choice of instance.options.children) {
      choice.setAttribute('aria-pressed', String(choice.dataset.value === select.value))
    }
  }

  function enhance(scope) {
    for (const select of scope.querySelectorAll('select[data-accordion-select]')) {
      if (instances.has(select)) continue
      const root = document.createElement('div')
      root.className = 't-acc t-select'
      root.dataset.open = 'false'
      root.innerHTML = '<button type="button" class="t-acc-head" aria-expanded="false"><span class="t-select-value"></span>'+
        '<span class="t-acc-chevron" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 6.5L8 10.5L12 6.5"/></svg></span></button>'+
        '<div class="t-acc-panel" inert><div class="t-acc-panel-inner"><div class="t-select-options" role="group"></div></div></div>'
      const [trigger, panel] = root.children
      const value = trigger.firstElementChild
      const options = panel.querySelector('.t-select-options')
      const instance = { select, root, trigger, value, panel, options }
      trigger.id = select.id + '-trigger'
      panel.id = select.id + '-options'
      options.setAttribute('aria-label', select.getAttribute('aria-label'))
      trigger.setAttribute('aria-controls', panel.id)
      trigger.autofocus = select.autofocus
      select.autofocus = false
      select.hidden = true
      select.after(root)
      instances.set(select, instance)
      for (const item of select.options) {
        const option = document.createElement('button')
        option.type = 'button'
        option.dataset.value = item.value
        option.textContent = item.textContent
        option.disabled = item.disabled
        options.append(option)
      }
      sync(select)
      select.addEventListener('change', () => sync(select))
      trigger.addEventListener('click', () => {
        const expanded = open !== instance
        if (open && open !== instance) setOpen(open, false)
        setOpen(instance, expanded)
        cue(expanded ? 'open' : 'close')
      })
      options.addEventListener('click', (event) => {
        const choice = event.target.closest('button:not(:disabled)')
        if (choice) activate(instance, choice)
      })
      root.addEventListener('keydown', (event) => {
        if ((event.key === 'Enter' || event.key === ' ') && open === instance && options.contains(event.target)) {
          event.preventDefault()
          activate(instance, event.target)
          return
        }
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
        if (open !== instance) {
          if (event.key === 'Home' || event.key === 'End') return
          if (open) setOpen(open, false)
          setOpen(instance, true)
          cue('open')
        }
        const items = [...options.querySelectorAll('button:not(:disabled)')]
        if (!items.length) return
        const index = items.indexOf(document.activeElement)
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 :
          index < 0 ? (event.key === 'ArrowDown' ? 0 : items.length - 1) :
            (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
        event.preventDefault()
        items[next].focus()
      })
    }
  }

  document.addEventListener('click', (event) => {
    if (open && !open.root.contains(event.target)) setOpen(open, false)
  }, true)
  document.addEventListener('focusin', (event) => {
    if (open && !open.root.contains(event.target)) setOpen(open, false)
  })
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !open?.root.isConnected) return
    const instance = open
    event.preventDefault()
    event.stopPropagation()
    setOpen(instance, false)
    instance.trigger.focus({ preventScroll: true })
    cue('close')
  }, true)

  return { enhance, sync }
}
