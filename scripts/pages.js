// Only export the audited, public batch. Never include the local .astra directory.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {readRuns} from '../web/records.js'
import {markdown} from '../report.js'

const runs=readRuns('runs')
const {batch}=runs[0]
if (batch.blocked || runs.length!==batch.approved ||
    runs.some(run=>!run.id.startsWith(batch.batch+'-') || run.status!=='verified'))
  throw new Error('Unexpected archive contents')
const passes=phase=>runs.reduce((sum,run)=>sum+run[phase].pass,0)
const total=runs.reduce((sum,run)=>sum+run.after.tests,0)
const overview='Three simulated refund faults. Tests passed across all cycles increased from '+
  passes('before')+' to '+passes('after')+' out of '+total+'.'

mkdirSync('docs/reports',{recursive:true})
for (const [index,run] of runs.entries()) {
  const report=markdown(run)
  if (report!==readFileSync('runs/'+run.id+'/morning.md','utf8'))
    throw new Error('Report mismatch for '+run.id)
  writeFileSync('docs/reports/'+run.id+'.md',report)
  run.report=true
  run.label='Cycle '+String(runs.length-index).padStart(2,'0')+' · '+run.events[1].result.title
}
runs[0].overview=overview
writeFileSync('docs/runs.json',JSON.stringify(runs)+'\n')
