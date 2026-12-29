'use strict';
const icons={'Tất cả':'dashboard','Âm nhạc':'music','AI':'spark','Trò chơi':'mask','Kinh tế':'coin','Quản lý':'lock','Tiện ích':'bulb','Cộng đồng':'users'};
let items=[],selected='Tất cả',mode='all',limit=12;
const search=$('#q');
function display(rows) {
  items=rows;
  const groups=['Tất cả',...new Set(items.map(r=>r.group))];
  if(!display.initialized&&groups.includes(query.get('group')))selected=query.get('group');
  display.initialized=true;
  if(!groups.includes(selected))selected='Tất cả';
  $('#commands').setAttribute('aria-busy','false');
  $('#groups').innerHTML=groups.map(label=>`<button aria-pressed="${label===selected}" data-group="${esc(label)}">
    ${label==='Tất cả'?svg('dashboard'):window.bcIcon(icons[label]||'gear',19)}${esc(label)}
    <small>${label==='Tất cả'?items.length:items.filter(r=>r.group===label).length}</small></button>`).join('');
  renderCommands();
}
function renderCommands(){
  const url=new URL(location.href);
  for(const [name,value] of Object.entries({q:search.value,mode:mode==='all'?'':mode,group:selected==='Tất cả'?'':selected})){
    if(value)url.searchParams.set(name,value);
    else url.searchParams.delete(name);
  }
  if(url.href!==location.href && location.protocol.startsWith('http')){
    try{history.replaceState(null,'',url)}catch{/* Filtering also works when history is unavailable. */}
  }
  const found=lumaDirectory.search(items,search.value,selected,mode);
  $('#cmd-title').textContent=selected==='Tất cả'?'Tất cả lệnh':selected;
  $('#result').textContent=found.length+' cách dùng';
  $('#commands').innerHTML=found.slice(0,limit).map(item=>{
   const alias=item.aliases.length?'Bí danh · '+item.aliases.join(', '):'';
   const tips=[item.usage!==item.name?item.usage:'',alias].filter(Boolean);
   return `<article class="card command"><div><code>${esc(item.name)}</code><p>${esc(item.description)}</p>
    ${tips.map(v=>'<small>'+esc(v)+'</small>').join('')}</div>
    <button class="round" data-copy="${esc(item.name)}" aria-label="Sao chép ${esc(item.name)}" title="Sao chép">${svg('copy')}</button>
    </article>`;
  }).join('') || empty('Không thấy lệnh phù hợp. Thử đổi từ khóa hoặc chọn Tất cả.');
  $('#show-more').hidden=found.length<=limit;
}
$('#groups').onclick=event=>{
 const group=event.target.closest('button')?.dataset.group;
 if(!group)return;
 selected=group;
 $$('[data-group]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===selected)));
 limit=12;renderCommands();
};
function selectMode(key) {
 mode=key;
 $$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===key)));
}
let manualMode=['slash','prefix'].includes(query.get('mode'))?query.get('mode'):'all';
$$('[data-mode]').forEach(b=>b.onclick=()=>{
 manualMode=b.dataset.mode;
 selectMode(manualMode);
 search.value=search.value.replace(/^(?:\/|(?:luma|bc)\s+)/i,'');
 limit=12;renderCommands();
});
search.value=query.get('q')||'';
const inferredMode=()=>/^\//.test(search.value.trimStart())?'slash':/^(luma|bc)\s/i.test(search.value.trimStart())?'prefix':null;
if(inferredMode())manualMode='all';
selectMode(inferredMode()||manualMode);
search.oninput=()=>{
 selectMode(inferredMode()||manualMode);
 limit=12;renderCommands();
};
document.addEventListener('keydown',event=>{
 if(event.key==='/'&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&document.activeElement!==search){
   event.preventDefault();search.focus();
 }
});
$('#show-more').onclick=()=>{
 const previous=limit;
 limit+=12;renderCommands();$$('.command button')[previous]?.focus();
};
lumaDirectory.subscribe(rows=>{if(rows)return display(rows);$('#commands').setAttribute('aria-busy','false');$('#result').textContent='Không tải được lệnh';$('#commands').innerHTML=empty('Chưa tải được danh sách. Dùng luma help trong Discord hoặc tải lại trang.');});
