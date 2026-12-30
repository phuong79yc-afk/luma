'use strict';
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const tr=window.lumaLocale.pair;
const lang=window.lumaLocale.dialog;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
  panel:'M4 3h16q1 0 1 1v16q0 1-1 1H4q-1 0-1-1V4q0-1 1-1ZM9 3v18',
  menu:'M3 6h18M3 12h18M3 18h18', close:'M5 5l14 14M19 5 5 19',
  right:'m9 6 6 6-6 6',external:'M6 18 18 6M7 6h11v11',
  refresh:'M21 5v6h-6M3 19v-6h6M21 11A9 9 0 0 0 5 6M3 13a9 9 0 0 0 16 5',
  home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',plus:'M12 5v14M5 12h14',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  bot:'M12 7V3H9M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2ZM8 12v3m8-3v3M1 12v3m22-3v3',
  pulse:'M2 12h5L10 4l4 16 3-8h5',history:'M3 4v6h6m-6-1a9 9 0 1 1 1 8M12 7v5l4 2',
  server:'M4 3h16q1 0 1 1v5q0 1-1 1H4q-1 0-1-1V4q0-1 1-1ZM4 14h16q1 0 1 1v5q0 1-1 1H4q-1 0-1-1v-5q0-1 1-1ZM7 6.5h1M7 17.5h1',
  enter:'M13 4h7v16h-7M2 12h13m-5-5 5 5-5 5',exit:'M11 4H4v16h7M9 12h13m-5-5 5 5-5 5',
  hash:'M9 3 6 21M18 3l-3 18M4 9h17M3 15h17',code:'m8 6-6 6 6 6m8-12 6 6-6 6M14 4l-4 16',
  layers:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 6v6l4 2',
  account:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0',
  upload:'M12 16V3M6 9l6-6 6 6M4 15v5h16v-5'
};
const icon=name=>Object.hasOwn(paths,name)?'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>':window.bcIcon(name,19);
(()=>{
  const tools=[
    ['welcome','enter','Chào mừng','Welcome','Gửi lời chào thành viên mới','Greet new members'],
    ['goodbye','exit','Tạm biệt','Farewell','Nhắn khi thành viên rời đi','Message departing members'],
    ['auto','chat','Trả lời tự động','Auto replies','Phản hồi theo từ khóa','Reply to keywords'],
    ['sticky','pin','Tin ghim tự động','Sticky messages','Giữ thông báo ở cuối kênh','Keep a notice visible'],
    ['prefix','code','Tiền tố lệnh','Command prefix','Tùy chỉnh cách gọi lệnh','Customize command triggers'],
    ['channels','hash','Kiểm tra kênh','Channel access','Xem quyền gửi tin của bot','Review bot permissions']
  ];
  const dest=key=>'./dashboard-v2.html?tool='+key+'#servers';
  const sections=[
    ['Không gian làm việc','Workspace',[
      ['#overview','grid','Tổng quan','Overview'],['#profile','bot','Hồ sơ bot','Bot profile'],
      ['#monitoring','pulse','Giám sát','Monitoring'],['#history','history','Lịch sử kiểm tra','Recent checks'],
      ['#modules','layers','Mô-đun','Modules'],['./dashboard-v2.html#overview','gear','Quản trị bot','Bot dashboard']]],
    ['Quản lý máy chủ','Manage servers',[['./dashboard-v2.html#servers','server','Chọn máy chủ','Select server'],...tools.map(([key,...v])=>[dest(key),...v])]],
    ['Cộng đồng','Community',[['./commands.html','code','Lệnh','Commands'],['./shop.html','shop','Cửa hàng','Shop'],['./quest.html','gift','Nhiệm vụ','Quests'],['./profile.html','account','Hồ sơ của tôi','My profile']]]
  ];
  for(const el of $$('[data-icon]'))el.innerHTML=icon(el.dataset.icon);
  for(const a of $$('.rail-end a'))a.title=a.textContent;
  $('#rail-nav').innerHTML=sections.map(([vi,en,links])=>'<div class="nav-group"><h2>'+tr(vi,en)+'</h2>'+links.map(([href,s,label,translated])=>'<a href="'+href+'" title="'+label+'">'+icon(s)+'<span>'+tr(label,translated)+'</span></a>').join('')+'</div>').join('');
  $('#actions').innerHTML=tools.map(([key,s,label,en,desc,english])=>'<a href="'+dest(key)+'"><i>'+icon(s)+'</i><div><b>'+tr(label,en)+'</b><small>'+tr(desc,english)+'</small></div>'+icon('external')+'</a>').join('');
  const compact=matchMedia('(max-width: 840px)');
  const rail=$('#rail'),fold=$('#fold'),drawer=$('#drawer');
  let mini=false;
  try{mini=localStorage.getItem('luma.rail')==='mini'}catch{}
  const layout=(open=false)=>{
    const mobile=compact.matches;
    document.body.classList.toggle('mini',!mobile&&mini);
    document.body.classList.toggle('open',mobile&&open);
    $('#workspace').inert=mobile&&open;
    rail.inert=mobile&&!open;
    $('#shade').hidden=!mobile||!open;
    drawer.setAttribute('aria-expanded',String(open));
    fold.setAttribute('aria-expanded',String(mobile?open:!mini));
    fold.setAttribute('aria-label',mobile?tr('Đóng menu','Close menu'):mini?tr('Mở rộng menu','Expand sidebar'):tr('Thu gọn menu','Collapse sidebar'));
    fold.innerHTML=icon(mobile?'close':'panel');
  };
  function close(){layout();drawer.focus({preventScroll:true})}
  drawer.onclick=()=>{layout(true);fold.focus()};
  $('#shade').onclick=close;
  fold.onclick=()=>{
    if(compact.matches)return close();
    mini=!mini;layout();
    try{localStorage.setItem('luma.rail',mini?'mini':'full')}catch{}
  };
  rail.addEventListener('click',e=>{if(compact.matches&&e.target.closest('a'))close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#shade').hidden)close()});
  compact.addEventListener('change',()=>layout());
  layout();
  function route(){
    const links=sections[0][2],active=links.find(entry=>entry[0]===location.hash)||links[0];
    $('#studio').hidden=active[0]!=='#profile';
    $('#overview').hidden=!$('#studio').hidden;
    $('#heading').textContent=active[2];
    for(const a of $$('#rail a'))if(a.getAttribute('href')===active[0])a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    if(active===links[0]||!$('#studio').hidden)scrollTo(0,0);
    else requestAnimationFrame(()=>$(active[0]).scrollIntoView());
  }
  window.addEventListener('hashchange',route);
  route();
  function clock(){
    const d=new Date();
    $('#clock').textContent=d.toLocaleDateString(lang('vi-VN','en-GB'),{day:'2-digit',month:'short',year:'numeric'})+'   /   '+d.toLocaleTimeString('vi-VN');
  }
  clock();setInterval(clock,1000);
  document.addEventListener('luma:language',clock);
})();
