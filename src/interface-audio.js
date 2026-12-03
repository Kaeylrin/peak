import { play, setEnabled, setTheme, setVolume, unlock } from 'cuelume'

const controls = 'a[href], button:not(:disabled), summary, input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [role="slider"], [role="listbox"]'

export function setupInterfaceAudio(getSettings, isMuted) {
  setTheme('bubble')
  setVolume(0.46)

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
    if (name === 'type') play(name, { volume: 0.55, emphasis: 'subtle' })
    else play(name)
  }

  document.addEventListener('input', (event) => {
    if (event.isTrusted && !event.isComposing && event.target.matches('[data-typing-sound]') &&
        !/composition/i.test(event.inputType ?? '') &&
        /^(insert|delete)/.test(event.inputType ?? '')) cue('type')
  })
  document.addEventListener('compositionend', (event) => {
    if (event.isTrusted && event.data && event.target.matches('[data-typing-sound]')) cue('type')
  })

  return {
    cue,
    prepare: () => { if (!isMuted() && (getSettings().effects !== false || getSettings().sound)) void unlock() },
    alarm: () => { if (!isMuted() && getSettings().sound) play('attention', { emphasis: 'strong' }) },
    syncMute: () => setEnabled(!isMuted()),
  }
}
