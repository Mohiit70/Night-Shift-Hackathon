import {createServer} from 'node:http'
import {existsSync,readFileSync} from 'node:fs'
import {markdown} from '../report.js'
import {readRuns} from './records.js'

const publicFiles=new Map([
  ['/', ['text/html','docs/index.html']],
  ['/monitor', ['text/html','web/monitor.html']],
  ['/icons.svg', ['image/svg+xml','docs/icons.svg']],
  ['/archive.css', ['text/css','docs/archive.css']],
  ['/purify.min.js', ['text/javascript','docs/purify.min.js']],
  ['/archive.js', ['text/javascript','docs/archive.js']],
  ['/runs.json', ['application/json','docs/runs.json']]
])
const recorded=readRuns('runs').concat(readRuns('web/archive'))

for(const run of recorded.filter(entry=>entry.batch)){
  const path='/reports/'+run.id+'.md'
  publicFiles.set(path,['text/markdown','docs'+path])
}

function listRuns() {
  if (!existsSync('.astra')) return recorded
  const current=readRuns('.astra')
  const ids=new Set(current.map(run=>run.id))
  return current.concat(recorded.filter(run=>!ids.has(run.id)))
}

createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  function send(type,body){
    res.setHeader('Content-Type',type+'; charset=utf-8')
    res.end(body)
  }
  try {
    if (req.url==='/astra.svg') return send('image/svg+xml',readFileSync('docs/astra.svg'))
    if (req.url==='/style.css') return send('text/css',readFileSync('docs/style.css'))
    if (['/fonts/geist.woff2','/fonts/plex.woff2'].includes(req.url)) {
      res.setHeader('Content-Type','font/woff2')
      return res.end(readFileSync('docs'+req.url))
    }
    const file=publicFiles.get(req.url)
    if (file) return send(file[0],readFileSync(file[1]))
    if (req.url==='/fonts/serif.ttf'){
      res.setHeader('Content-Type','font/ttf')
      return res.end(readFileSync('docs/fonts/serif.ttf'))
    }
    if (req.url==='/search.js') return send('text/javascript',readFileSync('docs/search.js'))
    if (req.url==='/console.js') return send('text/javascript',readFileSync('docs/console.js'))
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
