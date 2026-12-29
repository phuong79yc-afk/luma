'use strict'
;(() => {
  if (!HTMLElement.prototype.showPopover) return
  const t=(vi,en)=>document.documentElement.lang==='en'?en:vi
  const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('đ','d').trim()
  const el=(tag,cls,text)=>{
    const node=document.createElement(tag)
    node.className=cls
    if(text!=null)node.textContent=text
    return node
  }
  function avatar(option){
    const name=option.text.trim()
    const letters=name.split(/\s+/).slice(0,2).map(word=>Array.from(word)[0]).join('').toUpperCase()
    const box=el('span','gp-avatar',option.value?letters:'')
    box.setAttribute('aria-hidden','true')
    const icon=option.dataset.icon
    if(!option.value||(/^\d{1,20}$/.test(option.value)&&/^(a_)?[0-9a-f]{32}$/i.test(icon))){
      const img=el('img','')
      img.alt=''
      img.loading='lazy'
      img.referrerPolicy='no-referrer'
      img.onerror=()=>img.remove()
      img.src=option.value?'https://cdn.discordapp.com/icons/'+option.value+'/'+icon+'.png?size=64':'./luma-tab.png'
      box.append(img)
    }
    return box
  }
  function install(select){
    const key='gp-'+select.id
    const trigger=el('button','gp-trigger')
    trigger.type='button'
    trigger.id=key
    trigger.translate=false
    trigger.setAttribute('aria-expanded','false')
    trigger.setAttribute('aria-haspopup','dialog')
    trigger.setAttribute('aria-controls',key+'-panel')
    const panel=el('div','gp-panel')
    panel.popover='auto'
    panel.id=key+'-panel'
    panel.setAttribute('role','dialog')
    panel.translate=false
    const search=el('input','gp-search')
    search.type='search'
    search.autocomplete='off'
    search.setAttribute('role','combobox')
    search.setAttribute('aria-expanded','true')
    search.setAttribute('aria-autocomplete','list')
    const list=el('div','gp-list')
    list.id=key+'-list'
    list.setAttribute('role','listbox')
    search.setAttribute('aria-controls',list.id)
    const empty=el('div','gp-empty')
    empty.setAttribute('role','status')
    panel.append(search,list,empty)
    document.body.append(panel)
    select.after(trigger)
    select.classList.add('gp-original')
    select.tabIndex=-1
    select.setAttribute('aria-hidden','true')
    const labels=Array.from(select.labels||[])
    for(const label of labels)if(label.htmlFor===select.id)label.htmlFor=trigger.id
    const opened=()=>panel.matches(':popover-open')
    function sync(){
      const option=select.selectedOptions[0]
      const title=labels[0]?.textContent||select.getAttribute('aria-label')||t('Máy chủ','Server')
      trigger.hidden=select.hidden||!option
      trigger.disabled=select.disabled
      trigger.setAttribute('aria-label',title+' · '+(option?.text||''))
      panel.setAttribute('aria-label',title)
      if(option)trigger.replaceChildren(avatar(option),el('span','gp-title',option.text))
      else trigger.replaceChildren()
      if(opened()){
        if(trigger.disabled||trigger.hidden)panel.hidePopover()
        else render()
      }
    }
    function place(){
      if(!opened())return
      const r=trigger.getBoundingClientRect(),v=window.visualViewport
      const left=v?.offsetLeft||0,top=v?.offsetTop||0
      const w=v?.width||innerWidth,h=v?.height||innerHeight
      if(!r.width||r.bottom<top||r.top>top+h){panel.hidePopover();return}
      const width=Math.min(w-20,Math.max(300,r.width))
      const below=h+top-r.bottom-8,above=r.top-top-8
      const up=below<255&&above>below
      Object.assign(panel.style,{width:width+'px',left:Math.max(left+10,Math.min(r.left,left+w-width-10))+'px',
        maxHeight:Math.min(390,Math.max(135,(up?above:below)-10))+'px'})
      panel.style.top=Math.max(top+6,Math.min(top+h-panel.offsetHeight-6,up?r.top-8-panel.offsetHeight:r.bottom+8))+'px'
    }
    let active=-1
    function highlight(index){
      list.children[active]?.classList.remove('gp-active')
      active=index
      const row=list.children[index]
      if(!row){search.removeAttribute('aria-activedescendant');return}
      row.classList.add('gp-active')
      search.setAttribute('aria-activedescendant',row.id)
      if(row.offsetTop<list.scrollTop)list.scrollTop=row.offsetTop
      else if(row.offsetTop+row.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=row.offsetTop+row.offsetHeight-list.clientHeight
    }
    function choose(row){
      if(!row)return
      const index=Number(row.dataset.index)
      panel.hidePopover()
      trigger.focus({preventScroll:true})
      if(select.selectedIndex===index||select.disabled||!select.options[index]||select.options[index].disabled)return
      select.selectedIndex=index
      select.dispatchEvent(new Event('input',{bubbles:true}))
      select.dispatchEvent(new Event('change',{bubbles:true}))
      sync()
    }
    function render(){
      const q=fold(search.value)
      const rows=[]
      for(const o of select.options){
        if(o.hidden||o.disabled||(q&&!fold(o.text+' '+o.value).includes(q)))continue
        const row=el('div','gp-option')
        row.id=key+'-row-'+o.index
        row.dataset.index=o.index
        row.setAttribute('role','option')
        row.setAttribute('aria-selected',String(o.selected))
        row.append(avatar(o),el('span','gp-title',o.text))
        rows.push(row)
      }
      list.replaceChildren(...rows)
      empty.hidden=!!rows.length
      empty.textContent=rows.length?'':t('Không tìm thấy máy chủ','No servers found')
      list.scrollTop=0
      place()
      highlight(rows.length?Math.max(0,rows.findIndex(r=>r.getAttribute('aria-selected')==='true')):-1)
    }
    function open(){
      if(opened()){panel.hidePopover();return}
      search.value=''
      search.placeholder=t('Tìm theo tên hoặc ID…','Search by name or ID…')
      search.setAttribute('aria-label',t('Tìm máy chủ','Search servers'))
      panel.showPopover({source:trigger})
      trigger.setAttribute('aria-expanded','true')
      render()
      search.focus({preventScroll:true})
    }
    trigger.onclick=open
    trigger.onkeydown=e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();open()}}
    search.oninput=render
    search.onkeydown=e=>{
      if(e.isComposing)return
      if(e.key==='Tab'){panel.hidePopover();trigger.focus({preventScroll:true});return}
      if(!['ArrowDown','ArrowUp','Enter','Escape'].includes(e.key))return
      e.preventDefault()
      if(e.key==='Escape'){panel.hidePopover();trigger.focus({preventScroll:true})}
      else if(e.key==='Enter')choose(list.children[active])
      else if(list.children.length)highlight((active+(e.key==='ArrowDown'?1:-1)+list.children.length)%list.children.length)
    }
    list.onclick=e=>choose(e.target.closest('.gp-option'))
    panel.ontoggle=()=>trigger.setAttribute('aria-expanded',String(opened()))
    for(const target of [window,window.visualViewport])if(target){
      target.addEventListener('resize',place)
      target.addEventListener('scroll',e=>{if(e.target!==list)place()},true)
    }
    window.addEventListener('hashchange',()=>{if(opened())panel.hidePopover()})
    select.addEventListener('change',()=>queueMicrotask(sync))
    new MutationObserver(sync).observe(select,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','disabled','selected','data-icon']})
    document.addEventListener('luma:language',sync)
    sync()
  }
  document.querySelectorAll('#guild,#scope-select').forEach(install)
})()

