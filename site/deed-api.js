'use strict';
// Static page client. Keep application API calls bound to the paired origin and frame.
(()=>{
 if(location.pathname==='/'||location.pathname==='/index.html'){
  if(/^#(?:finish=[A-Za-z0-9_-]{43}|cancel|dashboard)$/.test(location.hash)){
   location.replace('./manage.html'+location.hash);
   return;
  }
  const aliases={'#lenh':'#commands','#huongdan':'#guide','#status':'#live'};
  if(Object.hasOwn(aliases,location.hash))location.hash=aliases[location.hash];
 }
 const origin='https://oppo-a6t.tail8c718c.ts.net';
 const pending=new Map();
 let frame,serial=0,ready=false;
 function send(id,p){frame.contentWindow.postMessage({id,path:p.path,body:p.body},origin)}
 addEventListener('message',e=>{
  if(!frame||e.source!==frame.contentWindow||e.origin!==origin||!e.data)return;
  if(e.data.ready&&!ready){
    ready=true;
    for(const [id,p] of pending)send(id,p);
    return;
  }
  const req=pending.get(e.data.id);
  if(req)req.resolve(e.data.status,e.data.data);
 });
 window.lumaData=(url,options={})=>new Promise(resolve=>{
  if(top!==self||typeof url!=='string'||!url.startsWith('./api/'))return resolve(new Response('{}',{status:403}));
  const route=url.slice(6);
  if(route.startsWith('user/')||['auth/discord/callback','auth/verify','auth/signout'].includes(route)){
    const {ticket,proof}=options.body?JSON.parse(options.body):{};
    fetch('/member-session',{method:'POST',headers:{'Content-Type':'application/json','X-Luma':'member'},
      body:JSON.stringify({path:route,ticket,proof}),credentials:'same-origin',cache:'no-store',redirect:'error',
      signal:options.signal||AbortSignal.timeout(22000)}).then(resolve,()=>resolve(new Response('{}',{status:503})));
    return;
  }
  const id=++serial;
  const p={path:url.slice(6),body:options.body?JSON.parse(options.body):undefined};
  const expire=()=>p.resolve(503);
  const timeout=setTimeout(expire,23500);
  p.resolve=(status,data)=>{
    pending.delete(id);clearTimeout(timeout);
    options.signal?.removeEventListener('abort',expire);
    resolve(new Response(JSON.stringify(data||{}),{status,headers:{'Content-Type':'application/json'}}));
  };
  if(options.signal?.aborted)return expire();
  options.signal?.addEventListener('abort',expire,{once:true});
  pending.set(id,p);
  if(!frame){
    frame=document.createElement('iframe');frame.hidden=true;frame.title='Luma';
    frame.src=origin+'/bot/portal-api.html?site=pages';document.body.append(frame);
  }
  if(ready)send(id,p);
 });
})();
