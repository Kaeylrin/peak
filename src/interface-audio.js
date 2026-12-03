import { play, setEnabled, setTheme, setVolume, unlock } from 'cuelume'

const controls = 'a[href], button:not(:disabled), summary, input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [role="slider"], [role="listbox"]'
const typingFields = 'textarea:not([readonly]), input:not([type]), input:is([type="text"],[type="search"],[type="number"],[type="email"],[type="url"],[type="tel"])'
const sounds = { tap:'tap', navigate:'tap', toggle:'toggle', open:'open', close:'close', select:'select',
  success:'success', warning:'warning', error:'error', ready:'ready', wheel:'select', type:'type' }

export function setupInterfaceAudio(getSettings, isMuted) {
  setTheme('bubble')
  const syncVolume = () => setVolume((getSettings().volume ?? 46) / 100)
  syncVolume()
  let lastWheelTick = -Infinity

  function warmUp(event) {
    const { effects, sound } = getSettings()
    if (event.type === 'pointerup' && event.pointerType === 'mouse') return
    if (!isMuted() && (effects !== false || sound) && event.isTrusted && event.target.closest?.(controls)) void unlock()
  }

  // Pointer-up covers touch activation. Pointer-down gives mouse clicks a head start.
  for (const event of ['pointerdown', 'pointerup', 'keydown']) {
    document.addEventListener(event, warmUp, { capture: true, passive: true })
  }

  function cue(name) {
    if (isMuted() || getSettings().effects === false) return
    const sound = sounds[name]
    if (!sound) return
    if (name === 'wheel') {
      const now = performance.now()
      if (now - lastWheelTick < 46) return
      lastWheelTick = now
      play(sound, { volume: 0.7, emphasis: 'subtle' })
      return
    }
    if (name === 'type') play(sound, { volume: 0.55, emphasis: 'subtle' })
    else play(sound)
  }

  document.addEventListener('input', (event) => {
    if (event.isTrusted && !event.isComposing && event.target.matches(typingFields) &&
        !/composition/i.test(event.inputType ?? '') &&
        (!event.inputType || /^(insert|delete)/.test(event.inputType))) cue('type')
  })
  document.addEventListener('compositionend', (event) => {
    if (event.isTrusted && event.data && event.target.matches(typingFields)) cue('type')
  })

  return {
    cue,
    syncVolume,
    prepare: () => { if (!isMuted() && (getSettings().effects !== false || getSettings().sound)) void unlock() },
    alarm: () => { if (!isMuted() && getSettings().sound) play('attention', { emphasis: 'strong' }) },
    syncMute: () => setEnabled(!isMuted()),
  }
}
