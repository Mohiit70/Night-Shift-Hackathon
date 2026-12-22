import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {audit} from '../scripts/audit.js'
import {candidate} from '../repair.js'
import {scenario} from '../scenarios.js'
import {summarize,markdown} from '../report.js'

test('audit the submitted batch and replay each recorded Tirion choice',()=>{
  const file='runs/night-1797945923740.jsonl'
  const result=audit(file)
  assert.equal(result.approved,13)
  assert.equal(result.sha,'1da82d2a5e2a42fc2015f24ac94ee6a6192601a6')
  const rows=readFileSync(file,'utf8').trim().split('\n').map(JSON.parse)
  for (let i=1;i<rows.length-1;i+=2) {
    const {id,scenario:name}=rows[i]
    const dir='runs/'+id
    const read=fileName=>readFileSync(dir+'/'+fileName,'utf8')
    const spec=scenario(name)
    const source=readFileSync(spec.source,'utf8')
    const broken=source.replace(spec.target,spec.broken)
    assert.deepEqual(JSON.parse(read('mission.json')),{name,sha:result.sha})
    assert.equal(candidate(broken,read('repair.txt'),spec),source)
    const report=summarize(dir)
    assert.deepEqual(report.before,rows[i+1].before)
    assert.deepEqual(report.after,rows[i+1].after)
    assert.equal(markdown(report),read('morning.md'))
  }
})
