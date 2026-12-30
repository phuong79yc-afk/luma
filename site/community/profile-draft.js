'use strict';
(()=>{
  const fonts=['Nunito','Georgia','Consolas','Impact','Trebuchet MS','Comic Sans MS','Arial Black','Courier New','Verdana','Palatino Linotype','Segoe Print','Segoe UI'];
  const effects=['Solid','Gradient','Neon','Toon','Pop','Gummy','Prism'];
  const colors=['#ffffff','#47e698','#48b5ff','#bd87ff','#ed559b','#ff6956','#ffd052','#a5dc68'];
  const initial={name:'',bio:'',font:0,effect:0,color:colors[0],styled:true,avatar:'',banner:''};
  const defaults={avatar:'./luma-tab.png',banner:'./community/status-sky.svg'};
  let draft={...initial},revision=0;
  const feedback=$('#feedback');
  const inputs={};
  function update(){
    $('#limit-bio').textContent=draft.bio.length+' / 190';
    $('#preview-bio').textContent=draft.bio;
    $('#custom').disabled=!draft.styled;
    for(const name of $$('.styled')){
      name.textContent=draft.name.trim()||'Luma';
      name.style.fontFamily=draft.styled?fonts[draft.font]:'';
      name.style.setProperty('--name',draft.styled?draft.color:'#ffffff');
      name.dataset.effect=effects[draft.styled?draft.effect:0];
    }
    for(const [group,value] of [['fonts',draft.font],['effects',draft.effect],['colors',colors.indexOf(draft.color)]]){
      $$('#'+group+' button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===value)));
    }
  }
  function changed(){revision++;feedback.textContent='';update()}
  function paintImages(){
    for(const key of Object.keys(defaults)){
      for(const image of $$('#studio .'+key))image.setAttribute('src',draft[key]||defaults[key]);
      inputs[key].remove.hidden=!draft[key];
    }
  }
  function apply(){
    $('#display').value=draft.name;$('#bio').value=draft.bio;
    $('#styled').checked=draft.styled;$('#picker').value=draft.color;
    paintImages();update();
  }
  for(const [id,items,field] of [['fonts',fonts,'font'],['effects',effects,'effect'],['colors',colors,'color']]){
    items.forEach((value,i)=>{
      const b=document.createElement('button');
      b.title=value;b.setAttribute('aria-label',value);b.translate=false;
      if(id==='fonts'){b.style.fontFamily=value;b.textContent='Gg'}
      if(id==='effects'){b.textContent=value;b.dataset.effect=value}
      if(id==='colors')b.style.backgroundColor=value;
      b.onclick=()=>{draft[field]=field==='color'?value:i;$('#picker').value=draft.color;changed()};
      $('#'+id).append(b);
    });
  }
  tr('Kiểu tên','Name style');
  $('#colors').insertAdjacentHTML('beforeend','<input id="picker" type="color" aria-label="'+tr('Màu tùy chỉnh','Custom color')+'">');
  $('#picker').oninput=e=>{draft.color=e.target.value;changed()};
  $('#display').oninput=e=>{draft.name=e.target.value;changed()};
  $('#bio').oninput=e=>{draft.bio=e.target.value;changed()};
  $('#styled').onchange=e=>{draft.styled=e.target.checked;changed()};
  let pending=0;
  for(const key of Object.keys(defaults)){
    const group=document.createElement('div'),title=key==='avatar'?tr('Ảnh đại diện','Avatar'):tr('Ảnh bìa','Banner');
    group.innerHTML='<h4>'+title+'</h4><div class="upload"><img class="'+key+'" alt=""><button>'+icon('upload')+tr('Tải ảnh lên','Upload image')+'</button><button aria-label="'+tr('Xóa ảnh','Remove image')+'">'+icon('close')+'</button><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden></div>';
    $('#uploads').append(group);
    const [select,remove]=group.querySelectorAll('button'),input=group.querySelector('input');
    inputs[key]={remove};
    select.onclick=()=>input.click();
    remove.onclick=()=>{draft[key]='';paintImages();changed()};
    input.onchange=async()=>{
      const file=input.files[0];input.value='';
      if(!file)return;
      if(file.size>4194304||!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)){
        feedback.textContent=tr('Chọn ảnh PNG, JPG, GIF hoặc WebP tối đa 4 MB.','Choose a PNG, JPG, GIF or WebP up to 4 MB.');return;
      }
      pending++;select.disabled=remove.disabled=$('#reset').disabled=$('#save').disabled=true;
      try{
        const data=await new Promise((resolve,reject)=>{
          const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);
        });
        const img=new Image();img.src=data;await img.decode();
        draft[key]=data;paintImages();changed();
      }catch{feedback.textContent=tr('Không đọc được ảnh.','Unable to read image.')}
      finally{select.disabled=remove.disabled=false;$('#reset').disabled=$('#save').disabled=--pending>0}
    };
  }
  function storage(save){
    return new Promise((resolve,reject)=>{
      const request=indexedDB.open('luma-profile-drafts',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('drafts');
      request.onerror=reject;
      request.onsuccess=()=>{
        const db=request.result,tx=db.transaction('drafts',save?'readwrite':'readonly'),store=tx.objectStore('drafts');
        const op=save?store.put(save,'current'):store.get('current');
        tx.oncomplete=()=>{db.close();resolve(op.result)};
        tx.onabort=()=>{db.close();reject()};
      };
    });
  }
  $('#reset').onclick=()=>{draft={...initial};apply();changed();feedback.textContent=tr('Đã đặt lại bản xem trước. Bấm lưu để thay bản nháp.','Preview reset. Save to replace the draft.')};
  $('#save').onclick=async()=>{
    const version=++revision;
    try{await storage({...draft});if(version===revision)feedback.textContent=tr('Đã lưu bản nháp trên thiết bị này.','Draft saved on this device.')}
    catch{feedback.textContent=tr('Không thể lưu. Hãy kiểm tra dung lượng và quyền lưu trữ.','Unable to save. Check browser storage and permissions.')}
  };
  apply();
  storage().then(value=>{
    if(!value||revision)return;
    for(const key of Object.keys(defaults))if(value[key]&&!/^data:image\/(png|jpeg|webp|gif);base64,/.test(value[key]))return;
    draft={...initial,...value};apply();
  }).catch(()=>{feedback.textContent=tr('Trình duyệt không cho phép đọc bản nháp.','Browser storage is unavailable.')});
})();
