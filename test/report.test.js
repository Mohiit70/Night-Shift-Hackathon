import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {summarize,markdown} from '../report.js'

test('a green event alone cannot certify a refund repair', t=>{
  const dir=mkdtempSync(join(tmpdir(),'astra-report-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const verify={stage:'verify',status:'completed',time:new Date().toISOString()}
  writeFileSync(join(dir,'events.jsonl'),JSON.stringify(verify)+'\n{"stage":')
  assert.equal(summarize(dir).status,'incomplete')
  writeFileSync(join(dir,'after.tap'),'# tests 6\n# pass 4\n# fail 2\n')
  assert.equal(summarize(dir).status,'failed')
  writeFileSync(join(dir,'after.tap'),'# tests 6\n# pass 6\n# fail 0\n')
  assert.equal(summarize(dir).status,'verified')
  assert.match(markdown(summarize(dir)),/6 passed/)
})
