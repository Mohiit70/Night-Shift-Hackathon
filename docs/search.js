export function installSearch(destinations){
  const get=id=>document.getElementById(id)
  const dialog=get('search')
  const query=get('query')
  const matches=get('matches')
  let active=0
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
  return openSearch
}
