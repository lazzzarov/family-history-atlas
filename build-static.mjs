// Builds the static site from index.html and data/family.json.
//   node build-static.mjs          public copy: living people keep only name and relationships
//   node build-static.mjs --full   private copy with every field and the editor
import {readFileSync,writeFileSync,mkdirSync,cpSync,existsSync} from 'node:fs'

// The atlas is data/family.json plus data/world.json, what was happening around each family
export const load=()=>({...JSON.parse(readFileSync('data/family.json','utf8')),world:JSON.parse(readFileSync('data/world.json','utf8'))})

export function prepare(data,full){
 const {living=[],publicFigures=[],...rest}=structuredClone(data)
 if(full)return {...rest,living,publicFigures,readOnly:false}
 const {members,edges}=rest.tree
 const isLiving=(m,i)=>!publicFigures.includes(i)&&!m.death&&
  (living.includes(i)||(m.birth?+m.birth.slice(0,4)>=1920:m.generation<=2))
 const alive=new Set(members.flatMap((m,i)=>isLiving(m,i)?[i]:[]))
 for(const i of alive)members[i]={...members[i],birth:'',birthplace:'',notes:'',source:''}
 rest.tree.edges=edges.map(e=>alive.has(e.a)||alive.has(e.b)?{...e,source:''}:e)
 rest.events=rest.events.filter(e=>!alive.has(e.person))
 rest.journeys=rest.journeys.filter(j=>!alive.has(j.person))
 rest.life=(rest.life||[]).map(e=>({...e,people:e.people.filter(i=>!alive.has(i))})).filter(e=>e.people.length)
 rest.docs=(rest.docs||[]).map(x=>({...x,people:x.people.filter(i=>!alive.has(i))})).filter(x=>x.people.length)
 // The historical dates keep pointing only at papers and people this copy shows
 if(rest.world){const kept=new Set(rest.docs.map(d=>d.id));for(const c of Object.values(rest.world.contexts)){c.docs=c.docs.filter(d=>kept.has(d));c.people=c.people.filter(i=>!alive.has(i))}}
 return {...rest,readOnly:true}
}

export function check(data){
 const n=data.tree.members.length,ok=(x,message)=>{if(!x)throw Error(message)}
 for(const e of data.events)ok(e.person<n&&(!e.place||data.places[e.place]||['Santiago','Bârlad','Bayamo','Madrid','San José','Miami','Cáceres'].includes(e.place)),'Bad event: '+e.title)
 for(const j of data.journeys){
  ok(j.person<n,'Bad journey')
  j.stops.forEach((s,k)=>ok(/^https:\/\//.test(s.url)&&(!k||s.year>=j.stops[k-1].year),'Bad stop: '+s.text))
 }
 for(const e of data.life||[])ok(e.people.length&&e.people.every(i=>i<n)&&/^\d{4}(-\d\d){0,2}$/.test(e.date),'Bad life event: '+e.text)
 for(const x of data.docs||[])ok(x.people.length&&x.people.every(i=>i<n)&&x.images.every(f=>existsSync('site/docs/'+f[0]))&&(x.kind==='photo'&&!x.url||/^https:/.test(x.url)),'Bad document: '+x.id)
 if(data.world){const {facts,contexts,sets,maps}=data.world,docs=new Set(data.docs.map(d=>d.id)),stories=new Set(data.sets.map(s=>s.id))
  for(const f of facts)ok(contexts[f.c]&&f.t.length===2&&f.e.every(e=>e.t.length===2)&&[f.map,f.before].every(k=>!k||maps[k])&&f.o>=f.y&&f.o<f.y+1,'Bad historical date: '+f.t[0])
  for(const [k,c] of Object.entries(contexts))ok(c.lines.every(l=>data.lines[l])&&c.docs.every(d=>docs.has(d))&&c.people.every(i=>i<n)&&c.sources.every(s=>!s[1]||/^https:/.test(s[1]))&&facts.some(f=>f.c===k),'Bad historical context: '+k)
  for(const [k,cs] of Object.entries(sets))ok(stories.has(k)&&cs.every(c=>contexts[c]),'Bad story context: '+k)}
 ok((data.order||[]).every(i=>i<n)&&new Set(data.order).size===(data.order||[]).length,'Bad tree order')
 const listed=data.lines.flatMap(l=>l.people)
 ok(new Set(listed).size===listed.length&&listed.every(i=>i<n),'A person is in two family lines')
}

if(import.meta.main??process.argv[1]?.endsWith('build-static.mjs')){
 const full=process.argv.includes('--full'),out=full?'dist/private':'dist/public'
 const data=load()
 check(data)
 const page=readFileSync('index.html','utf8')
 const validation=page.split('// Begin shared validation')[1].split('// End shared validation')[0]
 new Function('tree',validation+';validateTree(tree)')(data.tree)
 const json=JSON.stringify(prepare(data,full)).replaceAll('<','\\u003c')
 mkdirSync(out,{recursive:true})
 cpSync('site',out,{recursive:true})
 writeFileSync(out+'/index.html',page
  .replace('<title>','<meta name="robots" content="noindex,nofollow"><title>')
  .replace('<script>',()=>'<link rel="stylesheet" href="views.css"><link rel="stylesheet" href="map.css">\n<script type="application/json" id="family-data">'+json+'</script>\n<script>')
  .replace(/<\/script><\/html>\s*$/,()=>'</script>\n'+['vendor/d3.min.js','vendor/motion.min.js','land.js','map.js','views.js'].map(x=>'<script src="'+x+'"></script>').join('\n')+'</html>\n'))
 console.log('Built '+out+'/index.html')
}
