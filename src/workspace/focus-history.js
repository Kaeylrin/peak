import { dateFromSlot, localSlot } from './energy.js'

const monthKey = (date) => date.getFullYear() * 12 + date.getMonth()

export function focusMonths(sessions, now = new Date()) {
  const months = Array.from({ length: 12 }, (_, index) => ({
    date: new Date(now.getFullYear(), now.getMonth() - 11 + index, 1),
    minutes: 0,
  }))
  const byMonth = new Map(months.map((month) => [monthKey(month.date), month]))
  for (const session of sessions) {
    const month = byMonth.get(monthKey(new Date(session.start)))
    if (month) month.minutes += session.dur
  }
  return months
}

export function filterFocusHistory(sessions, days, source, now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1))
  return sessions.filter((session) => (!days || session.start >= +start) &&
    (source === 'all' || source === (session.source ?? 'timer')))
    .sort((a, b) => b.start - a.start)
}

export function manualFocusRange({ day, startTime, endTime }, sessions, now = Date.now(), activeStart = null) {
  const start = dateFromSlot(day + 'T' + startTime)
  if (!start || startTime === endTime) return { error: 'Choose valid, different start and end times.' }
  const endDay = new Date(start)
  if (endTime < startTime) endDay.setDate(endDay.getDate() + 1)
  const end = dateFromSlot(localSlot(endDay).slice(0, 10) + 'T' + endTime)
  if (!end || +end <= +start) return { error: 'Choose a valid end time.' }
  if (+end > now) return { error: 'Choose a session that has already ended.' }
  const overlaps = sessions.some((session) => {
    const recordedEnd = session.end ?? session.start + session.dur * 60_000
    return recordedEnd > session.start && +start < recordedEnd && +end > session.start
  })
  if (overlaps || (activeStart !== null && +end > activeStart)) {
    return { error: 'This time overlaps another focus session.' }
  }
  return { start: +start, end: +end, dur: Math.round((end - start) / 60_000) }
}
