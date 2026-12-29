'use strict';
const collection = fetch('./community/collection.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
function picture(item){
  const name=/^[a-z]+$/.test(item.icon)?item.icon:'paw';
  return `<img src="./community/chibi-${name}.webp" class="critter" width="128" height="128" alt="">`;
}
function tone(item) {
  return ['purple','gold','coral','green','pink','coral','green','purple','blue','gold','pink','blue','green','purple','coral','gold'][item.art]||'blue';
}
function priceLabel(amount) {
  return `<span class="price"><img class="acorn" src="./ripple/acorn.png" width="23" height="23" alt="">${fmt(amount)} Hạt Dẻ</span>`;
}
const itemType = item => item.id==='vevang' ? 'Dấu Chân Vàng' : item.maxStock?'Giới hạn':'Danh hiệu';
