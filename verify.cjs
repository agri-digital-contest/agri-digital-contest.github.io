const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--no-sandbox']})
 try{
 for(const [width,height] of [[390,844],[1440,900]]){
  const shots={},errors=[]
  for(const [i,origin] of ['http://127.0.0.1:8888/','https://agri-digital-contest.github.io/'].entries()){
   const page=await browser.newPage({viewport:{width,height}})
   page.on('pageerror',e=>errors.push(e.message))
   page.on('response',r=>{if(r.status()>=400&&!r.url().includes('favicon'))errors.push(r.status()+' '+r.url())})
   for(const path of ['contest.html','contest-info.html?section=homepage','contest-info.html?section=smart']){
    const res=await page.goto(origin+(i&&path==='contest.html'?'contest/':path),{waitUntil:'networkidle'})
    assert(res.ok(),res.status()+' '+res.url())
    await page.evaluate(()=>document.fonts.ready)
    const states=new Set()
    for(const selector of path==='contest.html'?['#top','#homepage','#smart','#future','#ceremony']:['body']){
     await page.evaluate(s=>scrollTo({top:document.querySelector(s).getBoundingClientRect().top+scrollY,behavior:'instant'}),selector)
     await page.waitForTimeout(1100)
     const state=await page.evaluate(()=>[document.documentElement.scrollWidth,[...document.querySelectorAll('[data-layer]')].map(x=>getComputedStyle(x).opacity),[...document.images].filter(x=>!x.naturalWidth&&x.loading!=='lazy').map(x=>x.src)])
     console.log(width,i,path,selector,JSON.stringify(state))
     assert.deepEqual(state[2],[])
     states.add(String(state[1]))
     const img=await page.screenshot({animations:'disabled'}),k=path+selector
     if(i){console.log('identical screenshot',k,img.equals(shots[k]));assert(img.equals(shots[k]),k)}
     else shots[k]=img
    }
    if(path==='contest.html'){
     assert(states.size>1)
     if(i){
      const links=await page.locator('a[href]').evaluateAll(els=>[...new Set(els.map(e=>e.href).filter(h=>h.startsWith(location.origin)))])
      for(const link of links){const r=await page.request.get(link);assert(r.ok(),link)}
     }
    }else{
     await page.locator('.award-card').first().click()
     await page.locator('dialog[open] h2').waitFor({timeout:5000})
     assert(await page.locator('dialog[open] img').evaluate(img=>img.decode().then(()=>img.naturalWidth>0)))
    }
   }
   await page.close()
  }
  assert.deepEqual(errors,[])
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
