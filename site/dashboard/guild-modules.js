'use strict';
// The selected guild is only a UI scope. The bridge checks Discord permissions
// on every read and write. Never reuse responses from another selection.
(() => {
  const t=window.lumaLocale.dialog
  const box=document.getElementById('module-scope')
  const select=document.getElementById('scope-select')
  const copy=box.querySelector('p'), title=box.querySelector('label')
  const retry=box.querySelector('button')
  const demo=new URLSearchParams(location.search).get('demo')==='1'
  let bridge, guilds=[], id='', revision=0, modules=[], phase='idle', signed=false
  const message={
    loading:['Đang tải cài đặt máy chủ…','Loading server settings…'],
    readonly:['Chỉ xem · Chỉ chủ bot được bật hoặc tắt mô-đun.','View only · Only the bot owner can switch modules on or off.'],
    ready:['Chỉ áp dụng cho máy chủ đã chọn. Bot giữ cài đặt sau khi khởi động lại.','Changes apply only to this server and survive restarts.'],
    error:['Chưa tải được cài đặt. Hãy thử lại.','Could not load settings. Please retry.'],
    denied:['Bạn không còn quyền quản lý máy chủ này.','You no longer have Manage Server permission here.'],
    saving:['Đang lưu cài đặt…','Saving settings…']
  }
  function render(){
    box.hidden=demo
    if(demo)return
    title.textContent=t('Phạm vi áp dụng','Apply changes to')
    select.replaceChildren(new Option(t('Toàn bot · Chỉ chủ bot','All servers · Bot owner only'),''))
    for(const guild of guilds){const o=new Option(guild.name,guild.id);if(guild.icon)o.dataset.icon=guild.icon;select.add(o)}
    select.value=id
    select.disabled=!guilds.length||phase==='saving'
    retry.hidden=phase!=='error'&&phase!=='denied'
    retry.textContent=t('Thử lại','Retry')
    copy.textContent=id?t(...message[phase==='ready'&&modules[0]?.readOnly?'readonly':phase]):!signed?
      t('Đăng nhập Discord để chọn máy chủ bạn quản lý.','Sign in with Discord to choose a server you manage.'):
      !guilds.length?t('Không có máy chủ nào bạn quản lý đã cài Luma.','None of your managed servers have Luma installed.'):
      t('Chọn máy chủ để xem trạng thái. Chỉ chủ bot được bật hoặc tắt mô-đun.','Select a server to view its status. Only the bot owner can change modules.')
  }
  function paint(){
    render()
    if(typeof drawModules==='function')drawModules()
  }
  function receive(data){
    if(!data?.success||data.guild!==id||!Array.isArray(data.modules))throw Error('scope')
    modules=data.modules.map(row=>({...row,guild:id,scopeRevision:revision,
      enabled:row.globalEnabled===true&&row.enabled===true,readOnly:data.canToggle!==true,locked:row.globalEnabled!==true}))
    phase='ready'
    paint()
  }
  function fail(status){
    if(status===401){bridge.expire();return}
    phase=status===403?'denied':'error'
    modules=[]
    paint()
  }
  async function choose(next){
    if(phase==='saving'||(next&&!guilds.some(g=>g.id===next)))return
    const n=++revision
    id=next
    modules=[]
    phase=id?'loading':'idle'
    paint()
    if(!id)return
    try{
      const result=await bridge.request('guild-modules',{guild:id})
      if(n===revision)receive(result)
    }catch(status){if(n===revision)fail(status)}
  }
  select.onchange=()=>choose(select.value)
  retry.onclick=()=>choose(id)
  document.addEventListener('luma:language',paint)
  window.lumaGuildModules={
    bind(client){bridge=client},
    signedIn(items){
      signed=true
      phase='idle'
      guilds=items.filter(g=>/^\d{1,20}$/.test(g.id))
      choose(guilds.length&&location.hash==='#modules'?guilds[0].id:'')
    },
    clear(){
      signed=false
      phase='idle'
      guilds=[]
      choose('')
    },
    open(guild){
      if(!guilds.some(g=>g.id===guild))return
      location.hash='modules'
      choose(guild)
    },
    scoped:()=>!!id,
    rows:()=>modules,
    current:item=>!!id&&phase==='ready'&&item?.guild===id&&item.scopeRevision===revision&&!item.locked&&!item.readOnly,
    reload:()=>id&&choose(id),
    description(){
      const name=guilds.find(g=>g.id===id)?.name
      return t('Chỉ thay đổi trên máy chủ “'+name+'”. Cài đặt vẫn giữ sau khi bot khởi động lại.',
        'Only “'+name+'” will change. Settings survive a bot restart.')
    },
    async update(item){
      const error=t('Chưa xác nhận được thay đổi. Hãy tải lại cài đặt máy chủ.','Change unconfirmed. Reload the server settings.')
      if(!this.current(item))throw Error(error)
      const n=++revision
      phase='saving'
      render()
      try{
        const result=await bridge.request('guild-module-toggle',{guild:id,name:item.name,enabled:!item.enabled})
        if(n!==revision||result?.modules?.find(m=>m.name===item.name)?.enabled!==!item.enabled)throw Error(error)
        receive(result)
      }catch(status){
        if(n===revision)fail(status)
        throw Error(status===409?t('Mô-đun đang tắt trên toàn bot.','This module is off for all servers.'):error)
      }
    }
  }
  render()
})()

