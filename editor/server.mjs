import {collectFiles} from '../attachments.mjs'
import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {randomBytes,createCipheriv,createDecipheriv,createHash} from 'node:crypto'
import {render} from '../build.mjs'
const repo='agri-digital-contest/agri-digital-contest.github.io', base='/repos/'+repo, file=base+'/contents/data/site.json'
const env=process.env, origin=env.RENDER_EXTERNAL_URL||env.APP_ORIGIN, sessions=new Map()
const nonce=()=>randomBytes(24).toString('hex'),fail=(status,message)=>{throw Object.assign(Error(message),{status})}
const key=()=>createHash('sha256').update(env.DRAFT_KEY).digest()
function encrypt(obj){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(),iv)
 const bytes=Buffer.concat([cipher.update(JSON.stringify(obj)),cipher.final()])
 return Buffer.concat([iv,cipher.getAuthTag(),bytes]).toString('base64')
}
function decrypt(str){
 const b=Buffer.from(str,'base64'),dec=createDecipheriv('aes-256-gcm',key(),b.subarray(0,12))
 dec.setAuthTag(b.subarray(12,28))
 return JSON.parse(Buffer.concat([dec.update(b.subarray(28)),dec.final()]))
}
async function oauth(path,params={}){
 const r=await fetch('https://github.com/login/'+path,{method:'POST',headers:{Accept:'application/json'},body:new URLSearchParams({client_id:env.GITHUB_CLIENT_ID,...params}),signal:AbortSignal.timeout(15000)})
 if(!r.ok)fail(502,'GitHub 認証に失敗しました')
 return r.json()
}
async function gh(s,path,body){
 const r=await fetch('https://api.github.com'+path,{method:body?'PUT':'GET',headers:{Authorization:'Bearer '+s.token,Accept:'application/vnd.github+json','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(20000)})
 if(!r.ok)fail(r.status,[409,422].includes(r.status)?'更新が競合しました。入力を控えて再読込してください。':'GitHub の認証・権限を確認してください ('+r.status+')')
 return r.json()
}
async function load(s){
 const [access,f]=await Promise.all([gh(s,base),gh(s,file+'?ref=main')])
 if(!access.permissions?.push)fail(403,'リポジトリの書き込み権限が必要です')
 const blob = f.content ? f : await gh(s, base + '/git/blobs/' + f.sha)
 const {published,sealed}=JSON.parse(Buffer.from(blob.content,'base64'))
 return {published,drafts:sealed?decrypt(sealed):structuredClone(published),sha:f.sha,login:s.login}
}
setInterval(()=>{for(const [id,s] of sessions)if(s.expires<Date.now())sessions.delete(id)},60000).unref()
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
 const send=(obj,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))}
 try{
  const path=req.url.split('?')[0],post=req.method==='POST'
  if(path==='/health')return send({ready:!!(env.GITHUB_CLIENT_ID&&env.DRAFT_KEY&&origin)})
  if(!origin||!env.GITHUB_CLIENT_ID||!env.DRAFT_KEY)fail(503,'管理画面の設定が必要です')
  if(post&&(req.headers.origin!==origin||req.headers['x-editor']!=='1'))fail(403,'不正なリクエスト')
  const sid=req.headers.cookie?.match(/(?:^|; )__Host-session=([0-9a-f]+)/)?.[1]
  let s=sessions.get(sid)
  if(s?.expires<=Date.now())s=null
  function session(obj){
   sessions.delete(sid);const id=nonce();sessions.set(id,obj)
   res.setHeader('Set-Cookie','__Host-session='+id+'; HttpOnly; Secure; SameSite=Lax; Path=/')
  }
  if(post&&path==='/logout'){sessions.delete(sid);return send({ok:true})}
  if(post&&path==='/device'){
   if(sessions.size>500)fail(429,'時間をおいて再試行してください')
   const d=await oauth('device/code')
   if(!d.device_code)fail(502,'Device Flow を確認してください')
   session({device:d.device_code,expires:Date.now()+d.expires_in*1000})
   return send({code:d.user_code,delay:d.interval||5})
  }
  if(post&&path==='/poll'&&s?.device){
   const d=await oauth('oauth/access_token',{device_code:s.device,grant_type:'urn:ietf:params:oauth:grant-type:device_code',repository_id:'1494390044'})
   if(['authorization_pending','slow_down'].includes(d.error))return send({delay:d.interval||10})
   if(!d.access_token)fail(401,'もう一度ログインしてください')
   const user={token:d.access_token,expires:Date.now()+Math.min(25200,d.expires_in||25200)*1000}
   user.login=(await gh(user,'/user')).login
   await load(user);session(user);return send({ok:true})
  }
  const staticFiles={'/':'index.html','/editor.css':'editor.css','/editor.js':'editor.js','/login.js':'login.js','/preview-photos/fields.jpg':'../source/assets/field-aerial-hq.jpg','/preview-photos/tractor.jpg':'../source/assets/tractor-hq.jpg'}
  if(!post&&Object.hasOwn(staticFiles,path)){
   const name=path==='/'&&!s?.token?'login.html':staticFiles[path]
   const content=await readFile(new URL(name,import.meta.url))
   res.writeHead(200,{'Content-Type':({js:'text/javascript',html:'text/html',css:'text/css',jpg:'image/jpeg'})[name.split('.').pop()]})
   return res.end(content)
  }
  if(!s?.token)fail(401,'ログインし直してください')
  if(path!=='/data')fail(404,'ページがありません')
  const state=await load(s)
  if(req.method==='GET')return send(state)
  if(!post)fail(405,'POSTのみ')
  let str='';req.setEncoding('utf8')
  for await(const part of req){str+=part;if(str.length>12500000)fail(413,'サイズ上限です')}
  const {sha,drafts,publish}=JSON.parse(str)
  if(sha!==state.sha)fail(409,'他の担当者が更新しました。入力を控えて再読込してください。')
  if(!drafts||!Object.keys(drafts).every(k=>/^\d{4}$/.test(k)))fail(400,'年度を確認してください')
  try { collectFiles(drafts) } catch(e) { fail(400,e.message) }
  const published=publish?Object.fromEntries(Object.entries(drafts).map(([y,v])=>[y,Object.fromEntries(Object.entries(v).filter(([k,a])=>k!=='topAwardCatalog'&&Array.isArray(a)).map(([k,a])=>[k,k==='topSchools'?a:a.filter(row=>row.visible).map(row=>{const r={...row};if(!r.onlineVisible)delete r.online;return r})]))])):state.published
  if(publish)try{render(published)}catch(e){fail(400,e.message)}
  const raw=Buffer.from(JSON.stringify({published,sealed:encrypt(drafts)},null,2)+'\n')
  if(raw.length>28000000)fail(413,'サイズ上限です')
  const result=await gh(s,file,{sha,branch:'main',message:(publish?'Publish':'Draft')+' by '+s.login,content:raw.toString('base64')})
  send({sha:result.content.sha,published,commit:result.commit.sha})
 }catch(e){send({error:e.status?e.message:'保存・取得できませんでした。接続と設定を確認してください。'},e.status||500)}
}).listen(env.PORT||8770,'0.0.0.0')
