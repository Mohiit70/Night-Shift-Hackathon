import {createServer} from 'node:http'
import {existsSync,readFileSync} from 'node:fs'
import {markdown} from '../report.js'
import {readRuns} from './records.js'

const recorded=readRuns('runs').concat(readRuns('web/archive'))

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
    if (req.url==='/') return send('text/html',readFileSync('web/monitor.html'))
    if (req.url==='/search.js') return send('text/javascript',readFileSync('docs/search.js'))
    if (req.url==='/console.js') return send('text/javascript',readFileSync('docs/console.js'))
    if (req.url==='/runs.json' || req.url==='/runs') return send('application/json',JSON.stringify(listRuns()))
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
