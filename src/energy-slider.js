const labels = ['Drained', 'Low', 'Okay', 'Good', 'Sharp']
const clamp = (value) => Math.max(1, Math.min(5, value))

export function energySlider(level, action = '') {
  return '<div class="energy-slider" data-energy-value="'+level+'"'+(action?' data-energy-action="'+action+'"':'')+'>'+
    '<div class="energy-slider-value"><b>'+ (level||'') +'</b><span>'+(labels[level-1]||'Choose a level')+'</span></div>'+
    '<div class="t-mslider" style="--energy-position:'+((level||3)-1)/4+'"'+
    (action?' role="slider" tabindex="0" aria-label="Energy level" aria-valuemin="1" aria-valuemax="5" aria-valuenow="'+(level||3)+'" aria-valuetext="'+(labels[level-1]||'No check-in. Middle stop is Okay.')+'"':'')+'>'+
    '<div class="t-mslider-track"><span class="t-mslider-fill"></span><span class="t-mslider-dots"><i></i><i></i><i></i><i></i><i></i></span>'+
    '<span class="t-mslider-thumb"></span></div></div></div>'
}

export function setupEnergySliders(commit) {
  let drag
  function preview(slider, value, selected = Math.round(value)) {
    slider.style.setProperty('--energy-position', (value-1)/4)
    const readout = slider.parentElement.querySelector('.energy-slider-value')
    readout.firstElementChild.textContent = selected || ''
    readout.lastElementChild.textContent = labels[selected-1] || 'Choose a level'
  }
  function choose(slider, value, repeat = false) {
    const level = String(Math.round(clamp(value)))
    const group = slider.parentElement
    slider.classList.remove('is-grabbed')
    slider.classList.add('is-snapping')
    preview(slider, +level)
    slider.setAttribute('aria-valuenow', level)
    slider.setAttribute('aria-valuetext', labels[level-1])
    if (group.dataset.energyValue === level && !repeat) return
    group.dataset.energyValue = level
    commit(group.dataset.energyAction, level, slider)
  }
  function position(slider, x) {
    const bounds = slider.firstElementChild.getBoundingClientRect()
    const thumb = slider.querySelector('.t-mslider-thumb').offsetWidth
    return clamp(1+4*(x-bounds.left-thumb/2)/Math.max(1,bounds.width-thumb))
  }
  document.addEventListener('pointerdown', (event) => {
    const slider = event.target.closest('[data-energy-action] .t-mslider')
    if (!slider || event.button !== 0 || !event.isPrimary) return
    slider.setPointerCapture(event.pointerId)
    slider.focus({ preventScroll: true })
    slider.classList.remove('is-snapping')
    slider.classList.add('is-grabbed')
    drag = { slider, id:event.pointerId }
    preview(slider, position(slider, event.clientX))
  })
  document.addEventListener('pointermove', (event) => {
    if (drag?.id === event.pointerId) preview(drag.slider, position(drag.slider, event.clientX))
  })
  document.addEventListener('pointerup', (event) => {
    if (drag?.id !== event.pointerId) return
    const { slider } = drag
    drag = null
    choose(slider, position(slider, event.clientX), true)
  })
  document.addEventListener('pointercancel', (event) => {
    if (drag?.id !== event.pointerId) return
    const { slider } = drag
    drag = null
    const selected = +slider.parentElement.dataset.energyValue
    slider.classList.remove('is-grabbed')
    preview(slider, selected || 3, selected)
  })
  document.addEventListener('keydown', (event) => {
    const slider = event.target.closest('[data-energy-action] .t-mslider')
    if (!slider) return
    const current = +slider.getAttribute('aria-valuenow')
    const keys = { ArrowLeft:current-1, ArrowDown:current-1, ArrowRight:current+1, ArrowUp:current+1, Home:1, End:5, Enter:current, ' ':current }
    if (!Object.hasOwn(keys,event.key)) return
    event.preventDefault()
    choose(slider, keys[event.key], event.key==='Enter'||event.key===' ')
  })
}
