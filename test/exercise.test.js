import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {scout,checks} from '../exercise.js'

test('an order-based key hides valid partial refunds and fails verification', t=>{
  const dir = mkdtempSync('.exercise-')
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  scout(dir)
  assert.deepEqual(checks(dir,'before'),{tests:6,passed:4})
  const file = join(dir,'nova/refund.js')
  const broken = readFileSync(file,'utf8')
  writeFileSync(file,broken.replace('/* ASTRA_KEY */','idempotencyKey: request.orderId,'))
  assert.throws(()=>checks(dir,'after'),/Repair rejected/)
  assert.match(readFileSync(join(dir,'after.tap'),'utf8'),/not ok 3 - two partial refunds/)
  writeFileSync(join(dir,'test/refund.test.js'),'')
  assert.throws(()=>checks(dir,'after'),/Test suite changed/)
})
