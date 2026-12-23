import {installSearch} from './search.js'
const app=document.getElementById('app')
const repo='https://github.com/Mohiit70/Night-Shift-Hackathon'
const reports=repo+'/tree/main/runs'
const data=await fetch('./runs.json').then(response=>response.json()).catch(()=>{
  app.textContent='Could not load the archived shift. Please reload the page.'
  return []
})
if (!data.length) throw new Error('Empty archive')
const latest=data[0]
const {batch,summary,comparison,guidance}=latest
const chronological=data.slice().reverse()
const pad=n=>String(n).padStart(2,'0')
const number=r=>pad(chronological.indexOf(r)+1)
const time=s=>s.slice(11,16)
const date=s=>new Date(s).toLocaleDateString('en-GB',{dateStyle:'medium',timeZone:'UTC'})
const day=date(chronological[0].started)
const range=time(chronological[0].started)+' – '+time(latest.ended)+' UTC'
const hours=Math.floor(batch.hours)+'h '+pad(Math.floor(batch.hours*60)%60)+'m'
const approval=batch.approved+'/'+data.length
const repaired=summary.after-summary.before
const title=r=>r.events[1].result.title
const counts=r=>r.before.pass+'/'+r.before.tests+' → '+r.after.pass+'/'+r.after.tests
const value=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=name=>`<svg aria-hidden="true" data-symbol="${name}"></svg>`

// Treat archived text and URL-derived choices as untrusted at the rendering boundary.
function mount(container,markup){
  const fragment=DOMPurify.sanitize(markup,{RETURN_DOM_FRAGMENT:true,FORBID_TAGS:['style'],FORBID_ATTR:['style']})
  for(const svg of fragment.querySelectorAll('svg[data-symbol]')){
    if(!/^[a-z-]+$/.test(svg.dataset.symbol)) continue
    const use=document.createElementNS('http://www.w3.org/2000/svg','use')
    use.setAttribute('href','./icons.svg#'+svg.dataset.symbol)
    svg.append(use)
  }
  container.replaceChildren(fragment)
}
const tile=name=>`<span class="tile">${icon(name)}</span>`
const brand='<a class="brand" href="#home"><img src="./astra.svg" width="28" height="28" alt="">ASTRA</a>'
const arrow=icon('arrow-right')
const open=`<a class="btn primary" href="#overview">Open the console ${arrow}</a>`
const dark=()=>document.documentElement.dataset.theme==='dark'
const theme=()=>`<button class="icon" data-theme-toggle aria-label="Switch to ${dark()?'light':'dark'} mode">${icon(dark()?'sun':'moon')}</button>`
function toggleTheme(){
  const next=dark()?'light':'dark'
  document.documentElement.dataset.theme=next
  try {localStorage.setItem('astra-theme',next)} catch {}
  for(const button of document.querySelectorAll('[data-theme-toggle]')) {
    button.setAttribute('aria-label','Switch to '+(dark()?'light':'dark')+' mode')
    mount(button,icon(dark()?'sun':'moon'))
  }
}

const faults={
  refund:['receipt','A refund receipt is lost','Retries of one request pay once. Different requests on one order can both succeed.'],
  receipt:['landmark','A bank changes its response format','Both nested and legacy receipts return the correct ID.'],
  decision:['braces','An AI returns “false” as text','Only a boolean can express the approval decision.']
}
const roles=[
  ['Scout','bug','Breaks the store on purpose','A scenario and a pinned revision','The failing assertions','Omega workflow step',['scout','reproduce'],'Copies the Nova module and independent tests into a fresh run folder and reproduces the fault.','Only changes a sandbox copy. The full suite must show the expected failures.'],
  ['Investigator','microscope','Explains why it failed','Failing assertions and the contract','A diagnosis for Tirion','Omega agent',['diagnose'],'Reads the failure and suggests a safe fix in one sentence.','Advisory only. This agent cannot change the files.'],
  ['Tirion','wrench','Chooses the repair','Diagnosis, code and allowed edits','One selected edit','Tirion CLI',['repair'],'Uses a local Qwen3 model to select an edit for the broken expression.','Only an allowed choice can be applied. The model cannot run arbitrary programs.'],
  ['Verifier','shield-check','Tests the proposed fix','The repaired module','Measured pass and fail counts','Omega workflow step',['verify'],'Checks the test files against the originals and runs the suite in a fresh process.','Changed tests block approval. A failed assertion allows one more repair attempt.'],
  ['Briefer','scroll-text','Writes the morning report','Before and after counts','The morning handoff','Omega agent',['brief'],'Summarizes the measured results in a short operator note.','Reports local verification only. It cannot approve a patch.'],
  ['SonarQube gate','badge-check','Has the final say','Candidate file and pinned SHA','Approved or blocked','Omega workflow step',['gate'],'Reads the SonarQube Cloud check on GitHub and compares the file against that revision.','A different file needs a new scan. A missing or failed gate blocks approval.']
]
function matrix(phase){
  return `<div class="matrix" aria-label="${phase} repair">${chronological.map(r=>
    `<a href="#${r.id}" aria-label="Cycle ${number(r)}, ${r[phase].pass} of ${r[phase].tests} passing">
      ${r.cases[phase].slice().reverse().map(t=>`<i class="${t.passed?'good':'bad'}" title="${value(t.name)} · ${t.passed?'Passed':'Failed'}"></i>`).join('')}
      <span>${number(r)}</span></a>`).join('')}</div>`
}
function chart(phase){
  return `<div class="half"><div class="row"><small>${phase} repair</small><span class="muted"><strong class="${phase==='before'?'red':'green'}">${summary[phase]}</strong> / ${summary.total} passing</span></div>${matrix(phase)}</div>`
}
function diff(s){
  return `<div class="diff"><code>− ${value(s.broken)}</code><code>+ ${value(s.edit)}</code></div>`
}
function faultCards(landing){
  return `<div class="three">${Object.entries(faults).map(([key,[symbol,label,info]])=>{
    const runs=data.filter(r=>r.scenario===key)
    const r=runs[0]
    if (!r) return ''
    return `<a class="card fault" href="#${r.id}"><div class="flex">${tile(symbol)}
      ${landing?'':`<div><b>${value(title(r))}</b><div class="sub">${runs.length} cycles</div></div>`}</div>
      <h3>${label}</h3><p>${info}</p>${landing&&r.story?diff(r.story):''}
      <span class="link">${landing?'Cycle':'See cycle'} ${number(r)} ${landing?'· '+counts(r):''} ${arrow}</span></a>`
  }).join('')}</div>`
}
function comparisonCards(full){
  if (!comparison) return ''
  const c=comparison
  return `<div class="comparisons">${[c.rejected,c.accepted].map((edit,i)=>`
    <div class="card ${i?'yes':'no'}">
      ${full?`<small>${i?'Overnight · '+value(c.label):date(c.date)+' · '+value(c.id)+' · Separate from the overnight batch'}</small>`:''}
      <code>${value(edit)}</code>
      <b class="${i?'green':'red'}">${icon(i?'check':'x')}${i?'Accepted':'Rejected'}</b>
      ${full?'':`<p>${i?'One key per request. Retries pay once, separate refunds both succeed.':'One key per order. A second refund on that order is refused.'}</p>`}
    </div>`).join('')}</div>`
}
const rules=['One logical refund creates one ledger entry across lost acknowledgements and concurrent deliveries.','Different requests against the same order can both succeed.','A permanent decline is never retried.','A stopped run can resume without replaying completed work.','A passing local test is separate from the SonarQube Cloud decision.']
function landing(){
  return `<header><nav class="wrap flex">${brand}
    <div class="menu flex"><a href="#faults">Faults</a><a href="#how">How it works</a><a href="#rejected">Rejected fix</a><a href="#rules">Rules</a></div>
    <a class="icon push" href="${repo}" aria-label="GitHub">${icon('github')}</a>${theme()}<a class="btn inverse" href="#overview">Open console</a>
  </nav></header>
  <main class="landing"><div class="hero"><div class="wrap">
    <a href="#overview" class="pill"><b class="badge">${approval} approved</b>${hours} unattended overnight run ${arrow}</a>
    <h1>Can an agent retry a $50<br> refund <em>without paying $100?</em></h1>
    <p>ASTRA breaks a simulated store, lets Tirion repair it, and accepts the fix only if unchanged tests pass. It ran all night with nobody watching.</p>
    <div class="actions">${open}<a class="btn" href="#${latest.id}">Watch cycle ${number(latest)}</a></div>
    <div class="card night"><div class="row caption"><span><i></i><i></i><i></i> ${batch.batch} · ${range}</span><span>one column = one cycle · one square = one test</span></div>
    <div class="pair">${chart('before')}${chart('after')}</div></div>
    <div class="figures">${[[hours,'unattended'],[approval,'cycles approved'],[repaired,'failures repaired'],['$0','real money moved']].map(([n,l])=>`<div><strong>${n}</strong>${l}</div>`).join('')}</div>
  </div></div>
  <section id="faults"><div class="wrap"><small>Three ways refunds go wrong</small><h2>Every 30 minutes, ASTRA injected a<br> fault into a fresh copy of the store.</h2>${faultCards(true)}</div></section>
  <section id="how"><div class="wrap"><small>How one cycle runs</small><div class="row"><h2>Six roles. No one approves <em>their own work.</em></h2><a href="#agents">Meet the agents ${arrow}</a></div>
  <div class="rolegrid card">${roles.map(([name,symbol,task,,output],i)=>`<a href="#agents/${i}"><div class="row">${tile(symbol)}<small>${pad(i+1)}</small></div><h3>${name}</h3>${task}<p>Hands over · ${output}</p></a>`).join('')}</div></div></section>
  ${comparison?`<section id="rejected"><div class="wrap split"><div><small>The fix we rejected</small><h2>A fix that passes the obvious test can still be wrong.</h2><p>Keying retries on the order stops the double payment, and also blocks a customer’s second, legitimate refund. ASTRA caught it with one test: “${value(comparison.test)}”.</p><a href="#report">Read the morning report ${arrow}</a></div>${comparisonCards(false)}</div></section>`:''}
  <section id="rules"><div class="wrap split"><div><small>Acceptance criteria</small><h2>What “fixed” has to mean.</h2><p>These were bounded fault exercises on a local commerce simulator. No workflow pushes, merges or moves money.</p></div><div class="card">${rules.map((rule,i)=>`<div class="line"><code>${pad(i+1)}</code>${rule}</div>`).join('')}</div></div></section>
  <section class="cta"><h2>Don’t take our word<br>for it. <em>Replay the night.</em></h2><p>Every cycle, test result and code change is in the console. No install, no API key.</p><div class="actions">${open}<a class="btn" href="${repo}">View the source ↗</a></div></section></main>
  <footer class="wrap row">${brand}<span>Built by <a href="https://www.linkedin.com/in/mohit-bisht-22ab5b256/">Mohit Bisht</a> for <a href="#report">Night Shift</a>. <a href="${repo}/blob/main/LICENSE">MIT licensed</a>.</span></footer>`
}
const pages={overview:['layout-dashboard','Overview'],cycles:['list-checks','Cycles'],agents:['bot','Agents'],report:['file-text','Morning report']}
const shortcut=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ K':'Ctrl K'
function shell(page,body){
  return `<aside>${brand}<small>Shift console</small><nav>${Object.entries(pages).map(([key,[symbol,name]])=>`<a href="#${key}" class="${page===key?'selected':''}">${icon(symbol)}${name}</a>`).join('')}</nav>
    <div class="card status"><b><i class="good dot"></i>${approval} approved</b><p>Archived replay of ${day}, ${range}. Simulated, no real money.</p><code>${icon('git-commit-horizontal')} ${batch.sha.slice(0,8)}</code></div>
    <a class="row source" href="${repo}">GitHub ↗</a></aside>
    <div class="console"><header class="flex"><code>${batch.batch}</code>
    <button class="push flex" id="find" aria-label="Search" aria-haspopup="dialog" aria-keyshortcuts="Control+k Meta+k /">${icon('search')}<span>Search cycles, tests, agents</span><kbd>${shortcut}</kbd></button>${theme()}</header>
    <main>${body}
    <footer class="flex"><a href="${reports}">All run files ↗</a><a href="${repo}/blob/main/runs/${batch.batch}.jsonl">Event log ↗</a><a href="${repo}">Source code ↗</a></footer></main></div>`
}
function duration(r){
  const s=Math.round((Date.parse(r.ended)-Date.parse(r.started))/1000)
  return Math.floor(s/60)+'m '+pad(s%60)+'s'
}
const download=r=>`<a href="./reports/${r.id}.md" download="${r.id}-morning.md" class="icon" aria-label="Download cycle ${number(r)} report">${icon('download')}</a>`
const badge=r=>`<span class="badge">● ${r.status==='verified'?'Verified':value(r.status)}</span>`
const checks=r=>`<span class="checks"><b class="red">${r.before.pass}/${r.before.tests}</b> → <b class="green">${r.after.pass}/${r.after.tests}</b></span>`
const stat=(label,n,note='')=>`<div class="card stat"><small>${label}</small><strong>${n}</strong>${note}</div>`
function overview(){
  return `<small>Overnight shift · ${day} · ${range}</small>
    <div class="row"><h1>Every fault was repaired <em>before morning.</em></h1><a class="btn primary" href="#${latest.id}">Open cycle ${number(latest)} ${arrow}</a></div>
    <div class="stats">${stat('Unattended',hours,'No human input during the run')}${stat('Cycles approved',approval,batch.blocked+' blocked by the gate')}
    ${stat('Checks passing',`<span class="red">${summary.before}</span> → <span class="green">${summary.after}</span>`,'of '+summary.total+' test executions')}${stat('Failures repaired',repaired,'Against tests the agent could not change')}</div>
    <section class="card pad whole"><div class="row"><h2>The whole night, check by check</h2>
      <div class="switch"><button aria-pressed="true" data-phase="before">Before repair</button><button aria-pressed="false" data-phase="after">After repair</button></div></div>
      <p>One column per cycle, one square per test. <span id="phaseCount">${repaired} failing before repair.</span></p>
      <div id="plot">${matrix('before')}</div><div class="legend"><i class="good"></i> Passing <i class="bad"></i> Failing <span>Select a column to open that cycle.</span></div></section>
    ${faultCards(false)}
    <section class="card"><div class="row pad"><h2>Latest cycles</h2><a href="#cycles">All ${data.length} cycles</a></div>
    ${data.slice(0,5).map(r=>`<a class="line" href="#${r.id}"><code>${number(r)}</code><div>${value(title(r))}<div class="sub">${time(r.started)} UTC · ${duration(r)} · ${counts(r)}</div></div><span class="push">${badge(r)}</span></a>`).join('')}</section>`
}
function cycles(filter){
  const tabs=[['all','All · '+data.length],...Object.keys(faults).map(k=>[k,title(data.find(r=>r.scenario===k))])]
  const rows=data.filter(r=>filter==='all'||filter===r.scenario)
  return `<small>One fresh fault every 30 minutes</small><h1>Cycles</h1>
    <div class="tabs">${tabs.map(([k,text])=>`<a href="#cycles/${k}" class="${k===filter?'current':''}">${value(text)}</a>`).join('')}</div>
    <div class="card cycleTable"><div class="columns"><small>#</small><small>Scenario</small><small>Start UTC</small><small>Took</small><small>Checks</small><small>Result</small></div>
    ${rows.map(r=>`<div class="cycleRow"><a class="columns" href="#${r.id}"><code>${number(r)}</code>
      <div class="flex">${tile(faults[r.scenario][0])}<div><b>${value(title(r))}</b><code class="sub">${value(r.story.fault)}</code></div></div>
      <span>${time(r.started)}</span><span>${duration(r)}</span>${checks(r)}${badge(r)}</a>${download(r)}</div>`).join('')}</div>`
}
function report(){
  return `<small>${day} · Handed over at ${time(latest.ended)} UTC</small><h1>Good morning. <em class="orange">Here’s what happened.</em></h1>
    <p>${batch.approved} approved · ${batch.blocked} blocked · ${hours} unattended</p>
    ${guidance?`<div class="pair"><section class="card pad"><h2>${icon('eye')} What to check first</h2><p>${value(guidance.first)}</p><a href="#${latest.id}">Open cycle ${number(latest)}</a></section>
    <section class="card pad risk"><h2>${icon('triangle-alert')} Remaining risk</h2><p>${value(guidance.risk)}</p></section></div>`:''}
    ${comparison?`<section class="card pad"><h2>A fix we rejected</h2><p>Both edits stop the double payment. Only one still lets a customer get two different refunds on the same order. The test that tells them apart: <b>“${value(comparison.test)}”.</b></p>${comparisonCards(true)}</section>`:''}
    <section class="card"><div class="row pad"><h2>Reports by cycle</h2><a href="${reports}">Full overnight report ↗</a></div>
    <div class="pair reports">${chronological.map(r=>`<div class="line"><a href="#${r.id}" class="flex"><code>${number(r)}</code>${value(title(r))}</a><span class="push muted">${time(r.ended)}</span>${download(r)}</div>`).join('')}</div></section>`
}
function timing(r,stage){
  const start=r.events.find(e=>e.stage===stage && e.status==='started')
  const end=r.events.find(e=>e.stage===stage && e.status==='completed')
  return start && end ? Date.parse(end.time)-Date.parse(start.time) : null
}
const elapsed=ms=>ms<1000?Math.round(ms)+' ms':(ms/1000).toFixed(2)+' s'
function output(event){
  const x=event.result
  if(event.stage==='reproduce') return x.failures
  if(event.stage==='verify') return x.passed+' of '+x.tests+' checks passed'
  if(event.stage==='gate') return x.title+' · '+x.sha.slice(0,8)
  return x.content || x.edit || x.fault
}
function roleResults(index){
  const steps=roles[index][6]
  return data.flatMap(r=>{
    const durations=steps.map(step=>timing(r,step))
    if (durations.includes(null)) return []
    const result=r.events.find(e=>e.stage===steps.at(-1) && e.status==='completed')
    return [{r,ms:durations.reduce((a,b)=>a+b,0),text:output(result)}]
  })
}
function agents(index){
  const [name,symbol,task,input,hands,kind,steps,desc,guard]=roles[index]
  const results=roleResults(index)
  const times=results.map(row=>row.ms)
  return `<small>Six roles, one handoff chain</small><h1>Agents</h1><p>No single agent can approve its own work. Each one hands a small, checkable result to the next.</p>
    <div class="profiles"><div class="profileNav">${roles.map(([label,img,caption],i)=>`<a class="flex ${i===index?'picked':''}" href="#agents/${i}">${tile(img)}<div><b>${label}</b> <code>${pad(i+1)}</code><div class="sub">${caption}</div></div></a>`).join('')}</div>
    <div class="profile"><section class="card pad"><div class="flex">${tile(symbol)}<div><h2>${name}</h2><em>${task}</em></div></div>
      <p>${desc}</p><div class="three info"><div><small>Receives</small>${input}</div><div><small>Hands over</small>${hands}</div><div><small>Runs on</small>${kind}</div></div></section>
    ${times.length?`<div class="three">${stat('Cycles worked',times.length+'/'+data.length)}${stat('Average time',elapsed(times.reduce((a,b)=>a+b,0)/times.length))}${stat('Longest',elapsed(Math.max(...times)))}</div>`:''}
    <section class="card pad"><h2>Guardrails</h2><p>${icon('check')} ${guard}</p>${steps.map(s=>`<kbd>${s}</kbd>`).join(' ')}</section>
    <section class="card"><h2 class="pad">What ${name} produced, cycle by cycle</h2>
    ${results.map(({r,ms,text})=>`<a class="line" href="#${r.id}"><code>${number(r)}</code><div><div class="sub">${value(title(r))}</div>${value(text)}</div><code class="push">${elapsed(ms)} →</code></a>`).join('')}</section></div></div>`
}
function regression(r){
  const passing=[], changed=[]
  for(const test of r.cases.before){
    const after=r.cases.after.find(t=>t.name===test.name)
    const line=`<div class="line">${value(test.name)}<b class="push ${test.passed?'green':'red'}">${test.passed?'Pass':'Fail'}</b> → <b class="${after?.passed?'green':'red'}">${after?.passed?'Pass':'Fail'}</b></div>`
    if (test.passed && after?.passed) passing.push(line)
    else changed.push(line)
  }
  return `<section class="card"><h2 class="pad">Regression checks</h2>${changed.join('')}
    ${passing.length?`<details><summary>${passing.length} already passing</summary>${passing.join('')}</details>`:''}</section>`
}
function detail(r){
  const s=r.story
  const gate=r.events.find(e=>e.stage==='gate' && e.status==='completed')?.result
  const steps=r.events.filter(e=>e.status==='completed')
  return `<a href="#cycles">← All cycles</a>
    <div class="row"><h1>${value(title(r))}</h1><a class="btn primary" href="./reports/${r.id}.md" download>Download report ${icon('download')}</a></div>
    <div class="flex meta">${badge(r)} Cycle ${number(r)} · ${time(r.started)} UTC · ${duration(r)} · Archived</div>
    <div class="card story">
      ${s?`<div><h2>What broke</h2><p>${value(s.fault)}</p>${r.cases.before.filter(t=>!t.passed).map(t=>`<p>• ${value(t.name)}</p>`).join('')}</div>
      <div><h2>Tirion changed</h2><code>${value(s.file)}</code>${diff(s)}
      <p>Tirion chose this from ${s.choices.length} allowed edits. Other options: ${value(s.choices.filter(c=>c!==s.selected).join(' or '))}</p></div>`:''}
      <div><h2>Tests proved</h2>${checks(r)}${s?.refund?`<p>Before: $${s.refund} refund could pay $${s.refund*2}. After: pays $${s.refund}.</p>`:''}</div>
      ${gate?.check.startsWith(repo+'/runs/')?`<div><h2>Gate</h2><a href="${value(gate.check)}">SonarQube passed ↗</a><p><code>${gate.sha.slice(0,8)}</code></p></div>`:''}
    </div>
    <div class="strip">${chronological.map(c=>`<a class="${c===r?'current':''}" href="#${c.id}">${number(c)}<span>${c.scenario}</span></a>`).join('')}</div>
    ${regression(r)}
    <section class="card"><h2 class="pad">Agent timeline</h2>${steps.map(e=>{
      const i=roles.findIndex(role=>role[6].includes(e.stage))
      const ms=timing(r,e.stage)
      return `<div class="line stage"><a href="#agents/${i}">${roles[i][0]}<div class="sub">${roles[i][5]}</div></a><code>${e.stage}</code><code>${ms===null?'':elapsed(ms)}</code><div>${value(output(e))}</div></div>`
    }).join('')}</section>
    ${r.evidence?`<details class="card"><summary>Repair evidence</summary><pre>${value(r.evidence)}</pre></details>`:''}
    ${r.reportText?`<details class="card"><summary>View report</summary><pre>${value(r.reportText)}</pre></details>`:''}`
}

function render(){
  const [route,param]=location.hash.slice(1).split('/')
  const cycle=data.find(r=>r.id===route)
  const views={
    overview, report,
    cycles:()=>cycles(Object.hasOwn(faults,param)?param:'all'),
    agents:()=>agents(roles[Number(param)]?Number(param):0)
  }
  let content
  if(cycle) content=shell('cycles',detail(cycle))
  else if(Object.hasOwn(views,route)) content=shell(route,views[route]())
  else content=landing()
  mount(app,content)
  document.title='ASTRA · '+(cycle?cycle.label:pages[route]?.[1]||'Overnight refund reliability')
  window.scrollTo(0,0)
  if(['how','faults','rules','rejected'].includes(route)) document.getElementById(route)?.scrollIntoView()
  const selected=document.querySelector('.strip .current')
  if(selected) selected.parentElement.scrollLeft=selected.offsetLeft-selected.parentElement.offsetLeft-selected.parentElement.clientWidth/2
}

app.addEventListener('click',event=>{
  const button=event.target.closest('button')
  if(!button) return
  if(button.hasAttribute('data-theme-toggle')) toggleTheme()
  if(button.id==='find') openSearch()
  const phase=button.dataset.phase
  if(phase){
    document.querySelectorAll('[data-phase]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
    mount(document.getElementById('plot'),matrix(phase))
    document.getElementById('phaseCount').textContent=(summary.total-summary[phase])+' failing '+phase+' repair.'
  }
})

function destinations(){
  const jump=(label,route,detail,keywords='')=>({title:label,detail,keywords,open:()=>{location.hash=route}})
  return [
    jump('Home','home','Page'),
    ...Object.entries(pages).map(([route,[,label]])=>jump(label,route,'Page')),
    jump('A fix we rejected','rejected','Evidence','order key'),
    {title:'Switch to '+(dark()?'light':'dark')+' mode',detail:'Theme',keywords:'theme',open:toggleTheme},
    ...roles.map(([name,,desc],i)=>jump(name,'agents/'+i,'Agent',desc)),
    ...data.map(r=>jump(r.label,r.id,time(r.started)+' UTC',[r.scenario,r.id,r.story?.fault,...r.cases.before.map(t=>t.name)].join(' ')))
  ]
}
const openSearch=installSearch(destinations)
window.addEventListener('hashchange',render)
render()
