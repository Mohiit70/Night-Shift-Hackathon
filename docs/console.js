const get = id => document.getElementById(id)
const runs = get('runs')
const statusLine = get('status')
const download = get('download')
const labels = {
  scout:'Inject fault', reproduce:'Reproduce failure', diagnose:'Investigate',
  repair:'Tirion repair', retry:'Tirion retry', verify:'Run regression tests', brief:'Prepare handoff', gate:'SonarQube Cloud'
}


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

function handoff(event){
  const {result,stage}=event
  if (!result) return event.message || event.status
  if (stage==='reproduce') return result.tests-result.passed+' failing checks for investigation'
  if (stage==='verify') return result.passed+' of '+result.tests+' passed for briefing'
  return result.content || result.edit || result.fault || result.title || result.field || event.status
}

function activity(event,started){
  const roles={diagnose:'Omega agent',brief:'Omega agent',repair:'Tirion',retry:'Tirion'}
  const row=document.createElement('article')
  const name=document.createElement('b')
  const elapsed=document.createElement('span')
  const who=document.createElement('span')
  const output=document.createElement('span')
  name.textContent=labels[event.stage] || event.stage
  who.textContent=roles[event.stage] || 'Omega workflow step'
  const ms=Date.parse(event.time)-Date.parse(started)
  if (ms>=0 && event.status!=='started') elapsed.textContent=ms<1000 ? ms+' ms' : (ms/1000).toFixed(1)+' s'
  output.textContent=handoff(event)
  row.append(name,who,elapsed,output)
  return row
}

function showStages(events) {
  const stages=new Map(events.map(event=>[event.stage,event]))
  const starts=new Map(events.filter(event=>event.status==='started').map(event=>[event.stage,event.time]))
  get('timeline').replaceChildren(...Array.from(stages.values(),event=>activity(event,starts.get(event.stage))))
  const gate=stages.get('gate')
  get('approval').hidden=true
  if(gate?.status==='completed' && gate.result?.check?.startsWith('https://github.com/') && gate.result.sha){
    get('gate').textContent='SonarQube passed ↗'
    get('gate').href=gate.result.check
    get('revision').textContent=gate.result.sha.slice(0,8)
    get('approval').hidden=false
  }
}

function showStory({story,cases}){
  get('broke').hidden=!story
  get('changed').hidden=!story
  get('money').hidden=!story?.refund
  if (!story) return
  for(const key of ['fault','file','broken','edit']) get(key).textContent=story[key]
  get('failures').replaceChildren(...cases.before.filter(test=>!test.passed).map(test=>{
    const line=document.createElement('li')
    line.textContent=test.name
    return line
  }))
  const other=story.choices.filter(choice=>choice!==story.selected)
  get('choices').textContent='Tirion chose this from '+story.choices.length+' allowed edits. Other options: '+other.join(' or ')
  if(story.refund) get('money').textContent='Before: $'+story.refund+' refund could pay $'+story.refund*2+'. After: pays $'+story.refund+'.'
}

function comparison(record) {
  get('rejected').hidden=!record
  if (!record) return
  const link=document.createElement('a')
  link.href='#rejected'
  link.textContent='A fix we rejected ↓'
  link.addEventListener('click',event=>{
    event.preventDefault()
    jump(get('rejected'))
  })
  get('totals').append(link)
  const date=new Date(record.date).toLocaleDateString('en-GB',{dateStyle:'medium',timeZone:'UTC'})
  get('earlier').textContent=date+' · '+record.id+' · Separate from overnight batch'
  get('proposal').textContent=record.rejected
  get('acceptedCycle').textContent='Overnight · '+record.label
  get('acceptedEdit').textContent=record.accepted
  get('failedTest').textContent=record.test
  get('passedTest').textContent=record.test
}

function showBatch(data) {
  const batch = data?.batch
  get('night').hidden = !batch
  const summary=items[0]?.summary
  const totals=get('totals')
  totals.hidden=!batch || !summary
  get('rejected').hidden=true
  if (!batch) return
  if (summary){
    const minutes=Math.floor(batch.hours*60)
    const stats=[
      Math.floor(minutes/60)+'h '+String(minutes%60).padStart(2,'0')+'m unattended',
      batch.approved+'/'+(batch.approved+batch.blocked)+' approved',
      summary.before+' → '+summary.after+' of '+summary.total+' test executions',
      'Simulated, no real money'
    ]
    totals.replaceChildren(...stats.map(text=>{
      const stat=document.createElement('span')
      stat.textContent=text
      return stat
    }))
    comparison(items[0].comparison)
  }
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

function showReport(data){
  get('reportPanel').hidden=!data?.reportText
  get('viewReport').hidden=!data?.reportText
  if (!data?.reportText) return
  const guidance=items[0].guidance
  get('guidance').hidden=!guidance
  if (guidance){
    get('first').textContent=guidance.first
    get('risk').textContent=guidance.risk
  }
  const lines=data.reportText.trim().split('\n').filter(Boolean)
  get('reportText').replaceChildren(...lines.map(line=>{
    const el=document.createElement(line.startsWith('#') ? 'h3' : 'p')
    el.textContent=line.replace(/^#+ /,'')
    return el
  }))
}
get('viewReport').addEventListener('click',()=>jump(get('reportPanel')))

function render(data) {
  showBatch(data)
  showReport(data)
  statusLine.textContent = data ? '' : 'No runs yet. Start with npm run shift -- demo'
  download.hidden = !data
  if (!data) return
  get('cycleTitle').textContent = data.events.find(e=>e.stage==='scout' && e.result)?.result.title || 'Lost receipt recovery'
  get('result').dataset.state = data.status
  get('result').textContent = {verified:'Verified',failed:'Failed',incomplete:'Incomplete'}[data.status]
  get('stamp').textContent = new Date(data.started).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'})+' UTC'
  get('archive').textContent = data.archived ? 'Archived run' : ''
  const seconds = Math.round((Date.parse(data.ended)-Date.parse(data.started))/1000)
  get('elapsed').textContent = Number.isFinite(seconds) ? Math.floor(seconds/60)+'m '+seconds%60+'s' : '—'
  showStory(data)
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
      if (items.some(item=>item.id===selected)) runs.value = selected
      selectRun()
    }
  } catch {
    statusLine.textContent = 'Connection lost · reconnecting'
  }
  if (!items[0]?.report) setTimeout(refresh,4000)
}
runs.addEventListener('change',selectRun)

const dialog = get('search')
const query = get('query')
const matches = get('matches')
let active = 0

function jump(target) {
  const details = target.closest('details')
  if (details) details.open = true
  const focus = details?.querySelector('summary') || target
  if (focus.tabIndex < 0) focus.tabIndex = -1
  focus.focus({preventScroll:true})
  focus.scrollIntoView({block:'center'})
}

function destinations() {
  const sections = [
    ['Shift overview','handoff','summary archived shift'],
    ['View morning report','reportPanel','risk overnight report'],
    ['A fix we rejected','rejected','order id partial refunds'],
    ['Regression checks','tests','test results before after'],
    ['Agents and handoffs','timeline','omega workflow stages diagnosis'],
    ['Repair evidence','evidence','tirion patch code diff'],
    ['SonarQube quality gate','gate','security']
  ].filter(([,id])=>!get(id).closest('[hidden]')).map(([title,id,keywords])=>({
    title,keywords,detail:'Jump to',open:()=>jump(get(id))
  }))
  if (!download.hidden) sections.push({
    title:'Download morning report',detail:'Markdown',open:()=>download.click()
  })
  return sections.concat(items.map(item=>{
    const fault = item.events.find(e=>e.stage==='scout' && e.result)?.result.fault
    return {
      title:item.label || item.id,
      keywords:[item.id,fault,...item.cases.before.map(test=>test.name)].join(' '),
      detail:item.started ? item.started.slice(11,16)+' UTC' : item.status,
      open(){
        runs.value=item.id
        selectRun()
        jump(get('cycleTitle'))
      }
    }
  }))
}

function highlight(index) {
  matches.children[active]?.setAttribute('aria-selected','false')
  active=index
  const option=matches.children[index]
  option.setAttribute('aria-selected','true')
  query.setAttribute('aria-activedescendant',option.id)
  option.scrollIntoView({block:'nearest'})
}

function filterResults() {
  const term=query.value.trim().toLowerCase()
  const cycle=term.match(/^(?:cycle\s*)?(\d{1,2})$/)
  const words=term.split(/\s+/)
  const results=destinations().filter(entry=>{
    if (cycle) return entry.title.startsWith('Cycle '+cycle[1].padStart(2,'0')+' ')
    const text=[entry.title,entry.keywords,entry.detail].join(' ').toLowerCase()
    return words.every(word=>text.includes(word))
  })
  matches.replaceChildren(...results.map((entry,index)=>{
    const row=document.createElement('div')
    row.setAttribute('role','option')
    row.id='match-'+index
    const detail=document.createElement('small')
    detail.textContent=entry.detail
    row.append(entry.title,detail)
    row.addEventListener('click',()=>{
      dialog.close()
      entry.open()
    })
    return row
  }))
  query.removeAttribute('aria-activedescendant')
  if(results.length) highlight(0)
  get('hint').textContent=results.length ? '↑ ↓  Navigate     Enter  Select' : 'No matches. Try “cycle 13” or “repair”.'
}

function openSearch(){
  query.value=''
  if (!dialog.open) dialog.showModal()
  query.focus()
  filterResults()
}
if (/Mac|iPhone|iPad/.test(navigator.platform)) document.querySelector('#find kbd').textContent='⌘ K'
get('find').addEventListener('click',openSearch)
get('dismiss').addEventListener('click',()=>dialog.close())
dialog.addEventListener('click',event=>{
  if (event.target===dialog) dialog.close()
})
document.addEventListener('keydown',event=>{
  if ((event.key==='/' && !dialog.open && !event.target.matches('input,select,textarea')) ||
      ((event.ctrlKey || event.metaKey) && event.key.toLowerCase()==='k')){
    event.preventDefault()
    if (!event.repeat) openSearch()
  }
})
query.addEventListener('input',filterResults)
query.addEventListener('keydown',event=>{
  const size=matches.childElementCount
  if (!size || event.isComposing) return
  if (event.key==='Enter') {
    event.preventDefault()
    matches.children[active].click()
  }
  if (event.key==='ArrowDown' || event.key==='ArrowUp'){
    event.preventDefault()
    highlight((active+(event.key==='ArrowDown'?1:-1)+size)%size)
  }
})
await refresh()
