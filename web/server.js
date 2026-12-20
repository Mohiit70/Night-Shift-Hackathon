import {createServer} from 'node:http'
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {summarize,markdown} from '../report.js'

function listRuns() {
  if (!existsSync('.astra')) return []
  return readdirSync('.astra',{withFileTypes:true})
    .filter(entry=>entry.isDirectory() && /^[a-z0-9-]+$/i.test(entry.name))
    .map(({name})=>'.astra/'+name)
    .filter(dir=>existsSync(dir+'/events.jsonl'))
    .map(dir=>{
      const summary = summarize(dir)
      const evidence = ['before.tap','repair.txt','after.tap'].flatMap(file=>{
        const path = dir+'/'+file
        return existsSync(path) ? [file+'\n'+readFileSync(path,'utf8')] : []
      }).join('\n')
      return {...summary,evidence}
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
