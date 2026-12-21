import {collectFiles, unpack} from './attachments.mjs'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const read=f=>fs.readFileSync('source/'+f,'utf8')
const base=JSON.parse(read('content-awards.json'))
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
function link(v){
 if(!v)return ''
 if(!/^https?:\/\/[^\s"<>]+$/i.test(v))throw Error('URLは http または https で指定してください')
 return esc(new URL(v).href)
}
function attachmentHtml(record) {
 return (record.attachments || []).map(file => {
   const {path, image} = unpack(file)
   const name = esc(file.name)
   return image
     ? '<figure style="margin:1em 0"><img style="max-width:100%;height:auto" loading="lazy" src="'+path+'" alt="'+name+'"></figure>'
     : '<p><a href="'+path+'" download="'+name+'">'+name+' をダウンロード</a></p>'
 }).join('')
}
function firstPhoto(record) {
 const image = record.attachments?.map(unpack).find(item => item.image)
 return image?.path
}
export function render(published){
 const uploads = collectFiles(published)
 const years=Object.keys(published).sort().reverse()
 const current=years.find(y=>published[y].topSchools?.some(s=>s.awardId))
 const slots=published[current]?.topSchools||[]
 const awards=years.flatMap(y=>(published[y].awards||[]).filter(a=>a.visible).map(a=>{
  const orig=base.find((_,i)=>a.id==='2025-award-'+(i+1))
  if(!a.title?.trim()||!a.award?.trim()||!a.id)throw Error('受賞校名と賞名を入力してください')
  return {id:a.id,year:y,school:esc(a.title),region:esc(a.region),award:esc(a.award),course:esc(a.course),
   group:a.division?.includes('ホームページ')?'web':(a.course?.includes('未来')||(!a.course&&orig?.group==='future'))?'future':'practice',
   theme:esc(a.work),summary:esc(a.body),comment:esc(a.comment),url:link(a.url),material:link(a.material),
   attachments:attachmentHtml(a),img:firstPhoto(a)||link(a.photo)||'assets/'+(orig?.img||'field.jpg')}
 }))
 if(new Set(awards.map(a=>a.id)).size!==awards.length)throw Error('受賞IDが重複しています')
 if(slots.length!==3||new Set(slots.map(s=>s.awardId)).size!==3)throw Error('トップには異なる3校を指定してください')
 let home=read('contest.html'),info=read('contest-info.html')
 const count=g=>awards.filter(a=>(a.group==='web')===(g==='web')).length
 let idx=0
 home=home.replace(/<div class="flow-winner">\s*<span class="flow-award">[\s\S]*?<\/button>\s*<a class="division-index"[^>]*>[\s\S]*?<\/a>/g,block=>{
  const i=idx++,slot=slots[i],n=awards.findIndex(a=>a.id===slot.awardId),a=awards[n]
  if(!a)throw Error('トップに指定した受賞校が非表示または未登録です')
  const title=a.url?'<a class="school-site-title" href="'+a.url+'" target="_blank" rel="noopener" aria-label="'+a.school+'の公式サイトを見る（別タブ）">'+a.school+'</a>':a.school
  const intro=slot.intro?'<p>'+esc(slot.intro).replaceAll('\n','<br>')+'</p>':''
  return block.replace(/<span class="flow-award">.*?<\/span>/,()=>'<span class="flow-award">'+(a.course?a.course+(i===2?'／':' / '):'')+a.award+'</span>')
   .replace(/<h3>[\s\S]*?<\/h3>\s*(?:<span class="flow-meta">.*?<\/span>)?\s*(?:<p>.*?<\/p>)?/,()=>'<h3>'+title+'</h3>'+(i===0?'<span class="flow-meta">'+a.region+' / '+a.year+'年度</span>':'')+intro)
   .replace(/data-school="\d+"/,'data-school="'+n+'"').replace(/section=(homepage|smart)/,'section='+(a.group==='web'?'homepage':'smart')).replace(/\d+校/,count(a.group)+'校')
   .replace('<p class="division-comment-status"></p>', () => a.comment ? '<p class="division-comment-status">'+a.comment+'</p>' : '')
 })
 if(idx!==3)throw Error('トップの構造を確認してください')
 slots.forEach((s,i)=>{
  const url=firstPhoto(s)||link(s.background)
  if(!url)return
  if(i===0)home=home.replace(/data-layer="1" src="[^"]+"/,()=> 'data-layer="1" src="'+url+'"')
  else home=home.replace('id="'+(i===1?'smart':'future')+'"',m=>m+' style="background:linear-gradient(#0005,#0005),url(&quot;'+url+'&quot;) center/cover"')
 })
 function card(a,n){
  return '<div class="award-entry"><button class="award-card" data-school="'+n+'" data-region="'+a.region+'" data-search="'+[a.school,a.region,a.award,a.theme].join(' ')+'"><span class="award-image"><img src="'+a.img+'" alt="'+a.school+'の掲載資料"></span><span class="award-card-copy"><span class="award-card-prize">'+a.award+'</span><span class="award-card-school">'+a.school+'</span>'+(a.theme?'<span class="award-theme">'+a.theme+'</span>':'')+'<span class="award-card-region">'+a.region+'</span><span class="award-card-action">掲載資料' + (a.comment ? '・評価ポイント' : '') + '<span aria-hidden="true">＋</span></span></span></button>'+(a.url?'<a class="school-site-link" href="'+a.url+'" target="_blank" rel="noopener" aria-label="'+a.school+'の公式サイトを見る（別タブ）">公式サイトを見る</a>':'')+'</div>'
 }
 info=info.replace(/<div class="award-entry"><button class="award-card" data-school="(\d+)"[\s\S]*?<\/div>/g,(_,i)=>{
  const group=base[i].group
  return [0,9,11].includes(+i)?awards.map((a,n)=>a.group===group?card(a,n):'').join(''):''
 }).replace(/<span class="award-count">([94])校/g,(_,n)=>'<span class="award-count">'+count(n==='9'?'web':'practice')+'校')
 info=info.replace(/<template id="page-feature">[\s\S]*?<\/template>/,m=>{
  base.forEach((o,i)=>{
   const n=awards.findIndex(a=>a.id==='2025-award-'+(i+1)),a=awards[n]
   m=m.replaceAll(o.school,()=>a?.school||'掲載終了').replaceAll(o.url,()=>a?.url||'#').replace('data-school="'+i+'"',n<0?'hidden disabled':'data-school="'+n+'"')
  });return m
 })
 const sections={overview:'about',divisions:'judging',entries:'guide',schedule:'season',news:'publication',representatives:'results',stories:'feature',ceremony:'ceremony',organizations:'partners',archive:'archive'}
 const defaults=JSON.parse(fs.readFileSync('editor/seed.js','utf8').split(' = ')[1].trim().replace(/;$/,''))
 for(const y of years)for(const [key,page] of Object.entries(sections)){
  const rows=published[y][key]||[]
  if(JSON.stringify(rows)===JSON.stringify(defaults[y]?.[key]||[]))continue
  if (key === 'entries' && y === '2026' && rows.some(r => r.visible && r.replaceOriginals)) {
    info = info.replace(/<h3>応募資料<\/h3><ul><li><a href="assets\/2026\/guidelines.docx".*?<\/ul>/, '')
  }
  const extra=rows.filter(r=>r.visible).map(r=>'<section><h3>'+esc(y)+'年度 '+esc(r.title)+'</h3>'+attachmentHtml(r)+Object.entries(r).filter(([k,v])=>v&&!['replaceOriginals','attachments','title','id','visible','onlineVisible','scheduleRef'].includes(k)&&(k!=='online'||r.onlineVisible)).map(([k,v])=>['photo','url','material','map','online'].includes(k)?'<p><a href="'+link(v)+'">'+({photo:'写真・ロゴ',url:'詳細',material:'資料',map:'地図',online:'配信'})[k]+'</a></p>':'<p>'+esc(v)+'</p>').join('')+'</section>').join('')
  const destination = key === 'entries' ? (y === '2026' ? 'application' : 'season') : page
  if (key === 'entries') {
    const start = info.indexOf('<template id="page-' + destination + '">')
    const end = info.indexOf('</template>', start)
    info = info.slice(0, end) + extra + info.slice(end)
  } else {
    info=info.replace('<template id="page-'+page+'">',s=>s+extra)
  }
 }
 const schedule=published[current]?.schedule?.filter(r=>r.visible)||[]
 if(JSON.stringify(schedule)!==JSON.stringify(defaults[2026].schedule)){
  const now=new Date(Date.now()+9*3600000).toISOString().slice(0,7)
  const date=r=>r.date||r.timing||'日程調整中'
  const month=r=>date(r).replace(/^(\d{4})年(\d{1,2})月.*$/,(_,y,m)=>y+'-'+m.padStart(2,'0')).slice(0,7)
  const soon=schedule.filter(r=>month(r)>=now&&r.state!=='中止'&&r.state!=='実施済み')
  const timeline='<ol class="season-timeline">'+schedule.map(r=>'<li'+(r===soon[0]?' class="is-current" aria-current="step"':'')+'><div class="timeline-date"><time>'+esc(date(r))+'</time><span>'+esc(r.state||'予定')+'</span></div><h3>'+esc(r.title)+'</h3><p>'+esc([r.time,r.venue,r.room].filter(Boolean).join(' '))+'</p></li>').join('')+'</ol>'
  const timelinePattern=/<ol class="season-timeline">[\s\S]*?<\/ol>/g
  home=home.replace(timelinePattern,()=>timeline)
  info=info.replace(timelinePattern,()=>timeline).replace(/<p class="intro-copy">2026年12月.*?<\/p>/,'')
  home=home.replace(/<div class="hero-now">[\s\S]*?<\/div><\/div><a href="#season">/,()=>'<div class="hero-now"><span>開催予定</span><time>'+esc(soon[0]?date(soon[0]):'')+'</time><h2>'+esc(soon[0]?.title||'最新の開催情報')+'</h2></div><div class="hero-next"><span>次の予定</span><div><time>'+esc(soon[1]?date(soon[1]):'')+'</time><p>'+esc(soon[1]?.title||'未定')+'</p></div></div><a href="#season">')
 }
 const organizer=published[current]?.organizations?.find(r=>r.visible&&r.kind==='主催')?.title
 if(organizer){
  const old=defaults[2026].organizations[0].title
  home=home.replaceAll(old,()=>esc(organizer));info=info.replaceAll(old,()=>esc(organizer))
 }
 home=home.replace('全13校','全'+awards.length+'校').replace('9<small>校',count('web')+'<small>校').replace('4<small>校',count('practice')+'<small>校')
 const top=published[current].overview?.find(r=>r.visible)?.top
 if(top)home=home.replace('次世代の農業を担う若者たちの挑戦を、社会へ。',()=>esc(top))
 const dialog=s=>s.replace(/<div class="evaluation">.*?<\/div>/g, () =>
   "' + a.attachments + (a.comment ? '<div class=\"evaluation\"><h3>評価ポイント</h3><p>' + a.comment + '</p></div>' : '') + '"
 ).replace(/assets\/'\s*\+\s*a.img/g,"' + a.img").replace(/2025年度 \/ '/g,"'+a.year+'年度 / '").replace('<a class="external"',"' + (a.material?'<a href=\"'+a.material+'\">掲載資料</a>':'') + '<a class=\"external\"")
 return {...uploads,'photo-scroll.js':read('photo-scroll.js').replace('a[href^="#"]','a[href^="#"],a[href^="/contest/#"]').replace("history.pushState(null, '', link.hash)","history.pushState(null, '', location.pathname + link.hash)"),'index.html':home,'contest.html':home,'contest/index.html':home.replace('<head>','<head><base href="/">').replaceAll('href="#','href="/contest/#'),'contest-info.html':info,'content-awards.json':JSON.stringify(awards),'photo-prototype.js':dialog(read('photo-prototype.js')).replace(/^const awards=.*$/m,()=> 'const awards='+JSON.stringify(awards)+';'),'operator-content.js':dialog(read('operator-content.js'))}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const files=render(JSON.parse(fs.readFileSync('data/site.json')).published)
 fs.rmSync('_site',{recursive:true,force:true});fs.mkdirSync('_site/contest',{recursive:true})
 for(const f of fs.readdirSync('source'))if(f==='assets'||f==='contents.html'||f==='contest-season.json'||/\.css$/.test(f)||['photo-flow.js','photo-scroll.js','photo-spacing.js','content-quality.js'].includes(f))fs.cpSync('source/'+f,'_site/'+f,{recursive:true})
 fs.mkdirSync('_site/assets/uploads',{recursive:true})
 for(const [file,body] of Object.entries(files))fs.writeFileSync('_site/'+file,body)
}
