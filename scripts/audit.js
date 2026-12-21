import {readFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {summarize} from '../report.js'
import {scenario} from '../scenarios.js'

function verifyApproval(file,id,name,event,sha){
  const data=summarize(join(dirname(file),id))
  const gate=data.events.at(-1)
  const spec=scenario(name)
  if(event!=='approved'||data.status!=='verified'||gate?.stage!=='gate'||
     gate.status!=='completed'||gate.result?.sha!==sha||
     data.before?.tests!==spec.tests||data.before.fail!==spec.expected.length||
     data.after?.pass!==spec.tests)
    throw new Error('Missing supporting evidence for '+id)
}

export function audit(file) {
  const rows=readFileSync(file,'utf8').trim().split('\n').map(line=>JSON.parse(line))
  const first=rows[0]
  if(!/^night-[0-9]{13}$/.test(first.batch)) throw new Error('Invalid batch identifier')
  const last=rows.at(-1)
  const duration=Date.parse(last.time)-Date.parse(first.time)
  if(first.event!=='started'||last.event!=='finished'||rows.length!==28)
    throw new Error('Incomplete overnight log')
  if(!(duration>=21600000 && last.elapsedMs>=21600000))
    throw new Error('Less than six hours recorded')
  if(!/^[a-f0-9]{40}$/.test(first.sha) || rows.some((row,i)=>
    row.batch!==first.batch || row.sha!==first.sha ||
    !(Date.parse(row.time)>=Date.parse(rows[Math.max(0,i-1)].time))))
    throw new Error('Inconsistent timestamps, batch or revision')
  let blocked=0
  for(let i=0;i<13;i++){
    const start=rows[2*i+1]
    const end=rows[2*i+2]
    const id=first.batch+'-'+i
    const name=['refund','receipt','decision'][i%3]
    if(start.event!=='checking'||start.id!==id||end.id!==id||start.scenario!==name)
      throw new Error('Unexpected cycle '+id)
    if(end.event==='blocked'){
      blocked++
      continue
    }
    verifyApproval(file,id,name,end.event,first.sha)
  }
  if(blocked!==last.failed)throw new Error('Inconsistent failure count')
  return {batch:first.batch,sha:first.sha,hours:duration/3600000,approved:13-blocked,blocked}
}

if(process.argv[1]===import.meta.filename){
  const batch=process.argv[2]
  if(!/^\.astra\/night-[0-9]{13}\.jsonl$/.test(batch))
    throw new Error('Expected .astra/night-<timestamp>.jsonl')
  const result=audit(batch)
  console.log(result)
  if(result.blocked)process.exitCode=1
}
