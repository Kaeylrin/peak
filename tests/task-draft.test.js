import assert from 'node:assert/strict'
import test from 'node:test'
import { taskDraft } from '../src/workspace/task-draft.js'

test('Auto weight uses the final estimate at both thresholds', () => {
  for (const [minutes, load] of [[10, 'light'], [29, 'light'], [30, 'medium'], [59, 'medium'], [60, 'heavy'], [90, 'heavy']]) {
    assert.deepEqual(taskDraft('Review notes', String(minutes)), { title: 'Review notes', est: minutes, load })
  }
  assert.deepEqual(taskDraft('Review notes'), { title: 'Review notes', est: 30, load: 'medium' })
})

test('quick-add accepts word and combined durations while explicit controls take precedence', () => {
  assert.deepEqual(taskDraft('Reply 10 minutes'), { title: 'Reply', est: 10, load: 'light' })
  assert.deepEqual(taskDraft('Draft 1h30m'), { title: 'Draft', est: 90, load: 'heavy' })
  assert.deepEqual(taskDraft('Outline heavy 45 min'), { title: 'Outline', est: 45, load: 'heavy' })
  assert.deepEqual(taskDraft('Outline 1 hour 15 minutes heavy', '12', 'medium'),
    { title: 'Outline', est: 12, load: 'medium' })
})
