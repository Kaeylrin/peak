const tracks = [
  { id: '8b3fqIBrNW0', title: 'Study beats', cover: 'study-beats.jpg' },
  { id: '3G3vzexbf64', title: 'Peaceful piano', cover: 'peaceful-piano.jpg' },
  { id: 'CBSlu_VMS9U', title: 'Jazz lo-fi', cover: 'jazz-lofi.jpg' },
]

export function createFocusMusic(icon, cue) {
  const parking = document.createElement('div')
  parking.hidden = true
  document.body.append(parking)

  const card = document.createElement('section')
  card.className = 'card glass focus-music'
  card.setAttribute('aria-labelledby', 'focus-music-title')
  card.innerHTML = '<h2 id="focus-music-title">'+icon('music',19)+' Focus Music</h2>'+
    '<div class="music-track"><label>Choose music <select data-track aria-label="Choose music"></select></label><div aria-live="polite"><strong></strong><p class="muted">Lofi Girl</p></div>'+
    '<button class="btn line sm" type="button" data-next-track aria-label="Next track">Next '+icon('next-track',13)+'</button></div>'+
    '<div class="music-stage"><button type="button" class="music-play"><img alt="" width="320" height="180">'+
    '<span aria-hidden="true">'+icon('play',24,true)+'</span></button></div>'+
    '<div class="music-links"><a target="_blank" rel="noopener noreferrer">Open in YouTube '+icon('out',14)+'</a>'+
    '<button class="linkbtn" type="button" data-stop-music hidden>Stop music</button></div>'
  parking.append(card)

  const play = card.querySelector('.music-play')
  const stopButton = card.querySelector('[data-stop-music]')
  const dock = document.createElement('aside')
  dock.className = 'focus-music-dock glass'
  dock.setAttribute('aria-label', 'Focus Music player')
  dock.hidden = true
  const handle = document.createElement('button')
  handle.type = 'button'
  handle.className = 'music-drag'
  handle.setAttribute('aria-label', 'Move music player. Drag or use arrow keys.')
  handle.title = 'Drag or use arrow keys to move'
  handle.innerHTML = icon('grip',16) + '<span>Focus Music</span>'
  const pipButton = document.createElement('button')
  pipButton.className = 'btn line sm'
  pipButton.type = 'button'
  pipButton.textContent = 'Picture-in-picture'
  pipButton.hidden = !window.documentPictureInPicture
  const dockStop = document.createElement('button')
  dockStop.className = 'btn line sm'
  dockStop.type = 'button'
  dockStop.textContent = 'Stop music'
  const controls = document.createElement('div')
  controls.className = 'actions'
  const dockNext = document.createElement('button')
  dockNext.className = 'btn line sm'
  dockNext.type = 'button'
  dockNext.textContent = 'Next'
  controls.append(dockNext, pipButton, dockStop)
  dock.append(handle, controls)
  document.body.append(dock)
  let selected = 0
  let frame
  let pip
  let opening = false
  let playbackVersion = 0

  async function openPip() {
    if (!frame || pip || opening || !window.documentPictureInPicture) return
    const version = playbackVersion
    opening = true
    try {
      const popup = await window.documentPictureInPicture.requestWindow({ width: 320, height: 150 })
      if (!frame || version !== playbackVersion) { popup.close(); return }
      pip = popup
      const body = popup.document.body
      popup.document.title = 'Peak Focus Music'
      body.style.cssText = 'margin:0;padding:18px;background:#17181b;color:#f1f1ef;font:15px system-ui'
      const heading = popup.document.createElement('strong')
      heading.textContent = tracks[selected].title + ' · Focus Music'
      body.append(heading)
      for(const [label,action] of [['Next track',nextTrack],['Stop music',stop]]){
        const button=popup.document.createElement('button')
        button.type='button'
        button.textContent=label
        button.style.cssText='display:inline-block;margin:18px 8px 0 0;padding:8px 12px;border:0;border-radius:8px;cursor:pointer'
        button.addEventListener('click',action)
        body.append(button)
      }
      popup.addEventListener('pagehide', () => { if (pip === popup) pip = null }, { once: true })
    } catch {
      // The browser can decline automatic PiP. Playback stays in the dock.
    } finally { opening = false }
  }

  function setAutomaticPiP(handler) {
    try { navigator.mediaSession?.setActionHandler('enterpictureinpicture', handler) } catch { /* Optional browser action. */ }
  }

  function playTrack() {
    frame?.remove()
    const track = tracks[selected]
    frame = document.createElement('iframe')
    frame.title = track.title + ' by Lofi Girl on YouTube'
    frame.src = 'https://www.youtube-nocookie.com/embed/' + track.id + '?autoplay=1&playsinline=1'
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
    frame.allowFullscreen = true
    frame.referrerPolicy = 'strict-origin-when-cross-origin'
    play.hidden = true
    stopButton.hidden = false
    dock.hidden = false
    handle.after(frame)
    if(pip) pip.document.querySelector('strong').textContent = track.title + ' · Focus Music'
    setAutomaticPiP(openPip)
  }

  function stop() {
    playbackVersion++
    frame?.remove()
    frame = null
    dock.hidden = true
    pip?.close()
    pip = null
    setAutomaticPiP(null)
    play.hidden = false
    stopButton.hidden = true
  }

  function updateTrack() {
    const track = tracks[selected]
    card.querySelector('.music-track strong').textContent = track.title
    card.querySelector('[data-track]').value = String(selected)
    card.querySelector('.music-links a').href = 'https://www.youtube.com/watch?v=' + track.id
    play.querySelector('img').src = import.meta.env.BASE_URL + 'music/' + track.cover
    play.setAttribute('aria-label', 'Play ' + track.title + ' by Lofi Girl')
  }

  function move(target) {
    if (card.parentNode === target) return
    if (target.moveBefore) target.moveBefore(card, null)
    else target.append(card)
  }

  let drag
  function position(left, top) {
    const maxX = Math.max(0, window.innerWidth - dock.offsetWidth)
    const maxY = Math.max(0, window.innerHeight - dock.offsetHeight)
    dock.style.left = Math.max(0, Math.min(maxX, left)) + 'px'
    dock.style.top = Math.max(0, Math.min(maxY, top)) + 'px'
    dock.style.right = 'auto'
    dock.style.bottom = 'auto'
  }
  handle.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return
    const bounds = dock.getBoundingClientRect()
    drag = { id:event.pointerId, x:event.clientX-bounds.left, y:event.clientY-bounds.top }
    handle.setPointerCapture(event.pointerId)
  })
  handle.addEventListener('pointermove', (event) => {
    if (drag?.id === event.pointerId) position(event.clientX-drag.x, event.clientY-drag.y)
  })
  handle.addEventListener('lostpointercapture', () => { drag = null })
  handle.addEventListener('keydown', (event) => {
    const direction = { ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1] }[event.key]
    if (!direction) return
    event.preventDefault()
    const bounds = dock.getBoundingClientRect()
    const step = event.shiftKey ? 40 : 10
    position(bounds.left+direction[0]*step, bounds.top+direction[1]*step)
  })
  window.addEventListener('resize', () => {
    if (!dock.hidden && dock.style.left) {
      const bounds = dock.getBoundingClientRect()
      position(bounds.left, bounds.top)
    }
  })

  play.addEventListener('click', () => { playTrack(); dockStop.focus(); cue('open') })
  pipButton.addEventListener('click', openPip)
  dockStop.addEventListener('click', stop)
  stopButton.addEventListener('click', () => { stop(); play.focus(); cue('close') })
  function nextTrack() {
    selected = (selected + 1) % tracks.length
    updateTrack()
    if (frame) playTrack()
    cue('select')
  }
  card.querySelector('[data-next-track]').addEventListener('click', nextTrack)
  dockNext.addEventListener('click', nextTrack)
  const trackSelect = card.querySelector('[data-track]')
  trackSelect.innerHTML = tracks.map((track, index) => '<option value="' + index + '">' + track.title + '</option>').join('')
  trackSelect.addEventListener('change', () => { selected = Number(trackSelect.value); updateTrack(); if (frame) playTrack(); cue('select') })
  updateTrack()

  return {
    parkIfInside: (container) => { if (container.contains(card)) move(parking) },
    mount(target, timer) {
      if (!target) {
        move(parking)
        return
      }
      card.classList.toggle('music-panel', timer)
      move(target)
    },
    stop,
  }
}
