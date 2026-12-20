const get = id => document.getElementById(id)
const runs = get('runs')
const statusLine = get('status')
const download = get('download')

function render(data) {
  statusLine.textContent = data ? data.id+' · '+data.status+' · '+data.started : 'No runs yet. Start with npm run shift -- demo'
  for (const phase of ['before','after']) {
    const counts = data?.[phase]
    get(phase+'Count').textContent = counts ? counts.pass+' / '+counts.tests : '—'
    get(phase).value = counts?.tests ? counts.pass / counts.tests : 0
  }
  const stages = new Map()
  for (const event of data?.events ?? []) stages.set(event.stage,event)
  const labels = {
    scout:'Inject fault', reproduce:'Reproduce failure', diagnose:'Investigate',
    repair:'Tirion repair', verify:'Verify payment ledger', brief:'Prepare handoff', gate:'SonarQube Cloud'
  }
  get('timeline').replaceChildren(...Array.from(stages.values(),event=>{
    const line = document.createElement('article')
    const time = document.createElement('time')
    time.textContent = event.time.slice(11,19)+' UTC'
    const badge = document.createElement('span')
    badge.dataset.state = event.status
    badge.textContent = event.status
    line.append(time,labels[event.stage] || event.stage,badge)
    return line
  }))
  get('notes').replaceChildren(...Array.from(stages.values()).filter(e=>e.result?.content||e.message).map(e=>{
    const note = document.createElement('p')
    note.textContent = e.result?.content || e.message
    return note
  }))
  get('evidence').textContent = data?.evidence || 'Awaiting Tirion'
  download.hidden = !data
  if (data) download.href = '/report/'+encodeURIComponent(data.id)
}

async function refresh() {
  try {
    const response = await fetch('/runs')
    if (!response.ok) throw new Error('Could not read runs')
    const items = await response.json()
    const selected = runs.value
    runs.replaceChildren(...items.map(item=>new Option(item.id,item.id)))
    if (items.some(item=>item.id===selected)) runs.value = selected
    render(items.find(item=>item.id===runs.value))
  } catch {
    statusLine.textContent = 'Connection lost · reconnecting'
  }
}
runs.addEventListener('change',refresh)
await refresh()
setInterval(refresh,4000)
