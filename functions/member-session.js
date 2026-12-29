// Only this server-side handler exchanges member credentials with the bot.
const base = 'https://oppo-a6t.tail8c718c.ts.net/bot/api/'
const site = 'https://luma-bot.pages.dev'
const key = '__Host-luma'
const opaque = /^[\w-]{43}$/
const resource = /^user\/[0-9]{1,21}\/(?:coins|inventory|premium|quests)(?:\?guildId=[0-9]{0,21})?$/

export async function onRequest({request}) {
  const headers = new Headers({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'})
  const reply = (status,body={}) => Response.json(body,{status,headers})
  const cookie = (value,age) => headers.set('Set-Cookie',key+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age)
  if(request.method!=='POST')return reply(405)
  if(new URL(request.url).origin!==site || request.headers.get('Origin')!==site ||
     request.headers.get('Content-Type')!=='application/json' || request.headers.get('X-Luma')!=='member')return reply(403)
  const size=Number(request.headers.get('Content-Length')||0)
  if(size>2048)return reply(413)
  let input
  try {
    const reader=request.body.getReader(),decoder=new TextDecoder()
    let text='',bytes=0
    for(;;){
      const {value,done}=await reader.read()
      if(done)break
      if((bytes+=value.length)>2048){reader.cancel();return reply(413)}
      text+=decoder.decode(value,{stream:true})
    }
    input=JSON.parse(text+decoder.decode())
  } catch {return reply(400)}
  const path=input?.path
  if(typeof path!=='string')return reply(400)
  const token=(request.headers.get('Cookie')||'').match(/(?:^|;\s*)__Host-luma=([\w-]{43})(?:;|$)/)?.[1]
  const post=body=>({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  const call=(route,opts)=>fetch(base+route,{...opts,redirect:'error',signal:AbortSignal.timeout(16000)})
  const finish=path==='auth/discord/callback', logout=path==='auth/signout'
  let route=path,opts
  if(finish){
    const {ticket,proof}=input
    if(typeof ticket!=='string'||typeof proof!=='string'||!opaque.test(ticket)||!opaque.test(proof))return reply(400)
    route='luma/finish'
    opts=post({ticket,proof})
  }else{
    if(logout)cookie('',0)
    if(!token)return reply(401)
    if(logout||path==='auth/verify')opts=post({token})
    else if(resource.test(path))opts={headers:{Authorization:'Bearer '+token}}
    else return reply(400)
  }
  try {
    const r=await call(route,opts)
    if(!r.ok)return reply([400,401,403,404,429].includes(r.status)?r.status:502)
    const data=await r.json()
    if(finish){
      if(typeof data.token!=='string'||!opaque.test(data.token)||!data.user?.id)return reply(401)
      if(token)await call('auth/signout',post({token})).catch(()=>{})
      cookie(data.token,3600)
      return reply(200,{success:true,user:data.user})
    }
    if(logout)return reply(200,{success:true})
    if(path==='auth/verify')return reply(200,{success:true,user:data.user})
    return reply(200,data)
  } catch {return reply(502)}
}
