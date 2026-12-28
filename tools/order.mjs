// Works out the left-to-right order of the family tree with the fewest crossed and longest lines,
// and saves it as "order" in data/family.json. Run it after adding people:  node tools/order.mjs [seconds] [seed] [output file]
import {readFileSync,writeFileSync} from 'node:fs'
const file='data/family.json',data=JSON.parse(readFileSync(file,'utf8')),page=readFileSync('index.html','utf8')
const from=page.indexOf('function relations('),to=page.indexOf('\nfunction tree(',from),cut=(a,b)=>page.slice(page.indexOf(a),page.indexOf(b,page.indexOf(a)))
const members=data.tree.members,N=members.length,links=data.tree.edges.map(e=>[e.a,e.b,e.type]),lineAt=new Map(data.lines.flatMap((l,n)=>l.people.map(i=>[i,n])))
const lineOf=i=>lineAt.get(i)??-1,SLOT=214,NODE_W=187
const {relations,arrange}=new Function('people','kind','lineOf','SLOT','NODE_W','bundle','treeState','focusId',page.slice(from,to)+';return {relations,arrange}')(members.map(m=>[m.name,m.generation]),e=>e[2],lineOf,SLOT,NODE_W,{order:data.order},{},0)
const ids=members.map((_,i)=>i),r=relations(ids,links),start=arrange(ids,r).rows
const P=ids.map(i=>r.parents.get(i)),C=ids.map(i=>r.children.get(i)),M=ids.map(i=>r.partners.get(i)),S=ids.map(i=>new Set(r.siblings.get(i))),MS=M.map(m=>new Set(m)),L=ids.map(lineOf)
const air=(a,b)=>MS[a].has(b)||S[a].has(b)?0:L[a]===L[b]?40:240
const full=ids.map(i=>[...S[i]].filter(j=>P[j].length===P[i].length&&P[j].every(p=>P[i].includes(p))).concat(i))
const X=new Float64Array(N),at=new Int32Array(N),off=new Float64Array(N)
// The same placement as arrange(), with fewer rounds
function place(rows,rounds,fresh){
 for(const v of rows){let o=0;for(let k=0;k<v.length;k++){if(k)o+=SLOT+air(v[k-1],v[k]);off[v[k]]=o;at[v[k]]=k}if(fresh)for(const i of v)X[i]=off[i]-o/2}
 for(let n=0;n<rounds;n++)for(let q=0;q<rows.length;q++){const v=rows[n%2?q:rows.length-1-q],W=new Float64Array(v.length).fill(NaN),B=[]
  for(let k=0;k<v.length;k++){const i=v[k];let s=0,c=0
   if(P[i].length){let m=0,o=0;for(const p of P[i])m+=X[p];for(const j of full[i])o+=off[j];s+=m/P[i].length+off[i]-o/full[i].length;c++}
   if(C[i].length){let m=0,near=0,side=0;for(const j of C[i])m+=X[j];for(const j of M[i])if(Math.abs(at[j]-k)===1&&v[at[j]]===j&&C[j].some(x=>C[i].includes(x))){near++;side=k-at[j]}s+=m/C[i].length+(near===1?side*SLOT/2:0);c++}
   if(c)W[k]=s/c}
  for(let k=0;k<v.length;k++)if(!P[v[k]].length)for(const j of [k-1,k+1])if(v[j]!=null&&MS[v[k]].has(v[j])&&P[v[j]].length&&W[j]===W[j]){W[k]=W[j]+off[v[k]]-off[v[j]];break}
  for(let k=0;k<v.length;k++){let t=W[k],w=1;if(t!==t){w=.05;let best=-1,score=1e9;for(let j=0;j<v.length;j++)if(W[j]===W[j]){const kin=S[v[k]].has(v[j])||MS[v[k]].has(v[j]),d=Math.abs(j-k)+(kin?0:1e6);if(d<score){score=d;best=j}}t=best<0?X[v[k]]:W[best]+off[v[k]]-off[v[best]]}
   B.push([t-off[v[k]],w,1]);while(B.length>1&&B.at(-2)[0]>B.at(-1)[0]){const b=B.pop(),a=B.at(-1);a[0]=(a[0]*a[1]+b[0]*b[1])/(a[1]+b[1]);a[1]+=b[1];a[2]+=b[2]}}
  let k=0;for(const b of B)for(let c=0;c<b[2];c++,k++)X[v[k]]=b[0]+off[v[k]]}}
function cost(rows){let sum=0,cross=0
 for(const v of rows){const lines=[]
  for(const i of v){
   if(P[i].length){const same=P[i].length===2&&members[P[i][0]].generation===members[P[i][1]].generation
    for(const p of same?[(X[P[i][0]]+X[P[i][1]])/2]:P[i].map(p=>X[p])){lines.push([p,X[i]]);sum+=Math.abs(p-X[i])}}
   for(const j of M[i])if(j>i&&members[j].generation===members[i].generation){const gap=Math.abs(X[i]-X[j])-SLOT;sum+=gap*1.5;if(Math.abs(at[i]-at[j])>1)sum+=1500}
  }
  lines.sort((a,b)=>a[0]-b[0]);for(let a=1;a<lines.length;a++)for(let b=0;b<a;b++)if(lines[b][0]<lines[a][0]-1&&lines[b][1]>lines[a][1])cross++
  for(const i of RIGHT)if(at[i]!=null&&v[at[i]]===i)for(const j of S[i])if(at[j]>at[i])sum+=2500
  // Brothers and sisters stay together: only their partners may stand between them
  const span=new Map();v.forEach((i,k)=>{if(P[i].length){const key=P[i].join(),s=span.get(key);if(!s)span.set(key,[k,k]);else s[1]=k}})
  for(const [key,[a,b]] of span)for(let k=a;k<=b;k++)if(P[v[k]].join()!==key&&!M[v[k]].some(j=>P[j].join()===key))sum+=6000}
 return [sum+cross*500,cross,sum]}
// People the family asked to see on the right of their brothers and sisters
const RIGHT=[66]
let seed=+process.argv[3]||7;const rnd=()=>{seed=seed*1103515245+12345&0x7fffffff;return seed/0x7fffffff},pick=n=>Math.floor(rnd()*n)
// A person with the partners who married in, and a team of such groups who are siblings
const guest=i=>!P[i].length&&!S[i].size
function groups(v){const out=[];for(let k=0;k<v.length;k++){const g=[v[k]];while(k+1<v.length&&MS[v[k]].has(v[k+1])&&(guest(v[k])||guest(v[k+1]))){g.push(v[++k]);if(g.filter(i=>!guest(i)).length>1){g.pop();k--;break}}out.push(g)}return out}
const teams=v=>{const out=[];for(const g of groups(v)){const last=out.at(-1);if(last&&last.some(h=>h.some(a=>g.some(b=>S[a].has(b)))))last.push(g);else out.push([g])}return out}
function change(v){
 const T=teams(v),kind=rnd(),t=pick(T.length)
 if(kind<.4&&T.some(t=>t.length>1)){let q=t;while(T[q].length<2)q=(q+1)%T.length;const [g]=T[q].splice(pick(T[q].length),1);T[q].splice(rnd()<.5?(rnd()<.5?0:T[q].length):pick(T[q].length+1),0,g)}
 else if(kind<.5)T[t]=T[t].reverse()
 else if(kind<.6){const g=T[t][pick(T[t].length)];g.reverse()}
 else if(kind<.8&&T.length>1){const n=1+pick(3),b=T.splice(t,n);T.splice(rnd()<.6?Math.max(0,Math.min(T.length,t+pick(5)-2)):pick(T.length+1),0,...b)}
 else{const n=1+pick(Math.min(6,T.length));T.splice(t,n,...T.slice(t,t+n).reverse().map(x=>x.reverse().map(g=>g.reverse())))}
 return T.flat(2)}
const score=(rows,rounds=80,fresh=true)=>{place(rows,rounds,fresh);return cost(rows)}
let now=start.map(v=>[...v]),c=score(now)[0],best=now,least=c;console.log('Before:',score(now).slice(1).map(Math.round))
const secs=+process.argv[2]||240,t0=Date.now();let n=0,took=0
score(now)
while(true){const f=(Date.now()-t0)/1000/secs;if(f>=1)break;n++
 const heat=3000*(1-f)**2+5,j=pick(now.length);if(now[j].length<2)continue
 const next=[...now];next[j]=change(now[j]);if(rnd()<.35){const k=Math.max(0,Math.min(now.length-1,j+(rnd()<.5?1:-1)));if(now[k].length>1)next[k]=change(now[k])}
 const keep=X.slice(),s=score(next,14,false)[0]
 if(s<c||rnd()<Math.exp((c-s)/heat)){now=next;c=s;took++;if(took%40===0)c=score(now,80)[0];if(c<least-1){const real=score(now,80)[0];c=real;if(real<least){least=real;best=now}}}else X.set(keep)}
console.log('After: ',score(best).slice(1).map(Math.round),n+' tries')
data.order=best.flat();writeFileSync(process.argv[4]||file,JSON.stringify(data,null,1)+'\n')
