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
    '<div class="music-track"><div aria-live="polite"><strong></strong><p class="muted">Lofi Girl</p></div>'+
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
  controls.append(pipButton, dockStop)
  dock.append(controls)
  document.body.append(dock)
  let selected = 0
  let frame
  let pip
  let opening = false

  async function openPip() {
    if (!frame || pip || opening || !window.documentPictureInPicture) return
    opening = true
    try {
      const popup = await window.documentPictureInPicture.requestWindow({ width: 320, height: 150 })
      if (!frame) { popup.close(); return }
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
    dock.prepend(frame)
    dock.hidden = false
    if(pip) pip.document.querySelector('strong').textContent = track.title + ' · Focus Music'
    setAutomaticPiP(openPip)
  }

  function stop() {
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
    card.querySelector('.music-links a').href = 'https://www.youtube.com/watch?v=' + track.id
    play.querySelector('img').src = import.meta.env.BASE_URL + 'music/' + track.cover
    play.setAttribute('aria-label', 'Play ' + track.title + ' by Lofi Girl')
  }

  function move(target) {
    if (card.parentNode === target) return
    if (target.moveBefore) target.moveBefore(card, null)
    else target.append(card)
  }

  play.addEventListener('click', () => { playTrack(); dockStop.focus(); cue('open') })
  pipButton.addEventListener('click', openPip)
  dockStop.addEventListener('click', stop)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && navigator.userActivation?.isActive) void openPip()
  })
  stopButton.addEventListener('click', () => { stop(); play.focus(); cue('close') })
  function nextTrack() {
    selected = (selected + 1) % tracks.length
    updateTrack()
    if (frame) playTrack()
    cue('select')
  }
  card.querySelector('[data-next-track]').addEventListener('click', nextTrack)
  updateTrack()

  return {
    parkIfInside: (container) => { if (container.contains(card)) move(parking) },
    mount(target, timer) {
      if (!target) {
        move(parking)
        if (navigator.userActivation?.isActive) void openPip()
        return
      }
      card.classList.toggle('music-panel', timer)
      move(target)
    },
    stop,
  }
}
