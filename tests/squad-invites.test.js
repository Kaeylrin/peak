import test from 'node:test'
import assert from 'node:assert/strict'
import { parseSquadInvite } from '../src/squad-invites.js'

test('accepts links, legacy tokens, and six-character invite codes', () => {
  const token = '12345678-1234-1234-1234-123456789abc'
  assert.deepEqual(parseSquadInvite('https://peak.example/#squad?invite='+token), {type:'token',value:token})
  assert.deepEqual(parseSquadInvite(token), {type:'token',value:token})
  for (const code of ['PEAK-ABCDEF', 'PEAK-123456', 'peak-a1b2c3']) {
    assert.deepEqual(parseSquadInvite(' '+code+' '), {type:'code',value:code.toUpperCase()})
  }
  for (const value of ['PEAK-ABC', 'PEAK-ABCDEF7', 'PEAK-AB CD1', '']) assert.equal(parseSquadInvite(value), null)
})
