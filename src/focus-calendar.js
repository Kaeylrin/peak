const weeks = 16
const count = weeks * 7
const fullDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'full' })
const month = new Intl.DateTimeFormat(undefined, { month: 'short' })
const key = (date) => [date.getFullYear(), date.getMonth(), date.getDate()].join('-')

export function focusCalendar(sessions, format, escape, now = new Date()) {
  const totals = new Map()
  for (const session of sessions) {
    const day = key(new Date(session.start))
    totals.set(day, (totals.get(day) ?? 0) + session.dur)
  }
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7 - (weeks - 1) * 7, 12)
  const today = count - 7 + (now.getDay() + 6) % 7
  let previousMonth
  const cells = Array.from({ length: count }, (_, index) => {
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index, 12)
    const minutes = totals.get(key(date)) ?? 0
    const level = minutes === 0 ? 0 : minutes < 30 ? 1 : minutes < 60 ? 2 : minutes < 120 ? 3 : 4
    const label = fullDate.format(date) + ' · ' + (minutes ? format(minutes) + ' focused' : 'No focus logged')
    return index > today ? '<span class="heat-day heat-future" aria-hidden="true"></span>' :
      '<button class="heat-day" type="button" data-heat-day="'+index+'" data-level="'+level+'"' +
      (index === today ? ' tabindex="0" aria-current="date"' : ' tabindex="-1"')+' aria-label="'+escape(label)+'"></button>'
  }).join('')
  const labels = Array.from({ length: weeks }, (_, index) => {
    const start = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index * 7)
    if (start.getMonth() === previousMonth) return '<span></span>'
    previousMonth = start.getMonth()
    return '<span>'+escape(month.format(start))+'</span>'
  }).join('')
  const legend = ['0m','1–29m','30–59m','1–2h','2h+'].map((item,index)=>
    '<span><i class="heat-day" data-level="'+index+'" aria-hidden="true"></i>'+item+'</span>').join('')
  return '<section class="card glass focus-calendar" aria-labelledby="focus-calendar-title"><div class="card-head"><h2 id="focus-calendar-title">Focus calendar</h2>'+
    '<span class="muted">Last 16 weeks</span></div><div class="heat-labels" aria-hidden="true">'+labels+'</div>'+
    '<div class="heat-grid" role="group" aria-label="Daily focus. Use arrow keys to move by day or week.">'+cells+'</div>'+
    '<div class="heat-footer"><span data-heat-detail class="muted">Choose a day to see its focus time.</span>'+
    '<div class="heat-legend" aria-label="Focused time scale">'+legend+'</div></div></section>'
}

export function setupFocusCalendar(cue) {
  function highlight(button, select = false) {
    const calendar = button.closest('.focus-calendar')
    calendar.querySelector('[data-heat-detail]').textContent = button.getAttribute('aria-label')
    if (select) {
      calendar.querySelector('[data-heat-day][tabindex="0"]').tabIndex = -1
      button.tabIndex = 0
    }
  }
  for (const type of ['pointerover', 'focusin', 'click']) document.addEventListener(type, (event) => {
    const button = event.target.closest('[data-heat-day]')
    if (!button) return
    highlight(button, type !== 'pointerover')
    if (type === 'click') cue('select')
  })
  document.addEventListener('keydown', (event) => {
    const button = event.target.closest('[data-heat-day]')
    if (!button) return
    const steps = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }
    const step = steps[event.key]
    if (step === undefined) return
    event.preventDefault()
    const next = button.parentElement.querySelector('[data-heat-day="'+(+button.dataset.heatDay+step)+'"]')
    if (next) { next.focus({ preventScroll: true }); cue('wheel') }
  })
}
