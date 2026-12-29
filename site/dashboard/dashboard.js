'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const chart = createLatencyChart($('#graph'));
const pageNames = { overview: 'Tổng quan', servers: 'Quản lý máy chủ', modules: 'Mô-đun', backups: 'Sao lưu', audit: 'Nhật ký' };
const normalize = value => String(value).normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
const fmt = new Intl.NumberFormat('vi-VN');
const clock = new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
const state = { modules: [], backups: [], audit: [], status: null };
const failures = new Set();
let preview = location.protocol === 'file:' || new URLSearchParams(location.search).get('demo') === '1';
let loading = false;
let saving = false;
let polling = false;
let token = '';
let expiryTimer;
let toastTimer;

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text != null) node.textContent = text;
  return node;
}
function square(icon, color) {
  const box = element('span','square ' + color);
  box.innerHTML = window.bcIcon(icon, 22);
  return box;
}
function toast(text) {
  clearTimeout(toastTimer);
  $('.toast').textContent = text;
  toastTimer = setTimeout(() => { $('.toast').textContent = ''; },3200);
}

function switchPage() {
  const hash = location.hash.slice(1);
  const tab = Object.hasOwn(pageNames,hash) ? hash : 'overview';
  for (const id of Object.keys(pageNames)) {
    $('#' + id).hidden = id !== tab;
    const link = $('nav a[href="#' + id + '"]');
    if (id === tab) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.body.classList.toggle('editing-server', tab === 'servers');
  $('h1').textContent = pageNames[tab];
  document.title = pageNames[tab] + ' · Luma';
  window.scrollTo(0,0);
}
function navOpen(open) {
  document.body.classList.toggle('nav-open',open);
  $('#open-nav').setAttribute('aria-expanded', String(open));
  $('.overlay').hidden = !open;
  $('#main').inert = open;
  if (open) $('#close-nav').focus();
  else $('#open-nav').focus({preventScroll:true});
}
$('#open-nav').onclick = () => navOpen(true);
$('#close-nav').onclick = $('.overlay').onclick = () => navOpen(false);
$('#sidebar').addEventListener('click', event => {
  if (document.body.classList.contains('nav-open') && event.target.closest('a')) navOpen(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('nav-open')) navOpen(false);
});
matchMedia('(max-width:1020px)').addEventListener('change', () => {
  if (document.body.classList.contains('nav-open')) navOpen(false);
});
window.addEventListener('hashchange',switchPage);
switchPage();

const banner = $('.banner');
banner.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch') return;
  const rect = banner.getBoundingClientRect();
  const delta = (event.clientX - rect.left) / rect.width - .5;
  banner.style.setProperty('--angle',delta*20+'deg');
  banner.style.setProperty('--shift',delta*24+'px');
});
banner.addEventListener('pointerleave', () => {
  banner.style.removeProperty('--angle');
  banner.style.removeProperty('--shift');
});

function startPreview() {
  preview = true;
  $('#preview').hidden = false;
  $('#access').hidden = true;
  $('a.identity').hidden = true;
  $('#reset-preview').hidden = false;
  $('#reset-preview').onclick = () => location.reload();
  const now = Date.now();
  const samples = Array.from({ length: 91 }, (_, i) => ({
    time: now-(90-i)*20000,
    value: Math.round(34+6*Math.sin(i*.5)+3*Math.cos(i*1.3)+4*Math.sin(i*.27)+9*(i%13===0))
  }));
  chart.seed(samples);
  state.status = { online: true, users: 2684, guilds: 42, ping: samples.at(-1).value, uptime: 391320 };
  state.modules = Object.keys(moduleInfo).map((name,i) => ({
    name, enabled: !['christmas-module','freefire-module','exclusive-module'].includes(name),
    commandCount: [3,1,1,2,1,3,1,1,2,1,2,2,1,3,1,1,1,1,0,2,2,2,1,3,3,2,1,1,1,1,8][i]
  }));
  state.backups = ['dashboard','sau-su-kien','truoc-cap-nhat'].map((name,i) => ({
    name, createdAt: new Date(now - (i*1440+18)*60000).toISOString()
  }));
  state.audit = [
    ['module.load','music-module',5],
    ['backup.created','dashboard',18],
    ['module.reload','ai-module',34],
    ['module.unload','freefire-module',64]
  ].map(([action,name,minutes]) => ({
    action, details: action === 'backup.created' ? { backup: name } : { module: name },
    source: 'dashboard', createdAt: new Date(now-minutes*60000).toISOString()
  }));
}

function drawStatus() {
  const data = state.status;
  const pill = $('#status');
  pill.dataset.state = !data ? 'unknown' : data.online ? 'online' : 'offline';
  pill.textContent = !data ? 'Chưa kết nối' : data.online ? 'Đang hoạt động' : 'Ngoại tuyến';
  for (const key of ['guilds','users','ping','uptime']) {
    const node = $('#'+key);
    const value = data?.[key];
    if (!Number.isFinite(value) || value < 0 || (key === 'ping' && !data.online)) {
      node.textContent = '—';
    } else if (key === 'uptime') {
      const days = Math.floor(value/86400);
      const hours = Math.floor(value/3600)%24;
      const minutes = Math.floor(value/60)%60;
      if (days) node.replaceChildren(String(days), element('small','',' ngày '), String(hours), element('small','','h'));
      else node.textContent = hours ? hours+'h '+minutes+'p' : minutes+'p '+Math.floor(value%60)+'s';
    } else {
      node.textContent = fmt.format(value);
      if (key === 'ping') node.append(element('small','',' ms'));
    }
    node.classList.toggle('long', node.textContent.length > 7);
  }
  $('#updated').textContent = data ? 'Cập nhật lúc ' + clock.format(Date.now()) : '';
  chart.update(data?.online ? data.ping : null);
}
function drawHealth() {
  const count = state.modules.length;
  const active = state.modules.filter(item=>item.enabled).length;
  const percentage = count ? Math.round(active/count*100) : 0;
  const missing = failures.has('mô-đun');
  $('#ratio').textContent = count ? percentage+'%' : '—';
  $('.donut').style.setProperty('--ratio',percentage+'%');
  $('#enabled').textContent = missing ? '—' : active;
  $('#disabled').textContent = missing ? '—' : count-active;
  $('#total').textContent = missing ? '—' : count;
  $('#module-count').hidden = missing;
  $('#module-count').textContent = count;
}

function drawModules() {
  const query = normalize($('#module-search').value.trim());
  const filter = $('#module-state').value;
  const list = $('#module-list');
  list.replaceChildren();
  const scope = window.lumaGuildModules;
  const modules = scope?.scoped() ? scope.rows() : state.modules;
  for (const item of modules) {
    const [label, desc, icon, color] = moduleInfo[item.name] || [item.name,item.description,'gear','indigo'];
    if (filter !== 'all' && item.enabled !== (filter === 'on')) continue;
    if (!normalize([label,item.name,desc,window.lumaLocale.english(label),window.lumaLocale.english(desc||"")].join(' ')).includes(query)) continue;
    const card = element('article','panel module');
    const top = element('div','mod-top');
    const control = element('button','switch');
    control.setAttribute('role','switch');
    control.setAttribute('aria-checked',String(item.enabled));
    control.setAttribute('aria-label',label);
    control.title = (item.enabled ? 'Tắt ' : 'Bật ') + label;
    if(item.readOnly){
      control.disabled=true;
      control.title=window.lumaLocale.dialog('Chỉ chủ bot được thay đổi','Only the bot owner can change this');
    }
    if (item.locked) {
      control.disabled = true;
      control.title = window.lumaLocale.dialog('Đã tắt trên toàn bot','Disabled for all servers');
    }
    control.dataset.module = item.name;
    control.onclick = () => promptAction('module',item);
    top.append(square(icon,color));
    if(window.lumaModuleAccess?.authorized()&&!item.readOnly)top.append(control);
    const meta = element('div','mod-info');
    meta.append(element('span',item.enabled ? 'on' : '',item.locked ? control.title : item.enabled ? 'Đang bật' : 'Đã tắt'));
    const count=directoryCounts?.get(item.name) ?? item.commandCount; if(item.enabled&&Number.isFinite(count))meta.append(element('span','',count+' lệnh'));
    card.append(top,element('h2','',label),element('p','',desc || item.name),meta);
    list.append(card);
  }
  window.lumaModuleAccess?.render();
  $('#module-summary').textContent = list.childElementCount + ' / ' + modules.length + ' mô-đun';
  if (scope?.scoped() && !modules.length) return;
  if (!list.children.length) list.append(element('p','panel blank',failures.has('mô-đun') ? 'Chưa tải được danh sách mô-đun.' : 'Không có mô-đun phù hợp.'));
}
$('#module-search').oninput = $('#module-state').onchange = drawModules;

const events = {
  'backup.created': 'Đã tạo bản sao lưu',
  'module.load': 'Đã bật mô-đun',
  'module.unload': 'Đã tắt mô-đun',
  'module.reload': 'Đã tải lại mô-đun',
  'guild.settings.updated': 'Cập nhật cài đặt máy chủ',
  'schedule.executed':'Đã chạy tác vụ',
  'schedule.failed':'Tác vụ thất bại'
};
function backupLabel(name) {
  return String(name || '').split(/[\\/]/).pop().replace(/^\d{4}-\d{2}-\d{2}T[\d-]+Z-/, '') || 'Sao lưu';
}
function displayRecord(item, audit) {
  const details = item.details ?? {};
  const moduleName = moduleInfo[details.module]?.[0] || details.module;
  const note = typeof details === 'string' ? details :
    moduleName || (details.backup && backupLabel(details.backup)) || details.taskId || details.keys?.join?.(', ') || item.message;
  const failed = details.success === false;
  const action = events[item.action] || item.action || item.type || 'Thao tác';
  const title = audit ? (failed ? 'Thao tác thất bại' : action) : backupLabel(item.name);
  const source = item.source === 'discord' ? 'Discord' : 'Dashboard';
  const date = new Date(item.createdAt || item.timestamp);
  return { title, source, note, date, failed };
}
function rowFor(item, audit, brief) {
  const row = element('div','row');
  const {title,source,note,date,failed} = displayRecord(item,audit);
  const backup = !audit || item.action === 'backup.created';
  const off = item.action === 'module.unload';
  const icon = backup ? 'scroll' : off ? 'moon' : 'bolt';
  row.append(square(icon,failed ? 'pink' : backup ? 'indigo' : off ? 'peach' : 'mint'));
  const description = element('div','');
  description.append(element('b','',title));
  if (audit) description.append(element('small','',[note,source].filter(Boolean).join(' · ')));
  else if (!brief && item.name !== title) description.append(element('small','',item.name));
  row.append(description);
  if (Number.isFinite(date.getTime())) {
    const stamp = element('time','');
    stamp.dateTime = date.toISOString();
    stamp.title = date.toLocaleString('vi-VN');
    const today = new Date().toDateString() === date.toDateString();
    stamp.textContent = brief && today ? clock.format(date) : date.toLocaleString('vi-VN',{dateStyle:'short',timeStyle:'short'});
    row.append(stamp);
  }
  return row;
}
function drawRecords(audit) {
  const key = audit ? 'audit' : 'backup';
  const section = audit ? 'audit' : 'backups';
  const brief = $('#latest-'+section);
  const list = $('#'+key+'-list');
  const locked = !preview && !token;
  $('#' + section + ' .section-bar').hidden = locked;
  $('#'+key+'-summary').hidden = locked;
  if (locked) {
    for (const panel of [brief, list]) {
      const control = element('button','locked-records','Mở khóa để xem ' + (audit ? 'nhật ký' : 'bản sao lưu'));
      control.prepend(square('lock','indigo'));
      control.onclick = () => promptAction('unlock');
      panel.replaceChildren(control);
    }
    return;
  }
  const raw = audit ? state.audit : state.backups;
  const term = normalize($('#'+key+'-search').value.trim());
  const source = $('#source').value;
  const results = raw.filter(item => {
    if (audit && source !== 'all' && item.source !== source) return false;
    const record = displayRecord(item,audit);
    return normalize([record.title,record.note,record.source,window.lumaLocale.english(record.title),window.lumaLocale.english(record.note||""),item.name,item.action,record.date.toLocaleString('vi-VN')].join(' ')).includes(term);
  });
  const label = audit ? 'nhật ký' : 'bản sao lưu';
  const empty = failures.has(label) ? 'Chưa tải được ' + label + '.' : 'Chưa có ' + label + '.';
  brief.replaceChildren(...raw.slice(0,3).map(item => rowFor(item,audit,true)));
  if (!raw.length) brief.append(element('p','blank',empty));
  list.replaceChildren(...results.map(item => rowFor(item,audit,false)));
  if (!results.length) list.append(element('p','blank',raw.length ? 'Không có kết quả phù hợp.' : empty));
  $('#'+key+'-summary').textContent = results.length + ' / ' + raw.length + ' ' + (audit ? 'hoạt động' : label);
}
$('#source').onchange = $('#audit-search').oninput = () => drawRecords(true);
$('#backup-search').oninput = () => drawRecords(false);

async function api(path, method = 'GET', data) {
  const headers = {};
  if (token && path.startsWith('management/')) headers.Authorization = 'Bearer ' + token;
  if (data) headers['Content-Type'] = 'application/json';
  const response = await window.lumaData('./api/'+path, {
    method, headers, cache: 'no-store', body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(method === 'GET' ? 9000 : 45000)
  });
  if ([401,403].includes(response.status)) {
    expire();
    throw new Error(path === 'management/session' && method === 'POST' ? 'Mật khẩu quản trị chưa đúng.' : 'Cần mở khóa lại để tiếp tục.');
  }
  if (!response.ok) {
    const error = response.status === 429 ? 'Quá nhiều yêu cầu, vui lòng thử lại sau.' : 'Yêu cầu thất bại ('+response.status+').';
    throw new Error(error);
  }
  const json = await response.json();
  if (json.success === false) throw new Error('Máy chủ chưa hoàn tất thao tác.');
  return json;
}

function showAccess() {
  const button = $('#access');
  button.hidden = preview;
  const label = 'Quản trị trên OPPO ↗';
  button.querySelector('span').textContent = label;
  button.querySelector('i').innerHTML = window.bcIcon(token ? 'unlock' : 'lock',17);
  button.title = label;
  button.setAttribute('aria-label',label);
}
function expire() {
  token = '';
  clearTimeout(expiryTimer);
  sessionStorage.removeItem('dashboard_session');
  state.audit = [];
  state.backups = [];
  failures.delete('nhật ký');
  failures.delete('bản sao lưu');
  $('#audit-search').value = $('#backup-search').value = '';
  $('#source').value = 'all';
  drawRecords(true);
  drawRecords(false);
  showNotice();
  showAccess();
}
function remember(session) {
  clearTimeout(expiryTimer);
  token = session.token || token;
  sessionStorage.setItem('dashboard_session',token);
  expiryTimer = setTimeout(expire,Math.max(0,session.expiresAt-Date.now()));
  showAccess();
}
function showNotice() {
  $('#notice').hidden = !failures.size;
  $('#notice').textContent = failures.size ? 'Không tải được ' + [...failures].join(', ') + '. Hãy thử làm mới.' : '';
}
async function refreshStatus() {
  if (polling || preview) return;
  polling = true;
  try {
    const current = await api('status');
    if (typeof current.online !== 'boolean') throw new Error('Chưa có trạng thái');
    state.status = current;
    failures.delete('trạng thái');
  } catch {
    state.status = null;
    failures.add('trạng thái');
  } finally {
    polling = false;
  }
}
async function refreshList(path,key,field,label) {
  const isPrivate = key === 'backups' || key === 'audit';
  const session = token;
  if (isPrivate && !session) return;
  try {
    const data = await api('management/'+path);
    if (isPrivate && session !== token) return;
    const list = Array.isArray(data) ? data : data[field] || data.data;
    if (!Array.isArray(list)) throw new Error('Dữ liệu chưa sẵn sàng');
    state[key] = list;
    failures.delete(label);
  } catch {
    if (isPrivate && session !== token) return;
    state[key] = [];
    failures.add(label);
  }
}
async function refresh() {
  if (loading) return;
  loading = true;
  $('#refresh').disabled = true;
  try {
    if (!preview) {
      await Promise.all([refreshStatus(),
        refreshList('modules?include=available','modules','modules','mô-đun'),
        refreshList('backups','backups','backups','bản sao lưu'),
        refreshList('audit','audit','entries','nhật ký')
      ]);
    }
    showNotice();
    drawStatus();
    drawHealth();
    drawModules();
    drawRecords(true);
    drawRecords(false);
  } finally {
    $('#refresh').disabled = false;
    loading = false;
  }
}
$('#refresh').onclick = async () => {
  if (saving) return;
  await window.lumaGuildModules?.reload();
  await refresh();
  if (!failures.size) toast(preview ? 'Đã làm mới bản xem thử.' : 'Đã làm mới dữ liệu.');
};

const dialog = $('dialog');
const form = $('#action-form');
const password = document.createElement('input');
const labelInput = $('#backup-name');
let pending;
function promptAction(kind, item) {
  if(!preview&&kind==='module'){
   if(!window.lumaModuleAccess?.check(item))return;
  }else if(!preview){
   const area=['#overview','#modules','#audit','#backups'].includes(location.hash)?location.hash:'';
   window.open('https://oppo-a6t.tail8c718c.ts.net/bot/dashboard-v2.html'+area,'_blank','noopener,noreferrer');
   return;
  }
  if (saving || loading) return;
  pending = { kind, item };
  const auth = !preview && !token && !window.lumaModuleAccess;
  const backup = kind === 'backup';
  const name = item && (moduleInfo[item.name]?.[0] || item.name);
  const action = item ? (item.enabled ? 'Tắt ' : 'Bật ') + name : backup ? 'Tạo bản sao lưu' : 'Mở khóa quản trị';
  const description = item?.guild ? window.lumaGuildModules.description() :
    item ? window.lumaLocale.dialog('Thay đổi áp dụng cho tất cả máy chủ và vẫn giữ sau khi bot khởi động lại.','Changes affect all servers and survive restarts.') :
    backup ? 'Sao chép dữ liệu cục bộ, ngoại trừ thư mục backups và tệp economy.json.' :
    'Nhập mật khẩu quản trị để quản lý mô-đun, sao lưu và xem nhật ký. Phiên mở khóa kéo dài một giờ.';
  form.reset();
  $('#dialog-title').textContent = action;
  $('#description').textContent = preview ? 'Bạn đang dùng dữ liệu mẫu. Thay đổi chỉ có hiệu lực trong bản xem thử này.' : description;
  $('#password-label').hidden = !auth;
  password.required = auth;
  password.disabled = !auth;
  $('#label-field').hidden = !backup;
  labelInput.disabled = !backup;
  $('#action-error').textContent = '';
  $('#confirm').textContent = item ? (item.enabled ? 'Tắt mô-đun' : 'Bật mô-đun') : action;
  dialog.showModal();
  (auth ? password : backup ? labelInput : $('#cancel')).focus();
}
$('#cancel').onclick = () => dialog.close();
dialog.oncancel = event => { if (saving) event.preventDefault(); };
dialog.onclose = () => form.reset();
all('[data-backup]').forEach(button => button.onclick = () => promptAction('backup'));
$('#access').onclick = async () => {
  if (!token) return promptAction('unlock');
  $('#access').disabled = true;
  try {
    await api('management/session','DELETE');
    toast('Đã khóa quản trị.');
  } catch {
    toast('Đã khóa trên thiết bị. Máy chủ chưa xác nhận đăng xuất.');
  } finally {
    expire();
    $('#access').disabled = false;
  }
};

async function performAction() {
  const { kind,item } = pending;
  if(!preview){
    if(kind!=='module'||!item)throw Error('Mở trang quản trị trên OPPO để tiếp tục.');
    await window.lumaModuleAccess.update(item);
    return item.enabled?'Đã tắt mô-đun.':'Đã bật mô-đun.';
  }
  if (kind === 'unlock') return 'Đã mở khóa quản trị.';
  const createdAt = new Date().toISOString();
  if (kind === 'backup') {
    const label = labelInput.value.trim() || 'dashboard';
    if (preview) {
      const name = createdAt.replace(/[:.]/g,'-') + '-' + label;
      state.backups.unshift({name,createdAt});
      state.audit.unshift({action:'backup.created',details:{backup:name},createdAt,source:'dashboard'});
    } else {
      await api('management/backups','POST',{label});
    }
    return 'Đã tạo bản sao lưu.';
  }
  const action = item.enabled ? 'unload' : 'load';
  if (preview) {
    item.enabled = !item.enabled;
    state.audit.unshift({action:'module.'+action,details:{module:item.name},createdAt,source:'dashboard'});
  } else {
    await api('management/modules/'+encodeURIComponent(item.name)+'/'+action,'POST');
  }
  return action === 'load' ? 'Đã bật mô-đun.' : 'Đã tắt mô-đun.';
}

form.onsubmit = async event => {
  event.preventDefault();
  if (saving || loading) return;
  saving = true;
  $('#confirm').disabled = $('#cancel').disabled = true;
  $('#action-error').textContent = '';
  try {
    const result = await performAction();
    const {item} = pending;
    dialog.close();
    toast((preview ? 'Bản mẫu · ' : '') + result);
    await refresh();
    if (item) all('.switch').find(button => button.dataset.module === item.name)?.focus({preventScroll:true});
  } catch (error) {
    $('#action-error').textContent = error.message;
    if (!preview && pending.item && window.lumaModuleAccess) {
      await refresh();
      if (pending.item.guild) {
        dialog.close();
        toast(error.message);
      } else if (!window.lumaModuleAccess.authorized()) {
        dialog.close();
        window.lumaModuleAccess.check();
      }
    }
    if (!token && !preview && !window.lumaModuleAccess) {
      $('#password-label').hidden = false;
      password.disabled = false;
      password.required = true;
      password.select();
    }
  } finally {
    saving = false;
    $('#confirm').disabled = $('#cancel').disabled = false;
  }
};

async function init() {
  $('#refresh').disabled = true;
  all('[data-backup]').forEach(button => button.disabled = true);
  // Only a local static preview or an explicit demo may use example data.
  if (!preview && ['localhost','127.0.0.1','[::1]'].includes(location.hostname)) {
    try {
      const response = await window.lumaData('./api/status',{cache:'no-store', signal: AbortSignal.timeout(9000)});
      const status = response.ok ? await response.json() : null;
      preview = status?.success === false && status?.online === undefined;
    } catch { /* A connection failure is reported by refresh. */ }
  }
  if (preview) startPreview();
  else {
    token = '';
    if (token) {
      try { remember(await api('management/session')); }
      catch { expire(); }
    }
  }
  showAccess();
  await refresh();
  all('[data-backup]').forEach(button => button.disabled = false);
  setInterval(async () => {
    if (document.hidden || loading || saving || polling) return;
    if (preview) {
      state.status.uptime += 20;
      state.status.ping = 34+Math.round(7*Math.sin(Date.now()/25000));
    } else {
      await refreshStatus();
    }
    drawStatus();
    showNotice();
  },20000);
}
window.addEventListener('pageshow', event => {
  if (event.persisted && !preview) location.reload();
});
let directoryCounts;
let lastDirectory='',checkingDirectory=false;
async function syncDirectory(){
  if(preview||checkingDirectory||document.hidden||saving||loading)return;
  checkingDirectory=true;
  try{
    const data=await api('commands');
    if(!Array.isArray(data?.commands)||!Array.isArray(data.prefix))return;
    const count=data.commands.length+data.prefix.length;
    if(!count)return;
    const signature=JSON.stringify([data.commands,data.prefix]);
    const link=document.querySelector('a[href$="commands.html"]');
    if(link){
      let badge=link.querySelector('[data-live-total]');
      if(!badge){
        badge=document.createElement('small');
        badge.dataset.liveTotal='';
        link.append(badge);
      }
      badge.textContent=String(count);
      badge.title=data.commands.length+' slash · '+data.prefix.length+' prefix';
    }
    if(loading||saving||signature===lastDirectory)return;
    const result=await api('management/modules?include=available');
    const list=Array.isArray(result)?result:result.modules||result.data;
    if(!Array.isArray(list)||loading||saving)return;
    const allCommands=[...data.commands,...data.prefix];
    if(allCommands.every(c=>c.mod)){
      directoryCounts=new Map(list.map(m=>[m.name,0]));
      for(const c of allCommands)directoryCounts.set(c.mod,(directoryCounts.get(c.mod)||0)+1);
    }
    state.modules=list;
    failures.delete('mô-đun');
    if(lastDirectory&&window.lumaGuildModules?.scoped())await window.lumaGuildModules.reload();
    lastDirectory=signature;
    drawHealth();drawModules();
  }catch{}finally{checkingDirectory=false}
}
setInterval(syncDirectory,30000);
document.addEventListener('visibilitychange',syncDirectory);
window.addEventListener('online',syncDirectory);



init().then(syncDirectory);
