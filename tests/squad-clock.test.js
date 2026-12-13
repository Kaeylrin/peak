import test from 'node:test'
import assert from 'node:assert/strict'
import { createSquadClock } from '../src/squad-clock.js'

test('estimates server time using monotonic elapsed time and half the request duration', () => {
  let elapsed=500
  const clock=createSquadClock(()=>elapsed)
  assert.equal(clock.now(),null)
  const server=Date.parse('2026-01-01T00:00:00Z')
  assert.equal(clock.sync('2026-01-01T00:00:00Z',300,500),true)
  assert.equal(clock.now(),server+100)
  elapsed=2500
  assert.equal(clock.now(),server+2100)
  assert.equal(clock.sync('invalid',2500,2600),false)
  assert.equal(clock.now(),server+2100)
})
