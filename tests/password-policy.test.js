import test from 'node:test'
import assert from 'node:assert/strict'
import { validNewPassword } from '../src/password-policy.js'

test('new passwords require length and each character group', () => {
  assert.equal(validNewPassword('ValidPass12!'), true)
  for (const password of ['Short1!a', 'validpassword1!', 'VALIDPASSWORD1!', 'ValidPassword!!', 'ValidPassword12', 'ValidPass12😀']) {
    assert.equal(validNewPassword(password), false)
  }
  assert.equal(validNewPassword('ValidPass12\\'), true)
})
