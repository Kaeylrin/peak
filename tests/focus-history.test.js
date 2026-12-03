import assert from 'node:assert/strict'
import test from 'node:test'
import { filterFocusHistory, focusMonths, manualFocusRange } from '../src/workspace/focus-history.js'

test('monthly focus includes empty months and history groups timer and manual sources', () => {
  const now = new Date(2026, 11, 10, 12)
  const timer = { start: +new Date(2026, 11, 10, 8), dur: 25 }
  const manual = { start: +new Date(2026, 10, 30, 8), dur: 45, source: 'manual' }
  const sessions = [manual, timer]
  assert.deepEqual(focusMonths(sessions, now).map(({ minutes }) => minutes), [...Array(10).fill(0), 45, 25])
  assert.deepEqual(filterFocusHistory(sessions, 7, 'all', now), [timer])
  assert.deepEqual(filterFocusHistory(sessions, 30, 'manual', now), [manual])
  assert.deepEqual(filterFocusHistory(sessions, 0, 'all', now), [timer, manual])
})

test('manual logging accepts overnight focus and rejects future and overlapping time', () => {
  const now = +new Date(2026, 11, 10, 12)
  const draft = { day: '2026-12-09', startTime: '23:40', endTime: '00:10' }
  const saved = manualFocusRange(draft, [], now)
  assert.equal(saved.dur, 30)
  assert.equal(saved.end, +new Date(2026, 11, 10, 0, 10))
  assert.match(manualFocusRange(draft, [saved], now).error, /overlaps/)
  assert.equal(manualFocusRange(draft, [{ start: saved.start + 60_000, dur: 0 }], now).dur, 30)
  assert.match(manualFocusRange(draft, [], now, saved.start).error, /overlaps/)
  assert.match(manualFocusRange({ ...draft, day: '2026-12-10' }, [], now).error, /already ended/)
  assert.match(manualFocusRange({ ...draft, endTime: draft.startTime }, [], now).error, /different/)
  assert.equal(manualFocusRange({ ...draft, startTime: '22:40', endTime: '23:40' }, [saved], now).dur, 60)
})
