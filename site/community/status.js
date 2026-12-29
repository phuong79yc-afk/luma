'use strict';

const chart=createLatencyChart($('#graph'));
let rows=[],checking=false,demo=false,checked=0;
function duration(seconds){
  if(!Number.isFinite(seconds))return '—';
  const days=Math.floor(seconds/86400);
  const hours=Math.floor(seconds/3600)%24;
  return days?`${days} ngày ${hours}h`:`${hours}h ${Math.floor(seconds/60)%60}p`;
}
function pill(text,state) {
  return `<span class="state ${state}">${esc(text)}</span>`;
}
function modulesView() {
  const search=clean($('#q').value.trim()),filter=$('#state').value;
  const filtered=rows.filter(item=>clean([item.name,moduleInfo[item.name]?.[0],window.lumaLocale.english(moduleInfo[item.name]?.[0]||item.name)].join(' ')).includes(search)
    && (filter==='all'||item.enabled===(filter==='on')));
  $('#module-total').textContent=filtered.length;
  $('#modules').innerHTML=filtered.map(item=>{
    const [name,,icon,color]=moduleInfo[item.name]||[item.name,null,'gear','blue'];
    return `<article class="card module">${chip(icon,color)}<b>${esc(name)}</b>${item.enabled?pill('Đang bật','ok'):pill('Đã tắt','idle')}</article>`;
  }).join('')||empty(rows.length?'Không tìm thấy mô-đun phù hợp.':'Chưa có danh sách mô-đun.');
}
$('#q').oninput=$('#state').onchange=modulesView;
async function check(full=false) {
  if(checking)return;
  checking=true;
  $('#refresh').disabled=true;
  try {
    const now=Date.now();
    const data=demo?{online:true,guilds:42,users:2684,ping:34+Math.round(7*Math.sin(now/25000)),uptime:391320+Math.floor(performance.now()/1000)}
      :await api('status').catch(()=>null);
    const known=typeof data?.online==='boolean';
    if(full||now-checked>=120000) {
      if(!demo)rows=(await api('management/modules?include=available').catch(()=>null))?.modules||[];
      checked=now;
      modulesView();
    }
    $('.service').dataset.health=known?(data.online?'up':'down'):'unknown';
    $('#health').textContent=known?(data.online?'Đang hoạt động':'Bot ngoại tuyến'):'Chưa kết nối';
    $('#updated').textContent='Kiểm tra lúc '+new Date().toLocaleTimeString('vi-VN');
    $('#warning').hidden=known&&!!rows.length;
    $('#warning').textContent=!known?'Không nhận được phản hồi từ máy chủ. Hãy thử làm mới.':'Chưa tải được mô-đun.';
    const ping=data?.online&&Number.isFinite(data.ping)&&data.ping>=0?data.ping:null;
    chart.update(ping);
    $('#stats').innerHTML=metric('Máy chủ',known?fmt(data.guilds):'—','gear')+
      metric('Thành viên',known?fmt(data.users):'—','users','purple')+
      metric('Độ trễ',ping===null?'—':ping+' ms','signal','green')+
      metric('Thời gian chạy',duration(data?.uptime),'moon','gold');
    $('#services').innerHTML=`<div>Máy chủ web ${known?pill('Hoạt động','ok'):pill('Mất kết nối','bad')}</div>
      <div>Discord ${!known?pill('Chưa rõ','idle'):data.online?pill('Trực tuyến','ok'):pill('Ngoại tuyến','bad')}</div>
      <div>Mô-đun đang bật <b>${rows.length?rows.filter(m=>m.enabled).length+' / '+rows.length:'—'}</b></div>`;
  } finally {checking=false;$('#refresh').disabled=false;}
}
async function monitor(){
  demo=await isPreview();
  if(demo){
    $('[data-sample]').hidden=false;
    rows=Object.keys(moduleInfo).map(name=>({name,enabled:!['freefire-module','christmas-module','exclusive-module'].includes(name)}));
    chart.seed(Array.from({length:91},(_,i)=>({time:Date.now()-(90-i)*20000,value:Math.round(34+6*Math.sin(i*.5)+3*Math.cos(i*1.3)+4*Math.sin(i*.27)+9*(i%13===0))})));
  }
  await check(true);
  $('#refresh').onclick=()=>check(true);
  setInterval(()=>{if(!document.hidden)check();},20000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check(true);});
}
monitor();
