import {createServer} from 'node:http'
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {summarize,markdown} from '../report.js'

import {audit} from '../scripts/audit.js'

const batch=audit('runs/night-1797945923740.jsonl')
const recorded=readRuns('runs').concat(readRuns('web/archive'))

function listRuns() {
  if (!existsSync('.astra')) return recorded
  const current=readRuns('.astra')
  const ids=new Set(current.map(run=>run.id))
  return current.concat(recorded.filter(run=>!ids.has(run.id)))
}

function readRuns(root) {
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

createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  function send(type,body){
    res.setHeader('Content-Type',type+'; charset=utf-8')
    res.end(body)
  }
  try {
    if (req.url==='/style.css') return send('text/css',readFileSync('web/style.css'))
    if (['/fonts/geist.woff2','/fonts/plex.woff2'].includes(req.url)) {
      res.setHeader('Content-Type','font/woff2')
      return res.end(readFileSync('web'+req.url))
    }
    if (req.url==='/') return send('text/html',readFileSync('web/index.html'))
    if (req.url==='/console.js') return send('text/javascript',readFileSync('web/console.js'))
    if (req.url==='/runs') return send('application/json',JSON.stringify(listRuns()))
    if (req.url.startsWith('/report/')) {
      const entry = listRuns().find(item=>req.url==='/report/'+item.id)
      if (entry) return send('text/markdown',markdown(entry))
    }
    res.writeHead(404).end()
  } catch (err) {
    console.error(err)
    res.writeHead(500).end()
  }
}).listen(Number(process.env.PORT || 3000),'127.0.0.1')
