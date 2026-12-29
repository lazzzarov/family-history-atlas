// Builds the published site, dist/locked: a sign-in page plus one encrypted copy of the atlas per password.
// Each copy holds only its own family lines. Run build-static.mjs first.
import {readFileSync,writeFileSync,mkdirSync,cpSync,rmSync} from 'node:fs'
import {webcrypto as c} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {prepare,load} from './build-static.mjs'
const b64=x=>Buffer.from(x).toString('base64'),bytes=x=>Buffer.from(x,'base64')

// Who a set of lines can see: the lines, partners found nowhere else, and every descendant down to the starting person.
export function visible(data,allowed){
 const {members,edges}=data.tree,own=new Set(allowed.flatMap(n=>data.lines[n].people)),listed=new Set(data.lines.flatMap(l=>l.people))
 if(allowed.length===data.lines.length)return {all:new Set(members.keys()),core:new Set(members.keys())}
 const core=new Set(own),stack=[...own]
 while(stack.length){const i=stack.pop();for(const e of edges)if(e.a===i||e.b===i){const j=e.a===i?e.b:e.a;if(!listed.has(j)&&!core.has(j)){core.add(j);stack.push(j)}}}
 const all=new Set(core),down=[...core]
 while(down.length){const i=down.pop();for(const e of edges)if(e.type==='parent'&&e.b===i&&!all.has(e.a)){all.add(e.a);down.push(e.a)}}
 all.add(0)
 return {all,core}
}
export function scope(data,allowed){
 const {all,core}=visible(data,allowed),keep=[...all].sort((a,b)=>a-b),at=new Map(keep.map((i,n)=>[i,n])),has=i=>all.has(i),to=i=>at.get(i)
 const {members,edges}=data.tree
 const sets=(data.sets||[]).filter(s=>s.line<0||allowed.includes(s.line)).map(s=>({...s,line:allowed.indexOf(s.line)})),kept=new Set(sets.map(s=>s.id))
 const some=xs=>(xs||[]).filter(x=>x.people.some(i=>core.has(i))).map(x=>({...x,people:x.people.filter(has).map(to)}))
 const out={...data,tree:{...data.tree,members:keep.map(i=>members[i]),edges:edges.filter(e=>has(e.a)&&has(e.b)).map(e=>({...e,a:to(e.a),b:to(e.b)}))},
  events:data.events.filter(e=>core.has(e.person)).map(e=>({...e,person:to(e.person)})),
  journeys:data.journeys.filter(j=>core.has(j.person)).map(j=>({...j,person:to(j.person)})),
  lines:allowed.map(n=>({...data.lines[n],people:data.lines[n].people.map(to)})),sets,docs:some(data.docs).map(d=>kept.has(d.set)?d:{...d,set:undefined}),life:some(data.life),
  // People with a parent outside this copy, so the fan does not draw them as undiscovered
  trunk:(data.trunk||[]).filter(has).map(to),
  crown:(data.crown||[]).every(has)?(data.crown||[]).map(to):[],
  partial:[...new Set(edges.filter(e=>e.type==='parent'&&has(e.a)&&!has(e.b)).map(e=>to(e.a)))]}
 const used=new Set([...out.tree.members.flatMap(m=>[m.birthplace,m.deathplace]),...out.events.map(e=>e.place),...out.life.map(e=>e.place),...out.journeys.flatMap(j=>j.stops.map(s=>s.place))])
 // What was happening around these families only: dates, sentences, people and borders of the others stay out
 if(data.world){const W=data.world,mine=ls=>!ls||ls.some(l=>allowed.includes(l)),own=ls=>ls.filter(l=>allowed.includes(l)).map(l=>allowed.indexOf(l)),papers=new Set(out.docs.map(d=>d.id))
  const contexts=Object.fromEntries(Object.entries(W.contexts).filter(([,c])=>mine(c.lines)).map(([k,c])=>[k,{...c,lines:own(c.lines),family:c.family.filter(p=>mine(p.lines)).map(p=>({t:p.t})),docs:c.docs.filter(d=>papers.has(d)),people:c.people.filter(i=>core.has(i)).map(to)}]))
  const facts=W.facts.filter(f=>contexts[f.c]).map(f=>({...f,e:f.e.filter(p=>mine(p.lines)).map(p=>({t:p.t}))})),shown=new Set(facts.flatMap(f=>[f.map,f.before]))
  out.world={facts,contexts,sets:Object.fromEntries(Object.entries(W.sets).filter(([k])=>kept.has(k))),maps:Object.fromEntries(Object.entries(W.maps).filter(([k])=>shown.has(k))),shapes:facts.some(f=>f.map)?W.shapes:{}}}
 out.places=Object.fromEntries(Object.entries(data.places).filter(([k])=>used.has(k)))
 return {data:out,keep,core}
}
// index.html carries a few early records in its own code. Keep only the ones this copy may see.
// Registries nobody cites yet: which families they are for. The page lists them under "Where to ask for more papers"
export const REGISTRIES={Q:[0,1],K:[2],B:[2],H:[2],P:[5],X:[2,3,4,5]}
function trimPage(page,keep,core,data,lines){
 const read=(name,open)=>{const a=page.indexOf('const '+name+'='+open),close=open==='['?']':'}'
  if(a<0)throw Error('Missing '+name)
  for(let z=page.indexOf('\n',a);z>0;z=page.indexOf('\n',z+1)){const body=page.slice(a+name.length+7,z);if(body.trimEnd().endsWith(close))try{return {a,z,value:new Function('return '+body)()}}catch{}}
  throw Error('Cannot read '+name)}
 const write=(name,open,change)=>{const {a,z,value}=read(name,open);page=page.slice(0,a)+'const '+name+'='+JSON.stringify(change(value)).replaceAll('<','\\u003c')+page.slice(z)}
 const people=read('people','[').value,events=read('events','[').value,links=read('links','[').value,at=new Map(keep.map((i,n)=>[i,n])),kept=i=>at.has(i)
 const gone=new Set(events.filter(e=>!core.has(e[1])).map(e=>e[3]))
 for(const e of events)if(core.has(e[1]))gone.delete(e[3])
 const letters=new Set(['F',...Object.keys(REGISTRIES).filter(k=>REGISTRIES[k].some(l=>lines.includes(l)))]);for(const i of keep)for(const s of [core.has(i)&&people[i]?.[3],data.tree.members[at.get(i)].source])if(/^[A-Za-z]{1,20}$/.test(s||''))for(const k of s)letters.add(k)
 for(const e of events)if(core.has(e[1]))for(const k of e[4])letters.add(k)
 const pick=o=>Object.fromEntries(Object.entries(o).filter(([k])=>letters.has(k)))
 const bios=read('ES_BIOS','[').value
 write('ES_SOURCES','{',pick);write('sources','{',pick)
 write('ES_BIOS','[',()=>keep.map(i=>core.has(i)?bios[i]||'':''))
 write('ES','{',o=>Object.fromEntries(Object.entries(o).filter(([k])=>!gone.has(k))))
 write('events','[',xs=>xs.filter(e=>core.has(e[1])).map(e=>[e[0],at.get(e[1]),...e.slice(2)]))
 write('links','[',xs=>xs.filter(e=>kept(e[0])&&kept(e[1])).map(e=>[at.get(e[0]),at.get(e[1]),...e.slice(2)]))
 write('people','[',xs=>keep.map(i=>core.has(i)&&xs[i]||['',0,'','','']))
 return page.replace('[3,4].includes(i)','['+[3,4].filter(i=>core.has(i)).map(i=>at.get(i))+'].includes(i)')
}
async function seal(key,data){const iv=c.getRandomValues(new Uint8Array(12));return Buffer.concat([iv,Buffer.from(await c.subtle.encrypt({name:'AES-GCM',iv},key,data))])}
const newKey=()=>c.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt','decrypt'])

export async function buildLocked({access=JSON.parse(readFileSync('data/access.json','utf8')),out='dist/locked'}={}){
 const source=load(),full=prepare(source,false),html=readFileSync('index.html','utf8')
 rmSync(out,{recursive:true,force:true});mkdirSync(out+'/p',{recursive:true});mkdirSync(out+'/a')
 cpSync('site/vendor',out+'/vendor',{recursive:true})
 for(const f of ['views.js','views.css','map.js','map.css','land.js'])cpSync('site/'+f,out+'/'+f)
 // Pictures: each has its own key and a name that says nothing
 const pictures={}
 for(const f of new Set(full.docs.flatMap(d=>[...d.images.map(x=>'docs/'+x[0]),...(d.face?['docs/'+d.face]:[]),...(d.images.length?['docs/t/'+d.id+'.webp']:[])]))){
  const key=await newKey(),id=Buffer.from(c.getRandomValues(new Uint8Array(12))).toString('hex')
  writeFileSync(out+'/p/'+id,await seal(key,readFileSync('site/'+f)))
  pictures[f]=[id,b64(await c.subtle.exportKey('raw',key))]
 }
 const doors=[],reader=readFileSync('site-locked/reader.js','utf8')
 for(const [n,role] of access.roles.entries()){
  const {data,keep,core}=scope(full,role.lines),mine={}
  for(const d of data.docs)for(const f of [...d.images.map(x=>'docs/'+x[0]),'docs/'+d.face,'docs/t/'+d.id+'.webp'])if(pictures[f])mine[f]=pictures[f]
  const safe=x=>JSON.stringify(x).replaceAll('<','\\u003c')
  // Each family keeps the colour it has in the complete atlas
  const own=html.match(/const LINE_COLORS=(\[.*?\])/)[1],marks=JSON.parse(own.replaceAll("'",'"')),css=readFileSync('site/views.css','utf8'),tint=(s,n)=>css.match(new RegExp('--'+s+n+':([^;]+)'))[1]
  const colours='<style>:root{'+role.lines.flatMap((l,k)=>['l','d'].map(s=>'--'+s+k+':'+tint(s,l))).join(';')+'}</style>'
  const page=trimPage(html,keep,core,data,role.lines).replace(own,()=>JSON.stringify(role.lines.map(l=>marks[l]))).replace('<script>',()=>'<link rel="stylesheet" href="views.css"><link rel="stylesheet" href="map.css">'+colours+'\n<script type="application/json" id="family-data">'+safe(data)+'</script>\n<script type="application/json" id="pictures">'+safe(mine)+'</script>\n<script>'+reader+'</script>\n<script>')
   .replace(/<\/script><\/html>\s*$/,()=>'</script>\n'+['vendor/d3.min.js','vendor/motion.min.js','land.js','map.js','views.js'].map(x=>'<script src="'+x+'"></script>').join('\n')+'</html>\n')
  const key=await newKey(),door=await c.subtle.importKey('spki',bytes(role.publicKey),{name:'RSA-OAEP',hash:'SHA-256'},false,['wrapKey'])
  writeFileSync(out+'/a/'+n,await seal(key,gzipSync(page)))
  doors.push({iv:role.iv,privateKey:role.privateKey,key:b64(await c.subtle.wrapKey('raw',key,door,{name:'RSA-OAEP'}))})
 }
 writeFileSync(out+'/index.html',readFileSync('site-locked/index.html','utf8').replace('"DOORS"',()=>JSON.stringify({salt:access.salt,iterations:access.iterations,doors})))
 return out
}
if(process.argv[1]?.endsWith('build-locked.mjs'))console.log('Built '+await buildLocked()+'/index.html')
