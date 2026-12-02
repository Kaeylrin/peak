import assert from 'node:assert/strict'
import test from 'node:test'
import { dateFromSlot, hourlyEnergy, suggestedSlot, validSlot } from '../src/workspace/energy.js'

test('energy averages use one reading per local hour per day', () => {
  const log = [
    { at: new Date(2026, 11, 1, 9, 40).getTime(), level: 5 },
    { at: new Date(2026, 11, 1, 9, 10).getTime(), level: 1 },
    { at: new Date(2026, 11, 2, 9, 20).getTime(), level: 3 },
  ]
  const averages = hourlyEnergy(log)
  assert.equal(averages[9], 4)
  assert.equal(averages[8], null)
})

test('slot suggestions skip elapsed time, low-energy hours for Heavy work, and conflicts', () => {
  const averages = Array(24).fill(null)
  averages[8] = 5
  averages[9] = 2
  averages[10] = 5
  averages[11] = 4
  const tasks = [{ slot: '2026-12-02T09:45', est: 60, done: false }]
  const now = new Date(2026, 11, 2, 8, 30)
  assert.equal(suggestedSlot({ load: 'heavy', est: 30 }, '2026-12-02', averages, tasks, now), '2026-12-02T11:00')
  assert.equal(suggestedSlot({ load: 'light', est: 30 }, '2026-12-02', averages, tasks, now), '2026-12-02T09:00')
  assert.equal(suggestedSlot({ load: 'heavy', est: 30 }, '2026-12-02', Array(24).fill(2), [], now), null)
})

test('calendar input rejects nonexistent dates and preserves valid local slots', () => {
  assert.equal(validSlot('2026-02-30T09:00'), false)
  assert.equal(dateFromSlot('2026-12-02T09:30').getHours(), 9)
})
