import test from 'node:test'
import assert from 'node:assert/strict'
import {refund} from '../nova/refund.js'

const first = {requestId:'r1', orderId:'o1', cents:4500}
function bank(dropResponse = false) {
  const ledger = []
  const keys = new Map()
  async function issue(payment) {
    const {idempotencyKey:key, orderId, cents} = payment
    if (key && keys.has(key)) return keys.get(key)
    const receipt = {id:ledger.length+1, orderId, cents}
    ledger.push(receipt)
    if (key) keys.set(key,receipt)
    if (dropResponse && ledger.length === 1)
      throw Object.assign(new Error('Receipt lost after commit'), {code:'ETIMEDOUT'})
    return receipt
  }
  return {ledger, issue}
}

test('a lost receipt must not cause a second payment', async () => {
  const {ledger, issue} = bank(true)
  const result = await refund(first, issue)
  assert.equal(ledger.length,1)
  assert.deepEqual(result,{id:1,orderId:'o1',cents:4500})
})

test('concurrent redelivery returns the original receipt', async () => {
  const {ledger, issue} = bank()
  const results = await Promise.all([refund(first,issue), refund({...first},issue)])
  assert.equal(ledger.length,1)
  assert.deepEqual(results,[ledger[0],ledger[0]])
})

test('two partial refunds on the same order are distinct', async () => {
  const {ledger, issue} = bank()
  await refund(first,issue)
  await refund({...first, requestId:'r2'},issue)
  assert.deepEqual(ledger.map(entry=>entry.cents),[4500,4500])
})

test('permanent errors are never retried', async () => {
  let calls = 0
  await assert.rejects(refund(first,async()=>{calls++;throw new Error('Declined')}),/Declined/)
  assert.equal(calls,1)
})

test('invalid inputs are rejected before touching the ledger', async () => {
  const {ledger, issue} = bank()
  for (const change of [{requestId:' '}, {requestId:null}, {cents:-1}, {cents:1.2}])
    await assert.rejects(refund({...first,...change},issue))
  assert.deepEqual(ledger,[])
})

test('persistent timeouts have a finite retry budget', async () => {
  let calls = 0
  await assert.rejects(refund(first,async()=>{
    if (++calls > 2) throw new Error('retry budget exhausted')
    throw Object.assign(new Error('timeout'),{code:'ETIMEDOUT'})
  }),/timeout/)
  assert.equal(calls,2)
})
