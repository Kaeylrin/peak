const durationSuffix = /\s+((?:\d+(?:\.\d+)?\s*(?:minutes?|mins?|m|hours?|hrs?|h)\s*)+)$/i
const weightSuffix = /\s+(heavy|medium|light)$/i

export function taskDraft(text, minutes = '', weight = '') {
  let title = text.trim()
  let typedMinutes
  let typedWeight
  for (let suffix = 0; suffix < 2; suffix++) {
    const effort = !typedWeight && title.match(weightSuffix)
    const duration = typedMinutes === undefined && title.match(durationSuffix)
    if (effort) {
      typedWeight = effort[1].toLowerCase()
      title = title.slice(0, effort.index).trimEnd()
    } else if (duration) {
      typedMinutes = [...duration[1].matchAll(/(\d+(?:\.\d+)?)\s*([hm])/gi)]
        .reduce((total, [, amount, unit]) => total + Number(amount) * (unit.toLowerCase() === 'h' ? 60 : 1), 0)
      title = title.slice(0, duration.index).trimEnd()
    } else {
      break
    }
  }

  const estimate = minutes === '' ? typedMinutes ?? 30 : Number(minutes)
  const est = Math.min(1440, Math.max(1, Math.round(estimate)))
  const load = weight || typedWeight || (est >= 60 ? 'heavy' : est >= 30 ? 'medium' : 'light')
  return { title, est, load }
}
