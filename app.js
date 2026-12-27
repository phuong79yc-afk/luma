const $=s=>document.querySelector(s), input=$('input'), list=$('#list'), more=$('#more'), type=$('#type')
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').trim().replace(/^bc\s+/,'luma ')
const priority=['/batdau','luma pet','luma daily','luma shop','luma stat','luma top','luma rank','luma recap','luma ai','luma play']
const icons={'Cộng đồng':'otter','AI':'fox','Kinh tế':'acorn','Tiện ích':'bunny','Quản lý':'tiger','Trò chơi':'paw','Âm nhạc':'koala'}
let data=[],category='Tất cả',limit=10,timer
function render(reset=true){
 if(reset)limit=10
 const q=norm(input.value)
 const hits=data.filter(r=>(category==='Tất cả'||category===r.cat)&&r.cmd.startsWith(type.value)&&r.search.includes(q))
 if(q)hits.sort((a,b)=>Number(b.names.includes(q))-Number(a.names.includes(q)))
 $('#count').textContent=hits.length+' lệnh'+(q?' phù hợp':'')
 list.replaceChildren()
 for(const r of hits.slice(0,limit)){
  const row=document.createElement('article')
  row.innerHTML='<img alt=""><div><b></b><small></small></div><span></span><button>Sao chép</button>'
  row.querySelector('img').src=(icons[r.cat]||'paw')+'.png'
  row.querySelector('b').textContent=r.usage
  row.querySelector('small').textContent=r.cat+(r.aliases.length?' · '+r.aliases.join(', '):'')
  row.querySelector('span').textContent=r.desc
  const button=row.querySelector('button')
  button.setAttribute('aria-label','Sao chép '+r.cmd)
  button.onclick=async()=>{
    clearTimeout(timer)
    try{await navigator.clipboard.writeText(r.cmd);$('#status').textContent='Đã sao chép '+r.cmd}
    catch{window.prompt('Sao chép lệnh này',r.cmd)}
    timer=setTimeout(()=>$('#status').textContent='',2400)
  }
  list.append(row)
 }
 if(!hits.length)list.textContent='Không có lệnh phù hợp. Thử chọn Tất cả hoặc đổi từ khóa.'
 more.hidden=hits.length<=limit
 more.textContent='Xem thêm '+Math.max(0,Math.min(20,hits.length-limit))+' lệnh'
}
fetch('commands.json').then(r=>r.json()).then(rows=>{
 for(const r of rows){
  r.names=[r.cmd,...r.aliases.map(a=>'luma '+a)]
  r.search=norm([...r.names,r.desc,r.cat,r.usage].join(' '))
  r.order=priority.includes(r.cmd)?priority.indexOf(r.cmd):100
 }
 data=rows.sort((a,b)=>a.order-b.order)
 for(const name of ['Tất cả',...new Set(data.map(x=>x.cat))]){
  const btn=document.createElement('button')
  btn.textContent=name
  btn.setAttribute('aria-pressed',name===category)
  btn.onclick=()=>{category=name;for(const b of $('#filters').children)b.setAttribute('aria-pressed',b===btn);render()}
  $('#filters').append(btn)
 }
 input.oninput=type.onchange=()=>render()
 more.onclick=()=>{limit+=20;render(false)}
 render()
}).catch(()=>{$('#count').textContent='Chưa tải được danh sách. Gõ luma help trong Discord để xem lệnh.'})
