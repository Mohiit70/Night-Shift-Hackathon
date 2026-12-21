import {appendFileSync, mkdirSync, writeFileSync} from 'node:fs'
import {setTimeout as sleep} from 'node:timers/promises'
import {shift} from './shift.js'
import {summarize,markdown} from './report.js'
import {verifyRevision} from './scripts/gate.js'

// Every cycle uses a fresh sandbox and independently checks the published source.
const sha = process.argv[2]
await verifyRevision(sha)
const batch = 'night-'+Date.now()
mkdirSync('.astra',{recursive:true})
const log = (event,extra={})=>{
  const row = {time:new Date().toISOString(),event,batch,sha,...extra}
  appendFileSync('.astra/'+batch+'.jsonl',JSON.stringify(row)+'\n')
  console.log(row)
}
log('started')
const start = performance.now()
let failed = 0
for (let cycle=0; cycle<=12; cycle++) {
  const due = start+cycle*30*60*1000
  await sleep(Math.max(0,due-performance.now()))
  const id = batch+'-'+cycle
  const scenario = ['refund','receipt','decision'][cycle%3]
  log('checking',{id,scenario})
  try {
    await shift(id,sha,scenario)
    const data = summarize('.astra/'+id)
    if (data.status!=='verified' || data.events.at(-1)?.result?.sha!==sha)
      throw new Error('Missing verification or approval')
    writeFileSync('.astra/'+id+'/morning.md',markdown(data))
    log('approved',{id,before:data.before,after:data.after})
  } catch (error) {
    failed++
    log('blocked',{id,message:error.message})
  }
}
log('finished',{failed,elapsedMs:performance.now()-start})
if (failed) process.exitCode = 1
