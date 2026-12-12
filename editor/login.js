const btn=document.querySelector('button'),statusNode=document.querySelector('#status'),a=document.querySelector('a')
async function post(path){
 const r=await fetch(path,{method:'POST',headers:{'X-Editor':'1'}}),d=await r.json()
 if(!r.ok)throw Error(d.error)
 return d
}
btn.onclick=async()=>{
 btn.disabled=true
 try{
  let d=await post('/device')
  statusNode.textContent=d.code;a.hidden=false
  do{await new Promise(resolve=>setTimeout(resolve,d.delay*1000));d=await post('/poll')}while(!d.ok)
  location.reload()
 }catch(e){statusNode.textContent=e.message;a.hidden=true;btn.disabled=false}
}
