'use strict';
// The account badge only displays a Discord identity. API access stays with the
// member session or the separate, short-lived server editor frame.
(() => {
  const find = selector => document.querySelector(selector)
  const strings = {
    profile: ['Hồ sơ của tôi','My profile'], signIn: ['Đăng nhập Discord','Sign in with Discord'],
    logout: ['Đăng xuất','Sign out'], manager: ['Quản lý máy chủ','Manage servers'],
    leaving: ['Đang đăng xuất…','Signing out…'], switch: ['Đăng nhập thành viên','Member sign-in'],
    connect: ['Đang mở Discord','Opening Discord'], verify: ['Đang xác thực','Verifying your account'],
    welcome: ['Đăng nhập thành công','Signed in'], account: ['Tài khoản Discord','Discord account']
  }
  const label = key => strings[key][document.documentElement.lang==='en' ? 1 : 0]
  const create = (tag,cls,text) => {
    const el=document.createElement(tag)
    if(cls)el.className=cls
    if(text)el.textContent=text
    return el
  }
  const managerKey='luma.editor.portrait'
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('paused')
  const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  const valid = user => user && typeof user.username==='string' && user.username && /^\d{1,21}$/.test(user.id)
  let expiryTimer
  function expireMember(force=false){
    clearTimeout(expiryTimer)
    const until=Number(sessionStorage.getItem('luma.member.until'))
    if(!until)return
    if(force!==true && until>Date.now()){expiryTimer=setTimeout(expireMember,Math.min(3600000,until-Date.now()+10));return}
    for(const k of ['auth_token','user_data','luma.member.until'])sessionStorage.removeItem(k)
    if(['profile','shop','quest'].includes(document.body?.dataset.page))location.reload()
    else refresh()
  }
  let checkingMember=false
  async function checkMember(){
    expireMember()
    const deadline=sessionStorage.getItem('luma.member.until')
    if(!deadline || document.hidden || checkingMember || !window.lumaData || !member())return
    checkingMember=true
    try{
      const res=await window.lumaData('./api/auth/verify',{method:'POST'})
      if(sessionStorage.getItem('luma.member.until')!==deadline)return
      if(res.status===401)return expireMember(true)
      if(res.ok){
        const data=await res.json()
        if(sessionStorage.getItem('luma.member.until')===deadline && data.user?.id!==member()?.id)expireMember(true)
      }
    }catch{}finally{checkingMember=false}
  }
  window.addEventListener('pageshow',()=>expireMember())
  document.addEventListener('visibilitychange',checkMember)
  setInterval(checkMember,60000)
  function member(){
    try {
      if(!sessionStorage.getItem('auth_token'))return null
      const user=JSON.parse(sessionStorage.getItem('user_data')||'null')
      return valid(user) ? user : null
    }catch{return null}
  }
  function portrait(user) {
    if(!valid(user))return './luma-icon.png'
    const url=String(user.avatar||'')
    if(/^https:\/\/cdn\.discordapp\.com\/(?:avatars\/\d{1,21}\/(?:a_)?[a-zA-Z0-9_]+|embed\/avatars\/[0-5])\.(?:png|jpg|webp|gif)(?:\?size=\d{2,4})?$/.test(url))return url
    const index=Number((BigInt(user.id)>>22n)%6n)
    return 'https://cdn.discordapp.com/embed/avatars/'+index+'.png'
  }
  function image(user) {
    const node=create('span','luma-photo')
    node.setAttribute('aria-hidden','true')
    const fallback=create('span','luma-initial',Array.from(user.username)[0]?.toUpperCase()||'L')
    const img=create('img')
    img.referrerPolicy='no-referrer'
    img.alt=''
    img.width=80
    img.height=80
    img.onerror=()=>img.remove()
    img.onload=()=>fallback.remove()
    node.append(fallback,img)
    img.src=portrait(user)
    return node
  }
  let editor=null, timer, anchor, panel, sidebar, originalSidebar
  function recentEditor(){
    try {
      const recent=JSON.parse(sessionStorage.getItem(managerKey)||'null')
      if(valid(recent) && recent.until>Date.now())return recent
      sessionStorage.removeItem(managerKey)
    } catch {}
    return null
  }
  function setEditor(user){
    editor=user && valid({...user,username:user.name}) ?
      {id:user.id, username:user.name, avatar:user.avatar, until:Date.now()+900000} : null
    try {
      if(editor)sessionStorage.setItem(managerKey,JSON.stringify(editor))
      else sessionStorage.removeItem(managerKey)
    } catch {}
    refresh()
  }
  function close(){
    if(panel)panel.hidden=true
    anchor?.setAttribute('aria-expanded','false')
  }
  function position(){
    if(!panel||panel.hidden)return
    const r=anchor.getBoundingClientRect()
    panel.style.top=Math.max(8,r.bottom+12)+'px'
    panel.style.right=Math.max(10,Math.min(innerWidth-panel.offsetWidth-10,innerWidth-r.right))+'px'
  }
  function addLink(title,href,action){
    const node=create(action?'button':'a','luma-account-link',label(title))
    if(action){
      node.type='button'
      node.onclick=()=>{close();action()}
    }else {
      node.href=href
      node.onclick=close
    }
    panel.append(node)
  }
  function refresh(){
    if(!anchor)return
    close()
    clearTimeout(timer)
    const account=member()
    const user=editor||account||recentEditor()
    if(!editor && !account && user?.until)timer=setTimeout(refresh,Math.max(1,user.until-Date.now()+10))
    const name=user ? '@'+user.username : ''
    anchor.replaceChildren()
    panel.replaceChildren()
    anchor.classList.toggle('has-photo',!!user)
    anchor.title=user ? label('account')+' · '+name : label('signIn')
    anchor.setAttribute('aria-label',anchor.title)
    if(user){
      anchor.append(image(user))
      const info=create('div','luma-who')
      info.append(image(user), create('strong','',name))
      panel.append(info)
      if(account && String(account.id)===String(user.id))addLink('profile','./profile.html')
      else if(!editor)addLink('switch','./login.html')
      if(find('#servers'))addLink('manager','#servers')
      else if(!editor)addLink('manager','./dashboard-v2.html#servers')
      addLink('logout',null,()=>signOut())
    }else {
      anchor.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/></svg>'
      anchor.removeAttribute('aria-expanded')
    }
    anchor.onclick=()=>{
      if(!user){
        const next=['/dashboard-v2','/dashboard-v2.html'].includes(location.pathname)?'dashboard':document.body.dataset.page
        if(next==='login')find('#discord-login')?.focus()
        else location.assign('./login.html'+(['quest','shop','dashboard'].includes(next)?'?next='+next:''))
        return
      }
      panel.hidden=!panel.hidden
      anchor.setAttribute('aria-expanded',String(!panel.hidden))
      position()
      if(!panel.hidden)panel.querySelector('a,button')?.focus({preventScroll:true})
    }
    for(const link of document.querySelectorAll('header nav a[href="./login.html"],footer a[href="./login.html"]')){
      link.hidden=!!account
    }
    if(sidebar){
      // A remembered portrait is not a live editor session.
      const active=editor||account
      if(active){
        const profile=account && String(account.id)===String(active.id)
        sidebar.href=profile?'./profile.html':'#servers'
        sidebar.querySelector('.square').replaceChildren(image(active))
        const username=find('#user-name')
        username.translate=false
        username.textContent=active.username
        find('#user-role').textContent=label(profile?'profile':'manager')
      }else if(sidebar.querySelector('.luma-photo')){
        sidebar.replaceChildren(...originalSidebar.cloneNode(true).childNodes)
        sidebar.href=originalSidebar.getAttribute('href')
      }
    }
    const identity=find('#identity')
    if(identity){
      identity.querySelector('.luma-photo')?.remove()
      if(editor)identity.prepend(image(editor))
    }
  }
  // The member client, editor iframe and local admin API own distinct sessions.
  // Always clear local state, including the cached editor badge, even on timeout.
  let editorLogout, signingOut=false
  const resultKey='luma.signout.result'
  const stored=(key)=>{try{return sessionStorage.getItem(key)}catch{return null}}
  const memberToken=()=>{try{return sessionStorage.getItem('auth_token')}catch{return null}}
  const identities=()=>[member()?.id,(editor||recentEditor())?.id].filter(Boolean)
  const isSignedIn=()=>!!(memberToken() || editor || recentEditor() || stored('dashboard_session'))
  const remove=(storage,keys)=>{
    for(const key of keys)try{window[storage].removeItem(key)}catch{}
  }
  async function revoke(url,options){
    const request=window.lumaData||window.fetch.bind(window)
    const response=await request('./api/'+url,{...options,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)})
    if(response.status===401)return
    if(!response.ok)throw Error('Sign out not confirmed')
    const body=await response.json()
    if(body?.success===false)throw Error('Sign out not confirmed')
  }
  function notifyOtherTabs(){
    // Notify matching accounts only. No credentials are sent or persisted.
    try{
      const channel=new BroadcastChannel('luma-logout')
      channel.postMessage(identities())
      channel.close()
    }catch{}
  }
  function listenForSignOut(){
    let channel
    const listen=()=>{
      if(channel || !('BroadcastChannel' in window))return
      try{
        channel=new BroadcastChannel('luma-logout')
        channel.onmessage=({data})=>{
          if(!Array.isArray(data) || !identities().some(id=>data.includes(id)))return
          signOut(true)
        }
      }catch{}
    }
    listen()
    addEventListener('pagehide',()=>{channel?.close();channel=null})
    addEventListener('pageshow',listen)
  }
  async function signOut(fromOtherTab=false){
    if(signingOut)return
    if(!fromOtherTab && editorLogout && !editorLogout.canLeave())return
    signingOut=true
    if(!fromOtherTab)notifyOtherTabs()
    const token=memberToken()
    const admin=stored('dashboard_session')
    const requests=[]
    if(editor && editorLogout)requests.push(editorLogout.end())
    if(token)requests.push(revoke('auth/signout',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token})
    }))
    if(admin && !window.lumaData)requests.push(revoke('management/session',{
      method:'DELETE',headers:{Authorization:'Bearer '+admin}
    }))
    remove('sessionStorage',['dashboard_session','bc_login','return_to_dashboard','lumaProof',
      'auth_token','user_data','luma.member.until','discord_user',managerKey,resultKey])
    remove('localStorage',['auth_token','user_data','discord_user','bc_guild'])
    editor=null
    refresh()
    if(anchor)anchor.disabled=true
    const onExitPage=document.body.dataset.page==='clear-session'
    if(find('#logout'))find('#logout').disabled=true
    if(!fromOtherTab)show('leaving')
    const complete=await Promise.race([
      Promise.allSettled(requests).then(results=>results.every(r=>r.status==='fulfilled')),
      sleep(5200).then(()=>false)
    ])
    stop()
    if(onExitPage){
      signingOut=false
      if(anchor)anchor.disabled=false
      document.dispatchEvent(new CustomEvent('luma:signed-out',{detail:complete}))
    }else if(fromOtherTab){
      location.reload()
    }else{
      try{sessionStorage.setItem(resultKey,complete?'ok':'offline')}catch{}
      location.replace('./clear-session.html')
    }
  }
  function takeSignOutResult(){
    const result=stored(resultKey)
    remove('sessionStorage',[resultKey])
    return isSignedIn()?null:result
  }


  function mount(){
    const old=find('header a.user')
    const before=find('.nav-bar .dash,header .nav .small,.topbar #refresh')
    if(!old&&!before)return
    listenForSignOut()
    const exit=find('#exit')
    if(exit)exit.addEventListener('click',e=>{
      if(exit.getAttribute('href')!=='./clear-session.html')return
      e.preventDefault()
      signOut()
    })
    sidebar=find('a.identity')
    originalSidebar=sidebar?.cloneNode(true)
    anchor=create('button','luma-account')
    anchor.translate=false
    anchor.type='button'
    anchor.setAttribute('aria-controls','luma-user-panel')
    if(old)old.replaceWith(anchor)
    else before.before(anchor)
    panel=create('div','luma-user-panel')
    panel.hidden=true
    panel.translate=false
    panel.id='luma-user-panel'
    document.body.append(panel)
    document.addEventListener('pointerdown',e=>{if(!anchor.contains(e.target)&&!panel.contains(e.target))close()})
    document.addEventListener('focusin',e=>{if(!anchor.contains(e.target)&&!panel.contains(e.target))close()})
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!panel.hidden){close();anchor.focus()}
    })
    addEventListener('resize',position)
    addEventListener('scroll',position,{passive:true})
    addEventListener('storage',e=>{if(!e.key||['auth_token','user_data'].includes(e.key))refresh()})
    addEventListener('pageshow',e=>{if(e.persisted){stop();refresh()}})
    document.addEventListener('luma:language',refresh)
    refresh()
  }

  // A hand-off between Luma and Discord. Show success only after verification.
  let layer,started
  function stop(){
    layer?.close()
    layer?.remove()
    layer=null
  }
  function show(phase,user){
    stop()
    started=performance.now()
    document.documentElement.classList.remove('luma-loading','luma-leaving')
    const dialog=layer=create('dialog','luma-auth')
    dialog.translate=false
    dialog.dataset.phase=phase
    dialog.setAttribute('aria-labelledby','luma-auth-title')
    const art=create('div','luma-auth-art')
    art.setAttribute('aria-hidden','true')
    if(phase==='welcome'){
      const badge=create('div','luma-success')
      badge.append(image(user))
      badge.insertAdjacentHTML('beforeend','<svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"/></svg>')
      art.append(badge)
    }else{
      const chibi=create('img','luma-waving')
      chibi.alt=''
      chibi.src='./gioi-thieu/luma-chibi.svg'
      const relay=create('span','luma-trail')
      relay.append(create('i'),create('i'),create('i'))
      const discord=create('span','luma-discord')
      discord.innerHTML='<svg viewBox="0 0 24 24"><use href="#discord"/></svg>'
      art.append(chibi,relay,discord)
    }
    const title=create('strong','',label(phase))
    title.id='luma-auth-title'
    title.setAttribute('role','status')
    dialog.append(art,title)
    if(user)dialog.append(create('span','luma-handle','@'+user.username))
    else dialog.append(create('span','luma-stream'))
    document.body.append(dialog)
    dialog.showModal()
  }
  async function wait(){
    if(!reduced())await sleep(Math.max(0,540-(performance.now()-started)))
  }
  async function success(user){
    refresh()
    if(reduced()){stop();return}
    show('welcome',user)
    await sleep(1080)
    stop()
  }
  window.lumaIdentity={signOut,takeSignOutResult,isSignedIn,registerEditor:hooks=>{editorLogout=hooks},refresh,portrait,show,wait,success,stop,setEditor}
  document.addEventListener('DOMContentLoaded',mount)
})()

