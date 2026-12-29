'use strict';

let demo=false, user, data, token;
function guest(unavailable=false) {
  $('#member').hidden=true;
  const panel=$('#account');
  panel.hidden=false;
  const text=page==='quest'?'Xem nhiệm vụ của bạn':'Hồ sơ thành viên';
  panel.innerHTML=`<div class="mast join"><div class="mast-copy"><h1>${text}</h1>
      <p>${unavailable?'Chưa thể kết nối máy chủ. Hãy thử lại sau.':'Đăng nhập bằng Discord để xem Hạt Dẻ, kho đồ và tiến độ nhiệm vụ.'}</p>
      <div class="actions"><a class="btn" href="./login.html?next=${page}">${svg('discord')}Đăng nhập</a><a class="btn soft" href="?demo=1">Xem bản mẫu</a></div></div>
      <div class="chibi-scene">
        <img class="chibi-hero" src="./community/chibi-profile.webp" width="840" height="768" alt="Luma và gấu trúc đỏ cầm chìa khóa vàng" fetchpriority="high">
        <i aria-hidden="true"></i><i aria-hidden="true"></i>
      </div></div>`;
}
function memberData(type,guild=''){
  const suffix=guild?'?guildId='+encodeURIComponent(guild):'';
  return api('user/'+encodeURIComponent(user.id)+'/'+type+suffix,{headers:{Authorization:'Bearer '+token}});
}
async function profile(){
  $('#username').textContent=user.username;
  $('#avatar').onerror=event=>{event.target.onerror=null;event.target.src='./luma-avatar.webp';};
  $('#avatar').src=window.lumaIdentity.portrait(user);
  $('#tier').textContent='Thành viên Discord';
  if(demo){
    $('#exit').textContent='Về trang chủ';
    $('#exit').href='./';
  } else {
    memberData('premium').then(info=>{
      if(info.isPremium)$('#tier').textContent='Thành viên '+info.tier;
    }).catch(()=>{});
  }
  const select=$('#guild');
  const guilds=user.guilds||[];
  if(!guilds.length) {
    select.hidden=true;
    $('#wallet').innerHTML=empty('Chưa có máy chủ chung với Luma.');
    $('#inventory').innerHTML=empty('Hãy vào một máy chủ có bot để bắt đầu sưu tập.');
    return;
  }
  for(const guild of guilds){const o=new Option(guild.name,guild.id);if(guild.icon)o.dataset.icon=guild.icon;select.add(o)}
  if(!demo&&guilds.some(g=>g.id===localStorage.getItem('bc_guild')))select.value=localStorage.getItem('bc_guild');
  let current=0;
  async function wallet(){
    const request=++current;
    const guild=select.value;
    $('#wallet').innerHTML=empty('Đang tải ví…');
    $('#inventory').replaceChildren();
    if(!demo)localStorage.setItem('bc_guild',guild);
    const [funds,bag]=demo?(guild==='1'?[{blueCoins:158400,goldCoins:2},{inventory:{banhmi:1,cafe:1,banhbao:1,pho:1}}]:[{blueCoins:82000,goldCoins:1},{inventory:{goimon:1,tranmieng:1}}]):
      await Promise.all([memberData('coins',guild).catch(()=>null),memberData('inventory',guild).catch(()=>null)]);
    if(request!==current)return;
    const inventory=Object.entries(bag?.inventory||{}).filter(([,n])=>n>0);
    $('#wallet').innerHTML=metric('Hạt Dẻ',funds?fmt(funds.blueCoins):'—','coin','gold')+
      metric('Dấu Chân Vàng',funds?fmt(funds.goldCoins):'—','crown','purple')+
      metric('Loại vật phẩm',bag?inventory.length:'—','shop','pink')+
      metric('Máy chủ chung',guilds.length,'users','green');
    $('#inventory').innerHTML=inventory.map(([id,count])=>{
      const item=data.items.find(i=>i.id===id);
      if(!item)return `<article class="card"><b>${esc(id)}</b> × ${fmt(count)}</article>`;
      return `<article class="product card ${tone(item)}"><div class="open-item">
        <div class="art">${picture(item)}</div>
        <div class="product-info"><strong>${esc(item.name)}</strong><small>${itemType(item)} · Số lượng ${fmt(count)}</small></div>
      </div></article>`;
    }).join('')||empty(bag?'Kho đồ đang trống. Chọn món yêu thích trong cửa hàng nhé!':'Chưa tải được kho đồ.');
    if(!funds) notify('Chưa thể tải số dư của bạn.');
  }
  select.onchange=wallet;
  await wallet();
}
async function quests(guestView=false){
  const active=!guestView&&!demo;
  let period='daily',day='',board;
  const key=()=>new Date(Date.now()+25200000).toISOString().slice(0,10);
  const reset=$('#reset'),list=$('#quest-list'),summary=$('#summary');
  const periods=$$('[data-period]');
  function render(){
    periods.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.period===period)));
    reset.textContent=period==='daily'?'Đổi nhiệm vụ lúc 0h mỗi ngày (GMT+7)':'Làm mới lúc 0h thứ Hai (GMT+7)';
    if(!board)return;
    let completed=0,earned=0,ready=0,total=0;
    list.innerHTML=board[period].map(item=>{
      const value=Math.min(item.target,Number(item.progress)||0);
      const done=value>=item.target||item.claimed;
      const [icon,color]=/^(msg|chat)_/.test(item.id)?['chat','blue']:item.id.startsWith('shop')?['shop','pink']:item.id.startsWith('daily')?['coin','gold']:['spark','purple'];
      total+=item.reward;
      if(done)completed++;
      if(item.claimed)earned+=item.reward;
      else if(done)ready++;
      let step=0;
      const title=esc(item.text.replace('{ch}','bất kỳ kênh nào').replace(/\bbc /g,'luma ')).replace(/\x60([^\x60]+)\x60/g,(_,cmd)=>{
        const id=item.cmd?.split('|')[step++];
        return '<code>'+((item.completedSteps||[]).includes(id)?'✓ ':'')+cmd+'</code>';
      });
      return `<article class="quest-row card ${done?'done':''}">
        ${chip(icon,color)}<div class="body">
          <div class="quest-top"><h3>${title}</h3>${priceLabel(item.reward)}</div>
          ${guestView?'':`<div class="track" aria-hidden="true"><span style="width:${100*value/item.target}%"></span></div>
          <div class="split"><small>${value} / ${item.target}</small>
          <small class="${done?'ready':''}">${item.claimed?'Đã nhận':done?'Nhận bằng /quest':'Đang thực hiện'}</small></div>`}
        </div></article>`;
    }).join('')||empty('Chưa có nhiệm vụ trong kỳ này.');
    summary.hidden=false;
    summary.innerHTML=guestView?`<h2>${board[period].length} nhiệm vụ ${period==='daily'?'hôm nay':'tuần này'}</h2>
      <div class="split"><small>Thưởng cơ bản</small>${priceLabel(total)}</div>
      <p>Đăng nhập để xem tiến độ và phần thưởng của bạn.</p>
      <a class="btn" href="./login.html?next=quest">${svg('discord')}Đăng nhập</a>
      <a class="link" href="./quest.html?demo=1">Xem tiến độ mẫu</a>`:
    `<h2>Tiến độ ${period==='daily'?'hôm nay':'tuần này'}</h2>
      <div class="ring" style="--pct:${completed/(board[period].length||1)*100}%"><strong>${completed}/${board[period].length}</strong></div>
      <div class="split"><small>Chờ nhận</small><b>${ready}</b></div>
      <div class="split"><small>Đã nhận</small>${priceLabel(board.earned?.[period]??earned)}</div>
      <a class="btn soft" href="./profile.html${demo?'?demo=1':''}">Xem ví ${svg('arrow')}</a>`;
  }
  async function refresh(){
    const today=key();
    if(day===today)return;
    day=today;
    if(active){
      board=await memberData('quests').catch(()=>null);
      if(!Array.isArray(board?.daily)||!Array.isArray(board?.weekly)){
        day='';board=null;summary.hidden=true;
        list.innerHTML=empty('Chưa tải được tiến độ. Dùng /quest trong Discord hoặc thử lại.')+'<button class="btn soft" id="retry">Thử lại</button>';
        $('#retry').onclick=refresh;return;
      }
    }else{
      const sample=(q,i)=>demo?{...q,progress:i===2?0:i===3?Math.floor(q.target/2):q.target,claimed:i===0}:q;
      board={daily:window.lumaDailyBoard(today).map(sample),weekly:data.quests.filter(q=>q.period==='weekly').map(sample)};
    }
    render();
  }
  periods.forEach(btn=>btn.onclick=()=>{period=btn.dataset.period;render();refresh();});
  setInterval(()=>{if(day&&!document.hidden)refresh()},30000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&day)refresh()});
  await refresh();
}
async function start(){
  demo=await isPreview();
  data=await collection;
  if(!data)return guest(true);
  if(demo){
    user={username:'Luma',guilds:[{id:'1',name:'Chợ Rừng'},{id:'2',name:'Góc cà phê'}]};
    $('[data-sample]').hidden=false;
  } else {
    token=sessionStorage.getItem('auth_token');
    if(!token&&page==='quest'){$('#account').hidden=true;$('#member').hidden=false;return quests(true)}
    if(!token)return guest();
    try {
      user=(await post('auth/verify',{token})).user;
      if(user?.id && sessionStorage.getItem('auth_token')===token){
        try {sessionStorage.setItem('user_data',JSON.stringify(user));}catch{}
        window.lumaIdentity.refresh();
      }
    }
    catch(error){
      if(error.status===401)clearMember();
      return guest(error.status!==401);
    }
  }
  $('#account').hidden=true;
  $('#member').hidden=false;
  if(page==='profile')await profile();
  else await quests();
}
addEventListener('pageshow',event=>{if(event.persisted&&!demo)location.reload();});
addEventListener('storage',event=>{if(!demo&&event.key==='auth_token')location.reload();});
start();
