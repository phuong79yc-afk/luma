'use strict';

const identityUI=window.lumaIdentity;
const panel=$('#account-actions');
const destinations = {dashboard:'dashboard-v2',profile:'profile',quest:'quest',shop:'shop'};
const button=(title,href,style='')=>`<a class="btn ${style}" href="${href}">${title}${svg('arrow')}</a>`;
const message=text=>{$('#message').textContent=text;};
async function login(){
  const next = Object.hasOwn(destinations,query.get('next')) ? query.get('next') : 'profile';
  const discord=$('#discord-login');
  
  const preview=isPreview();
  discord.onclick=async()=>{
    discord.disabled=true;
    message('');
    try{
      if(await preview){
        location.href='./'+destinations[next]+'.html?demo=1';
        return;
      }
      identityUI.show('connect');
      const data=await api('auth/discord/url');
      const url=new URL(data.url);
      if(url.origin!=='https://discord.com'||!data.proof||!url.searchParams.get('state')) throw new Error();
      sessionStorage.setItem('bc_login',JSON.stringify({proof:data.proof,next}));
      await identityUI.wait();
      location.assign(url);
    } catch {identityUI.stop();message('Chưa thể kết nối Discord. Hãy thử lại sau.');discord.disabled=false;}
  };

  if(await preview) {
      $('h1').textContent='Tài khoản mẫu';
    $('#lead').textContent='Đây là bản xem thử trên máy. Bạn có thể khám phá hồ sơ và Dashboard bằng dữ liệu mẫu.';
    panel.innerHTML=button('Xem hồ sơ mẫu','./profile.html?demo=1')+button('Xem Dashboard','./dashboard-v2.html?demo=1','soft');
  }
}
async function callback() {
  const ticket=location.hash.match(/^#finish=([A-Za-z0-9_-]{43})$/)?.[1];
  const cancelled=location.hash==='#cancel';
  history.replaceState(null,'',location.pathname);
  let next='profile';
  try{
    const attempt=JSON.parse(sessionStorage.getItem('bc_login')||'null');
    if(!attempt?.proof)throw new Error();
    sessionStorage.removeItem('bc_login');
    if(Object.hasOwn(destinations,attempt.next))next=attempt.next;
    if(!ticket||cancelled)throw new Error();
    identityUI.show('verify');
    const result=await post('auth/discord/callback',{ticket,proof:attempt.proof});
    if(!result.success||!result.user?.id)throw new Error();
    clearMember();
    sessionStorage.setItem('auth_token','member');
    sessionStorage.setItem('luma.member.until',String(Date.now()+3600000));
    sessionStorage.setItem('user_data',JSON.stringify(result.user));
    if(result.user.guilds?.length)localStorage.setItem('bc_guild',result.user.guilds[0].id);
    identityUI.setEditor(null);
    await identityUI.success(result.user);
    location.replace('./'+destinations[next]+'.html');
  } catch {
    identityUI.stop();
    $('h1').textContent='Chưa đăng nhập';
    $('#lead').textContent=cancelled?'Bạn đã hủy đăng nhập qua Discord.':'Liên kết đăng nhập không hợp lệ hoặc đã hết hạn. Hãy bắt đầu lại từ trang đăng nhập.';
    panel.innerHTML=button('Về trang đăng nhập','./login.html?next='+next);
  }
}
function logout(){
  function render(confirmed){
    $('h1').textContent='Đã đăng xuất';
    $('#lead').textContent=confirmed?'Phiên trên trình duyệt đã kết thúc. Danh sách yêu thích vẫn được giữ lại.':'Đã xóa phiên trên trình duyệt. Máy chủ chưa xác nhận đăng xuất.';
    panel.innerHTML=button('Về trang chủ','./')+button('Đăng nhập lại','./login.html','soft');
  }
  const result=identityUI.takeSignOutResult();
  if(result || !identityUI.isSignedIn()){
    render(result!=='offline');
    return;
  }
  document.addEventListener('luma:signed-out',e=>render(e.detail),{once:true});
  $('#logout').onclick=()=>identityUI.signOut();
}

addEventListener('pageshow',e=>{if(e.persisted&&page==='login')$('#discord-login')?.removeAttribute('disabled')});
if(page==='login')login();
if(page==='auth-callback')callback();
if(page==='clear-session')logout();
