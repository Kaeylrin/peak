import { loads } from './model.js'

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const isText = (value) => typeof value === 'string'
const isTime = (value) => Number.isSafeInteger(value) && value >= 0
const isLevel = (value) => Number.isInteger(value) && value >= 1 && value <= 5
const isLoad = (value) => Object.hasOwn(loads, value)
const hasId = (value) => isObject(value) && isText(value.id) && value.id.length > 0

function isTask(task) {
  return hasId(task) && isText(task.title) && Boolean(task.title.trim()) && isText(task.group) &&
    isLoad(task.load) && Number.isInteger(task.minutes) && task.minutes >= 1 && task.minutes <= 180 &&
    isText(task.icon) && (task.note === undefined || isText(task.note)) &&
    (task.done === undefined || typeof task.done === 'boolean')
}

function isSession(session, tasks) {
  if (session === null) return true
  if (!hasId(session)) return false
  const hasTimer = isTime(session.endsAt) || (session.endsAt == null && isTime(session.remaining))
  if (!hasTimer) return false
  if (session.kind === 'cooldown') return true
  return session.kind === 'focus' && tasks.some((task) => task.id === session.taskId) &&
    isTime(session.startedAt) && isText(session.title) && isLevel(session.energy) && isLoad(session.load)
}

function isRecord(record) {
  return hasId(record) && isText(record.taskId) && isText(record.title) && isText(record.note) &&
    isLevel(record.energy) && isLoad(record.load) && isTime(record.startedAt) && isTime(record.completedAt) &&
    ['offered', 'skipped', 'completed'].includes(record.cooldown)
}

export function parseBackup(raw) {
  const value = JSON.parse(raw)
  if (!isObject(value) || value.version !== 1 || !Array.isArray(value.tasks) || !value.tasks.every(isTask) ||
    new Set(value.tasks.map((task) => task.id)).size !== value.tasks.length ||
    !(value.energy === null || isLevel(value.energy)) || !Array.isArray(value.energyLog) ||
    !value.energyLog.every((entry) => isObject(entry) && isLevel(entry.level) && isTime(entry.at)) ||
    !isObject(value.checks) || !Object.values(value.checks).every((checks) =>
      Array.isArray(checks) && new Set(checks).size === checks.length && checks.every((id) => ['water', 'walk'].includes(id))) ||
    !isSession(value.session, value.tasks) || !Array.isArray(value.history) || !value.history.every(isRecord) ||
    typeof value.needsCheckIn !== 'boolean') {
    throw new Error('This file is not a supported Peak backup.')
  }
  return value
}

export function downloadBackup(workspace) {
  const blob = new Blob([JSON.stringify(workspace, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `peak-backup-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
