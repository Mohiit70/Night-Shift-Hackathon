import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {scout,checks} from '../exercise.js'

test('an order-based key hides valid partial refunds and fails verification', t=>{
  const dir = mkdtempSync('.exercise-')
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  scout(dir)
  assert.equal(checks(dir,'before').passed,4)
  const file = join(dir,'nova/refund.js')
  const broken = readFileSync(file,'utf8')
  writeFileSync(file,broken.replace('/* ASTRA_KEY */','idempotencyKey: request.orderId,'))
  assert.throws(()=>checks(dir,'after'),/Repair rejected/)
  assert.match(readFileSync(join(dir,'after.tap'),'utf8'),/not ok 3 - two partial refunds/)
  writeFileSync(join(dir,'test/refund.test.js'),'')
  assert.throws(()=>checks(dir,'after'),/Test suite changed/)
})

for (const [name,baseline] of [['receipt',3], ['decision',4]]) {
  test(name+' injects a specific regression and rejects unapproved expressions',async t=>{
    const {scenario} = await import('../scenarios.js')
    const {candidate} = await import('../repair.js')
    const spec = scenario(name)
    const dir = mkdtempSync('.exercise-')
    t.after(()=>rmSync(dir,{recursive:true,force:true}))
    scout(dir,spec)
    assert.equal(checks(dir,'before',spec).passed,baseline)
    const source = readFileSync(join(dir,'broken.js'),'utf8')
    assert.throws(()=>candidate(source,'process.exit()',spec),/Rejected/)
    const fixed = candidate(source,spec.target,spec)
    assert.equal(fixed,readFileSync(spec.source,'utf8'))
    writeFileSync(join(dir,spec.source),fixed)
    assert.equal(checks(dir,'after',spec).passed,spec.tests)
  })
}
