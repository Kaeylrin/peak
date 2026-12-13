import test from 'node:test'
import assert from 'node:assert/strict'
import { accountErrorMessage } from '../src/auth-errors.js'

test('confirmation email rate limits provide useful next steps', () => {
  for (const error of [{code:'over_email_send_rate_limit'}, {message:'email rate limit exceeded'}]) {
    assert.match(accountErrorMessage(error), /wait.*inbox/i)
  }
  assert.equal(accountErrorMessage({message:'Invalid login credentials'}), 'Invalid login credentials')
})
