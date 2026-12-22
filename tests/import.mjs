import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import worker from '../dist/server/index.js'
const origin='https://atlas.test'
const db=new DatabaseSync(':memory:')
const env={
 DB:{prepare(query){
  const stmt=db.prepare(query)
  let args=[]
  return {bind(...values){args=values;return this},first(){return stmt.get(...args)},run(){return {meta:stmt.run(...args)}}}
 }},
 ATLAS_FAMILY:JSON.stringify({names:Array.from({length:13},(_,i)=>'Example '+i),year:2000,city:'Madrid'})
}
const additions=JSON.stringify({parents:['mother','father'].map((role,i)=>({name:'Fixture '+i,role,childIndex:6})),birth:{index:4,year:1923},source:'Synthetic'})
async function get(path=''){
 const r=await worker.fetch(new Request(origin+'/api/tree'+path),env)
 assert.equal(r.status,200)
 return r.json()
}
async function save(version,tree){
 const headers={'oai-authenticated-user-id':'synthetic','content-type':'application/json','sec-fetch-site':'same-origin','x-atlas-edit':'1',origin}
 const r=await worker.fetch(new Request(origin+'/api/tree',{method:'POST',headers,body:JSON.stringify({version,tree})}),env)
 assert.equal(r.status,200)
}
env.ATLAS_ADDITIONS_1=additions
const [a,b]=await Promise.all([get(),get()])
assert.equal(a.version,1)
assert.deepEqual(a,b)
assert.equal(a.tree.members.length,15)
assert.equal(a.tree.edges.length,14)
assert.equal(a.tree.edges.filter(e=>e.a===6&&e.status==='family').length,2)
assert.equal(a.tree.members[4].birth,'1923')
const original={members:a.tree.members.slice(0,13),edges:a.tree.edges.slice(0,12)}
original.members[4].birth=''
await save(1,original)
assert.deepEqual((await get()).tree,original)
assert.equal((await get('?version=1')).tree.members.length,15)
db.exec('DELETE FROM atlas_revisions')
await save(0,{members:[...original.members,{...a.tree.members[13],name:'  FIXTURE 0 ',notes:'Retain'}],edges:a.tree.edges.slice(0,13)})
const merged=await get()
assert.equal(merged.tree.members.length,15)
assert.equal(merged.tree.members[13].notes,'Retain')
assert.equal(merged.tree.edges.length,14)
merged.tree.members[4].birth='1930'
await save(2,merged.tree)
assert.equal((await get()).tree.members[4].birth,'1930')
const page=readFileSync('index.html','utf8')
for(const item of JSON.parse(readFileSync('research/archival-items.json','utf8'))){
 assert(page.includes(item.url)&&page.includes(item.reference)&&page.includes(item.date+' · '+item.title))
}
assert(!page.includes('Disputed birth'))
console.log('Atomic import, deduplication, prior edits, undo, later edits and archive coverage passed')
