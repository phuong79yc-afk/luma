'use strict';

let goods = [];
let current = 'all';
let onlySaved = false;
let saved = new Set();
try { saved = new Set(JSON.parse(localStorage.getItem('bc_saved') || '[]')); } catch { /* Start empty. */ }
const tabs = {all:'Tất cả',limited:'Giới hạn',roles:'Danh hiệu',tickets:'Dấu Chân Vàng'};
const grid = $('#grid');
$('#filters').innerHTML=Object.entries(tabs).map(([key,label])=>`<button data-filter="${key}" aria-pressed="${key===current}">${label}</button>`).join('');
function updateSaved() {
  $('#saved').setAttribute('aria-pressed',String(onlySaved));
  $('#saved span').textContent=goods.filter(item=>saved.has(item.id)).length;
}
function updateItems() {
  const search=clean($('#q').value.trim()).split(/\s+/);
  const sort=$('#sort').value;
  const list=goods.filter(item=>
    (!onlySaved || saved.has(item.id)) &&
    (current==='all' || (current==='roles' && item.id!=='vevang') ||
      (current==='limited' && item.maxStock) || (current==='tickets' && item.id==='vevang')) &&
    search.every(q=>clean([item.name,item.description,itemType(item),window.lumaLocale.english(item.name),window.lumaLocale.english(item.description),window.lumaLocale.english(itemType(item))].join(' ')).includes(q)));
  if(sort==='bonus')list.sort((a,b)=>b.bonus-a.bonus||a.price-b.price);
  if(sort==='low')list.sort((a,b)=>a.price-b.price);
  if(sort==='high')list.sort((a,b)=>b.price-a.price);
  if(sort==='name')list.sort((a,b)=>a.name.localeCompare(b.name,'vi'));
  $('#total').textContent=list.length;
  updateSaved();
  grid.innerHTML=list.map(item=>`
    <article class="product card ${tone(item)}">
      <button class="open-item" data-id="${esc(item.id)}">
        <span class="art">
          ${item.maxStock?`<span class="ribbon">${window.bcIcon('crown')} ${item.soldOut?'Hết suất':Number.isFinite(item.remaining)?'Còn '+item.remaining+'/'+item.maxStock:'Giới hạn '+item.maxStock}</span>`:''}
          ${picture(item)}
        </span>
        <span class="product-info">
          <strong>${esc(item.name)}</strong><small class="perk">${item.bonus?"Điểm danh +"+item.bonus+"%":"Đổi lượt quay · Nâng VIP"}</small>
          <span class="split">${priceLabel(item.price)}<span class="go">${svg('arrow')}</span></span>
        </span>
      </button>
      <button class="round save" aria-label="Lưu ${esc(item.name)}" data-save="${esc(item.id)}" aria-pressed="${saved.has(item.id)}">${svg('heart')}</button>
    </article>`).join('') || `<div class="empty card">${onlySaved?'Không có vật phẩm đã lưu phù hợp.':'Không tìm thấy vật phẩm phù hợp.'}<button class="link" id="clear-filter">Xem tất cả</button></div>`;
}
function howTo(item) {
  const limit = item?.maxStock?`<p class="stock">${Number.isFinite(item.remaining)?`Còn ${item.remaining}/${item.maxStock} suất tại máy chủ đã chọn.`:`Tối đa ${item.maxStock} suất mỗi máy chủ.`}</p>`:'';
  popup(`${item?`<div class="art ${tone(item)}">${picture(item)}</div>`:chip('shop','purple')}
    <h2 id="modal-name">${esc(item?.name || 'Mua đồ trong Discord')}</h2>
    ${item?`${priceLabel(item.price)}<p>${esc(item.description)}</p>${item.bonus?'<p>Điểm danh thêm '+item.bonus+'% Hạt Dẻ.</p>':''}${limit}`:''}
    <ol>
      <li>Mở kênh có Luma trong máy chủ của bạn.</li>
      <li>Gõ <b>luma shop</b> và chọn ${item?`<b>${esc(item.name)}</b>`:'vật phẩm muốn đổi'}.</li>
      <li>Kiểm tra giá, số dư và số suất còn lại trước khi xác nhận.</li>
    </ol>
    <button class="btn" data-copy="luma shop">${svg('copy')}Sao chép luma shop</button>`);
}
$('#howto').onclick=()=>howTo();
grid.onclick=event=>{
  const button=event.target.closest('button');
  if(!button)return;
  if(button.id==='clear-filter') {
    $('#q').value='';
    onlySaved=false;
    $('[data-filter="all"]').click();
    $('#q').focus();
    return;
  }
  if(button.dataset.save){
    const id=button.dataset.save;
    if(saved.has(id))saved.delete(id);
    else saved.add(id);
    try { localStorage.setItem('bc_saved', JSON.stringify([...saved])); }
    catch { notify('Trình duyệt chỉ cho phép lưu trong lần xem này.'); }
    if(onlySaved) updateItems();
    else {button.setAttribute('aria-pressed',String(saved.has(id)));updateSaved();}
  } else if(button.dataset.id) howTo(goods.find(item=>item.id===button.dataset.id));
};
$('#filters').onclick=event=>{
  const key=event.target.closest('button')?.dataset.filter;
  if(!key)return;
  current=key;
  onlySaved=false;
  $$('[data-filter]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.filter===key)));
  updateItems();
};
$('#saved').onclick=()=>{onlySaved=!onlySaved;updateItems();};
$('#q').oninput=$('#sort').onchange=updateItems;
async function shopStart() {
  const data = await collection;
  if(!data){ grid.innerHTML=empty('Chưa tải được danh mục. Hãy xem luma shop trong Discord.');return; }
  goods=[...data.items];
  const ticket=goods.shift();
  goods.splice(7,0,ticket);
  updateItems();
  if(await isPreview()) return;
  const guild = localStorage.getItem('bc_guild')||'';
  if(!/^\d{1,21}$/.test(guild))return;
  try {
    const result = await api('shop/items?view=discord&guildId='+encodeURIComponent(guild));
    if(!Array.isArray(result.items)) return;
    const live = new Map(result.items.map(item=>[item.id,item]));
    goods=goods.map(item=>{const info=live.get(item.id);return info?.icon?{...item,...info}:item;});
    if(result.guildName) $('#shop-note').textContent='Số suất hiển thị cho máy chủ '+result.guildName+'. Mở hồ sơ để đổi máy chủ.';
    updateItems();
  } catch {
    $('#shop-note').textContent='Đang xem danh mục tham khảo. Dùng luma shop trong Discord để kiểm tra giá và số suất hiện tại.';
  }
}
shopStart();
