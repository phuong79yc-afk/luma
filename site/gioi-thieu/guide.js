'use strict';
(() => {
 const guide=document.getElementById('guide')
 const tabs=[...guide.querySelectorAll('[role=tab]')]
 const panels=tabs.map(t=>document.getElementById(t.getAttribute('aria-controls')))
 const toast=document.getElementById('guide-toast')
 let timer
 function select(index,focus=false){
  if(index<0)return
  tabs.forEach((tab,i)=>{
   tab.setAttribute('aria-selected',String(i===index))
   tab.tabIndex=i===index?0:-1
   panels[i].hidden=i!==index
  })
  toast.textContent=''
  if(focus)tabs[index].focus({preventScroll:true})
 }
 function activate(i){
  select(i,true)
  history.replaceState(history.state,'','#'+tabs[i].id.slice(6))
 }
 tabs.forEach((tab,i)=>{
  tab.onclick=()=>activate(i)
  tab.onkeydown=e=>{
   const keys={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}
   if(!Object.hasOwn(keys,e.key))return
   e.preventDefault()
   activate(keys[e.key])
  }
 })
 function deepLink(){
  const i=tabs.findIndex(t=>t.id==='topic-'+location.hash.slice(1))
  if(i<0)return
  select(i)
  guide.scrollIntoView({block:'start',behavior:'instant'})
 }
 addEventListener('hashchange',deepLink)
 deepLink()
 guide.addEventListener('click',async e=>{
  const button=e.target.closest('[data-snippet]')
  if(!button)return
  const example=button.closest('.lesson').querySelector('code')
  const en=document.documentElement.lang==='en'
  try{
   await navigator.clipboard.writeText(button.dataset.snippet)
   toast.textContent=(en?'Copied ':'Đã sao chép ')+button.dataset.snippet
   window.lumaCopied?.(button)
  }catch{
   const range=document.createRange()
   range.selectNodeContents(example)
   const selection=window.getSelection()
   selection.removeAllRanges()
   selection.addRange(range)
   toast.textContent=en?'Copy the highlighted command.':'Hãy sao chép phần lệnh được chọn.'
  }
  clearTimeout(timer)
  timer=setTimeout(()=>{toast.textContent=''},3200)
 })
})()

