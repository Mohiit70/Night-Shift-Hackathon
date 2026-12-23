// Only export the audited, public batch. Never include the local .astra directory.
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {readRuns} from '../web/records.js'
import {markdown} from '../report.js'

import {scenarios} from '../scenarios.js'

function describe(run){
  const fault=run.events.find(event=>event.stage==='scout' && event.result)?.result.fault
  const spec=Object.values(scenarios).find(entry=>entry.fault===fault)
  const change=run.events.findLast(event=>event.result?.edit)?.result
  if (!spec || change?.file!==spec.source || !change.edit.includes(spec.target)) return
  const {choices,target}=spec
  const broken=change.edit.replace(target,spec.broken)
  const story={fault,file:change.file,broken,edit:change.edit,choices,selected:target}
  if (spec===scenarios.refund) {
    const tap=readFileSync('runs/'+run.id+'/before.tap','utf8').split('  ...')[0]
    const fixture=readFileSync(spec.suite,'utf8')
    const cents=fixture.match(/^const first = .*cents:(\d+)/m)?.[1]
    if (cents && tap.includes('not ok 1 - a lost receipt must not cause a second payment') &&
        tap.includes('expected: 1') && tap.includes('actual: 2') && run.cases.after[0]?.passed)
      story.refund=Number(cents)/100
  }
  return story
}

const runs=readRuns('runs')
const {batch}=runs[0]
if (batch.blocked || runs.length!==batch.approved ||
    runs.some(run=>!run.id.startsWith(batch.batch+'-') || run.status!=='verified'))
  throw new Error('Unexpected archive contents')
const passes=phase=>runs.reduce((sum,run)=>sum+run[phase].pass,0)
const total=runs.reduce((sum,run)=>sum+run.after.tests,0)
mkdirSync('docs/reports',{recursive:true})
for (const [index,run] of runs.entries()) {
  const report=markdown(run)
  if (report!==readFileSync('runs/'+run.id+'/morning.md','utf8'))
    throw new Error('Report mismatch for '+run.id)
  writeFileSync('docs/reports/'+run.id+'.md',report)
  run.scenario=Object.keys(scenarios).find(key=>scenarios[key].fault===run.events[1].result.fault)
  run.story=describe(run)
  run.report=true
  run.reportText=report
  run.label='Cycle '+String(runs.length-index).padStart(2,'0')+' · '+run.events[1].result.title
}
const notes=readFileSync('runs/README.md','utf8').split('### What I would check first')[1]?.split('###')[0]
const paragraphs=notes?.trim().split('\n\n').map(line=>line.replaceAll('**','').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1'))
if (paragraphs?.length>=2) runs[0].guidance={first:paragraphs[0],risk:paragraphs[1]}
runs[0].summary={before:passes('before'),after:passes('after'),total}

const earlier=readRuns('web/archive').find(run=>run.id==='nova-03')
const failed=earlier?.cases.after.find(test=>!test.passed)
const accepted=runs.find(run=>run.story?.fault===scenarios.refund.fault &&
  run.cases.after.some(test=>test.name===failed?.name && test.passed))
const proposal='web/archive/nova-03/repair.txt'
if (earlier?.status==='failed' && failed && accepted && existsSync(proposal)){
  runs[0].comparison={
    date:earlier.started, id:earlier.id, test:failed.name,
    rejected:readFileSync(proposal,'utf8').trim(),
    accepted:accepted.story.edit, label:accepted.label
  }
}
writeFileSync('docs/runs.json',JSON.stringify(runs)+'\n')
