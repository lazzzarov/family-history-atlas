import {DatabaseSync} from 'node:sqlite'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
const sql=new DatabaseSync(':memory:')
const env={
 ATLAS_FAMILY:JSON.stringify({names:Array.from({length:13},(_,i)=>'Example '+i),year:2000,city:'Madrid'}),
 DB:{prepare(query){
  const stmt=sql.prepare(query)
  let args=[]
  return {bind(...values){args=values;return this},first(){return stmt.get(...args)},run(){return {meta:stmt.run(...args)}}}
 }}
}
const origin='https://atlas.test'
function call(headers,body){
 return worker.fetch(new Request(origin+'/api/tree',{method:'POST',headers,body:JSON.stringify(body)}),env)
}
const headers={'oai-authenticated-user-id':'synthetic','content-type':'application/json','sec-fetch-site':'same-origin','x-atlas-edit':'1',origin}
for(const key of Object.keys(headers).filter(k=>k!=='sec-fetch-site')){
 const copy={...headers}
 delete copy[key]
 assert.equal((await call(copy,{})).status,key==='content-type'?415:403)
}
assert.equal((await call({...headers,origin:'https://other.test'},{})).status,403)
const member={name:'Example',birth:'',death:'',birthplace:'',deathplace:'',notes:'',generation:0,branch:'',status:'family',source:''}
const edge=(a,b)=>({a,b,status:'verified',source:'',type:'parent'})
const tree={members:Array(13).fill(member),edges:[edge(0,1),edge(1,2),edge(2,0)]}
assert.equal((await call(headers,{version:0,tree})).status,422)
console.log('Validation and CSRF checks passed')
if(process.argv.includes('--serve')){
 createServer(async(req,res)=>{
  let body=''
  for await(const part of req)body+=part
  const result=await worker.fetch(new Request(origin+req.url,{method:req.method,
   body:body||undefined,headers:{...req.headers,'oai-authenticated-user-id':'synthetic'}}),env)
  res.writeHead(result.status,Object.fromEntries(result.headers))
  res.end(await result.text())
 }).listen(0,'127.0.0.1',function(){console.log(this.address().port)})
}
