export function localSlot(date) {
  const shifted = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return shifted.toISOString().slice(0, 16)
}

export function validSlot(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false
  const date = new Date(value + 'Z')
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 16) === value
}

export function dateFromSlot(value) {
  if (!validSlot(value)) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) || localSlot(date) !== value ? null : date
}

export function hourlyEnergy(log) {
  const readings = Array.from({ length: 24 }, () => [])
  const latest = new Map()
  for (const entry of log) {
    const date = new Date(entry.at)
    const key = localSlot(date).slice(0, 13)
    if (!latest.has(key) || latest.get(key).at < entry.at) latest.set(key, entry)
  }
  for (const { at, level } of latest.values()) readings[new Date(at).getHours()].push(level)
  return readings.map((levels) => levels.length ? levels.reduce((sum, level) => sum + level, 0) / levels.length : null)
}

export function suggestedSlot({ load, est }, day, averages, tasks, now = new Date()) {
  const blocked = tasks.filter((task) => !task.done && task.slot).map((task) => {
    const start = new Date(task.slot).getTime()
    return { start, end: start + task.est * 60_000 }
  })
  const target = { heavy: 5, medium: 3, light: 1 }[load]
  return averages.map((level, hour) => ({ level, hour }))
    .filter(({ level }) => level !== null && (load !== 'heavy' || level >= 3))
    .sort((a, b) => Math.abs(a.level - target) - Math.abs(b.level - target) || a.hour - b.hour)
    .map(({ hour }) => day + 'T' + String(hour).padStart(2, '0') + ':00')
    .find((slot) => {
      const start = dateFromSlot(slot)?.getTime()
      const end = start + est * 60_000
      return start >= now.getTime() && blocked.every((task) => end <= task.start || start >= task.end)
    }) ?? null
}
