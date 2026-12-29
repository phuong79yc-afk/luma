'use strict';
// The UI only requests the two owner operations. The server makes every authorization decision.
(() => {
  const scopes=window.lumaGuildModules
  const panel=document.getElementById('module-access')
  const headline=panel.querySelector('strong'),copy=panel.querySelector('p')
  const button=panel.querySelector('button')
  const t=window.lumaLocale.dialog
  const demo=new URLSearchParams(location.search).get('demo')==='1'
  let bridge, account='', phase='waiting', version=0
  const messages={
    waiting:['Đang kết nối với Luma…','Connecting to Luma…'],
    guest:['Đăng nhập để xem trạng thái từng máy chủ. Chỉ chủ bot được bật hoặc tắt mô-đun.','Sign in to view server status. Only the bot owner can switch modules on or off.'],
    verifying:['Đang xác minh chủ ứng dụng trên Discord…','Verifying application ownership with Discord…'],
    owner:['Thay đổi áp dụng cho tất cả máy chủ và vẫn giữ sau khi bot khởi động lại.','Changes affect all servers and survive restarts.'],
    denied:['Chỉ chủ bot được bật hoặc tắt mô-đun, kể cả trên từng máy chủ.','Only the bot owner can change modules, including on individual servers.'],
    expired:['Phiên đã hết hạn. Đăng nhập lại để điều khiển mô-đun.','Session expired. Sign in again to manage modules.'],
    cancelled:['Bạn đã hủy xác minh. Chưa thay đổi mô-đun nào.','Verification cancelled. No modules were changed.'],
    error:['Không xác minh được quyền. Vui lòng thử lại.','Unable to verify access. Please try again.'],
    offline:['Chưa kết nối được với dịch vụ quản lý mô-đun.','Module controls are unavailable.']
  }
  function render(){
    panel.hidden=demo||scopes.scoped()
    if(demo)return
    panel.dataset.phase=phase
    const icon=panel.querySelector('i')
    if(icon&&window.bcIcon)icon.innerHTML=window.bcIcon(phase==='owner'?'unlock':'lock',21)
    headline.textContent=phase==='owner'?t('Chủ bot','Bot owner')+' · @'+account:
      phase==='denied'?t('Chỉ xem','View only')+' · @'+account:t('Quyền điều khiển mô-đun','Module controls')
    copy.textContent=t(...messages[phase])
    button.hidden=['verifying','waiting','owner'].includes(phase)
    button.disabled=button.hidden
    button.textContent=phase==='denied'?t('Đổi tài khoản','Switch account'):
      phase==='offline'||phase==='error'?t('Thử lại','Retry'):t('Xác minh Discord','Verify with Discord')
    for(const toggle of document.querySelectorAll('.switch[data-module]')){
      if(scopes.scoped()){
        toggle.setAttribute('aria-disabled',String(toggle.disabled))
        toggle.setAttribute('aria-describedby','scope-copy')
        continue
      }
      toggle.disabled=phase!=='owner'
      toggle.setAttribute('aria-disabled',String(toggle.disabled))
      toggle.setAttribute('aria-describedby','module-access-note')
    }
  }
  function set(next){phase=next;render()}
  async function verify(){
    if(!bridge||!account||demo)return
    const current=++version
    set('verifying')
    try{
      const result=await bridge.request('module-owner')
      if(current===version)set(result?.owner===true?'owner':'denied')
    }catch(status){
      if(current!==version)return
      if(status===401)bridge.expire()
      else set(status===403?'denied':'error')
    }
  }
  button.onclick=async()=>{
    if(phase==='offline'){location.reload();return}
    if(phase==='error'&&account)return verify()
    if(!bridge||button.disabled)return
    button.disabled=true
    try{await bridge.login()}finally{button.disabled=false}
  }
  window.lumaModuleAccess={
    render,
    authorized:()=>scopes.scoped()?scopes.rows()[0]?.readOnly===false:phase==='owner',
    bind(client){bridge=client;scopes.bind(client)},
    ready(supported,returnState){
      if(!supported)return set('offline')
      set(returnState||'guest')
    },
    signedIn(name,guilds){
      scopes.signedIn(guilds||[])
      version++
      account=name
      if(location.hash==='#modules')verify()
      else set('guest')
    },
    clear(expired=false){
      scopes.clear()
      version++
      account=''
      set(expired?'expired':'guest')
    },
    failed(){set('error')},
    check(item){
      if(item?.guild||scopes.scoped())return scopes.current(item)
      if(phase==='owner')return true
      panel.scrollIntoView({block:'center',behavior:'instant'})
      if(button.hidden)panel.focus({preventScroll:true})
      else button.focus({preventScroll:true})
      return false
    },
    async update(item){
      if(item.guild||scopes.scoped())return scopes.update(item)
      if(phase!=='owner')throw Error(t(...messages[phase]))
      const current=version
      let result
      try{
        result=await bridge.request('module-toggle',{name:item.name,action:item.enabled?'unload':'load'})
      }catch(status){
        if(status===401)bridge.expire()
        if(status===403)set('denied')
        if(status===409)throw Error(t('Mô-đun đang được cập nhật. Thử lại sau.','This module is being updated. Try again shortly.'))
        if(status===429)throw Error(t('Quá nhiều yêu cầu. Thử lại sau.','Too many requests. Please try later.'))
        if(status===401||status===403)throw Error(t(...messages[phase]))
        throw Error(t('Chưa xác nhận được thay đổi. Hãy làm mới danh sách để kiểm tra.','Change unconfirmed. Refresh the list to check.'))
      }
      if(current!==version||!result?.success||result.enabled!==!item.enabled)
        throw Error(t('Bot chưa xác nhận trạng thái mới. Hãy làm mới danh sách.','The bot did not confirm the new state. Refresh the list.'))
    }
  }
  addEventListener('hashchange',()=>{
    if(location.hash==='#modules'&&account&&phase!=='verifying'&&phase!=='offline')verify()
  })
  document.addEventListener('luma:language',render)
  render()
})();
