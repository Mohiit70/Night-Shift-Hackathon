const get = id => document.getElementById(id)
const runs = get('runs')
const statusLine = get('status')
const download = get('download')
const labels = {
  scout:'Inject fault', reproduce:'Reproduce failure', diagnose:'Investigate',
  repair:'Tirion repair', retry:'Tirion retry', verify:'Run regression tests', brief:'Prepare handoff', gate:'SonarQube Cloud'
}
const dashboard = 'https://sonarcloud.io/dashboard?id=Mohiit70_Night-Shift-Hackathon'

function draw(parent,tag,attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg',tag)
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value)
  parent.append(node)
}
for(let i=1;i<12;i++) draw(get('burst'),'use',{href:'#ray',transform:'rotate('+i*30+' 16 16)'})
const orbit = get('orbit')
for(let i=0;i<76;i++){
  const angle = i*Math.PI/38
  const x = 300+140*Math.cos(angle)
  const y = 110+50*Math.sin(angle)
  draw(orbit,'ellipse',{cx:x,cy:y,rx:74,ry:51,fill:'none',stroke:'white',
    'stroke-opacity':0.53,'stroke-width':0.85,
    transform:'rotate(-24 300 110) rotate('+i*2.37+' '+x+' '+y+')'})
}
for(const [x,y,r] of [[103,78,3],[181,49,1.7],[464,158,3],[86,180,1.4],[430,181,1.6],[510,70,1.5]])
  draw(orbit,'circle',{cx:x,cy:y,r,fill:'white'})

function mark(passed,label) {
  const el = document.createElement('span')
  const state = passed===undefined ? 'pending' : passed ? 'pass' : 'fail'
  el.className='mark '+state
  el.textContent = {pending:'·',pass:'✓',fail:'×'}[state]
  el.title=label || state
  el.setAttribute('aria-label',el.title)
  el.setAttribute('role','img')
  return el
}

function showTests(data) {
  for(const phase of ['before','after']) {
    const count = data[phase]
    const total = document.createElement('span')
    total.textContent = count ? ' / '+count.tests : ''
    get(phase+'Count').replaceChildren(count ? String(count.pass) : '—',total)
  }
  const {before,after} = data.cases
  get('tests').replaceChildren(...before.map(test=>{
    const row = document.createElement('tr')
    row.insertCell().textContent=test.name
    row.insertCell().append(mark(test.passed))
    row.insertCell().append(mark(after.find(other=>other.name===test.name)?.passed))
    return row
  }))
}

function showStages(events) {
  const stages = new Map(events.map(event=>[event.stage,event]))
  get('timeline').replaceChildren(...Array.from(stages.values(),event=>{
    const line = document.createElement('article')
    const time = document.createElement('time')
    time.textContent=event.time.slice(11,19)
    const completed = event.status==='started' ? undefined : event.status==='completed'
    line.append(mark(completed,event.status),labels[event.stage] || event.stage,time)
    return line
  }))
  get('notes').replaceChildren(...Array.from(stages.values()).filter(e=>e.result?.content||e.message).map(e=>{
    const note = document.createElement('p')
    note.textContent = e.result?.content || e.message
    return note
  }))
  const gate = stages.get('gate')?.result
  get('gate').textContent = gate?.check ? 'Gate passed' : 'SonarQube'
  get('gate').href = gate?.check?.startsWith('https://github.com/') ? gate.check : dashboard
}

function showBatch(data) {
  const batch = data?.batch
  get('night').hidden = !batch
  if (!batch) return
  const duration = new Date(Math.round(batch.hours*3600)*1000).toISOString().slice(11,19)
  get('totals').textContent = duration+' · '+batch.approved+' approved · '+batch.blocked+' blocked'
  for (const button of get('cycles').children) {
    button.setAttribute('aria-pressed',String(button.value===data.id))
  }
}

function cycleButton(item,index) {
  const button=document.createElement('button')
  button.textContent=String(index+1).padStart(2,'0')
  button.value=item.id
  button.title='Cycle '+(index+1)+' · '+item.events[1].result.title
  button.setAttribute('aria-label',button.title)
  button.addEventListener('click',()=>{
    runs.value=item.id
    selectRun()
  })
  return button
}

function render(data) {
  showBatch(data)
  statusLine.textContent = data ? '' : 'No runs yet. Start with npm run shift -- demo'
  download.hidden = !data
  if (!data) return
  document.querySelector('h1').textContent = data.events.find(e=>e.stage==='scout' && e.result)?.result.title || 'Lost receipt recovery'
  get('result').dataset.state = data.status
  get('result').textContent = {verified:'Verified',failed:'Failed',incomplete:'Incomplete'}[data.status]
  get('stamp').textContent = new Date(data.started).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'})+' UTC'
  get('archive').textContent = data.archived ? 'Archived run' : ''
  const seconds = Math.round((Date.parse(data.ended)-Date.parse(data.started))/1000)
  get('elapsed').textContent = Number.isFinite(seconds) ? Math.floor(seconds/60)+'m '+seconds%60+'s' : '—'
  showTests(data)
  showStages(data.events)
  get('evidence').textContent = data.evidence || 'Awaiting Tirion'
  download.href = data.report ? './reports/'+data.id+'.md' : './report/'+encodeURIComponent(data.id)
  download.download = data.id+'-morning.md'
}

let items = []
function selectRun(){
  const item=items.find(entry=>entry.id===runs.value)
  if (item?.report) history.replaceState(null,'','#'+item.id)
  render(item)
}
async function refresh() {
  try {
    const response = await fetch('./runs.json')
    if (!response.ok) throw new Error('Could not read runs')
    const next = await response.json()
    if (JSON.stringify(next)!==JSON.stringify(items) || statusLine.textContent) {
      const selected = runs.value || location.hash.slice(1)
      items=next
      get('cycles').replaceChildren(...items.filter(item=>item.batch).reverse().map(cycleButton))
      runs.replaceChildren(...items.map(item=>new Option(item.label || item.id,item.id)))
      if (items[0]?.report) {
        get('overview').textContent=items[0].overview
        get('handoff').hidden=false
      }
      if (items.some(item=>item.id===selected)) runs.value = selected
      selectRun()
    }
  } catch {
    statusLine.textContent = 'Connection lost · reconnecting'
  }
  if (!items[0]?.report) setTimeout(refresh,4000)
}
runs.addEventListener('change',selectRun)
await refresh()
