'use strict';
(() => {
 const $=selector=>document.querySelector(selector)
 const viewer=$('#zoom-shot')
 const image=$('#zoom-image')
 const prints=[...document.querySelectorAll('[data-show]')]
 const shots=prints.filter(button=>!button.closest('.scrapbook'))
 const language=()=>document.documentElement.lang==='en'?'en':'vi'
 const title=button=>language()==='en'?button.dataset.english:button.dataset.vi
 const src=button=>'./gioi-thieu/show-'+button.dataset.show+'-'+language()+'.webp'
 let current=0
 function render(index){
   current=(index+shots.length)%shots.length
   const button=shots[current]
   const wide=button.closest('#screens')
   const category=language()==='en'?(wide?'Dashboard':'Example'):(wide?'Dashboard':'Minh họa')
   $('#shot-title').textContent=category+' · '+title(button)
   $('#shot-link').href=button.dataset.href
   image.alt=title(button)
   image.src=src(button)
   viewer.classList.toggle('wide-shot',!!wide)
 }
 function localize(){
   for(const button of prints){
     const img=button.querySelector('img')
     if(img.getAttribute('src')!==src(button))img.src=src(button)
     const name=title(button)
     button.setAttribute('aria-label',(language()==='en'?'Enlarge ':'Phóng to ')+name)
     if(button.closest('.scrapbook'))img.alt=name
   }
   $('#shot-close').setAttribute('aria-label',language()==='en'?'Close':'Đóng')
   if(viewer.open)render(current)
 }
 for(const button of prints){
   button.addEventListener('click',()=>{
     render(shots.findIndex(item=>item.dataset.show===button.dataset.show))
     viewer.showModal()
   })
 }
 $('#prev-shot').onclick=()=>render(current-1)
 $('#next-shot').onclick=()=>render(current+1)
 $('#shot-link').onclick=$('#shot-close').onclick=()=>viewer.close()
 viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close()})
 viewer.addEventListener('keydown',e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     e.preventDefault()
     render(current+(e.key==='ArrowLeft'?-1:1))
   }
 })
 let gesture
 image.addEventListener('touchstart',e=>{gesture=e.touches.length===1?e.touches[0]:null},{passive:true})
 image.addEventListener('touchend',e=>{
   if(!gesture||e.touches.length)return
   const dx=e.changedTouches[0].clientX-gesture.clientX
   const dy=e.changedTouches[0].clientY-gesture.clientY
   if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6)render(current+(dx>0?-1:1))
   gesture=null
 },{passive:true})
 document.addEventListener('luma:language',localize)
 localize()
 if('IntersectionObserver' in window){
   const observer=new IntersectionObserver(entries=>{
     for(const entry of entries)if(entry.isIntersecting){
       entry.target.classList.add('in-view')
       observer.unobserve(entry.target)
     }
   },{threshold:.06})
   document.querySelectorAll('.photos').forEach(item=>observer.observe(item))
 }
})()

