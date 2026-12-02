import assert from 'node:assert/strict'
import test from 'node:test'
import { parseBackup } from '../src/workspace/backup.js'
import { emptyWorkspace, matchingTasks, readWorkspace, settleSession, toggleSession } from '../src/workspace/model.js'

const task = { id: 'task', title: 'Finish the brief', group: 'School', load: 'Light', minutes: 1, icon: 'file', note: 'Wrap up' }

test('fresh workspaces are empty and earlier saved tasks and checks are retained', () => {
  assert.deepEqual(readWorkspace({ getItem: () => null }), emptyWorkspace())

  const storage = new Map([
    ['peak-tasks', JSON.stringify([task])],
    ['peak-energy', '2'],
    ['peak-processes', JSON.stringify({ '2026-12-1': ['water'] })],
  ])
  const migrated = readWorkspace(storageAdapter(storage))
  assert.deepEqual(migrated.tasks, [task])
  assert.equal(migrated.energy, 2)
  assert.deepEqual(migrated.checks, { '2026-12-1': ['water'] })
})

test('matching favors the highest load the current check-in can handle', () => {
  const medium = { ...task, id: 'medium', load: 'Medium' }
  const heavy = { ...task, id: 'heavy', load: 'Heavy' }
  const completed = { ...medium, id: 'done', done: true }
  const tasks = [task, completed, medium, heavy]
  assert.deepEqual(matchingTasks(tasks, 2), [task])
  assert.deepEqual(matchingTasks(tasks, 3), [medium, task])
  assert.deepEqual(matchingTasks(tasks, 5), [heavy, medium, task])
})

test('a paused timer resumes after restore and records focus and cooldown once', () => {
  const start = 1_000_000
  const workspace = { ...emptyWorkspace(), tasks: [task], energy: 2, needsCheckIn: false }
  const started = toggleSession(workspace, start)
  const paused = toggleSession(started, start + 10_000)
  assert.equal(paused.session.remaining, 50)
  assert.equal(paused.session.endsAt, null)

  const restored = parseBackup(JSON.stringify(paused))
  const resumed = toggleSession(restored, start + 70_000)
  const completed = settleSession(resumed, start + 120_000)
  assert.equal(completed.history.length, 1)
  assert.equal(completed.history[0].note, task.note)
  assert.equal(completed.session.kind, 'cooldown')
  assert.equal(completed.needsCheckIn, true)
  assert.equal(settleSession(completed, start + 130_000), completed)

  const breakStarted = toggleSession(completed, start + 150_000)
  const breakEnded = settleSession(breakStarted, start + 450_000)
  assert.equal(breakEnded.session, null)
  assert.equal(breakEnded.history[0].cooldown, 'completed')
  assert.equal(toggleSession(breakEnded, start + 500_000), breakEnded)
  assert.deepEqual(parseBackup(JSON.stringify(breakEnded)), breakEnded)
})

test('backup validation rejects tasks with invalid durations or duplicate IDs', () => {
  const workspace = emptyWorkspace()
  assert.throws(() => parseBackup(JSON.stringify({ ...workspace, tasks: [{ ...task, minutes: -5 }] })))
  assert.throws(() => parseBackup(JSON.stringify({ ...workspace, tasks: [task, task] })))
})

function storageAdapter(storage) {
  return { getItem: (key) => storage.get(key) ?? null }
}
