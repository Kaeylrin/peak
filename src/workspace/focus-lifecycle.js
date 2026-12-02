export function moveParkedNotes(state, nextId) {
  for (const title of state.active.notes) {
    state.tasks.push({ id: nextId(), title, load: 'light', est: 10, planned: false, done: false, actual: 0 })
  }
  state.active.notes = []
}

export function stopOrphanedTimer(state, nextId) {
  const timer = state.active
  if (!timer?.taskId || state.tasks.some((task) => task.id === timer.taskId)) return false

  if (timer.phase === 'focus' || timer.phase === 'check') moveParkedNotes(state, nextId)
  if (timer.phase === 'break') {
    const session = state.sessions.find((record) => record.id === timer.recordId)
    if (session?.cooldown === 'offered') session.cooldown = 'skipped'
  }
  state.active = null
  return true
}
