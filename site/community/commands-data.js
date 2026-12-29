'use strict';
// Preserve Discord command syntax.
const lumaDirectory = (() => {
 const preferred = ['/batdau','luma daily','luma shop','/quest','luma stat','/ai','/music play','luma recap','luma drama','luma tiktok','luma fb','luma ig','luma threads','luma x','luma reddit'];
 const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
 const priority = row => preferred.includes(row.name) ? preferred.indexOf(row.name) : preferred.length;
 function expand({commands, prefix}){
   const rows = [];
   function add(c, name, node) {
     if(node.options?.length){
       for(const child of node.options)add(c,name+' '+child.name,child);
       return;
     }
     const plain = name.startsWith('luma ');
     const aliases = plain ? c.aliases || [] : [];
     const description = node.description || c.description;
     rows.push({name,description,group:c.category,aliases,plain,usage:plain?c.usage:name,
       search:normalize([name,description,c.category,window.lumaLocale.english(description),window.lumaLocale.english(c.category),...aliases].join(' '))});
   }
   for(const c of commands)add(c,'/'+c.name,c);
   for(const c of prefix)add(c,c.name,c);
   return rows.sort((a,b)=>priority(a)-priority(b)||a.name.localeCompare(b.name,'vi'));
 }
 const subscribers=new Set();
 let latest, signature='',busy=false;
 const valid=data=>Array.isArray(data?.commands)&&Array.isArray(data?.prefix)&&
   data.commands.length+data.prefix.length>0&&[...data.commands,...data.prefix].every(c=>typeof c?.name==='string'&&typeof c.category==='string'&&typeof c.description==='string');
 async function refresh(){
   if(busy)return;
   busy=true;
   try{
     const res=await (window.lumaData||fetch)('./api/commands',{cache:'no-store',signal:AbortSignal.timeout(16000)});
     if(!res.ok)throw Error('catalog');
     const data=await res.json();
     if(!valid(data))throw Error('incomplete');
     publish(data);
   }catch{
     if(!latest)try{
       const file=await fetch('./community/registry.json',{cache:'no-cache',signal:AbortSignal.timeout(9000)});
       const data=await file.json();
       if(file.ok&&valid(data))publish(data);
     }catch{}
     if(!latest)for(const fn of subscribers)fn(null);
   }finally{busy=false}
 }
 function publish(data){
   const rows=expand(data),key=JSON.stringify(rows);
   if(key===signature)return;
   latest=rows;signature=key;
   for(const fn of subscribers)fn(rows)
 }
 function subscribe(fn){
   subscribers.add(fn);
   if(latest)fn(latest);else refresh()
 }
 setInterval(()=>{if(!document.hidden)refresh()},30000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 window.addEventListener('online',refresh);
 window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});

 function search(rows, input, group, mode='all') {
   let term=normalize(input.trim()).replace(/\s+/g,' ');
   const slashQuery=term.startsWith('/');
   if(slashQuery){mode='slash';term=term.slice(1)}
   else if(/^(bc|luma) /.test(term)){mode='prefix';term=term.replace(/^(bc|luma) /,'')}
   const words=term.split(' ');
   function rank(r){
     const names=[r.name.replace(/^(\/|luma )/,''),...r.aliases];
     return names.includes(term)?0:names.some(x=>x.startsWith(term))?1:2;
   }
   const found=rows.filter(r=>(group==='Tất cả'||group===r.group)
     &&(mode==='all'||r.plain===(mode==='prefix'))
     &&words.every(w=>(slashQuery?r.name:r.search).includes(w)));
   return term?found.sort((a,b)=>rank(a)-rank(b)):found;
 }
 return {subscribe,search,get ready(){return new Promise(resolve=>subscribe(rows=>{if(rows)resolve(rows)}))}};
})();
