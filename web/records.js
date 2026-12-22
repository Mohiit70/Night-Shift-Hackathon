import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {summarize} from '../report.js'
import {audit} from '../scripts/audit.js'

const batch=audit('runs/night-1797945923740.jsonl')

export function readRuns(root) {
  return readdirSync(root,{withFileTypes:true})
    .filter(entry=>entry.isDirectory() && /^[a-z0-9-]+$/i.test(entry.name))
    .map(({name})=>root+'/'+name)
    .filter(dir=>existsSync(dir+'/events.jsonl'))
    .map(dir=>{
      const summary = summarize(dir)
      const evidence = ['before.tap','repair.txt','rejected.json','retry.txt','after.tap'].flatMap(file=>{
        const path = dir+'/'+file
        return existsSync(path) ? [file+'\n'+readFileSync(path,'utf8')] : []
      }).join('\n')
      const edit = summary.events.findLast(e=>e.result?.edit)?.result
      const cases = {}
      for (const phase of ['before','after']) {
        const path = dir+'/'+phase+'.tap'
        const output = existsSync(path) ? readFileSync(path,'utf8') : ''
        cases[phase] = Array.from(output.matchAll(/^(not )?ok (\d+) - (.+)$/gm),
          ([,failed,id,name])=>({id,name,passed:!failed}))
      }
      return {...summary,evidence:edit ? edit.file+'\n'+edit.edit+'\n\n'+evidence : evidence,cases,archived:root!=='.astra',
        batch:root==='runs' ? batch : undefined}
    }).sort((a,b)=>String(b.started).localeCompare(String(a.started)))
}
