'use strict';

const select = selector => document.querySelector(selector);
const header = select('#header');
const menu = select('.menu');
const nav = select('#nav');

function toggleMenu(open) {
  header.classList.toggle('expanded', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
}

menu.addEventListener('click', event => {
  const open = !header.classList.contains('expanded');
  toggleMenu(open);
  if (open && event.detail === 0) nav.querySelector('a').focus();
});
document.addEventListener('click', event => {
  if (header.classList.contains('expanded') && !menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('expanded')) {
    toggleMenu(false);
    menu.focus();
  }
});
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) toggleMenu(false);
});

function openLegacyDirectory() {
  const [anchor,params] = location.hash.slice(1).split('?');
  if (!['commands', 'lenh', 'lệnh'].includes(anchor.toLowerCase())) return;
  const url = new URL('./commands.html', location.href);
  const q = new URLSearchParams(params).get('q') || new URLSearchParams(location.search).get('q');
  if (q) url.searchParams.set('q', q);
  location.replace(url);
}
openLegacyDirectory();
addEventListener('hashchange', openLegacyDirectory);
function syncHeader() { header.classList.toggle('scrolled', scrollY > 32); }
addEventListener('scroll', syncHeader, { passive: true });
syncHeader();

const movie = select('#movie');
const video = movie.querySelector('video');
const download = movie.querySelector('a');
video.addEventListener('error', () => { if (movie.open) download.hidden = false; });
select('#watch').addEventListener('click', () => {
  const tall = matchMedia('(orientation:portrait) and (max-width: 840px)').matches;
  movie.classList.toggle('tall',tall);
  video.poster = video.dataset.poster;
  video.src = tall ? video.dataset.tall : video.dataset.wide;
  download.href = video.src;
  movie.showModal();
  video.play().catch(error => {
    if (movie.open && error.name !== 'AbortError') download.hidden = false;
  });
});
movie.querySelector('button').addEventListener('click', () => movie.close());
movie.addEventListener('click', event => {
  if (event.target === movie) movie.close();
});
movie.addEventListener('close', () => {
  video.pause();
  video.removeAttribute('src');
  video.load();
  download.hidden = true;
});

const room = { locked: false, hidden: false, limit: 0 };
const limits = [0, 2, 5, 10];
function showRoom() {
  const lock = room.locked ? 'Đã khóa' : 'Đang mở';
  const visible = room.hidden ? 'Đang ẩn' : 'Hiển thị';
  const limit = room.limit ? room.limit + ' người' : 'Không giới hạn';
  select('#room-state').textContent = [lock, visible, limit].join(' · ');
  select('#lock').lastChild.textContent = room.locked ? ' Mở khóa' : ' Khóa phòng';
  select('#hide').lastChild.textContent = room.hidden ? ' Hiện phòng' : ' Ẩn phòng';
}
select('.room-buttons').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.id === 'lock') room.locked = !room.locked;
  if (button.id === 'hide') room.hidden = !room.hidden;
  if (button.id === 'limit') room.limit = limits[(limits.indexOf(room.limit) + 1) % limits.length];
  if (button.id === 'reset') Object.assign(room, { locked: false, hidden: false, limit: 0 });
  showRoom();
});


async function getData(endpoint) {
  if (!location.protocol.startsWith('http')) return null;
  try {
    const response = await window.lumaData('./api/' + endpoint, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (response.ok) return await response.json();
  } catch {
    // A disconnected preview still has the local examples and status link.
  }
  return null;
}
getData('status').then(data => {
  if (typeof data?.online !== 'boolean') return;
  const dot = select('#status-dot');
  dot.hidden = false;
  dot.classList.toggle('online', data.online);
  const live = select('#live');
  const metrics = [data.online ? 'Đang hoạt động' : 'Bot đang ngoại tuyến'];
  if (data.online && Number.isFinite(data.guilds) && Number.isFinite(data.users)) {
    const counts=()=>{
      const locale=document.documentElement.lang==='en'?'en-US':'vi-VN';
      select('#count-servers').textContent=data.guilds.toLocaleString(locale);
      select('#count-users').textContent=data.users.toLocaleString(locale);
    };
    counts();
    document.addEventListener('luma:language',counts);
    select('.hero-numbers').hidden=false;
  }
  if (data.online && data.ping >= 0 && Number.isFinite(data.ping)) metrics.push(data.ping + ' ms');
  live.textContent = metrics.join(' · ');
  live.classList.toggle('offline', !data.online);
  live.hidden = false;
});
