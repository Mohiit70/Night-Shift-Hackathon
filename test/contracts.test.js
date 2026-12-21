import test from 'node:test'
import assert from 'node:assert/strict'
import {receiptId,parseDecision} from '../nova/contracts.js'

test('receipt identifiers survive the bank response migration',()=>{
  assert.equal(receiptId({id:'old'}),'old')
  assert.equal(receiptId({id:'envelope',receipt:{id:'new'}}),'new')
})

test('invalid nested receipts fail closed',()=>{
  for (const reply of [null,{}, {receipt:{id:' '}}, {receipt:{id:123},id:'envelope'}])
    assert.throws(()=>receiptId(reply),TypeError)
})

test('only typed model decisions can authorize a refund',()=>{
  for (const approved of [true,false]){
    const expected={approved,cents:100}
    assert.deepEqual(parseDecision(JSON.stringify({...expected,extra:'ignored'})),expected)
  }
})

test('a quoted model decision is never coerced to a boolean',()=>{
  for(const approved of ['false','true',1,null,{}])
    assert.throws(()=>parseDecision(JSON.stringify({approved,cents:4500})),TypeError)
})

test('unsafe amounts and malformed JSON are rejected',()=>{
  for(const cents of [0,-1,1.5,2**53,'3'])
    assert.throws(()=>parseDecision(JSON.stringify({approved:true,cents})),TypeError)
  assert.throws(()=>parseDecision('not JSON'))
  assert.throws(()=>parseDecision('null'))
})
