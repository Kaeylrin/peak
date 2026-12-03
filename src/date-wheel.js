const months = Array.from({length:12}, (_, month) => new Intl.DateTimeFormat(undefined,{month:'long'}).format(new Date(2024,month,1)))
const dateLabel = new Intl.DateTimeFormat(undefined,{dateStyle:'medium'})
const number = (value) => String(value).padStart(2,'0')

export function formatWheelDate(iso) {
  const [year,month,day] = iso.split('-').map(Number)
  const date = new Date(2000,0,1,12)
  date.setFullYear(year,month-1,day)
  return dateLabel.format(date)
}

export function mountDateWheel(root, iso, cue) {
  let [year,month,day] = iso.split('-').map(Number)
  const current = new Date().getFullYear()
  const firstYear = Math.min(current-60, year)
  const lastYear = Math.max(current+60, year)
  const output = root.querySelector('[data-wheel-date]')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const panes = new Map()
  const timers = new Map()
  function daysInMonth() {
    const date = new Date(2000,0,1,12)
    date.setFullYear(year,month,0)
    return date.getDate()
  }

  function updateOutput() {
    const value = String(year).padStart(4,'0')+'-'+number(month)+'-'+number(day)
    output.value = formatWheelDate(value)
    output.dataset.value = value
  }
  function options(column) {
    if (column === 'month') return months.map((label,index)=>[index+1,label])
    if (column === 'day') return Array.from({length:daysInMonth()},(_,index)=>[index+1,index+1])
    return Array.from({length:lastYear-firstYear+1},(_,index)=>[firstYear+index,firstYear+index])
  }
  function selectVisual(column, value, scroll) {
    const pane = panes.get(column)
    pane.querySelector('[aria-selected="true"]')?.setAttribute('aria-selected','false')
    const choice = pane.querySelector('[data-value="'+value+'"]')
    choice.setAttribute('aria-selected','true')
    pane.setAttribute('aria-activedescendant',choice.id)
    if (scroll) {
      pane.dataset.target = value
      pane.scrollTo({top:choice.offsetTop-(pane.clientHeight-choice.offsetHeight)/2,behavior:scroll})
    }
  }
  function paint(column, value) {
    const pane = panes.get(column)
    pane.innerHTML = options(column).map(([key,label])=>
      '<div role="option" id="wheel-'+column+'-'+key+'" aria-selected="false" data-value="'+key+'">'+label+'</div>').join('')
    selectVisual(column,value,'instant')
  }
  function choose(column, value, scroll) {
    const previous = column==='month'?month:column==='day'?day:year
    if (column==='month') month = value
    else if (column==='day') day = value
    else year = value
    selectVisual(column,value,scroll)
    if (column!=='day' && value!==previous) {
      day = Math.min(day,daysInMonth())
      paint('day',day)
    }
    updateOutput()
    if (value!==previous) cue('select')
  }

  for (const column of ['month','day','year']) {
    const pane = root.querySelector('[data-wheel="'+column+'"]')
    panes.set(column,pane)
    paint(column,column==='month'?month:column==='day'?day:year)
    pane.addEventListener('click',(event)=>{
      const choice=event.target.closest('[data-value]')
      if (choice) choose(column,+choice.dataset.value,reduce.matches?'instant':'smooth')
    })
    pane.addEventListener('keydown',(event)=>{
      const selected=+pane.querySelector('[aria-selected="true"]').dataset.value
      const first=+pane.firstElementChild.dataset.value,last=+pane.lastElementChild.dataset.value
      const keys={ArrowUp:selected-1,ArrowDown:selected+1,Home:first,End:last,PageUp:selected-5,PageDown:selected+5}
      if (!Object.hasOwn(keys,event.key)) return
      event.preventDefault()
      choose(column,Math.max(first,Math.min(last,keys[event.key])),reduce.matches?'instant':'smooth')
    })
    pane.addEventListener('scroll',()=>{
      clearTimeout(timers.get(column))
      timers.set(column,setTimeout(()=>{
        if (!pane.isConnected) return
        const index = Math.round(pane.scrollTop / pane.firstElementChild.offsetHeight)
        const choice = pane.children[index]
        if (!choice) return
        if (pane.dataset.target) {
          if (pane.dataset.target===choice.dataset.value) delete pane.dataset.target
          return
        }
        choose(column,+choice.dataset.value)
      },150))
    },{passive:true})
    for (const event of ['wheel','pointerdown']) pane.addEventListener(event,()=>{delete pane.dataset.target},{passive:true})
  }
  updateOutput()
}
