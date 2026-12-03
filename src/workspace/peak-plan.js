import { validSlot } from './energy.js'

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const isText = (value) => typeof value === 'string'
const isBoolean = (value) => typeof value === 'boolean'
const isTime = (value) => Number.isSafeInteger(value) && value >= 0 && value <= 8.64e15
const isLoad = (value) => ['light', 'medium', 'heavy'].includes(value)
const isLevel = (value) => Number.isInteger(value) && value >= 0 && value <= 5
const isId = (value) => isText(value) && value.length > 0
const optional = (value, validate) => value === undefined || validate(value)
const entriesMatch = (value, validate) => isObject(value) &&
  Object.entries(value).every(([key, item]) => /^\d{4}-\d{2}-\d{2}$/.test(key) && validate(item))

function taskIsValid(task) {
  return isObject(task) && isId(task.id) && isText(task.title) && Boolean(task.title.trim()) &&
    isLoad(task.load) && isTime(task.est) && task.est >= 1 && task.est <= 1440 &&
    isBoolean(task.planned) && isBoolean(task.done) && isTime(task.actual) &&
    (task.doneAt === null || optional(task.doneAt, isTime)) && optional(task.note, isText) &&
    (task.slot === null || optional(task.slot, validSlot))
}

function sessionIsValid(session) {
  return isObject(session) && isId(session.id) && isText(session.taskTitle) &&
    isTime(session.start) && isTime(session.planned) && isTime(session.dur) &&
    isTime(session.distractions) && ['done', 'progress', 'gave-up'].includes(session.result) &&
    optional(session.note, isText) && optional(session.returned, isBoolean) &&
    optional(session.end, (end) => isTime(end) && end >= session.start) &&
    optional(session.source, (source) => source === 'manual' || source === 'timer') &&
    (session.source !== 'manual' || (session.end > session.start && session.dur > 0)) &&
    optional(session.cooldown, (value) => ['offered', 'skipped', 'completed', 'returned'].includes(value))
}

function capturesAreValid(captures) {
  return Array.isArray(captures) && captures.every((capture) => isObject(capture) &&
    isId(capture.id) && isText(capture.text) && capture.text.length <= 4000 &&
    optional(capture.title, (title) => isText(title) && title.length <= 120) &&
    optional(capture.standalone, isBoolean) &&
    (capture.title!==undefined || Boolean(capture.text.trim()))) &&
    new Set(captures.map(({ id }) => id)).size === captures.length
}

function timerIsValid(timer) {
  return timer === null || (isObject(timer) && isText(timer.title) &&
    (timer.taskId === null || isId(timer.taskId)) &&
    ['focus', 'check', 'break', 'breakdone'].includes(timer.phase) &&
    ['totalMs', 'remainingMs', 'startedAt', 'endAt', 'distractions', 'loggedMin']
      .every((field) => isTime(timer[field])) &&
    isBoolean(timer.paused) && isBoolean(timer.ending) && isBoolean(timer.reasonStep) &&
    Array.isArray(timer.notes) && timer.notes.every(isText) && isLevel(timer.energy) &&
    optional(timer.recordId, isId) && optional(timer.note, isText))
}

export function parsePeakBackup(raw) {
  const state = JSON.parse(raw)
  if (!isObject(state) || state.v !== 2 ||
      !Array.isArray(state.tasks) || !state.tasks.every(taskIsValid) ||
      new Set(state.tasks.map(({ id }) => id)).size !== state.tasks.length ||
      !optional(state.captures, capturesAreValid) ||
      !Array.isArray(state.sessions) || !state.sessions.every(sessionIsValid) ||
      !Array.isArray(state.habits) || !state.habits.every((habit) => isObject(habit) &&
        isId(habit.id) && isText(habit.name) && entriesMatch(habit.days, isBoolean)) ||
      !entriesMatch(state.energy, isLevel) || !entriesMatch(state.closed, isBoolean) ||
      !optional(state.energyLog, (log) => Array.isArray(log) && log.every((entry) =>
        isObject(entry) && isTime(entry.at) && entry.at <= 253402300799999 && isLevel(entry.level) && entry.level > 0)) ||
      !entriesMatch(state.notes, isText) || !timerIsValid(state.active) ||
      !isObject(state.settings) || ![15, 25, 50, 90].includes(state.settings.focus) ||
      ![5, 10, 15].includes(state.settings.brk) ||
      ![120, 180, 240, 300, 360, 420, 480, 600].includes(state.settings.capacity) ||
      !isBoolean(state.settings.sound) || !optional(state.settings.effects, isBoolean) ||
      !optional(state.settings.volume, (value) => Number.isInteger(value) && value >= 0 && value <= 100) || !isBoolean(state.sample) ||
      !['today', 'backlog', 'notes', 'review', 'pipeline', 'energy-map', 'squad', 'profile'].includes(state.view) ||
      !['all', 'light', 'medium', 'heavy'].includes(state.filter || 'all')) {
    throw new Error('This file is not a supported Peak backup.')
  }
  return state
}

function normalizeDay(key) {
  return key.split('-').map((part) => part.padStart(2, '0')).join('-')
}

function localDay(timestamp) {
  const date = new Date(timestamp)
  return normalizeDay([date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-'))
}

export function migrateWorkspace(legacy, plan, now = Date.now()) {
  const history = Array.isArray(legacy.history) ? legacy.history : []
  const energyLog = Array.isArray(legacy.energyLog) ? legacy.energyLog : []
  const activity = new Map()

  for (const record of history) {
    const duration = Math.max(0, Math.round((record.completedAt - record.startedAt) / 60_000))
    if (!isTime(record.startedAt) || !isTime(duration) || !isId(record.id) || !isText(record.title)) continue
    const previous = activity.get(record.taskId) ?? { minutes: 0, last: 0 }
    activity.set(record.taskId, { minutes: previous.minutes + duration, last: Math.max(previous.last, record.completedAt) })
    plan.sessions.push({
      id: record.id, taskId: record.taskId, taskTitle: record.title, start: record.startedAt,
      planned: duration, dur: duration, distractions: 0, result: 'progress', energy: record.energy,
      ...(isText(record.note) ? { note: record.note } : {}),
      ...(['offered', 'completed', 'skipped'].includes(record.cooldown) ? { cooldown: record.cooldown } : {}),
    })
  }

  const tasks = Array.isArray(legacy.tasks) ? legacy.tasks : []
  plan.tasks = tasks.filter((task) => isObject(task) && isId(task.id) && isText(task.title) &&
    Boolean(task.title.trim()) && isTime(task.minutes) && task.minutes >= 1 && task.minutes <= 1440)
    .map((task) => {
      const logged = activity.get(task.id)
      const load = String(task.load).toLowerCase()
      return {
        id: task.id, title: task.title, group: task.group, icon: task.icon,
        note: isText(task.note) ? task.note : '', load: isLoad(load) ? load : 'medium',
        est: task.minutes, actual: logged?.minutes ?? 0, planned: true,
        done: Boolean(task.done), doneAt: task.done ? logged?.last ?? now : null,
      }
    })

  plan.energyLog = [];
  for (const { at, level } of energyLog) {
    if (isTime(at) && isLevel(level) && level > 0) {
      plan.energy[localDay(at)] = level
      plan.energyLog.push({ at, level })
    }
  }
  if (!energyLog.length && isLevel(legacy.energy)) plan.energy[localDay(now)] = legacy.energy
  plan.habits = [['water', 'Drink water'], ['walk', 'Take a short walk']].map(([id, name]) => {
    const days = Object.fromEntries(Object.entries(legacy.checks ?? {})
      .filter(([key, checks]) => /^\d{4}-\d{1,2}-\d{1,2}$/.test(key) && Array.isArray(checks) && checks.includes(id))
      .map(([key]) => [normalizeDay(key), true]))
    return { id, name, days }
  })

  const active = legacy.session
  if (active?.kind === 'focus' || active?.kind === 'cooldown') {
    const record = active.kind === 'cooldown' ? plan.sessions.find(({ id }) => id === active.id) : null
    const taskId = active.taskId ?? record?.taskId
    const task = plan.tasks.find(({ id }) => id === taskId)
    const phase = active.kind === 'focus' ? 'focus' : 'break'
    const remainingMs = isTime(active.endsAt) ? Math.max(0, active.endsAt - now) : Number(active.remaining) * 1000
    const startedAt = isTime(active.startedAt) ? active.startedAt : now
    if (isTime(remainingMs)) plan.active = {
      taskId: isId(taskId) ? taskId : null, title: task?.title ?? history.at(-1)?.title ?? 'Focus session',
      phase, totalMs: Math.max(remainingMs, phase === 'break' ? 300_000 : (task?.est ?? 25) * 60_000),
      remainingMs, endAt: active.endsAt ?? now + remainingMs, startedAt,
      paused: !active.endsAt && Boolean(active.paused || phase === 'break'),
      distractions: 0, notes: [], energy: isLevel(active.energy) ? active.energy : 0,
      ending: false, reasonStep: false, loggedMin: phase === 'break' ? plan.sessions.at(-1)?.dur ?? 0 : 0,
      ...(record ? { recordId: record.id } : {}),
    }
  }
  return plan
}
