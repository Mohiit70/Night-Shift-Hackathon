import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {runShift} from '../engine.js'

test('Omega saves completed steps before the next stage starts', async t => {
  const dir = mkdtempSync(join(tmpdir(),'astra-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const calls = []
  const result = await runShift(dir,{
    scout:async()=>{calls.push('scout');return {ok:true}},
    verify:async()=>{
      const cp = JSON.parse(readFileSync(join(dir,'checkpoint.json'),'utf8'))
      assert.ok(cp.completedNodeIds.includes('scout'))
      calls.push('verify')
      return {ok:true}
    }
  })
  assert.deepEqual(calls,['scout','verify'])
  assert.equal(result.status,'succeeded')
})

test('a killed worker resumes without repeating the settled refund', {timeout:30000}, async t => {
  const {spawn, spawnSync} = await import('node:child_process')
  const {once} = await import('node:events')
  const dir = mkdtempSync(join(tmpdir(),'astra-kill-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const source = `
    import {runShift} from './engine.js'
    import {appendFileSync} from 'node:fs'
    const dir = process.argv[1]
    const result = await runShift(dir, {
      settle:async()=>{
        appendFileSync(dir+'/ledger','paid\\n')
        return {receipt:'R1'}
      },
      reconcile:async()=>{
        if (process.send) {
          process.send('checkpointed')
          await new Promise(done=>setTimeout(done,30000))
        }
        appendFileSync(dir+'/ledger','verified\\n')
        return {ok:true}
      }
    }, ['reconcile'])
    if (result.status !== 'succeeded') process.exitCode = 1
  `
  const args = ['--input-type=module','-e',source,dir]
  const worker = spawn(process.execPath,args,{stdio:['ignore','ignore','inherit','ipc']})
  t.after(()=>worker.kill('SIGKILL'))
  const exited = once(worker,'exit')
  const [ready] = await Promise.race([once(worker,'message'),exited])
  assert.equal(ready,'checkpointed')
  worker.kill('SIGKILL')
  assert.equal((await exited)[1],'SIGKILL')
  const resumed = spawnSync(process.execPath,args,{encoding:'utf8',timeout:15000})
  assert.equal(resumed.status,0,resumed.stderr)
  assert.equal(readFileSync(join(dir,'ledger'),'utf8'),'paid\nverified\n')
})

test('the repair receives the diagnosis, and the briefing receives both counts',async t=>{
  const {roles} = await import('../agents.js')
  const dir = mkdtempSync(join(tmpdir(),'astra-team-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const inputs = []
  const model = {id:'unit',supports:['text'],async generate({messages}){
    inputs.push(messages.at(-1).content)
    return {content:'unit diagnosis'}
  }}
  let note
  const result = await runShift(dir,{
    reproduce:()=>({tests:6,passed:4,failures:'lost receipt'}),
    diagnose:roles.diagnose,
    repair:({diagnosis})=>{note=diagnosis;return {tool:'test worker'}},
    verify:()=>({tests:6,passed:6}),
    brief:roles.brief
  },[],model)
  assert.equal(result.status,'succeeded')
  assert.equal(note,'unit diagnosis')
  assert.match(inputs[0],/lost receipt/)
  assert.match(inputs[1],/4 of 6.*6 of 6.*test worker/)
})
