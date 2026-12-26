// Runs inside an unlocked copy: decrypts pictures as they are needed and adds the way out.
{
const list=JSON.parse(document.getElementById('pictures').textContent),blank='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==#',ready=new Map(),bytes=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0))
const load=path=>{if(!ready.has(path)){const [id,k]=list[path];ready.set(path,(async()=>{
 const r=await fetch('p/'+id);if(!r.ok)throw Error('Picture '+r.status)
 const data=new Uint8Array(await r.arrayBuffer()),key=await crypto.subtle.importKey('raw',bytes(k),'AES-GCM',false,['decrypt'])
 return URL.createObjectURL(new Blob([await crypto.subtle.decrypt({name:'AES-GCM',iv:data.subarray(0,12)},key,data.subarray(12))],{type:'image/webp'}))
 })().catch(e=>{ready.delete(path);throw e}))}return ready.get(path)}
window.atlasAsset=path=>list[path]?blank+path:path
const place=(el,path,set)=>load(path).then(set,()=>{el.dataset.failed=1})
const seen=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){seen.unobserve(e.target);fill(e.target)}},{rootMargin:'600px'})
const wanted=s=>s?.startsWith(blank)?s.slice(blank.length):''
function fill(el){
 const p=wanted(el.getAttribute('src'));if(p)place(el,p,u=>{if(wanted(el.getAttribute('src'))===p)el.src=u})
}
function scan(el){
 if(el.nodeType!==1)return
 for(const x of [el,...el.querySelectorAll('img,image,.face')]){
  if(x.localName==='img'){if(wanted(x.getAttribute('src')))seen.observe(x)}
  else if(x.localName==='image'){const p=wanted(x.getAttribute('href'));if(p)place(x,p,u=>x.setAttribute('href',u))}
  else if(x.style?.backgroundImage){const p=x.style.backgroundImage.match(/#(docs\/[^"')]+)/)?.[1];if(p&&list[p])place(x,p,u=>{x.style.backgroundImage='url('+u+')'})}
 }
}
new MutationObserver(ms=>{for(const m of ms){if(m.type==='attributes')scan(m.target);else m.addedNodes.forEach(scan)}}).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['src','href']})
addEventListener('DOMContentLoaded',()=>{
 const b=document.createElement('button');b.id='leave';b.textContent='Salir';b.title='Cerrar la sesión en este dispositivo'
 b.onclick=()=>{const q=indexedDB.deleteDatabase('atlas');q.onsuccess=q.onerror=q.onblocked=()=>location.reload()}
 document.getElementById('lang').before(b)
 document.head.insertAdjacentHTML('beforeend','<style>#lang{margin-left:0!important}#leave{margin-left:auto;background:var(--card);border:0;border-radius:22px;padding:0 16px;min-height:44px;color:var(--ink)}@media(max-width:850px){#lang{font-size:0;padding:0 14px}#lang::after{content:attr(data-short);font-size:14px}}</style>')
 const l=document.getElementById('lang'),short=()=>l.dataset.short=l.textContent.trim().slice(0,2).toUpperCase();short();new MutationObserver(short).observe(l,{childList:true,characterData:true,subtree:true})
})
}
