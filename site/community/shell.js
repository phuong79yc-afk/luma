'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const page = document.body.dataset.page;
const query = new URLSearchParams(location.search);
const fmt = n => Number(n).toLocaleString('vi-VN');
const clean = text => String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const svg = icon => `<svg aria-hidden="true"><use href="#${icon}"/></svg>`;
const chip = (icon, color='blue') => `<span class="chip ${color}">${window.bcIcon(icon,22)}</span>`;
const metric = (label,value,icon,color) => `<div class="card metric">${chip(icon,color)}<div>${esc(label)}<strong>${esc(value)}</strong></div></div>`;
const empty = text => `<div class="card empty">${esc(text)}</div>`;
const header = $('#header');
const brand = '<a class="brand" href="./"><img src="./luma-icon.png" alt="" width="44" height="44">Luma</a>';
const nav = {home:'Trang chủ', commands:'Lệnh',shop:'Cửa hàng',quest:'Nhiệm vụ',status:'Trạng thái'};
const link = (slug,title) => `<a href="./${slug==='home'?'':slug+'.html'}" ${slug===page?'aria-current="page"':''}>${title}</a>`;
header.innerHTML = `  <svg class="sprites" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <symbol id="discord" viewBox="0 0 24 24">
      <path fill="currentColor" stroke="none" d="M20.3 4.4a19 19 0 0 0-4.8-1.5l-.6 1.3c-2-.3-3.8-.3-5.8 0L8.5 3a19 19 0 0 0-4.8 1.5C.6 9.2-.3 13.7.1 18.1a19 19 0 0 0 5.9 3l1.2-2a13 13 0 0 1-1.9-1l.5-.4a13.4 13.4 0 0 0 12.4 0l.5.4-1.9 1a14 14 0 0 0 1.2 2 20 20 0 0 0 5.9-3A20.8 20.8 0 0 0 20.3 4.4ZM8.1 15.3c-1.2 0-2.1-1.1-2.1-2.5 0-1.3.9-2.4 2.1-2.4 1.2 0 2.2 1.1 2.1 2.4 0 1.4-.9 2.5-2.1 2.5Zm7.8 0c-1.2 0-2.1-1.1-2.1-2.5s.9-2.4 2.1-2.4c1.2 0 2.1 1 2.1 2.4s-.9 2.5-2.1 2.5Z"/>
    </symbol>
    <symbol id="external" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></symbol>
    <symbol id="play" viewBox="0 0 24 24"><path fill="currentColor" d="M6 4a1 1 0 0 1 1.6-.8l12 8a1 1 0 0 1 0 1.6l-12 8A1 1 0 0 1 6 20Z"/></symbol>
    <symbol id="search" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/></symbol>
    <symbol id="copy" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="13" rx="2.5"/><path d="M15 5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2"/></symbol>
    <symbol id="close" viewBox="0 0 24 24"><path d="M5 5l14 14m0-14L5 19"/></symbol>
    <symbol id="down" viewBox="0 0 24 24"><path d="m5 9 7 7 7-7"/></symbol>
    <symbol id="dashboard" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></symbol>
    <symbol id="heart" viewBox="0 0 24 24"><path d="M20.8 4.9a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.3a5.5 5.5 0 0 0 0-7.8Z"/></symbol>
    <symbol id="arrow" viewBox="0 0 24 24"><path d="M4 12h16m-6-6 6 6-6 6"/></symbol>
    <symbol id="person" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/></symbol>
    <symbol id="reload" viewBox="0 0 24 24"><path d="M21 5v6h-6M3 19v-6h6M21 11a9 9 0 0 0-16-5M3 13a9 9 0 0 0 16 5"/></symbol>
    <symbol id="menu-icon" viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18"/></symbol>
  </svg>
  <div class="wrap bar">
    ${brand}
    <nav id="nav" aria-label="Điều hướng chính">
      ${Object.entries(nav).map(([slug,title])=>link(slug,title)).join('')}
      ${link('profile','Hồ sơ')}${link('login','Đăng nhập')}
    </nav>
    <div class="tools">
      <a class="round user" aria-label="Hồ sơ thành viên" title="Hồ sơ thành viên" href="./profile.html">${svg('person')}</a>
      <a class="btn dark" aria-label="Dashboard" href="./dashboard-v2.html">${svg('dashboard')}Dashboard</a>
      <button class="round menu" aria-controls="nav" aria-expanded="false" aria-label="Mở menu">${svg('menu-icon')}</button>
    </div>
  </div>`;
$('footer').innerHTML = `<div class="wrap bar">${brand}<nav aria-label="Liên kết cuối trang">${link('commands','Tất cả lệnh')}${link('shop','Cửa hàng')}${link('quest','Nhiệm vụ')}${link('profile','Hồ sơ')}${link('login','Đăng nhập')}</nav></div>`;
const menu = $('.menu');
function showMenu(open) {
  header.classList.toggle('expanded',open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label',open?'Đóng menu':'Mở menu');
  menu.innerHTML = svg(open?'close':'menu-icon');
}
menu.onclick = event => {
  showMenu(!header.classList.contains('expanded'));
  if(!event.detail && header.classList.contains('expanded')) $('#nav a').focus();
};
document.addEventListener('click', event => {
  if(header.classList.contains('expanded') && !event.composedPath().includes(menu)) showMenu(false);
  const target = event.target.closest('[data-copy]');
  if(target) copyText(target.dataset.copy,target);
});
header.onfocusout = event => {
  if(event.relatedTarget && !header.contains(event.relatedTarget)) showMenu(false);
};
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && header.classList.contains('expanded')) { showMenu(false); menu.focus(); }
});
const dialog = $('dialog');
const toast = $('#toast');
dialog.querySelector('.close').onclick=()=>dialog.close();
dialog.onclick = event => {
  const rect = dialog.getBoundingClientRect();
  if(event.target===dialog && (event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom)) dialog.close();
};
function popup(html) {
  $('#modal-body').innerHTML = html;
  dialog.showModal();
}
let hideToast;
function notify(text) {
  clearTimeout(hideToast);
  (dialog.open?dialog:document.body).append(toast);
  toast.textContent=text;
  hideToast=setTimeout(()=>toast.textContent='',2800);
}
async function copyText(text,control) {
  try {
    await navigator.clipboard.writeText(text);
    window.lumaCopied?.(control);
    notify('Đã sao chép '+text);
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    field.style.cssText = 'position:fixed;opacity:0;left:0;top:0';
    (dialog.open?dialog:document.body).append(field);
    const focus = document.activeElement;
    field.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch { /* Manual entry remains available. */ }
    field.remove();
    focus?.focus({preventScroll:true});
    if(copied)window.lumaCopied?.(control);
    notify(copied?'Đã sao chép '+text:'Hãy nhập '+text+' trong Discord.');
  }
}
async function api(path, options={}) {
  const response = await window.lumaData('./api/'+path,{cache:'no-store',signal:AbortSignal.timeout(10000),...options});
  if(!response.ok) throw Object.assign(new Error('Không thể kết nối.'),{status:response.status});
  const result=await response.json();
  if(result?.success===false) throw new Error('Chưa có dữ liệu.');
  return result;
}
const post = (path,data) => api(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
// Only the local static server returns this marker. Network errors stay visible.
async function isPreview() {
  if(location.protocol==='file:' || query.get('demo')==='1') return true;
  if(!['localhost','127.0.0.1','[::1]'].includes(location.hostname)) return false;
  try {
    const res = await window.lumaData('./api/status',{cache:'no-store',signal:AbortSignal.timeout(5000)});
    if(!res.ok) return false;
    const data = await res.json();
    if (data.memberOnly && page === 'login') {
      $('#admin').hidden = true;
      $('.separator').hidden = true;
      $('#lead').textContent = 'Dùng Discord để xem hồ sơ và nhiệm vụ. Ví Hạt Dẻ và kho đồ chỉ hiển thị cho máy chủ đã cấu hình trên máy này.';
    }
    return data.success===false && data.online===undefined;
  } catch {return false;}
}
function clearMember() {
  sessionStorage.removeItem('auth_token');sessionStorage.removeItem('user_data');
  for (const key of ['auth_token','discord_user','user_data','bc_guild']) localStorage.removeItem(key);
  window.lumaIdentity.refresh();
}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  for(const area of $$('.mast,.postcard')) {
    area.onpointermove=event=>{
      if(event.pointerType!=='mouse') return;
      const r = area.getBoundingClientRect();
      area.style.setProperty('--pan', ((event.clientX-r.left)/r.width-.5).toFixed(3));
    };
    area.onpointerleave=()=>area.style.removeProperty('--pan');
  }
}
