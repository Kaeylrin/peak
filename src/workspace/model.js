export const storageKey = 'peak-workspace'
export const loads = { Light: 1, Medium: 3, Heavy: 4 }
export const cooldownSeconds = 300

export function emptyWorkspace() {
  return { version: 1, tasks: [], energy: null, energyLog: [], checks: {}, session: null, history: [], needsCheckIn: true }
}

function readJSON(storage, key, fallback) {
  try {
    return JSON.parse(storage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}

export function readWorkspace(storage) {
  const saved = readJSON(storage, storageKey, null)
  if (saved?.version === 1) return saved

  return {
    ...emptyWorkspace(),
    tasks: readJSON(storage, 'peak-tasks', []),
    energy: readJSON(storage, 'peak-energy', null),
    checks: readJSON(storage, 'peak-processes', {}),
  }
}

export function matchingTasks(tasks, energy) {
  return tasks.filter((task) => !task.done && loads[task.load] <= energy)
    .sort((first, second) => loads[second.load] - loads[first.load])
}

export function secondsLeft(session, timestamp) {
  return session.endsAt ? Math.max(0, Math.ceil((session.endsAt - timestamp) / 1000)) : session.remaining
}

export function settleSession(workspace, timestamp) {
  const { session, history, tasks } = workspace
  if (!session?.endsAt || session.endsAt > timestamp) return workspace

  if (session.kind === 'focus') {
    const task = tasks.find(({ id }) => id === session.taskId)
    const record = {
      id: session.id, taskId: session.taskId, title: task?.title ?? session.title, load: session.load,
      energy: session.energy, note: task?.note ?? '', startedAt: session.startedAt, completedAt: session.endsAt,
      cooldown: 'offered',
    }
    return {
      ...workspace,
      needsCheckIn: true,
      session: { id: session.id, kind: 'cooldown', remaining: cooldownSeconds },
      history: [...history, record],
    }
  }

  return {
    ...workspace,
    session: null,
    history: history.map((record) => record.id === session.id ? { ...record, cooldown: 'completed' } : record),
  }
}

export function endSession(workspace, timestamp) {
  const current = settleSession(workspace, timestamp)
  if (!current.session) return current
  return {
    ...current,
    session: null,
    history: current.session.kind === 'cooldown'
      ? current.history.map((record) => record.id === current.session.id ? { ...record, cooldown: 'skipped' } : record)
      : current.history,
  }
}

export function toggleSession(workspace, timestamp) {
  const settled = settleSession(workspace, timestamp)
  if (settled !== workspace) return settled

  const active = workspace.session
  if (active?.endsAt) {
    return { ...workspace, session: { ...active, endsAt: null, remaining: secondsLeft(active, timestamp), paused: true } }
  }
  if (active) {
    return { ...workspace, session: { ...active, endsAt: timestamp + active.remaining * 1000, paused: false } }
  }
  if (workspace.needsCheckIn) return workspace

  const task = matchingTasks(workspace.tasks, workspace.energy)[0]
  if (!task) return workspace
  return {
    ...workspace,
    session: {
      id: crypto.randomUUID(), kind: 'focus', taskId: task.id, title: task.title, load: task.load,
      energy: workspace.energy, startedAt: timestamp, endsAt: timestamp + task.minutes * 60_000,
    },
  }
}
