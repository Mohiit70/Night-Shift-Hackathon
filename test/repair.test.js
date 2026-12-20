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

test('Markdown fences preserve the same allowed patch as plain text',()=>{
  const line = 'idempotencyKey: request.requestId,'
  for (const language of ['', 'js', 'javascript']) {
    const fenced = '  ```'+language+'\r\n'+line+'  \r\n```  '
    assert.equal(candidate(source,fenced),candidate(source,line))
  }
})

test('long whitespace cannot hide unexpected text after a patch',()=>{
  const answer = 'idempotencyKey: request.requestId'+' '.repeat(100_000)+'extra'
  assert.throws(()=>candidate(source,answer),/Rejected/)
})
