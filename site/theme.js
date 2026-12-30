'use strict';
(()=>{
 const key='luma.appearance',html=document.documentElement,system=matchMedia('(prefers-color-scheme: dark)');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const motion=()=>!reduced.matches&&!document.body.classList.contains('paused');
 // A brief entrance while the first illustration loads. No dependency on the live API.
 if(!reduced.matches && !location.hash.startsWith('#finish=') && !/\/(?:auth-callback|clear-session|portal-api)(?:\.html)?$/.test(location.pathname)){
   const start=performance.now();
   html.classList.add('luma-loading');
   const dismiss=()=>{
     if(!html.classList.contains('luma-loading')||html.classList.contains('luma-leaving'))return;
     html.classList.add('luma-leaving');
     setTimeout(()=>html.classList.remove('luma-loading','luma-leaving'),230);
     clearTimeout(fallback);
     document.removeEventListener('keydown',dismiss);
     document.removeEventListener('pointerdown',dismiss);
   };
   const fallback=setTimeout(dismiss,2200);
   document.addEventListener('keydown',dismiss);
   document.addEventListener('pointerdown',dismiss);
   addEventListener('pagehide',()=>html.classList.remove('luma-loading','luma-leaving'),{once:true});
   document.addEventListener('DOMContentLoaded',async()=>{
     const hero=document.querySelector('.scene .mascot img,.mast .chibi-hero');
     if(hero?.decode)await hero.decode().catch(()=>{});
     setTimeout(dismiss,Math.max(0,630-(performance.now()-start)));
   },{once:true});
 }
 let preference,button,transition;
 try{preference=localStorage.getItem(key)}catch{}
 const moon='<path d="M21 13a9 9 0 0 1-10-10 9 9 0 1 0 10 10Z"/>';
 const sun='<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>';
 function update(){
   const dark=preference==='dark'||(preference!=='light'&&(html.dataset.defaultTheme==='dark'||system.matches));
   html.dataset.theme=dark?'dark':'light';
   const meta=document.querySelector('meta[name="theme-color"]');
   if(meta)meta.content=dark?'#0d162c':'#f6f8ff';
   if(!button)return;
   const label=html.lang==='en'?(dark?'Light mode':'Dark mode'):(dark?'Chuyển sang giao diện sáng':'Chuyển sang giao diện tối');
   button.setAttribute('aria-label',label);button.title=label;
   button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(dark?sun:moon)+'</svg>';
 }
 window.lumaCopied=control=>{
  if(!control||control.classList.contains('copied'))return;
  const icon=control.querySelector('svg');
  if(!icon)return;
  const prior=icon.cloneNode(true);
  icon.setAttribute('viewBox','0 0 24 24');
  icon.innerHTML='<path d="m4 12 5 5L20 6"/>';
  control.classList.add('copied');
  setTimeout(()=>{control.classList.remove('copied');icon.replaceWith(prior)},1450);
 };
 update();
 system.addEventListener('change',update);
 addEventListener('storage',event=>{if(!event.key||event.key===key){preference=event.newValue;update()}});
 document.addEventListener('DOMContentLoaded',()=>{
  const anchor=document.querySelector('.nav-bar .dash, #header .tools .user, .topbar #refresh, .nav #lang');
  if(!anchor)return;
  button=document.createElement('button');button.type='button';button.className='theme-toggle';
  button.onclick=()=>{
    preference=html.dataset.theme==='dark'?'light':'dark';
    try{localStorage.setItem(key,preference)}catch{}
    if(!motion()||!document.startViewTransition||transition){update();return}
    const rect=button.getBoundingClientRect();
    html.style.setProperty('--touch-x',rect.left+rect.width/2+'px');
    html.style.setProperty('--touch-y',rect.top+rect.height/2+'px');
    html.classList.add('theme-shift');
    transition=document.startViewTransition(update);
    transition.finished.finally(()=>{html.classList.remove('theme-shift');transition=null});
  };
  anchor.before(button);update();
  // One entrance per element. New search results are observed as they arrive.
  if('IntersectionObserver' in window){
   const selector='.product,.command,.quest-row,.moduleCard,.metric,.panel,.module,.highlights article,.guide li,.guide details,.account-card,.command-header,.toolbar,.channelList>div';
   const seen=new WeakSet();
   const observer=new IntersectionObserver(entries=>{
     let i=0;
     for(const {isIntersecting,target} of entries){
       if(!isIntersecting)continue;
       observer.unobserve(target);
       if(!motion())continue;
       target.style.setProperty('--stagger',Math.min(i++,5));
       target.classList.add('in-view');
     }
   },{threshold:0.02});
   const observe=node=>{
    if(seen.has(node))return;
    seen.add(node);observer.observe(node);
   };
   document.querySelectorAll(selector).forEach(observe);
   new MutationObserver(records=>{
    for(const record of records){
     for(const node of record.removedNodes){
      if(node.nodeType!==1)continue;
      if(seen.has(node))observer.unobserve(node);
      node.querySelectorAll(selector).forEach(el=>observer.unobserve(el));
     }
     for(const node of record.addedNodes){
      if(node.nodeType!==1)continue;
      if(node.matches(selector))observe(node);
      node.querySelectorAll(selector).forEach(observe);
     }
    }
   }).observe(document.body,{childList:true,subtree:true});
   document.addEventListener('animationend',e=>{
     if(e.animationName==='luma-rise'&&e.target.classList.contains('in-view')){
      // Keep the class until the nested art and progress animations have finished.
      setTimeout(()=>e.target.classList.remove('in-view'),780);
     }
   });
  }
  new MutationObserver(update).observe(html,{attributes:true,attributeFilter:['lang']});
 });
})();
