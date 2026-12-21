import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync,readFileSync} from 'node:fs'
import {scout,checks} from '../exercise.js'
import {verifyWithRetry} from '../retry.js'
import {repair} from '../repair.js'

function sandbox(t){
  const dir=mkdtempSync('.retry-')
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  scout(dir)
  checks(dir,'before')
  writeFileSync(dir+'/repair.txt','idempotencyKey: request.orderId,')
  return dir
}

test('reject an order-wide patch and repair only once with the failed test',async t=>{
  const dir=sandbox(t)
  await repair(dir)
  const records=[]
  const result=await verifyWithRetry(dir,{
    check:checks,record:(...args)=>records.push(args),
    async repair(path,args){
      assert.match(args.diagnosis,/two partial refunds/)
      assert.match(args.diagnosis,/orderId/)
      assert.equal(args.retry,true)
      writeFileSync(path+'/retry.txt','idempotencyKey: request.requestId,')
      await repair(path,args)
    }
  })
  assert.equal(result.passed,6)
  assert.deepEqual(records.map(r=>r[1]),['started','completed'])
  assert.match(readFileSync(dir+'/rejected.json','utf8'),/orderId/)
})

test('a second bad patch stops without another model call',async t=>{
  const dir=sandbox(t)
  await repair(dir)
  let attempts=0
  await assert.rejects(verifyWithRetry(dir,{check:checks,record:()=>{},repair:()=>{attempts++}}),/Repair rejected/)
  assert.equal(attempts,1)
})

test('never retry a modified verifier',async t=>{
  const dir=sandbox(t)
  writeFileSync(dir+'/test/refund.test.js','')
  await assert.rejects(verifyWithRetry(dir,{check:checks,record:()=>{},repair:()=>assert.fail()}),/suite changed/)
})

test('restart uses the saved rejection and cached second response',async t=>{
  const dir=sandbox(t)
  await repair(dir)
  const record=()=>{}
  await assert.rejects(verifyWithRetry(dir,{check:checks,record,repair:()=>{
    writeFileSync(dir+'/retry.txt','idempotencyKey:request.requestId')
    throw new Error('interrupted')
  }}),/interrupted/)
  const evidence=readFileSync(dir+'/rejected.json','utf8')
  let count=0
  const result=await verifyWithRetry(dir,{record,repair,check:(...args)=>{
    count++
    return checks(...args)
  }})
  assert.equal(count,1)
  assert.equal(result.passed,6)
  assert.equal(readFileSync(dir+'/rejected.json','utf8'),evidence)
  assert.deepEqual(readFileSync(dir+'/nova/refund.js'),readFileSync('nova/refund.js'))
})

test('a retry cannot reapply a rejected edit using an equivalent letter',async t=>{
  const dir=sandbox(t)
  await repair(dir)
  writeFileSync(dir+'/retry.txt','A')
  await assert.rejects(verifyWithRetry(dir,{check:checks,record:()=>{},repair}),/repeated/)
  assert.match(readFileSync(dir+'/after.tap','utf8'),/not ok 3/)
})
