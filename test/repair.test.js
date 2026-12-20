import test from 'node:test'
import assert from 'node:assert/strict'
import {candidate} from '../repair.js'

const source = 'const payment = { /* ASTRA_KEY */ }'
test('Tirion can select one field without supplying executable code',()=>{
  const valid = 'idempotencyKey: request.requestId'
  assert.equal(candidate(source,valid),'const payment = { '+valid+', }')
  for (const text of ['','idempotencyKey: request.unknown',valid+', extra: 1',valid+'()'])
    assert.throws(()=>candidate(source,text),/Rejected/)
  assert.throws(()=>candidate('no placeholder',valid),/Missing/)
})
