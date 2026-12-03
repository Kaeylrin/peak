export function setupMobileMenus(cue) {
  let expanded

  function close(restoreFocus = false) {
    if (!expanded) return false
    const { button, menu } = expanded
    expanded = null
    menu.hidden = true
    button.setAttribute('aria-expanded', 'false')
    button.querySelector('.t-icon-swap').dataset.state = 'a'
    if (restoreFocus) button.focus({ preventScroll: true })
    return true
  }

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-mobile-menu]')
    if (button) {
      if (expanded?.button === button) {
        close(true)
        cue('tap')
        return
      }
      close()
      const menu = document.getElementById(button.getAttribute('aria-controls'))
      expanded = { button, menu }
      menu.hidden = false
      button.setAttribute('aria-expanded', 'true')
      button.querySelector('.t-icon-swap').dataset.state = 'b'
      cue('tap')
      return
    }
    if (expanded && (!expanded.menu.contains(event.target) || event.target.closest('a, button'))) close()
  }, true)
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented || !close(true)) return
    event.preventDefault()
    cue('tap')
  })
  window.addEventListener('hashchange', () => close())
  matchMedia('(max-width:820px)').addEventListener('change', () => close())
}
