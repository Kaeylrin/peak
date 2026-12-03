import { mountOptionWheel } from './option-wheel.js'

const months = Array.from({ length: 12 }, (_, month) => new Intl.DateTimeFormat(undefined, { month: 'long' }).format(new Date(2024, month, 1)))
const dateLabel = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })
const timeLabel = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })
const number = (value) => String(value).padStart(2, '0')
const options = (length, start = 0, label = String) => Array.from({ length }, (_, index) => {
  const value = start + index
  return [value, label(value)]
})

export function formatWheelDate(iso) {
  const [year, month, day] = iso.split('-').map(Number)
  const date = new Date(2000, 0, 1, 12)
  date.setFullYear(year, month - 1, day)
  return dateLabel.format(date)
}

export function formatWheelTime(time) {
  const [hour, minute] = time.split(':').map(Number)
  return timeLabel.format(new Date(2000, 0, 1, hour, minute))
}

function wheel(root, column, change) {
  return mountOptionWheel(root.querySelector('[data-wheel="' + column + '"]'), change)
}

export function mountDateWheel(root, iso, cue) {
  let [year, month, day] = iso.split('-').map(Number)
  const current = new Date().getFullYear()
  const firstYear = Math.min(current - 60, year)
  const lastYear = Math.max(current + 60, year)
  const output = root.querySelector('[data-wheel-date]')
  function update() {
    const value = String(year).padStart(4, '0') + '-' + number(month) + '-' + number(day)
    output.value = formatWheelDate(value)
    output.dataset.value = value
  }
  const days = wheel(root, 'day', (value) => { day = value; update(); cue('wheel') })
  function paintDays() {
    const date = new Date(2000, 0, 1, 12)
    date.setFullYear(year, month, 0)
    const lastDay = date.getDate()
    day = Math.min(day, lastDay)
    days(options(lastDay, 1), day)
  }
  const monthWheel = wheel(root, 'month', (value) => { month = value; paintDays(); update(); cue('wheel') })
  const yearWheel = wheel(root, 'year', (value) => { year = value; paintDays(); update(); cue('wheel') })
  monthWheel(options(12, 1, (value) => months[value - 1]), month)
  yearWheel(options(lastYear - firstYear + 1, firstYear), year)
  paintDays()
  update()
}

export function mountTimeWheel(root, initial, cue) {
  const [startHour, startMinute] = initial.split(':').map(Number)
  let hour = startHour % 12 || 12, minute = startMinute, period = Math.floor(startHour / 12)
  const output = root.querySelector('[data-wheel-time]')
  function update() {
    const value = number(hour % 12 + period * 12) + ':' + number(minute)
    output.value = formatWheelTime(value)
    output.dataset.value = value
  }
  wheel(root, 'hour', (value) => { hour = value; update(); cue('wheel') })(options(12, 1), hour)
  wheel(root, 'minute', (value) => { minute = value; update(); cue('wheel') })(options(60, 0, number), minute)
  wheel(root, 'period', (value) => { period = value; update(); cue('wheel') })([[0, 'AM'], [1, 'PM']], period)
  update()
}
