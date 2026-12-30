'use strict';
(()=>{
  const chart=createLatencyChart($('#graph'));
  const demo=location.protocol==='file:'||new URLSearchParams(location.search).get('demo')==='1';
  const samples=[];
  let rows=[],lastModules=0,busy=false,stale=false;
  const number=v=>Number.isFinite(v)&&v>=0?v.toLocaleString('vi-VN'):'—';
  function duration(value){
    if(!Number.isFinite(value)||value<0)return '—';
    const days=Math.floor(value/86400),hours=Math.floor(value/3600)%24;
    return days?days+'d '+hours+'h':hours+'h '+Math.floor(value/60)%60+'m';
  }
  const pill=(value,yes,no)=>'<span class="badge '+(value==null?'unknown':value?'yes':'no')+'">'+(value==null?'—':value?yes:no)+'</span>';
  const clean=s=>s.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
  function modulesView(){
    const query=clean($('#q').value.trim()),filter=$('#state').value;
    const filtered=rows.filter(item=>{
      const label=moduleInfo[item.name]?.[0]||item.name;
      return clean([item.name,label,window.lumaLocale.english(label)].join(' ')).includes(query)
        &&(filter==='all'||item.enabled===(filter==='on'));
    });
    $('#module-total').textContent=filtered.length+' / '+rows.length;
    $('#module-list').innerHTML=filtered.map(item=>{
      const [name,,symbol]=Object.hasOwn(moduleInfo,item.name)?moduleInfo[item.name]:[item.name,null,'gear'];
      return '<div>'+icon(symbol)+'<b>'+esc(name)+'</b>'+pill(item.enabled,'Đang bật','Đã tắt')+'</div>';
    }).join('')||'<p>'+(rows.length?'Không tìm thấy mô-đun phù hợp.':'Chưa có danh sách mô-đun.')+'</p>';
  }
  $('#q').oninput=$('#state').onchange=modulesView;
  function stats(data,ping){
    const available=typeof data?.online==='boolean',on=rows.filter(m=>m.enabled).length;
    const items=[
      ['server','Máy chủ',available?number(data.guilds):'—'],
      ['users','Thành viên',available?number(data.users):'—'],
      ['pulse','Độ trễ',ping==null?'—':number(ping)+' ms'],
      ['clock','Thời gian chạy',available?duration(data.uptime):'—'],
      ['layers','Mô-đun đang bật',rows.length?on+' / '+rows.length:'—'],
      ['shield','Discord',available?data.online?'Trực tuyến':'Ngoại tuyến':'—']
    ];
    $('#stats').innerHTML=items.map(([symbol,title,value])=>'<div class="surface figure"><div><i>'+icon(symbol)+'</i>'+title+'</div><strong>'+value+'</strong></div>').join('');
  }
  function time(ts){return new Date(ts).toLocaleTimeString('vi-VN')}
  function connections(known,data,ping,now){
    const web=pill(known,'Hoạt động','Mất kết nối'),bot=pill(known?data.online:null,'Trực tuyến','Ngoại tuyến');
    const list=[['server','Máy chủ web',web],['bot','Discord',bot],['layers','Mô-đun',pill(!stale&&rows.length>0,'Hoạt động',tr('Chưa cập nhật','Not updated'))]];
    $('#services').innerHTML=list.map(([symbol,title,state])=>'<div>'+icon(symbol)+title+state+'</div>').join('');
    samples.unshift('<tr><td>'+time(now)+'</td><td>'+web+'</td><td>'+bot+'</td><td>'+(ping==null?'—':ping+' ms')+'</td></tr>');
    samples.length=Math.min(samples.length,5);
    $('#samples').innerHTML=samples.join('');
  }
  async function read(path){
    const fetchData=window.lumaData||fetch;
    const response=await fetchData('./api/'+path,{cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(!response.ok)return null;
    const result=await response.json();
    return result?.success===false?null:result;
  }
  async function check(full=false){
    if(busy)return;
    busy=true;$('#refresh').disabled=true;
    try{
      const now=Date.now(),update=full||now-lastModules>=120000;
      const [data,modules]=await Promise.all([
        demo?{online:true,guilds:42,users:2684,ping:34+Math.round(7*Math.sin(now/25000)),uptime:391320+Math.floor(performance.now()/1000)}:read('status').catch(()=>null),
        update&&!demo?read('management/modules?include=available').catch(()=>null):null
      ]);
      if(update){
        if(!demo){
          stale=!Array.isArray(modules?.modules);
          if(!stale)rows=modules.modules.filter(m=>typeof m?.name==='string'&&typeof m.enabled==='boolean');
        }
        lastModules=stale?0:now;
        modulesView();
      }
      const known=typeof data?.online==='boolean';
      $('.bot-card').dataset.health=known?data.online?'up':'down':'unknown';
      $('#health').textContent=known?data.online?'Đang hoạt động':'Bot ngoại tuyến':'Chưa kết nối';
      const stamp=Date.now();
      $('#updated').textContent='Kiểm tra lúc '+time(stamp);
      $('#warning').hidden=known&&!stale;
      $('#warning').textContent=!known?'Không nhận được phản hồi từ máy chủ. Hãy thử làm mới.':stale&&rows.length?tr('Danh sách mô-đun chưa cập nhật. Đang hiển thị lần kiểm tra trước.','Modules could not refresh. Showing last known values.'):'Chưa tải được mô-đun.';
      const ping=data?.online&&Number.isFinite(data.ping)&&data.ping>=0?Math.round(data.ping):null;
      chart.update(ping,stamp);
      stats(data,ping);connections(known,data,ping,stamp);
    }finally{
      busy=false;$('#refresh').disabled=false;$('#stats').setAttribute('aria-busy','false');
    }
  }
  if(demo){
    $('[data-sample]').hidden=false;
    rows=Object.keys(moduleInfo).map(name=>({name,enabled:!['freefire-module','christmas-module','exclusive-module'].includes(name)}));
    chart.seed(Array.from({length:91},(_,i)=>({time:Date.now()-(90-i)*20000,value:Math.round(34+6*Math.sin(i*.5)+3*Math.cos(i*1.3)+4*Math.sin(i*.27)+9*(i%13===0))})));
  }
  stats(null,null);
  $('#refresh').onclick=()=>check(true);
  check(true);
  setInterval(()=>{if(!document.hidden)check()},20000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check(true)});
})();
