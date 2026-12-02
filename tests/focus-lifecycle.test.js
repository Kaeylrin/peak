import assert from 'node:assert/strict'
import test from 'node:test'
import { stopOrphanedTimer } from '../src/workspace/focus-lifecycle.js'

test('a deleted focus task stops its timer and sends parked thoughts to Backlog once', () => {
  const state = { active: { taskId: 'deleted', phase: 'focus', notes: ['Check budget'] }, tasks: [], sessions: [] }
  const id = () => 'parked'
  assert.equal(stopOrphanedTimer(state, id), true)
  assert.equal(state.active, null)
  assert.deepEqual(state.tasks, [{ id: 'parked', title: 'Check budget', est: 10, load: 'light', planned: false, done: false, actual: 0 }])
  assert.equal(stopOrphanedTimer(state, id), false)
})

test('stopping an orphaned cooldown keeps history and records an unfinished break as skipped', () => {
  const session = { id: 'saved', cooldown: 'offered', dur: 25 }
  const state = { active: { taskId: 'deleted', phase: 'break', recordId: 'saved', notes: [] }, tasks: [], sessions: [session] }
  assert.equal(stopOrphanedTimer(state), true)
  assert.equal(state.active, null)
  assert.deepEqual(state.sessions, [{ id: 'saved', cooldown: 'skipped', dur: 25 }])
})

test('timers for existing tasks and standalone timers stay active', () => {
  for (const taskId of ['kept', null]) {
    const active = { taskId, phase: 'focus', notes: [] }
    const state = { active, tasks: [{ id: 'kept' }], sessions: [] }
    assert.equal(stopOrphanedTimer(state), false)
    assert.equal(state.active, active)
  }
})
