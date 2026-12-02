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

  const stage = card.querySelector('.music-stage')
  const play = card.querySelector('.music-play')
  const stopButton = card.querySelector('[data-stop-music]')
  let selected = 0
  let frame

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
    stage.append(frame)
  }

  function stop() {
    frame?.remove()
    frame = null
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

  play.addEventListener('click', () => { playTrack(); frame.focus(); cue('open') })
  stopButton.addEventListener('click', () => { stop(); play.focus(); cue('close') })
  card.querySelector('[data-next-track]').addEventListener('click', () => {
    selected = (selected + 1) % tracks.length
    updateTrack()
    if (frame) playTrack()
    cue('select')
  })
  updateTrack()

  return {
    parkIfInside: (container) => { if (container.contains(card)) move(parking) },
    mount(target, timer) {
      if (!target) { stop(); move(parking); return }
      card.classList.toggle('music-panel', timer)
      move(target)
    },
    stop,
  }
}
