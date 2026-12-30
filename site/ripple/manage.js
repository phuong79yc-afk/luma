'use strict';
(() => {
const serverTab=document.getElementById('servers');
function mountEditor(){
 if(serverTab&&!(window.lumaModuleAccess&&location.hash==='#modules')&&location.hash!=='#servers'&&location.hash!=='#cancel'&&!/^#finish=[\w-]{43}$/.test(location.hash))return;
 window.removeEventListener('hashchange',mountEditor);
'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const t=window.lumaLocale.pair;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const img=name=>{const n=el('img');n.src=name==='luma'?'luma-icon.png':'ripple/'+name+'.png';n.alt='';return n};
const btn=(text,fn)=>{const b=el('button',text);b.onclick=fn;return b};

if(!serverTab){
function menu(open){
 $('#links').classList.toggle('open',open);$('#menu').setAttribute('aria-expanded',open);
}
$('#menu').onclick=()=>menu(!$('#links').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#links').classList.contains('open')){menu(false);$('#menu').focus()}});

}
function route(){window.scrollTo(0,0)}
'use strict';
const integrated=!!document.getElementById('servers');
const originAPI='https://oppo-a6t.tail8c718c.ts.net';
const bridge=el('iframe'),requests=new Map();
bridge.hidden=true;bridge.title='Luma API';
let editorDeadline=0,editorPulse;
let serial=0,connected=false,loadVersion=0,kind='welcome',config,expires;
const feedback=$(integrated?'#server-notice':'#notice');
const notice=m=>feedback.textContent=m;
const guild=$('#guild');
const controls=integrated&&window.lumaModuleAccess;
const moduleReturn=!!controls&&sessionStorage.getItem('luma.return.modules')==='1';
const signInCancelled=location.hash==='#cancel';
const finish=location.hash.match(/^#finish=([\w-]{43})$/)?.[1];
if(finish)window.lumaIdentity.show('verify');
if(finish||location.hash==='#cancel'){
 if(!finish)sessionStorage.removeItem('lumaProof');
 if(!finish)notice(t('Đã hủy đăng nhập.','Sign-in cancelled.'));
 sessionStorage.removeItem('luma.return.modules');
 history.replaceState(null,'',moduleReturn?'#modules':integrated?'#servers':'#dashboard');route();
}
function api(op,body={}){
 return new Promise((resolve,reject)=>{
  if(!connected||top!==self)return reject(503);
  const id=++serial;
  const timer=setTimeout(()=>{requests.delete(id);reject(503)},25000);
  requests.set(id,({status,data})=>{clearTimeout(timer);status===200?resolve(data):reject(status)});
  bridge.contentWindow.postMessage({id,op,body},originAPI);
 });
}
window.addEventListener('message',e=>{
 if(e.source!==bridge.contentWindow||e.origin!==originAPI||!e.data)return;
 if(e.data.ready){
  if(connected)return;
  connected=true;$('#login').disabled=false;if(!finish&&location.hash!=='#cancel'&&feedback.textContent===t('Không kết nối được với bot. Vui lòng tải lại trang.','Cannot reach Luma. Please reload.'))notice('');refresh();
  if(controls)controls.ready(e.data.moduleControls===true,finish?'verifying':moduleReturn&&signInCancelled?'cancelled':'guest');
  if(finish)finishLogin(finish);
 }else{
  requests.get(e.data.id)?.(e.data);requests.delete(e.data.id);
 }
});
$('#login').disabled=true;
const onOppo=location.origin===originAPI;
bridge.src=originAPI+'/bot/api/luma/bridge'+(onOppo?'?site=oppo':'?site=pages');
document.body.append(bridge);
let checking=false;
async function refresh(){
 if(integrated)return;
 if(checking)return;
 $('#refresh').disabled=checking=true;
 let r;
 try{r=await api('status')}catch{}
 document.body.classList.toggle('up',!!r?.online);
 document.body.classList.toggle('down',!r?.online);
 for(const node of all('.state'))node.textContent=r?(r.online?t('Luma đang online','Luma is online'):t('Luma đang kết nối lại','Luma is reconnecting')):t('Chưa kết nối được','Connection unavailable');
 $('#guildCount').textContent=r?.guilds??'—';$('#userCount').textContent=r?.users??'—';
 $('#ping').textContent=r?.online&&r.ping>=0?r.ping+' ms':'—';
 $('#health').textContent=r?t('Thời gian hoạt động ','Uptime ')+Math.floor(r.uptime/3600)+'h '+Math.floor(r.uptime%3600/60)+'m · '+t('Cập nhật ','Updated ')+new Date().toLocaleTimeString('vi-VN')+t('. Một người có thể tham gia nhiều máy chủ.','. Members may belong to several servers.'):t('Chưa lấy được số liệu. Hãy thử lại sau.','Live stats unavailable. Please try again.');
 $('#refresh').disabled=checking=false;
}
if(!integrated)$('#refresh').onclick=()=>connected?refresh():bridge.src=bridge.src;
setTimeout(()=>{if(!connected){if(controls)controls.ready(false);refresh();if(finish){window.lumaIdentity.stop();showDemo();$('#manage').hidden=false}notice(t('Không kết nối được với bot. Vui lòng tải lại trang.','Cannot reach Luma. Please reload.'))}},12000);
if(!integrated)setInterval(()=>{if(!document.hidden)refresh()},60000);
function report(status){
 if(status===401)clearUser();
 notice(({
  401:t('Phiên đã hết hạn. Hãy đăng nhập lại.','Session expired. Please log in again.'),
  403:t('Bạn không có quyền chỉnh cấu hình này.','You cannot edit these settings.'),
  409:t('Cấu hình đã thay đổi. Bấm Tải lại trước khi sửa tiếp.','Settings changed. Reload before editing.'),
  422:t('Đã đạt giới hạn hoặc mục này đã tồn tại.','Limit reached or duplicate configuration.'),
  400:t('Kiểm tra nội dung và quyền gửi thẻ của bot. Không dùng thẻ nhắc tên trực tiếp.','Check your message and embed permissions. Direct mentions are not allowed.'),
  429:t('Quá nhiều yêu cầu. Vui lòng thử lại sau.','Too many requests. Please try later.')
 })[status]||t('Kết nối gián đoạn. Hãy kiểm tra lại trước khi thử tiếp.','Connection interrupted. Check the current settings and retry.'));
}
$('#login').onclick=async()=>{
 if(!leave())return;
 $('#login').disabled=true;
 try{
  window.lumaIdentity.show('connect');
  const {url,proof}=await api('start',{site:onOppo?'oppo':'pages-dashboard'});
  if(new URL(url).origin!=='https://discord.com')throw 503;
  if(controls&&location.hash==='#modules')sessionStorage.setItem('luma.return.modules','1');
  else sessionStorage.removeItem('luma.return.modules');
  if(serverTab && location.hash==='#servers')sessionStorage.setItem('luma.return.tool',kind);
  else sessionStorage.removeItem('luma.return.tool');
  sessionStorage.setItem('lumaProof',proof);await window.lumaIdentity.wait();location.assign(url);
 }catch(e){window.lumaIdentity.stop();if(controls)controls.failed();report(e);$('#login').disabled=false}
};
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
async function finishLogin(ticket){
 const proof=sessionStorage.getItem('lumaProof');sessionStorage.removeItem('lumaProof');
 $('#login').disabled=true;notice(t('Đang xác minh Discord…','Verifying Discord…'));
 try{
  const user=await api('finish',{ticket,proof});
  signedIn(user);
  window.lumaIdentity.setEditor(user);
  await window.lumaIdentity.success({id:user.id,username:user.name,avatar:user.avatar});
  if(controls)controls.signedIn(user.name,user.guilds);
 }catch(e){window.lumaIdentity.stop();clearUser();report(e);if(controls)controls.failed()}finally{$('#login').disabled=false;$('#manage').hidden=false;$('#manage').inert=false}
}
const pages={
 overview:['paw',t('Tổng quan','Overview')],
 welcome:['bunny',t('Chào mừng','Welcome')],
 goodbye:['otter',t('Tạm biệt','Farewell')],
 auto:['fox',t('Trả lời tự động','Auto replies')],
 sticky:['acorn',t('Tin ghim tự động','Sticky messages')],
 prefix:['tiger',t('Tiền tố lệnh','Command prefix')],
 channels:['koala',t('Kiểm tra kênh','Channel access')]
};
const requested=finish?sessionStorage.getItem('luma.return.tool'):new URLSearchParams(location.search).get('tool');
if(finish)sessionStorage.removeItem('luma.return.tool');
const initialTool=serverTab&&Object.hasOwn(pages,requested)?requested:'overview';
const work=$('#editor');
let demoMode=false,selected='',busy=false,dirty=false;
function makeDemo(){
 const t=window.lumaLocale.dialog;
 return {guild:'sample',count:128,boosts:3,
  channels:['sanh-chinh','tam-biet','tro-chuyen','huong-dan'].map((name,i)=>({id:String(i+1),name,embed:true,sticky:true})),
  prefix:{value:'!'},
  welcome:{enabled:true,embed:true,channel:'1',message:t('Chào {user} đến với {server}! Bạn là thành viên thứ {memberCount}.','Welcome to {server}, {user}! You are member #{memberCount}.'),color:'#66abff'},
  goodbye:{enabled:false,embed:false,channel:'2',message:t('Hẹn gặp lại {username}!','See you again, {username}!'),color:'#ffac72'},
  auto:{limit:50,items:[{id:'greet',trigger:t('xin chào','hello'),response:t('Chào {user}, bạn cần giúp gì không?','Hi {user}, how can I help?'),mode:'equal',enabled:true,ignoreCase:true,cooldownSeconds:10}]},
  sticky:{limit:3,items:[{id:'info',channel:'4',message:t('Gõ luma help để xem danh sách lệnh.','Type luma help to see all commands.'),mode:'threshold',threshold:5,delay:5}]}
 };
}
// Keep custom responses and pending edits when switching languages.
const editedDemo = new Set()
document.addEventListener('luma:language',()=>{
 if(!demoMode || !config)return
 const defaults=makeDemo()
 for(const k of ['welcome','goodbye','auto','sticky']){
   if(!editedDemo.has(k))config[k]=defaults[k]
 }
 if(!dirty && !busy && kind!=='channels' && kind!=='prefix')draw()
})
function demoSave(u){
 editedDemo.add(u.kind);
 const section=config[u.kind];
 if(!section.items){Object.assign(section,u);return}
 if(u.action==='delete')section.items=section.items.filter(r=>r.id!==u.id);
 else if(u.action==='create')section.items.push({...u,id:crypto.randomUUID()});
 else Object.assign(section.items.find(r=>r.id===u.id),u);
 section.full=section.items.length>=section.limit;
}
function leave(){
 return !busy&&(!dirty||confirm(window.lumaLocale.dialog('Bỏ thay đổi chưa lưu?','Discard unsaved changes?')));
}
function showDemo(){
 editedDemo.clear();demoMode=true;kind=initialTool;selected='';config=makeDemo();dirty=false;
 guild.replaceChildren(new Option(t('Nhà của Mây','Cloud House'),'sample'));guild.disabled=true;
 $('#loginBox').hidden=false;$('#identity').hidden=true;work.hidden=false;draw();
}
function signedIn(user){
 demoMode=false;kind=initialTool;selected='';dirty=false;config=null;
 if(!integrated)$('#account').textContent='Dashboard';
 $('#username').textContent='@'+user.name;
 $('#loginBox').hidden=true;$('#identity').hidden=false;guild.disabled=false;
 guild.replaceChildren(new Option(t('Chọn máy chủ','Select server'),''));
 for(const g of user.guilds){const o=new Option(g.name,g.id);if(g.icon)o.dataset.icon=g.icon;guild.add(o)}
 work.replaceChildren();work.hidden=false;
 const empty=el('div',null,'emptyState');
 empty.append(img('bunny'),el('h2',user.guilds.length?t('Chọn máy chủ để quản lý','Choose a server'):t('Chưa có máy chủ phù hợp','No eligible servers')),
 el('p',t('Bạn cần quyền Quản lý máy chủ và máy chủ đã cài Luma.','You need Manage Server permission on a server with Luma installed.')));
 const add=el('a',t('Thêm Luma','Add Luma'),'btn primary');add.href=$(integrated?'#overview a.primary':'header .add').href;empty.append(add);work.append(empty);
 notice('');updateNav();
 editorDeadline=Date.now()+900000;
 clearTimeout(expires);expires=setTimeout(()=>report(401),900000);
 clearInterval(editorPulse);editorPulse=setInterval(checkEditor,30000);
 if(user.guilds.length===1){guild.selectedIndex=1;loadGuild()}
}
async function checkEditor(){
 const deadline=editorDeadline;
 if(!deadline)return;
 if(Date.now()>=deadline)return report(401);
 if(document.hidden)return;
 try{
  const r=await api('status',{checkEditor:true});
  if(deadline===editorDeadline&&r.editorActive===false)report(401);
 }catch{/* A temporary outage does not establish that the session ended. */}
}
document.addEventListener('visibilitychange',checkEditor);
function clearUser(){
 editorDeadline=0;clearInterval(editorPulse);
 window.lumaIdentity.setEditor(null);
 if(controls)controls.clear(true);
 clearTimeout(expires);loadVersion++;busy=false;
 $('#username').textContent='';
 if(!integrated)$('#account').textContent=t('Đăng nhập','Log in');
 showDemo();
}
window.lumaIdentity.registerEditor({
 canLeave:leave,
 async end(){
  const pending=api('logout');
  clearUser();notice('');
  try{await pending}catch(status){if(status!==401)throw status}
 }
});
$('#logout').onclick=()=>window.lumaIdentity.signOut();
async function loadGuild(){
 const n=++loadVersion;dirty=false;selected='';config=null;work.replaceChildren();updateNav();
 if(!guild.value){notice(t('Chọn một máy chủ trong danh sách.','Choose a server.'));return}
 notice(t('Đang tải cấu hình…','Loading settings…'));
 try{
  const r=await api('guild',{guild:guild.value});if(n!==loadVersion)return;
  config=r;notice('');draw();
 }catch(e){if(n===loadVersion){report(e);if(!demoMode)work.append(btn(t('Thử lại','Retry'),loadGuild))}}
}
guild.onchange=()=>{if(!leave()){guild.value=config?.guild||'';return}kind=config?'overview':initialTool;loadGuild()};
function openPage(k,id=''){
 if(!config||!leave())return;
 selected=id;kind=k;dirty=false;notice('');draw();
 if(work.getBoundingClientRect().top<65)work.scrollIntoView({block:'start'});
}
for(const [k,[icon,title]] of Object.entries(pages)){
 const b=btn('',()=>openPage(k));b.dataset.kind=k;b.append(img(icon),el('span',title));$('#kinds').append(b);
}
function updateNav(){
 for(const b of all('#kinds button')){
  const active=!!config&&b.dataset.kind===kind;
  b.setAttribute('aria-pressed',active);b.disabled=!config;
 }
}
function overview(){
 const top=el('div',null,'serverCover');
 const info=el('div');
 info.append(el('small',demoMode?t('MÁY CHỦ MẪU','SAMPLE SERVER'):t('MÁY CHỦ DISCORD','DISCORD SERVER')),el('h2',guild.selectedOptions[0].text));
 const line=el('div',null,'metrics');
 for(const [n,label] of [[config.count,t('thành viên','members')],[config.channels.length,t('kênh khả dụng','available channels')],[config.boosts,t('lượt boost','boosts')]]){
  const cell=el('span');cell.append(el('b',n),' '+label);line.append(cell)
 }
 info.append(line);
 if(!demoMode&&controls&&window.lumaGuildModules){
  const shortcut=btn(t('Bật/tắt mô-đun','Manage modules'),()=>window.lumaGuildModules.open(config.guild));
  shortcut.className='guild-modules-link';
  info.append(shortcut);
 }
 top.append(info,img('fox'));work.append(top);
 work.append(el('h3',t('Quản lý tính năng','Manage features')));
 const grid=el('div',null,'moduleGrid');
 const descriptions={
  welcome:t('Chọn kênh và cá nhân hóa lời chào.','Personalize a greeting and select a channel.'),
  goodbye:t('Gửi lời tạm biệt khi thành viên rời đi.','Send a farewell when someone leaves.'),
  auto:t('Trả lời theo từ khóa và đặt thời gian chờ.','Reply to keywords with a cooldown.'),
  sticky:t('Đăng lại thông báo theo nhịp trò chuyện.','Repeat a notice based on chat activity.'),
  prefix:t('Đổi cách gọi lệnh riêng cho máy chủ.','Choose a custom server prefix.'),
  channels:t('Xem quyền gửi thẻ và cài tin ghim theo kênh.','Check card and sticky permissions per channel.')
 };
 for(const [k,desc] of Object.entries(descriptions)){
  const section=config[k],card=btn('',()=>openPage(k));card.className='moduleCard';card.dataset.page=k;
  const state=k==='channels'?section.length:section.locked?t('Hạn chế','Restricted'):section.items?section.items.length+' / '+section.limit:k==='prefix'?section.value:section.enabled?t('Đang bật','Enabled'):t('Đang tắt','Disabled');
  const mark=el('small',state,section.locked||section.enabled===false?'muted':'active');
  card.append(img(pages[k][0]),mark,el('b',pages[k][1]+'  ›'),el('span',desc));grid.append(card)
 }
 work.append(grid);
}
function channelAccess(){
 const search=el('input'),results=el('div',null,'channelList');
 search.type='search';search.placeholder=t('Tìm tên kênh…','Search channels…');search.ariaLabel=search.placeholder;
 search.id='channelSearch';
 work.append(el('p',t('Chỉ hiện kênh mà cả bạn và Luma có thể gửi tin. Thẻ cần quyền Nhúng liên kết của bot. Tin ghim cần quyền Quản lý kênh và Quản lý tin nhắn của bạn.','Only channels where both you and Luma can post are listed. Cards require Embed Links for Luma. Sticky messages require Manage Channels and Manage Messages for you.'),'hint'),search,results);
 search.oninput=()=>{
  results.replaceChildren();
  const q=search.value.trim().toLowerCase().replace(/^#/,'');
  for(const c of config.channels.filter(c=>c.name.toLowerCase().includes(q))){
   const row=el('div'),badge=(label,ok)=>el('small',(ok?'✓ ':'– ')+label,ok?'yes':'no');
   row.append(el('b','# '+c.name),badge(t('Gửi thẻ','Cards'),c.embed),badge(t('Tin ghim','Sticky'),c.sticky));
   results.append(row);
  }
  if(!results.children.length)results.append(el('p',t('Không có kênh phù hợp.','No matching channels.')));
 };
 search.oninput();
}
function draw(){
 updateNav();work.replaceChildren();work.hidden=false;
 if(kind==='overview')return overview();
 const head=el('div',null,'toolHead'),title=el('h2',pages[kind][1]);
 const reset=btn(t('Tải lại','Reload'),()=>{if(!leave())return;if(demoMode){dirty=false;draw();notice('')}else loadGuild()});
 reset.id='reset';head.append(title,reset);work.append(head);
 if(kind==='channels')return channelAccess();
 const section=config[kind];
 if(section.locked){
  const msg=kind==='auto'?t('Cần quyền Quản trị viên để quản lý trả lời trên toàn máy chủ.','Administrator permission is required for server-wide replies.'):
  kind==='sticky'?t('Cần quyền Quản lý tin nhắn và Quản lý kênh tại kênh mà Luma gửi được tin.','Manage Messages and Manage Channels are required in a channel where Luma can post.'):
  section.locked==='role'?t('Lời chào có vai trò tự động. Cần quyền Quản trị viên.','An auto-role is configured. Administrator permission required.'):
  section.locked==='hidden'?t('Kênh đã bị xóa hoặc thiếu quyền truy cập.','Channel unavailable or missing permissions.'):
  t('Tính năng đang tắt trong cài đặt máy chủ.','Enable this feature in server settings first.');
  work.append(el('p',msg,'lockText'));return
 }
 if(section.items){
  const list=el('div',null,'rulePicker');
  const select=el('select');select.id='rules';select.ariaLabel=pages[kind][1];
  select.add(new Option(t('＋ Tạo mới','＋ Create new'),''));
  section.items.forEach(r=>select.add(new Option(kind==='auto'?r.trigger:'# '+config.channels.find(c=>c.id===r.channel)?.name,r.id)));
  select.value=selected;
  select.onchange=()=>{openPage(kind,select.value);select.value=selected};
  list.append(select,el('b',section.items.length+' / '+section.limit));work.append(list);
  if(!selected&&(section.full||section.items.length>=section.limit)){work.append(el('p',t('Đã đạt giới hạn. Chọn mục có sẵn để chỉnh sửa.','Limit reached. Select an existing item to edit.')));return}
 }
 const item=section.items?section.items.find(i=>i.id===selected)||{}:section;
 if(item.locked){work.append(el('p',t('Tin ghim có webhook, thẻ đặc biệt hoặc bật nhắc tên. Chỉnh trong Discord để giữ nguyên thiết lập.','Use Discord to edit this advanced sticky message.')));return}
 renderFields(item);
}
function renderFields(item){
 const isAuto=kind==='auto',pin=kind==='sticky',prefix=kind==='prefix',hello=kind==='welcome',greeting=!isAuto&&!pin&&!prefix;
 const grid=el('div',null,'dashGrid'),form=el('div',null,'dashForm'),right=el('div',null,'liveView');
 const fields={};
 function field(key,label,type,value,options){
  const box=el('label'),title=el('span',label);
  const c=el(type==='select'||type==='textarea'?type:'input');
  fields[key]=c;c.id=key;
  if(type==='select')for(const [k,v] of options)c.add(new Option(v,k));
  if(c.tagName==='INPUT')c.type=type;
  if(type==='checkbox'){c.checked=!!value;box.className='check';box.append(c,title)}
  else{c.value=value??'';box.append(title,c)}
  if(type==='number'){c.min=options[0];c.max=options[1]}
  if(type==='text'||type==='textarea')c.maxLength=options;
  c.oninput=()=>{if(key!=='probe')dirty=true;preview()};
  c.onchange=c.oninput;form.append(box);return c;
 }
 const flag=t('Bật tự động gửi','Enable automatic sending');
 if(greeting||isAuto)field('enabled',flag,'checkbox',item.enabled??isAuto);
 if(prefix)field('prefix',t('Tiền tố phụ · 1–5 ký tự','Custom prefix · 1–5 characters'),'text',item.value,5);
 if(pin||greeting){
  const choices=config.channels.filter(c=>!pin||c.sticky).map(c=>[c.id,'# '+c.name]);
  field('channel',t('Kênh văn bản','Text channel'),'select',item.channel||'',[['',t('Chọn kênh','Select a channel')],...choices]).disabled=pin&&!!selected;
 }
 if(isAuto){
  field('trigger',t('Từ khóa','Trigger'),'text',item.trigger||'',100);
  field('mode',t('Kiểu khớp','Match type'),'select',item.mode||'equal',[
   ['equal',t('Chính xác','Exact')],['contains',t('Có chứa','Contains')],['startswith',t('Bắt đầu bằng','Starts with')],['endswith',t('Kết thúc bằng','Ends with')]]);
  field('ignoreCase',t('Bỏ qua chữ hoa, chữ thường','Ignore case'),'checkbox',item.ignoreCase??true);
  field('cooldown',t('Thời gian chờ (0–3600 giây)','Cooldown (0–3600 seconds)'),'number',item.cooldownSeconds??10,[0,3600]);
 }
 if(pin){
  field('mode',t('Khi nào đăng lại?','When to repost?'),'select',item.mode||'threshold',[
   ['threshold',t('Sau một số tin nhắn','After a number of messages')],['inactive',t('Khi kênh yên lặng','After inactivity')]]);
  field('threshold',t('Số tin nhắn (1–500)','Message count (1–500)'),'number',item.threshold??5,[1,500]);
  field('delay',t('Thời gian yên lặng (1–15 giây)','Idle time (1–15 seconds)'),'number',item.delay??5,[1,15]);
 }
 if(!prefix){
  const initial=item.response||item.message||(hello?t('Chào {user} đến với {server}!','Welcome to {server}, {user}!'):greeting?t('Hẹn gặp lại {username}!','See you soon, {username}!'):'');
  const msg=field('message',isAuto?t('Câu trả lời','Response'):t('Nội dung','Message'),'textarea',initial,greeting?700:1800);
  msg.rows=4;
  if(!pin){
   const tokens=el('div');tokens.id='tokens';
   const tags=isAuto?['user','user.mention','server','channel','message']:['user','username','server','memberCount'];
   for(const tag of tags)tokens.append(btn('{'+tag+'}',()=>{
    if(msg.disabled||msg.value.length+tag.length+2>msg.maxLength)return;
    msg.setRangeText('{'+tag+'}',msg.selectionStart,msg.selectionEnd,'end');msg.focus();msg.oninput();
   }));
   form.append(tokens)
  }
 }
 if(greeting){
  field('embed',t('Dùng thẻ Discord','Use Discord card'),'checkbox',item.embed??true);
  field('color',t('Màu viền thẻ','Accent color'),'color',item.color||'#66abff');
 }
 if(isAuto){
  field('probe',t('Thử một tin nhắn','Test a message'),'text',item.trigger||'',200);
  right.append(fields.probe.parentNode);
 }
 const previewTitle=el('div',t('Xem trước','Preview'),'eyebrow');
 const box=el('div',null,'demo preview'),author=el('div',null,'by'),sample=el('div'),help=el('p',null,'hint'),test=el('p');
 sample.id='sample';help.id='help';test.id='matchResult';
 author.append(img('luma'),'Luma',el('span','✓ APP','verified'));
 box.append(author,sample);right.prepend(previewTitle);right.append(test,box,help);
 const warning=el('p',null,'validation'),actions=el('div',null,'actions');
 warning.setAttribute('role','status');
 const save=btn(demoMode?t('Lưu thử','Save demo'):t('Lưu thay đổi','Save changes'),()=>submit(change()));
 save.id='save';save.className='btn primary';actions.append(save);
 if(selected){
  const del=btn(t('Xóa','Delete'),()=>{
   if(confirm(window.lumaLocale.dialog('Xóa cấu hình này? Bot sẽ ngừng áp dụng trong tương lai.','Delete this configuration? Luma will stop using it.')))submit({action:'delete',id:selected});
  });del.id='deleteRule';actions.append(del)
 }
 if(prefix)actions.append(btn(t('Đặt lại mặc định','Reset default'),()=>{fields.prefix.value='!';fields.prefix.oninput()}));
 form.append(warning,actions);grid.append(form,right);work.append(grid);
 function change(){
  const f=fields;
  if(prefix)return {value:f.prefix.value};
  const common={action:selected?'update':'create',id:selected};
  if(pin)return {...common,channel:f.channel.value,message:f.message.value.trim(),mode:f.mode.value,threshold:f.threshold.valueAsNumber,delay:f.delay.valueAsNumber};
  if(isAuto)return {...common,trigger:f.trigger.value.trim(),response:f.message.value.trim(),mode:f.mode.value,enabled:f.enabled.checked,ignoreCase:f.ignoreCase.checked,cooldownSeconds:f.cooldown.valueAsNumber};
  return {enabled:f.enabled.checked,channel:f.channel.value,embed:f.embed.checked,color:f.color.value,message:item.design&&f.embed.checked?item.message:f.message.value};
 }
 function preview(){
  const f=fields,x=change(),selectedChannel=config.channels.find(c=>c.id===x.channel);
  let reason='',text='',tip='';
  if(prefix){
   text=x.value+'help  ·  '+x.value+'stat';
   tip=t('Lệnh luma và bc vẫn dùng được. Mặc định là !.','The luma and bc commands remain available. Default is !.');
   if(!/^[^\s<>@\x00-\x1f]{1,5}$/.test(x.value))reason=t('Nhập 1–5 ký tự, không dùng khoảng trắng, <, > hoặc @.','Use 1–5 characters without spaces, <, > or @.');
  }else{
   text=x.response||x.message||'';
   if(!isAuto&&!selectedChannel)reason=t('Chọn kênh có quyền gửi tin.','Select an available channel.');
   if(pin){
    f.threshold.parentNode.hidden=x.mode!=='threshold';f.delay.parentNode.hidden=x.mode==='threshold';
    tip=t('Bot bắt đầu đếm từ tin nhắn tiếp theo. Xóa cấu hình sẽ dừng đăng lại và giữ tin đã gửi.','Counting starts with the next message. Removing the rule stops reposts and keeps previous messages.');
    if(config.sticky.items.some(r=>r.channel===x.channel&&r.id!==selected))reason=t('Kênh này đã có tin ghim.','This channel already has a sticky message.');
   }
   if(isAuto){
    const clean=v=>x.ignoreCase?v.toLowerCase():v;
    const q=clean(f.probe.value),key=clean(x.trigger);
    const hit=key&&({equal:q===key,contains:q.includes(key),startswith:q.startsWith(key),endswith:q.endsWith(key)})[x.mode];
    test.textContent=!x.enabled?t('Đang tắt','Disabled'):hit?t('Khớp từ khóa','Match'):t('Chưa khớp từ khóa','No match');
    test.className=hit&&x.enabled?'hit':'';
    if(!x.trigger)reason=t('Nhập từ khóa.','Enter a trigger.');
    if(config.auto.items.some(r=>r.trigger.toLowerCase()===x.trigger.toLowerCase()&&r.id!==selected))reason=t('Từ khóa đã tồn tại.','That trigger already exists.');
    tip=t('Áp dụng trên toàn máy chủ. Bản thử chỉ xét quy tắc này, chưa tính thời gian chờ.','Server-wide rule. The preview tests this rule without cooldown.');
   }
   if(greeting){
    const custom=!!(x.embed&&item.design);
    f.message.disabled=custom;all('#tokens button').forEach(b=>b.disabled=custom);
    f.color.parentNode.hidden=!x.embed||custom;
    if(custom)text=item.design;
    sample.classList.toggle('embed',x.embed);
    sample.style.borderLeftColor=x.color;
    tip=custom?t('Thẻ đang dùng thiết kế riêng. Bỏ chọn thẻ để sửa văn bản thường.','This card has a saved design. Turn off the card to edit plain text.'):t('Mây là tên mẫu. Tin chỉ gửi khi có người vào hoặc rời máy chủ.','Mây is a sample name. Messages are sent on joins or departures.');
    if(x.embed&&selectedChannel&&!selectedChannel.embed)reason=t('Luma thiếu quyền Nhúng liên kết trong kênh này.','Luma needs Embed Links in this channel.');
   }
   if(!text.trim()||/@everyone|@here|<@/i.test(text)||text.length>f.message.maxLength)reason=t('Nhập nội dung hợp lệ, không nhắc tên trực tiếp.','Enter valid text without direct mentions.');
   if(!pin){
    const values={user:isAuto?'may':'@Mây',username:'may','user.name':'may','user.displayname':'Mây','user.mention':'@Mây','user.id':'123456',server:guild.selectedOptions[0].text,memberCount:config.count,channel:'tro-chuyen',message:f.probe?.value};
    values['server.name']=values.server;values['channel.name']=values.channel;values['message.content']=values.message;
    text=text.replace(/\{([\w.]+)\}/g,(tag,k)=>Object.hasOwn(values,k)?values[k]:tag)
   }
  }
  for(const c of form.querySelectorAll('input[type=number]'))if(!c.value||!c.validity.valid)reason=t('Kiểm tra giới hạn số trong biểu mẫu.','Check the allowed number range.');
  sample.textContent=text||'…';help.textContent=tip;warning.textContent=reason;save.disabled=!!reason;
 }
 preview();
}
async function submit(payload){
 if(busy||!config)return;
 const n=loadVersion,change={...payload,guild:guild.value,kind,revision:config[kind].revision};
 busy=true;$('#manage').inert=true;notice(t('Đang lưu…','Saving…'));
 try{
  const r=demoMode?demoSave(change):await api('save',change);
  if(n!==loadVersion)return;
  if(!demoMode)config=r;
  if(payload.action==='create')selected=config[kind].items.at(-1).id;
  if(payload.action==='delete')selected='';
  dirty=false;draw();notice(demoMode?t('Đã cập nhật bản thử. Không thay đổi Discord.','Demo updated. No Discord changes.'):t('Đã lưu vào máy chủ.','Server settings saved.'));
 }catch(e){if(n===loadVersion)report(e)}
 finally{busy=false;$('#manage').inert=false}
}
if(controls)controls.bind({login:()=>$('#login').onclick(),expire:()=>report(401),
 request:(op,body)=>api(op,body)});
if(!finish)showDemo();
else {$('#loginBox').hidden=true;$('#manage').hidden=true}


if(!serverTab)document.querySelector('a.small').onclick=e=>{
 e.preventDefault()
 const action=document.querySelector('#loginBox').hidden?'#guild':'#login'
 document.querySelector(action).focus()
 document.querySelector(action).scrollIntoView({block:'center'})
}
}
if(serverTab)window.addEventListener('hashchange',mountEditor);
mountEditor();
})();
