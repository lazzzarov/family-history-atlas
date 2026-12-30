// Fan chart, classic tree and family path for the published site.
// Loaded after index.html's own script and shares its people, links and lines.
// Uses D3 (zoom, arcs) and Motion (springs, staggered entrances), both kept in vendor/.
{
const M=window.Motion,still=matchMedia('(prefers-reduced-motion:reduce)').matches
const L=(es,en)=>lang==='es'?es:en
const move=(el,to,how)=>still?M.animate(el,to,{duration:0}):M.animate(el,to,how)
const N=people.length,CROWN=bundle?.crown||[],list=()=>Array.from({length:N},()=>[]),up=list(),down=list(),mates=list(),sibs=list(),proof={}
const put=(m,a,b)=>{if(a!==b&&!m[a].includes(b))m[a].push(b)}
for(const e of links){const [a,b,s]=e,k=kind(e);if(k==='parent'){put(up,a,b);put(down,b,a);proof[a+'-'+b]=s}else{const m=k==='spouse'?mates:sibs;put(m,a,b);put(m,b,a)}}
up.forEach((ps,c)=>{if(ps[1]!=null){put(mates,ps[0],ps[1]);put(mates,ps[1],ps[0])}for(const p of ps)for(const o of down[p])put(sibs,c,o)})
// The ancestors of the oldest royal couple are many and meet again and again: they stay folded until someone asks.
const regal=(()=>{const s=new Set();for(const i of CROWN)for(const p of up[i])s.add(p);for(const i of s)for(const p of up[i])s.add(p);return s})()
const who=i=>current.members[i],col=i=>'var(--l'+(lineOf(i)<0?'x':lineOf(i))+')'
const FADE={verified:1,family:1,probable:.72,possible:.42}
const say=s=>({verified:L('Confirmado','Confirmed'),family:L('Relato familiar','Family memory'),probable:L('Probable','Probable'),possible:L('Posible','Possible')})[s]
const letters=i=>{const w=plain(i).split(' ').filter(x=>/^[A-ZÁÉÍÓÚÑ]/.test(x));return (w[0]?.[0]||'')+(w[1]?.[0]||'')}
// How far back each person is, and by how many routes
const far=Array(N).fill(0),routes=Array(N).fill(0);{const go=(i,g)=>{routes[i]++;far[i]=Math.max(far[i],g);up[i].forEach(p=>go(p,g+1))};go(0,0)}
const oldestGen=Math.max(...far)
const rel=i=>!routes[i]?L('Familia','Family'):[L('Punto de partida','Starting point'),L('Padre o madre','Parent'),L('Abuelo o abuela','Grandparent'),L('Bisabuelo o bisabuela','Great-grandparent'),L('Tatarabuelo o tatarabuela','Great-great-grandparent')][far[i]]||far[i]+L(' generaciones atrás',' generations back')
// Approximate years, only used to order people and always marked as approximate
const year=(i,k)=>+who(i)[k].slice(0,4)||0,est=Array(N).fill(0);{const set=(i,max)=>{const own=year(i,'birth')||(year(i,'death')?year(i,'death')-60:max-11),v=Math.min(own,max);if(!est[i]||v<est[i])est[i]=v;up[i].forEach(p=>set(p,est[i]-17))};set(0,1998)}
const roman=n=>{let r='';for(const [v,s] of [[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(n>=v){r+=s;n-=v}return r}
const century=y=>lang==='es'?'s. '+roman(Math.ceil(y/100)):Math.ceil(y/100)+(Math.ceil(y/100)===21?'st':'th')+' c.'
const deep=new Map(),depth=i=>{if(!deep.has(i))deep.set(i,1+Math.max(-1,...up[i].filter(p=>regal.has(i)||!regal.has(p)).map(depth)));return deep.get(i)}
const best=i=>{const p=up[i].filter(p=>regal.has(i)||!regal.has(p)).sort((a,b)=>depth(b)-depth(a))[0];return p==null?[i]:[i,...best(p)]}
const through=i=>{const find=(a,t)=>{if(a===i)return t;for(const p of up[a]){const r=find(p,[...t,p]);if(r)return r}};return find(0,[0])}
const attr=s=>esc(s).replaceAll('"','&quot;')

document.body.insertAdjacentHTML('beforeend','<div id="stage"><div id="ages"></div><div id="names"></div><div id="canvas"><svg id="fan" role="group"><g></g></svg><div id="world"><svg></svg></div><svg id="web" role="group"></svg></div><canvas id="mini" hidden></canvas><div class="pill" id="sort" hidden></div><div id="shelf" hidden></div><div id="walk" hidden></div><div id="intro"></div><div class="pill" id="modes"></div><div class="pill" id="find"><input id="who" type="search" autocomplete="off"></div><div id="hits"></div><p id="hint"></p><div id="tip"></div><div id="film"><div></div><button id="skip"></button></div><div class="pill" id="legend"></div><div class="pill" id="zoomer"><button id="replay"></button><button id="unfold"></button><button id="z-out">−</button><button id="z-fit"></button><button id="z-in">+</button></div></div><aside id="sheet"></aside><div id="viewer" role="dialog" aria-modal="true" hidden></div>')
document.querySelector('header').after($('stage'))
const START={'#abanico':'fan','#arbol':'tree','#cronologia':'years','#camino':'walk','#documentos':'bubbles','#galeria':'index','#indice':'index'}
let mode=START[location.hash]||'fan',root=0,chosen=-1,spots=new Map(),box,route=best(0),drawn='',rowsAt=[],ageTags=[],scale=1,painted=1,settle=0,hotLine=-1,film=null
const ROWH=182
treeState.line=-1;treeState.open=new Set(people.keys())
const g=d3.select('#fan g'),stage=d3.select('#canvas'),world=$('world')
const zoomer=d3.zoom().scaleExtent([.015,14]).on('zoom',e=>{const t=e.transform,el=layer();scale=t.k
 // While moving, the drawing is one layer the graphics card slides around; it is redrawn sharp when it stops or the size changes a lot.
 if(t.k>painted*2.2||t.k<painted/2.2||!settle){el.classList.remove('moving');painted=t.k;requestAnimationFrame(()=>settle&&el.classList.add('moving'))}
 clearTimeout(settle);settle=setTimeout(()=>{settle=0;painted=scale;el.classList.remove('moving');if(mode==='fan'||mode==='bubbles')sharpen()},160)
 el.style.transform='translate('+t.x+'px,'+t.y+'px) scale('+t.k+')'
 follow(t)
 if(mode==='tree'){world.classList.toggle('tiny',t.k<.27);if(t.k<.27)world.style.setProperty('--far',(1/t.k).toFixed(2));const every=Math.ceil(26/((ROWH)*t.k));ageTags.forEach((s,j)=>{const y=t.y+rowsAt[j][0]*t.k-11,on=(rowsAt.length-1-j)%every===0&&y>-30&&y<innerHeight;s.style.visibility=on?'':'hidden';if(on)s.style.transform='translateY('+y.toFixed(1)+'px)'})}})
stage.call(zoomer).on('dblclick.zoom',null)
zoomer.filter(e=>(!e.ctrlKey||e.type==='wheel')&&!e.button)
// Names appear only once they are large enough to read
let waiting=false
function sharpen(){if(waiting)return;waiting=true;requestAnimationFrame(()=>{waiting=false;for(const x of document.querySelectorAll('.lbl'))x.classList.toggle('far',x.dataset.f*scale<4.6)})}
const area=()=>[$('canvas').clientWidth,$('canvas').clientHeight],small=()=>innerWidth<=850
function show(b,ms=800,max=5){const [w,h]=area(),top=small()?84:66,low=small()?mode==='tree'||mode==='fan'?150:170:mode==='tree'?152:92,k=Math.max(.015,Math.min(max,(w-40)/(b[2]-b[0]),(h-top-low)/(b[3]-b[1])))
 const t=d3.zoomIdentity.translate(w/2-k*(b[0]+b[2])/2,top+(h-top-low)/2-k*(b[1]+b[3])/2).scale(k);(ms&&!still?stage.transition().duration(ms).ease(d3.easeCubicInOut):stage).call(zoomer.transform,t)}

// Small picture of the whole, with a frame around what is on screen. Drag it to travel.
let tiles=[],rims=[],plan=null,fitK=1
const mini=$('mini'),shades=()=>{const c=getComputedStyle(document.documentElement);return l=>c.getPropertyValue('--l'+(l<0?'x':l)).trim()}
function chart(){
 const W=small()?138:216,q=(box[3]-box[1])/(box[2]-box[0]),H=Math.round(Math.max(50,Math.min(small()?104:150,W*q+4))),dpr=Math.min(3,devicePixelRatio||1),pic=document.createElement('canvas'),c=pic.getContext('2d'),k=Math.min((W-14)/(box[2]-box[0]),(H-14)/(box[3]-box[1])),ox=W/2-k*(box[0]+box[2])/2,oy=H/2-k*(box[1]+box[3])/2,shade=shades()
 mini.width=pic.width=W*dpr;mini.height=pic.height=H*dpr;mini.style.width=W+'px';mini.style.height=H+'px';c.setTransform(k*dpr,0,0,k*dpr,ox*dpr,oy*dpr)
 if(mode==='fan')for(const [p,l] of tiles){if(l<-1)continue;c.fillStyle=shade(l);c.fill(p)}
 else if(mode==='tree')for(const [i,[x,y]] of spots){c.fillStyle=shade(lineOf(i));c.fillRect(x-108,y-75,216,150)}
 else for(const n of nodes){c.fillStyle=shade(lineOf(n.i));c.beginPath();c.arc(n.x,n.y,n.r+4,0,7);c.fill()}
 plan={pic,k,ox,oy,dpr,W,H}
 $('names').innerHTML=mode==='bubbles'?'':lines.map((l,n)=>rims[n]?'<button data-line="'+n+'" style="--c:var(--l'+n+')">'+esc(l.name)+'</button>':'').join('')
 follow(d3.zoomTransform($('canvas')))}
function follow(t){
 if(!plan||!/fan|tree|bubbles/.test(mode))return
 const [w,h]=area(),[x0,y0]=t.invert([0,0]),[x1,y1]=t.invert([w,h]),seen=(Math.min(x1,box[2])-Math.max(x0,box[0]))/(box[2]-box[0]),tall=(Math.min(y1,box[3])-Math.max(y0,box[1]))/(box[3]-box[1]),whole=seen>.86&&tall>.86
 mini.hidden=whole||!!film;$('stage').classList.toggle('near',!mini.hidden);$('names').classList.toggle('on',whole&&!film)
 if(!mini.hidden){const c=mini.getContext('2d'),{pic,k,ox,oy,dpr,W,H}=plan;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,mini.width,mini.height);c.drawImage(pic,0,0);c.setTransform(dpr,0,0,dpr,0,0)
  const a=Math.max(2,x0*k+ox),b=Math.max(2,y0*k+oy),r=Math.min(W-2,x1*k+ox),d=Math.min(H-2,y1*k+oy);c.lineWidth=2;c.strokeStyle='#20231d';c.fillStyle='#20231d14';c.beginPath();c.roundRect(a,b,Math.max(7,r-a),Math.max(7,d-b),4);c.fill();c.stroke()}
 else{const put=[],foot=t.applyY(box[3])+14;for(const e of [...$('names').children].sort((a,b)=>rims[a.dataset.line][0]-rims[b.dataset.line][0])){const [px,py,under]=rims[+e.dataset.line],a=t.applyX(px),b=t.applyY(py),W=e.offsetWidth,x=Math.max(8,Math.min(w-W-8,a-W/2));let y=under?foot:Math.max(66,b-40);for(let n=0;n<8;n++){const c=put.find(p=>x<p[2]+4&&x+W+4>p[0]&&y<p[3]&&y+32>p[1]);if(!c)break;y=under?c[3]+5:c[1]-37}put.push([x,y,x+W,y+32]);e.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)'}}}
{const to=e=>{const r=mini.getBoundingClientRect();stage.interrupt().call(zoomer.translateTo,(e.clientX-r.x-plan.ox)/plan.k,(e.clientY-r.y-plan.oy)/plan.k)};mini.onpointerdown=e=>{mini.setPointerCapture(e.pointerId);to(e)};mini.onpointermove=e=>{if(mini.hasPointerCapture(e.pointerId))to(e)}}
$('names').onclick=e=>{const b=e.target.closest('[data-line]');if(b)$('legend').querySelector('[data-line="'+b.dataset.line+'"]')?.click()}

// Splits a name so that it fills its box
function fit(text,w,h,extra,max){let top;for(let n=1;n<=3;n++){const aim=text.length/n,ls=[''];for(const x of text.split(' ')){if(ls.at(-1)&&ls.length<n&&(ls.at(-1)+x).length>aim+1)ls.push(x);else ls[ls.length-1]+=(ls.at(-1)?' ':'')+x}
 const f=Math.min(max,w/(Math.max(...ls.map(x=>x.length))*.5),h/((ls.length+(extra?.85:0))*1.12));if(!top||f>top.f)top={f,ls}}return top}
function label(x,y,turn,text,sub,w,h,max,key,ring){const {f,ls}=fit(text,w,h,sub,max),n=ls.length+(sub?.85:0),lh=f*1.1
 return '<g class="lbl" data-t="'+key+'" data-r="'+ring+'" data-f="'+f.toFixed(2)+'" transform="translate('+x+' '+y+') rotate('+turn+')" text-anchor="middle">'+ls.map((t,j)=>'<text style="font-size:'+f.toFixed(2)+'px" y="'+((j-n/2+.78)*lh).toFixed(2)+'">'+esc(t)+'</text>').join('')+(sub?'<text class="y" style="font-size:'+(f*.68).toFixed(2)+'px" y="'+((ls.length-n/2+.6)*lh).toFixed(2)+'">'+sub+'</text>':'')+'</g>'}

function drawFan(){
 const drawn=new Set(),stop=i=>CROWN.includes(i)&&root!==i&&!regal.has(root),make=(i,n)=>{const again=drawn.has(i)&&regal.has(i);drawn.add(i);const t={i,n,up:i<0||again||stop(i)?[]:up[i].slice(0,2).map(p=>make(p,n+1))};if(i>=0&&n<5&&!again&&!stop(i)&&!(bundle?.partial||[]).includes(i))while(t.up.length<2)t.up.push({i:-1,n:n+1,up:[],w:1});t.w??=Math.max(1,t.up.reduce((s,x)=>s+x.w,0));return t}
 const R=[86];for(let n=0;n<60;n++)R.push(R.at(-1)+128*.957**n)
 const cells=[],text=[],arc=d3.arc().padAngle(.0035).padRadius(300).cornerRadius(3);spots=new Map()
 const lay=(t,a,b,from,trail)=>{
  if(t.n){const r0=R[t.n-1]+3,r1=R[t.n],m=(a+b)/2,r=(r0+r1)/2,x=r*Math.sin(m),y=-r*Math.cos(m),key=trail.join(' ')
   cells.push({i:t.i,n:t.n,key,m,fade:FADE[proof[from+'-'+t.i]],shape:{innerRadius:r0,outerRadius:r1,startAngle:a,endAngle:b}})
   if(t.i<0)text.push(label(x,y,0,'?','',30,30,20,key,t.n))
   else{const wide=(b-a)*r,thick=r1-r0,flat=wide>thick*1.15,deg=m*180/Math.PI,turn=flat?(Math.abs(deg)>95?deg+180:deg):deg-90+(deg<0?180:0)
    text.push(label(x,y,turn,plain(t.i),dates(t.i),(flat?wide*.9:thick)-10,(flat?thick:wide)-5,t.n<3?19:15,key,t.n))
    if(!spots.has(t.i))spots.set(t.i,[x,y,Math.max(170,wide*3)])}}
  const ws=t.up.map(x=>x.w**.72),sum=d3.sum(ws);let x=a;t.up.forEach((u,j)=>{const e=x+(b-a)*ws[j]/sum;lay(u,x,e,t.i,[...trail,u.i<0?'q'+j:u.i]);x=e})}
 const span=root?1.5:1.78;lay(make(root,0),-span,span,-1,[root])
 g.html('')
 const cell=g.selectAll('path').data(cells).join('path').attr('class',d=>d.i<0?'gap':'cell').attr('data-t',d=>d.key)
 cell.filter(d=>d.i>=0).attr('data-i',d=>d.i).attr('tabindex',0).attr('role','button').attr('aria-label',d=>plain(d.i)).attr('fill',d=>col(d.i)).attr('fill-opacity',d=>d.fade*(d.n%2?1:.8))
 // The fan opens ring by ring from the centre
 if(still)cell.attr('d',d=>arc(d.shape))
 else cell.attr('d',d=>arc({...d.shape,startAngle:d.m,endAngle:d.m})).attr('opacity',0).transition().delay(d=>d.n*70).duration(780).ease(d3.easeCubicOut).attr('opacity',1)
  .attrTween('d',d=>k=>arc({innerRadius:86+(d.shape.innerRadius-86)*(.55+.45*k),outerRadius:86+(d.shape.outerRadius-86)*(.55+.45*k),startAngle:d.m+(d.shape.startAngle-d.m)*k,endAngle:d.m+(d.shape.endAngle-d.m)*k}))
  .on('end',function(){this.removeAttribute('opacity')})
 g.node().insertAdjacentHTML('beforeend','<circle class="cell" r="80" data-i="'+root+'" data-t="'+root+'" fill="'+col(root)+'" role="button" tabindex="0" aria-label="'+attr(plain(root))+'"/>'+label(0,0,0,plain(root),dates(root),128,90,21,root,0)+text.join(''))
 if(!still)d3.selectAll('.lbl').style('opacity',0).transition().delay(function(){return 380+this.dataset.r*70}).duration(500).style('opacity',1).on('end',function(){this.style.opacity=''})
 box=[-100,-100,100,90];for(const c of cells){if(c.i<0)continue;for(const a of [c.shape.startAngle,c.m,c.shape.endAngle]){const x=c.shape.outerRadius*Math.sin(a),y=-c.shape.outerRadius*Math.cos(a);box=[Math.min(box[0],x),Math.min(box[1],y),Math.max(box[2],x),Math.max(box[3],y)]}}
 tiles=cells.map(c=>[new Path2D(arc(c.shape)),c.i<0?-2:lineOf(c.i)]);tiles.push([new Path2D(d3.arc()({innerRadius:0,outerRadius:80,startAngle:0,endAngle:7})),lineOf(root)])
 rims=lines.map((_,l)=>{const c=cells.filter(c=>c.i>=0&&lineOf(c.i)===l).sort((a,b)=>b.shape.outerRadius-a.shape.outerRadius)[0];if(!c)return;const r=c.shape.outerRadius+26;return small()&&Math.abs(c.m)>1.2?[r*Math.sin(c.m)*.8,0,1]:[r*Math.sin(c.m),-r*Math.cos(c.m)]})
 show(box,0);sharpen();chart()}

// Classic tree: index.html decides who is shown and where; this draws and animates it.
const cards=new Map(),caps=new Map(),folds=new Map(),wires=new Map(),stacks=new Map()
// The tree starts with the direct line only. Everybody beside it waits in a bubble: brothers and sisters with their families, or other marriages.
const everyone=()=>treeState.open.size===N&&treeState.wide===true,firm=k=>treeState.wide===true||(treeState.wide instanceof Set?treeState.wide.has(k):treeState.wide===undefined&&k==='crown'),opened=()=>treeState.wide instanceof Set?treeState.wide:treeState.wide=new Set(firm('crown')?['crown']:[])
const bare=i=>plain(i).replace(/\s*\(.*?\)/g,'').replace(/, .*/,'')
// Who stays in sight: the ancestors of the starting person, their brothers and sisters, and the way to whoever is chosen
function spine(){
 const keep=new Set([...people.keys()].filter(i=>routes[i]));for(const i of sibs[0])if(up[i].join()===up[0].join())keep.add(i)
 if(!keep.has(focusId)){const from=new Map([[focusId,-1]]);let end=-1
  for(const [i] of from){if(routes[i]){end=i;break}for(const j of [...up[i],...mates[i],...sibs[i],...down[i]])if(!from.has(j))from.set(j,i)}
  for(let i=end;i>=0;i=from.get(i))keep.add(i);for(const i of reach([focusId],i=>up[i]))keep.add(i);keep.add(focusId)}
 return keep}
// Everyone else, gathered by the person they hang from
function sides(keep){
 const seen=new Set(keep),found=new Map(),full=(a,b)=>!up[a].length||!up[b].length||up[a].every(p=>up[b].includes(p))||up[b].every(p=>up[a].includes(p))
 for(let i=0;i<N;i++)if(!seen.has(i)){
  const all=[...reach([i],j=>[...up[j],...down[j],...mates[j],...sibs[j]].filter(q=>!keep.has(q)))];all.forEach(j=>seen.add(j))
  const ties=[];for(const j of all){
   for(const q of sibs[j])if(keep.has(q)){if(full(j,q))ties.push([0,q,j,'s']);else for(const p of up[j])if(up[q].includes(p)&&keep.has(p))ties.push([2,p,j,'m'])}
   for(const q of mates[j])if(keep.has(q))ties.push([1,q,j,'m']);for(const q of up[j])if(keep.has(q))ties.push([3,q,j,'c']);for(const q of down[j])if(keep.has(q))ties.push([4,q,j,'p'])}
  if(!ties.length)continue
  ties.sort((a,b)=>a[0]-b[0]||!routes[a[1]]-!routes[b[1]]||!up[a[2]].length-!up[b[2]].length||a[1]-b[1])
  const [,near,card,kind]=ties[0],k=kind+near,g=found.get(k)||{k,kind,near,card,all:[]};g.all.push(...all);if(!up[g.card].length&&up[card].length&&kind==='s')g.card=card;found.set(k,g)}
 return [...found.values()]}
function fold(ids){
 const here=new Set(ids),gone=new Set(),groups=[];stacks.clear();const crown=CROWN.filter(i=>here.has(i)),throne=ids.filter(i=>regal.has(i))
 if(crown.length&&throne.length){
  // Three steps: one bubble, then the main royal lines, then everybody
  const path=new Set(),trunk=new Set(bundle?.trunk||[]),names=crown.map(i=>plain(i).replace(/,.*| de Inglaterra/,'')).join(L(' y ',' and ')),hide=(g,inside,card)=>{g.all=inside;g.card=card;for(const i of inside)if(i!==card)gone.add(i);stacks.set(card,g)}
  if(regal.has(focusId)){const from=new Map([[focusId,-1]]);for(const [i] of from){if(crown.includes(i)){for(let j=i;j>=0;j=from.get(j))path.add(j);break}for(const c of down[i])if(!from.has(c)&&(regal.has(c)||crown.includes(c)))from.set(c,i)}}
  const g={k:'crown',ps:[...crown],near:crown[0],n:throne.length,up:true,first:throne[0]};groups.push(g)
  if(!firm('crown')){g.title=L('Antepasados de ','Ancestors of ')+names;g.sub=L('Hasta el año 500','Back to the year 500');const inside=throne.filter(i=>!path.has(i));hide(g,inside,crown.flatMap(i=>up[i]).find(i=>inside.includes(i))??inside[0])}
  else{const seen=i=>crown.includes(i)||trunk.has(i)||path.has(i),rest=throne.filter(i=>!seen(i)),shown=throne.find(seen),card=rest.filter(i=>down[i].some(c=>here.has(c)&&seen(c))).sort((a,b)=>people[a][1]-people[b][1]||b-a)[0]
   if(card!=null){const child=down[card].find(c=>here.has(c)&&seen(c)),q={k:'crown2',ps:[child],near:child,n:rest.length,up:true,first:card};groups.push(q)
    if(!firm('crown2')){if(shown!=null)g.first=shown;else groups.splice(groups.indexOf(g),1);q.title=L('Otros antepasados de ','Other ancestors of ')+names;q.sub=L('Ramas secundarias','Side lines');hide(q,rest,card)}}}}
 for(const {k,kind,near,card,all} of sides(spine())){
  const inside=all.filter(i=>here.has(i));if(!inside.length||!here.has(near))continue
  const first=here.has(card)?card:inside[0],mine=kind==='s'?inside.filter(i=>sibs[near].includes(i)):inside,ps=(kind==='s'?up[first]:[near]).filter(i=>here.has(i)),g={k,near,first,n:mine.length,ps:ps.length?ps:[near]};groups.push(g)
  if(firm(k))continue
  g.all=inside;g.card=first;for(const i of inside)if(i!==first)gone.add(i)
  const kids=kind==='m'&&inside.some(i=>up[i].includes(near)),words=mine.map(i=>bare(i).split(' ')),tail=[];if(mine.length>1)for(let n=1;words.every(w=>w.length>n&&w.at(-n)===words[0].at(-n));n++)tail.unshift(words[0].at(-n))
  g.title=inside.length===1?plain(first):kind==='s'?tail.length>1?L('Hermanos ','')+tail.join(' ')+L('',' siblings'):L('Hermanos de ','Siblings of ')+bare(near):(kind==='m'?kids?L('Otras parejas e hijos de ','Other partners and children of '):L('Otras parejas de ','Other partners of '):kind==='c'?L('Hijos de ','Children of '):L('Familia de ','Family of '))+bare(near)
  g.sub=inside.length===1?(kind==='s'?L('Hermano o hermana de ','Brother or sister of '):kind==='m'?L('Pareja de ','Partner of '):kind==='c'?L('Hijo o hija de ','Child of '):L('Familia de ','Family of '))+bare(near).split(' ')[0]:kind==='s'&&inside.length>mine.length?mine.length>1?mine.length+L(' hermanos y sus familias',' siblings and their families'):L('Un hermano o hermana y su familia','One sibling and their family'):L('Pulsa para verlos','Press to see them')
  stacks.set(first,g)}
 return {ids:ids.filter(i=>!gone.has(i)),groups}}
function drawTree(anchor){
 const v=branchView(people.map((_,i)=>i),links),{ids:seen,groups}=fold(v.shown);v.shown=seen;const shown=new Set(v.shown),r=relations(v.shown,[...links.filter(e=>shown.has(e[0])&&shown.has(e[1])),...groups.filter(g=>g.up&&g.card!=null).flatMap(g=>g.ps.filter(i=>shown.has(i)&&!up[i].includes(g.card)).map(i=>[i,g.card,'verified','','parent']))])
 const {levels,rows,x}=arrange(v.shown,r),left=Math.min(...x.values())-120,pos=new Map(),high=ROWH
 rows.forEach((ids,j)=>ids.forEach(i=>pos.set(i,[Math.round(x.get(i)-left),j*high+80])))
 rowsAt=levels.map((n,j)=>[j*high+80,generation(n)]);$('ages').innerHTML=rowsAt.map(a=>'<span>'+a[1]+'</span>').join('');ageTags=[...$('ages').children];spots=new Map([...pos].map(([i,[a,b]])=>[i,[a,b,430]]))
 box=[0,rows[0].some(i=>stacks.has(i))?-340:0,Math.max(...[...pos.values()].map(p=>p[0]))+120,rows.length*high-20]
 world.style.width=box[2]+'px';world.style.height=box[3]+'px'
 const fresh=[],keep=(map,key,make)=>{let el=map.get(key);if(!el){el=make();map.set(key,el);fresh.push(el)}return el}
 const old=new Map([...cards].map(([i,el])=>[i,[el.offsetLeft,el.offsetTop]]))
 for(const [map,has] of [[cards,i=>pos.has(i)],[caps,i=>v.toggles.has(i)&&shown.has(i)&&!stacks.has(i)],[folds,k=>groups.some(g=>g.k===k&&!g.card)]])for(const [i,el] of map)if(!has(i)){el.remove();map.delete(i)}
 const first=!cards.size
 for(const [i,[a,b]] of pos){
  const el=keep(cards,i,()=>{const b=document.createElement('button');b.dataset.id=b.dataset.i=i;world.append(b);return b})
  el.className='node '+who(i).status+(i===focusId?' active':'');el.style.cssText='left:'+(a-NODE_W/2)+'px;top:'+(b-NODE_H/2)+'px;--c:'+col(i)
  const g=stacks.get(i);if(g){el.classList.add('stack');el.dataset.fold=g.k;el.dataset.near=g.near;if(g.all.length<5)el.classList.add('few');el.title=L('Ver a los ','Show all ')+g.n;el.dataset.count='+'+g.all.length;el.innerHTML='<b>+'+g.all.length+'</b><strong>'+esc(g.title)+'</strong><small>'+esc(g.sub)+'</small>'}
  else{delete el.dataset.fold;delete el.dataset.count;el.removeAttribute('title');el.innerHTML=badge(i)+'<span>'+name(i)+'<small>'+dates(i)+'</small></span>'}
  const was=old.get(i);if(was&&!still&&pos.size<90&&(was[0]!==a-NODE_W/2||was[1]!==b-NODE_H/2))move(el,{x:[was[0]-a+NODE_W/2-(anchor?.dx||0),0],y:[was[1]-b+NODE_H/2-(anchor?.dy||0),0]},{duration:.55,ease:[.2,.8,.2,1]}).then(()=>el.style.opacity='')
 }
 for(const [i,on] of v.toggles)if(pos.has(i)&&!stacks.has(i)){const [a,b]=pos.get(i),el=keep(caps,i,()=>{const b=document.createElement('button');b.dataset.up=i;world.append(b);return b})
  el.className='up';el.style.cssText='left:'+a+'px;top:'+(b-NODE_H/2-27)+'px;--c:'+col(i);el.setAttribute('aria-expanded',on)
  el.textContent=on?'−':'+'+up[i].length;el.title=(on?L('Ocultar a los padres de ','Hide the parents of '):L('Ver a los padres de ','Show the parents of '))+plain(i);el.setAttribute('aria-label',el.title)}
 for(const g of groups)if(!g.card){g.ps.sort((a,b)=>Math.abs(pos.get(a)[0]-pos.get(g.first)[0])-Math.abs(pos.get(b)[0]-pos.get(g.first)[0]));const [p,q]=[g.ps[0],g.ps.at(-1)].map(i=>pos.get(i)),el=keep(folds,g.k,()=>{const b=document.createElement('button');world.append(b);return b})
  el.className='up fold';el.dataset.shut=g.k;el.dataset.row=g.ps[0];el.dataset.near=g.near;el.textContent='−';el.title=g.up?L('Plegar a los antepasados','Fold the ancestors'):L('Plegar esta rama','Fold this branch');el.setAttribute('aria-label',el.title)
  el.style.cssText='left:'+(Math.abs(p[0]-q[0])<SLOT*1.6?(p[0]+q[0])/2:p[0])+'px;top:'+(g.up?p[1]-NODE_H/2-27:p[1]+NODE_H/2+4)+'px;--c:'+col(g.ps[0])}
 // Soft curves from each couple to its children
 const want=new Map(),side=(a,b)=>pos.get(a)[1]===pos.get(b)[1]&&Math.abs(pos.get(a)[0]-pos.get(b)[0])<SLOT*1.6
 const curve=(a,b,c,d)=>{const h=(d-b)*.5;return 'M'+a+' '+b+'C'+a+' '+(b+h)+' '+c+' '+(d-h)+' '+c+' '+d}
 for(const [c,ps] of r.parents){const [cx,cy]=pos.get(c),top=cy-NODE_H/2,pair=ps.length===2&&pos.get(ps[0])[1]===pos.get(ps[1])[1]
  const only=pair&&Math.abs(pos.get(ps[0])[0]-pos.get(ps[1])[0])<=SLOT*12?stem(ps,side,r):ps
  if(pair&&!Array.isArray(only)){const [px,py]=pos.get(only);want.set(c+'<'+ps.join(),[curve(px,py+NODE_H/2,cx,top),col(ps[0]),ps.map(p=>proof[c+'-'+p]).sort((a,b)=>FADE[a]-FADE[b])[0],c,ps])}
  else if(pair){const s=ps.map(p=>proof[c+'-'+p]).sort((a,b)=>FADE[a]-FADE[b])[0],[p,q]=ps.map(p=>pos.get(p));const near=side(...ps),n=Math.abs(p[0]-cx)<Math.abs(q[0]-cx)?p:q,far=Math.abs(p[0]-q[0])>SLOT*6;want.set(c+'<'+ps.join(),[curve(far?n[0]:(p[0]+q[0])/2,near?p[1]:far?p[1]+NODE_H/2:p[1]+NODE_H/2+17,cx,top),col(far?ps[n===p?0:1]:ps[0]),s,c,ps])}
  else for(const p of ps){const [px,py]=pos.get(p);want.set(c+'<'+p,[curve(px,py+NODE_H/2,cx,top),col(p),proof[c+'-'+p],c,[p]])}}
 for(const [a,bs] of r.partners)for(const b of bs)if(a<b){const p=pos.get(a),q=pos.get(b),near=side(a,b),k=Math.abs(p[0]-q[0])/SLOT,over=p[1]===q[1]&&k<=12&&!Array.isArray(stem([a,b],side,r))
  // Several marriages of one person arch over the cards; the lines to the children leave from below
  want.set(a+'='+b,[over?'M'+p[0]+' '+(p[1]-NODE_H/2)+'Q'+(p[0]+q[0])/2+' '+(p[1]-NODE_H/2-20-12*Math.min(6,k))+' '+q[0]+' '+(q[1]-NODE_H/2):near?'M'+p[0]+' '+p[1]+'H'+q[0]:'M'+p[0]+' '+(p[1]+NODE_H/2)+'Q'+(p[0]+q[0])/2+' '+(Math.max(p[1],q[1])+NODE_H/2+34)+' '+q[0]+' '+(q[1]+NODE_H/2),'#b3aea4','mate',a,[b]])}
 for(const [a,bs] of r.siblings)for(const b of bs)if(a<b&&!r.parents.get(a).some(p=>r.parents.get(b).includes(p))&&pos.get(a)[1]===pos.get(b)[1]){
  const p=pos.get(a),q=pos.get(b),row=rows[(p[1]-80)/high],k=row.indexOf(a),m=row.indexOf(b);if(row.slice(Math.min(k,m)+1,Math.max(k,m)).some(j=>r.siblings.get(a).includes(j)))continue
  want.set(a+'~'+b,['M'+p[0]+' '+(p[1]-NODE_H/2)+'Q'+(p[0]+q[0])/2+' '+(p[1]-NODE_H/2-38)+' '+q[0]+' '+(q[1]-NODE_H/2),'#a9b9d6','sib',a,[b]])}
 for(const [k,el] of wires)if(!want.has(k)){el.remove();wires.delete(k)}
 const svg=world.querySelector('svg'),grow=[]
 for(const [k,[d,color,s,c,ps]] of want){let el=wires.get(k);if(!el){el=document.createElementNS('http://www.w3.org/2000/svg','path');svg.append(el);wires.set(k,el);grow.push(el)}
  el.setAttribute('d',d);el.setAttribute('class','wire');el.style.stroke=color;el.style.strokeWidth=s==='mate'||s==='sib'?3:s==='possible'?3:4.5;el.style.strokeDasharray=s==='possible'?'2 9':''
  el.dataset.a=c;el.dataset.b=ps.join(' ');if(s==='mate'||s==='sib')el.dataset.side=1}
 if(!still&&fresh.length>150)M.animate(world,{opacity:[0,1]},{duration:.6})
 else if(!still){const order=fresh.sort((a,b)=>b.offsetTop-a.offsetTop)
  if(order.length)move(order,{opacity:[0,1],y:[first?46:26,0]},{duration:.6,delay:M.stagger(Math.min(.03,.9/order.length)),ease:[.2,.8,.2,1]}).then(()=>order.forEach(x=>x.style.opacity=''))
  if(grow.length)move(grow,{opacity:[0,1]},{duration:.7,delay:.35}).then(()=>grow.forEach(x=>x.style.opacity=''))}
 rims=lines.map((_,l)=>{const top=[...pos].filter(([i])=>lineOf(i)===l).sort((a,b)=>a[1][1]-b[1][1])[0];if(!top)return;const xs=[...pos].filter(([i])=>lineOf(i)===l).map(p=>p[1][0]);return top[1][1]>box[3]*.6?[d3.median(xs),0,1]:[top[1][0],top[1][1]-NODE_H]});chart()
 return pos}
toggleParents=i=>{
 const a=spots.get(i),t=d3.zoomTransform($('canvas')),group=treeState.groups.get(i),on=group.some(j=>treeState.open.has(j))
 for(const j of group)on?treeState.open.delete(j):treeState.open.add(j)
 // The pressed person must not slip into a bubble when the relative they hang from appears
 const mine=!on&&treeState.wide!==true&&sides(spine()).find(g=>g.all.includes(i));if(mine){opened().add(mine.k)}
 const before=cards.get(i),x=before.offsetLeft,y=before.offsetTop
 // The pressed card stays under the finger while its ancestors appear above it
 branchView(people.map((_,i)=>i),links)
 const probe=drawTree(),dx=probe.get(i)[0]-NODE_W/2-x,dy=probe.get(i)[1]-NODE_H/2-y
 stage.call(zoomer.transform,t.translate(-dx,-dy));light()}

// Opens or folds one side branch; the person it hangs from stays where they were
function spread(el){
 const k=el.dataset.fold||el.dataset.shut,p=+el.dataset.near,a=spots.get(p),t=d3.zoomTransform($('canvas'));shut()
 if(treeState.wide===true){const all=new Set([...folds.keys()]);treeState.wide=all}else opened()
 el.dataset.shut?treeState.wide.delete(k):treeState.wide.add(k)
 if(el.dataset.shut==='crown')treeState.wide.delete('crown2')
 const [x,y]=a,b=drawTree().get(p);stage.call(zoomer.transform,t.translate(x-b[0],y-b[1]));light();chrome()
 // Seen from far away, the whole tree is framed again: what just opened may lie beyond the edge
 if(t.k<.27)show(box,700,1.05)}

// The timeline and the path share one format: a year that counts, a coloured line and one step after another
function march(title,lead,steps,jump){
 const few=steps.filter((_,k)=>k%Math.ceil(steps.length/60)===0),grad=few.map((s,k)=>col(s.i)+' '+(k/Math.max(1,few.length-1)*100).toFixed(1)+'%').join(',')
 $('walk').innerHTML='<div><h2 class="big">'+title.split(' ').map(w=>'<span>'+esc(w)+' </span>').join('')+'</h2><div class="lead">'+lead+'</div>'+(steps.length?'<div class="steps"><div id="clock"><b></b><small></small></div><div id="rail" style="--grad:'+(few.length>1?grad:grad+','+grad)+'"><i></i><i></i></div>'+steps.map((s,k)=>'<section class="step'+(s.kind||'')+'" data-k="'+k+'" style="--c:'+col(s.i)+'">'+s.html+'</section>').join('')+'</div>':'')+'</div>'
 const els=[...document.querySelectorAll('.step')],rail=$('rail')?.lastChild
 let shown=-1,num=0
 const tick=()=>{if(!els.length)return;const mid=innerHeight*.42,k=Math.max(0,els.findLastIndex(s=>s.getBoundingClientRect().top<mid)),R=$('rail').getBoundingClientRect()
  rail.style.transform='scaleY('+Math.max(0,Math.min(1,(mid-R.top)/R.height))+')'
  if(k===shown)return;shown=k;els.forEach((s,j)=>s.classList.toggle('now',j===k))
  const {i,year:to,big,small}=steps[k],clock=$('clock'),b=clock.firstChild;clock.lastChild.textContent=small
  if(big)b.textContent=big;else if(still||!num)b.textContent=to;else if(to!==num)M.animate(num,to,{duration:.6,onUpdate:v=>{if(shown===k)b.textContent=Math.round(v)}})
  num=to;$('walk').style.background='color-mix(in srgb,'+col(i)+' 16%,transparent)'}
 $('walk').onscroll=tick;$('walk').scrollTop=0;if(!els.length)$('walk').style.background=''
 if(!still){move('#walk h2.big span',{opacity:[0,1],filter:['blur(12px)','blur(0px)'],y:[24,0]},{duration:.7,delay:M.stagger(.07)})
  els.forEach((s,k)=>{if(k!==jump)M.inView(s,()=>{M.animate(s,{opacity:[0,1],x:[46,0]},{duration:.65,ease:[.2,.8,.2,1]})},{root:$('walk'),margin:'0px 0px -8% 0px'})})}
 if(jump!=null)els[jump]?.scrollIntoView({block:'center',behavior:'instant'});tick()}
// The path: one person per generation, with their moments and papers
function drawWalk(jump){
 const end=route.at(-1),n=route.length-1
 march(n?L('De ','From ')+plain(0).split(' ')[0]+L(' a ',' to ')+plain(end):plain(0),n+L(' generaciones y unos ',' generations and about ')+Math.round((2000-est[end])/10)*10+L(' años. En cada paso puedes cambiar de rama.',' years. You can change branch at every step.'),route.map((i,k)=>{
  const m=who(i),before=route[k-1],other=before==null?null:up[before].find(x=>x!==i),s=before==null?'':say(proof[before+'-'+i]),y=year(i,'birth'),pics=docsOf[i].filter(d=>d.images.length&&d.kind!=='book'),facts=lifeOf(i).filter(e=>e.date!==m.birth&&e.date!==m.death).slice(0,3)
  return {i,year:y||est[i],big:!k?L('Hoy','Today'):y?'':century(est[i]),small:k?k+L(k>1?' generaciones atrás':' generación atrás',k>1?' generations back':' generation back'):'',html:'<h3><button data-i="'+i+'">'+name(i)+'</button></h3><small>'+[rel(i),s&&L('enlace ','link: ')+s.toLowerCase(),esc(m.birthplace),dates(i)].filter(Boolean).join(' · ')+'</small>'+(story(i)?'<p>'+esc(story(i))+'</p>':'')+(facts.length?'<ul class="facts">'+facts.map(e=>'<li><b>'+esc(e.date.slice(0,4))+'</b>'+esc(e.text)+'</li>').join('')+'</ul>':'')+(pics.length?'<div class="shots">'+pics.slice(0,4).map(d=>card(d)).join('')+'</div>':'')+(other!=null?'<button class="turn" data-turn="'+other+'" data-k="'+k+'">'+L('Seguir por ','Follow ')+name(other)+' →</button>':'')}}),jump)}
// Every dated moment of the family, or of one line
let fam=-1,oldFirst=false
const moments=()=>{const all=stories().filter(o=>fam<0||o.people.some(i=>lineOf(i)===fam));return oldFirst?all:all.reverse()}
function drawYears(jump){
 const all=moments(),ys=all.map(o=>+o.date.slice(0,4)),now=new Date().getFullYear()
 march(fam<0?L('La familia, año a año','The family, year by year'):lines[fam].name+L(', año a año',', year by year'),all.length?all.length+L(' momentos entre ',' moments between ')+Math.min(...ys)+L(' y ',' and ')+Math.max(...ys)+'.<br><button class="turn" data-flip="1">'+(oldFirst?L('Empezar por lo más reciente','Start with the most recent'):L('Empezar por lo más antiguo','Start with the oldest'))+' ↓</button>':L('Esta familia todavía no tiene momentos con fecha.','This family has no dated moments yet.'),all.map((o,k)=>({kind:' ev',i:o.people.find(i=>fam<0||lineOf(i)===fam)??0,year:ys[k],small:L('hace ','')+(now-ys[k])+L(' años',' years ago'),html:'<div><h3>'+esc(o.text)+'</h3><small>'+[when(o.date),esc(o.place||'')].filter(Boolean).join(' · ')+'</small>'+(o.more?'<p>'+esc(o.more)+'</p>':'')+'<div class="cast">'+o.people.slice(0,4).map(i=>'<button data-i="'+i+'">'+badge(i)+name(i)+'</button>').join('')+'</div></div>'+(o.doc?'<div class="pic">'+card(o.doc)+'</div>':'')})),jump)}

// Shows the whole tree when its cards stay readable, otherwise the part around the chosen person
function frame(ms){if(treeState.line===-1)return show(box,ms,1.05)
 const [w,h]=area(),home=spots.get(treeState.home)||spots.get(focusId)||spots.get(0)||[0,0],a=small()?210:Math.min(760,w*.62)
 if(Math.min(w/(box[2]-box[0]),(h-160)/(box[3]-box[1]))>(small()?.5:.55))show(box,ms,1.05);else show([home[0]-a,home[1]-(small()?410:430),home[0]+a,home[1]+(small()?90:150)],ms,1.05)}

// Highlights the route between the chosen person and the starting point
function light(){
 $('stage').classList.toggle('lit',chosen>0&&spots.has(chosen)&&(mode==='tree'?routes[chosen]>0:true))
 if(mode==='fan'){const hot=new Map();if(chosen>=0)for(const c of document.querySelectorAll('.cell'))if(+c.dataset.i===chosen){const t=c.dataset.t.split(' ');t.forEach((_,k)=>hot.set(t.slice(0,k+1).join(' '),t.length-1-k))}
  for(const c of document.querySelectorAll('#fan .cell,#fan .lbl')){const on=hot.has(c.dataset.t);c.classList.toggle('hot',on);if(on)c.style.setProperty('--k',hot.get(c.dataset.t))}}
 else{const hot=new Set(),climb=i=>{if(i===chosen){hot.add(i);return true}let ok=false;for(const p of up[i])if(climb(p))ok=true;if(ok)hot.add(i);return ok};if(chosen>0)climb(0)
  for(const [i,el] of cards)el.classList.toggle('hot',hot.has(i));for(const el of wires.values())el.classList.toggle('hot',!el.dataset.side&&hot.has(+el.dataset.a)&&el.dataset.b.split(' ').some(b=>hot.has(+b)))}}
function own(){const on=(mode==='tree'||mode==='bubbles')&&hotLine>=0;$('stage').classList.toggle('own-line',on);if(!on)return
 if(mode==='bubbles'){for(const b of $('web').querySelectorAll('.bub'))b.classList.toggle('own',lineOf(+b.dataset.i)===hotLine);return}
 for(const [i,el] of cards)el.classList.toggle('own',lineOf(i)===hotLine);for(const el of wires.values())el.classList.toggle('own',lineOf(+el.dataset.a)===hotLine)}
// Opening film: follows the longest known line from the oldest ancestor down to today, then shows everyone.
function play(){
 if(film)film();shut();chosen=-1;hotLine=-1;focusId=0
 if(mode!=='tree'||treeState.line!==-1||treeState.open.size<N){mode='tree';treeState.line=-1;treeState.open=new Set(people.keys());drawn='';render()}
 light();own();stage.interrupt()
 const line=best(0).reverse(),pts=line.map(i=>spots.get(i)),rowOf=i=>Math.round((spots.get(i)[1]-80)/ROWH),late=[]
 const add=(row,el)=>{(late[row]??=[]).push(el);el.classList.add('wait')}
 for(const [i,el] of cards)add(rowOf(i),el);for(const [i,el] of caps)add(rowOf(i),el);for(const el of folds.values())add(rowOf(+el.dataset.row),el);for(const el of wires.values())add(rowOf(+el.dataset.a),el)
 const X=d3.interpolateBasis(pts.map(p=>p[0])),Y=d3.interpolateBasis(pts.map(p=>p[1])),[w,h]=area(),k=small()?.5:.62,length=line.length*330
 const stageEl=$('stage'),cap=$('film');stageEl.classList.add('filming')
 let shown=-1,told=-1,start=0,frameId=0
 const reveal=to=>{while(shown<to){shown++;for(const el of late[shown]||[])el.classList.remove('wait')}}
 const end=()=>{cancelAnimationFrame(frameId);film=null;reveal(late.length);stageEl.classList.remove('filming');cap.querySelector('div').innerHTML='';for(const el of world.querySelectorAll('.wait'))el.classList.remove('wait');if(mode==='tree')show(box,2000,1.05)}
 film=end
 const tick=now=>{start||=now;const p=Math.min(1,(now-start)/length),n=Math.min(line.length-1,Math.floor(p*line.length)),i=line[n]
  reveal(rowOf(i));stage.call(zoomer.transform,d3.zoomIdentity.translate(w/2-k*X(p),h*.56-k*Y(p)).scale(k))
  if(n!==told){told=n;const y=year(i,'birth');cap.querySelector('div').innerHTML='<b>'+(n===line.length-1?L('Hoy','Today'):y||century(est[i]))+'</b><span>'+name(i)+'</span>'}
  if(p<1)frameId=requestAnimationFrame(tick);else frameId=setTimeout(()=>film&&end(),500)}
 frameId=requestAnimationFrame(tick)}
function go(i,ms=900){const s=spots.get(i);if(!s||timeModes.includes(mode))return;const [x,y,r]=s,off=!small()&&chosen>=0?r*.5:0,low=small()&&chosen>=0?($('sheet').classList.contains('peek')?r*.22:r*.9):0;show([x-r+off,y-r*.7+low,x+r+off,y+r*.7+low],ms,mode==='tree'?1.15:5)}

// Person panel
let part='story'
const hops=i=>{const some=[...up[i].map(j=>['↑',j]),...mates[i].map(j=>['↔',j]),...down[i].map(j=>['↓',j])];return some.length?'<div class="hop" aria-label="'+L('Ir a un pariente','Go to a relative')+'">'+some.map(([a,j])=>'<button data-i="'+j+'" style="--c:'+col(j)+'"><i>'+a+'</i>'+name(j)+'</button>').join('')+'</div>':''}
const story=i=>{const bio=i===0?'':lang==='es'&&people[i][4]?ES_BIOS[i]:people[i][4];return [bio,who(i).notes].filter(Boolean).join('\n').replace(/https?:\/\/\S+/g,'').replace(/\n{2,}/g,'\n').trim()}
function sourcesOf(i){const s=who(i).source||'',out=[],add=(t,u)=>{if(!out.some(o=>o[0]===t&&o[1]===u))out.push([t,u])}
 if(/^[A-Za-z]{1,20}$/.test(s))for(const k of s){if(sources[k])add(src(k)[0],sources[k][3]||'')}
 else for(const t of s.split(/ · |\n/)){const u=t.match(/https?:\/\/\S+/)?.[0];if(u){const last=out.at(-1);if(last&&!last[1])last[1]=u;else add(new URL(u).host.replace('www.',''),u)}else if(t.trim())add(t.trim(),'')}
 for(const k of people[i][3]||'')if(sources[k]&&!out.some(o=>o[1]===sources[k][3]))add(src(k)[0],sources[k][3]||'')
 for(const u of (who(i).notes.match(/https?:\/\/\S+/g)||[]))if(!out.some(o=>o[1]===u))add(new URL(u).host.replace('www.',''),u)
 return out}
function panel(i,arrive){
 const m=who(i),box=$('sheet'),opened=box.classList.contains('open'),kin=(t,a)=>a.length?'<h3>'+t+'</h3>'+a.map(j=>'<button class="kin" data-i="'+j+'"><i class="dot" style="background:'+col(j)+'"></i><span>'+name(j)+'<small>'+dates(j)+'</small></span></button>').join(''):''
 const way=routes[i]?through(i):null,rows=[[L('Nacimiento','Birth'),m.birth.replace(/^0+/,''),m.birthplace],[L('Fallecimiento','Death'),m.death.replace(/^0+/,''),m.deathplace],[L('Certeza','Certainty'),say(m.status)]].map(([a,...b])=>[a,b.filter(Boolean).join(' · ')]).filter(x=>x[1])
 const body={story:()=>'<dl>'+rows.map(x=>'<dt>'+x[0]+'</dt><dd>'+esc(x[1])+'</dd>').join('')+'</dl>'+(docsOf[i].length?'<h3 class="more">'+L('Documentos','Documents')+'<button data-do="docs">'+docsOf[i].length+' →</button></h3><div class="strip">'+docsOf[i].slice(0,12).map(d=>card(d)).join('')+'</div>':'')+'<p>'+(esc(story(i))||L('Todavía no hay una historia escrita.','No story written yet.'))+'</p>'+(way&&way.length>2?'<div class="path"><strong>'+(routes[i]>1?routes[i]+L(' caminos os unen. Uno de ellos:',' routes connect you. One of them:'):L('Vuestro parentesco','How you are related'))+'</strong><br>'+way.map(name).join(' → ')+'</div>':'')+(lifeOf(i).length?'<h3>'+L('Su vida','Life events')+'</h3><ol class="lifeline">'+lifeOf(i).map(e=>'<li><div><small>'+[when(e.date),esc(e.place||'')].filter(Boolean).join(' · ')+'</small><b>'+esc(e.text)+'</b></div>'+(e.doc?card(e.doc):'')+'</li>').join('')+'</ol>':''),
  family:()=>kin(L('Padres','Parents'),up[i])+kin(L('Parejas','Partners'),mates[i])+kin(L('Hijos','Children'),down[i])+kin(L('Hermanos','Siblings'),sibs[i])||'<p>'+L('Sin parientes registrados.','No relatives recorded.')+'</p>',
  sources:()=>sourcesOf(i).map(([t,u])=>/^https?:/.test(u)?'<a class="src" target="_blank" rel="noopener noreferrer" href="'+attr(u)+'">'+esc(t)+' ↗</a>':'<p>'+esc(t)+'</p>').join('')||'<p>'+L('Relato familiar.','Family memory.')+'</p>'}[part]()
 box.style.setProperty('--c',col(i));box.setAttribute('aria-label',plain(i))
 box.innerHTML='<button id="shut" aria-label="'+L('Cerrar','Close')+'">×</button><div class="who-is">'+badge(i)+'<div><h2>'+name(i)+'</h2><small>'+[rel(i),dates(i)].filter(Boolean).join(' · ')+'</small></div></div>'+hops(i)+'<button id="tell">'+L('Leer su historia','Read their story')+'</button><div class="acts">'+(routes[i]&&i?'<button data-do="walk">'+L('Recorrer el camino','Walk the path')+'</button>':'')+(up[i].length?'<button data-do="fan">'+(i===root&&root?L('Volver al inicio','Back to the start'):L('Su abanico','Their fan'))+'</button>':'')+'<button data-do="tree">'+L('Ver en el árbol','Show in tree')+'</button></div><div class="tabs" role="tablist">'+[['story',L('Historia','Story')],['family',L('Familia','Family')],['sources',L('Fuentes','Sources')]].map(([k,t])=>'<button role="tab" data-part="'+k+'" aria-selected="'+(k===part)+'">'+t+'</button>').join('')+'</div><div id="facts">'+body+'</div>'
 if(arrive)box.classList.toggle('peek',small()&&tab==='Tree')
 box.classList.add('open');if(arrive)box.scrollTop=0
 if(!opened)move(box,small()?{y:['105%','0%'],x:'0%'}:{x:['105%','0%'],y:'0%'},{type:'spring',stiffness:260,damping:30})
 if(arrive&&!still)move('#sheet .who-is,#sheet .acts,#sheet .tabs,#facts>*',{opacity:[0,1],y:[16,0]},{duration:.4,delay:M.stagger(.045,{startDelay:opened?0:.12})})}
function shut(){if(!$('sheet').classList.contains('open'))return;chosen=-1;light();const done=()=>{if(chosen<0)$('sheet').classList.remove('open')};move($('sheet'),small()?{y:'105%'}:{x:'105%'},{duration:.25}).then(done)}
function open(i,travel){film?.();if(hotLine>=0){hotLine=-1;own();if(tab==='Tree')chrome()}chosen=i;focusId=i;panel(i,true);if(tab!=='Tree')return
 if(mode==='tree'&&(travel||!cards.has(i)||stacks.has(i))){treeState.seen=null;drawTree()}
 if(mode==='tree')for(const [j,el] of cards)el.classList.toggle('active',j===i)
 light();if(travel)go(i)}
pick=i=>{open(i,true)}

// Documents: scanned pages first, then every other cited source
const DOCS=(bundle?.docs||[]).map(d=>({...d})),docsOf=list(),MONTHS=lang=>[...Array(12)].map((_,k)=>new Date(2000,k).toLocaleDateString(lang,{month:'short'}).replace('.',''))
{const byUrl=new Map(),clean=u=>u.replace(/^http:/,'https:').replace(/([^:])\/\/+/g,'$1/')
 const named=(t,u)=>{const x=new URL(u),h=x.host.replace('www.','');if(t&&t.replace('www.','')!==h)return t;if(h==='boe.es')return 'Boletín Oficial del Estado'+((u.match(/\/((?:18|19|20)\d\d)\//)||[])[1]?', '+u.match(/\/((?:18|19|20)\d\d)\//)[1]:'');if(h==='geneaordonez.es')return 'Genealogía Ordóñez';let last='';try{last=decodeURIComponent(x.pathname.split('/').filter(Boolean).pop()||'')}catch{}
  last=last.replace(/\.(html?|pdf|php|aspx?)$/,'').replace(/[_-]+/g,' ').trim();const w=/wikipedia/.test(h)?'Wikipedia':h;return /[a-záéíóúñ]{4}/i.test(last)?w+' · '+last[0].toUpperCase()+last.slice(1):h}
 for(const d of DOCS){d.people=new Set(d.people);if(d.url)byUrl.set(clean(d.url),d)}
 const cite=(i,title,url)=>{const k=/^https?:/.test(url)?clean(url):'';if(!k)return;let d=byUrl.get(k);if(!d){title=named(title,url);d={id:'w'+DOCS.length,kind:'web',year:0,people:new Set(),url,title:[title,title],text:['',''],images:[]};byUrl.set(k,d);DOCS.push(d)}d.people.add(i)}
 for(const k of Object.keys(sources)){const [,,,u]=sources[k];if(u){const d={id:'s'+k,key:k,kind:'web',year:0,people:new Set(),url:u,images:[]};if(!byUrl.has(clean(u))){byUrl.set(clean(u),d);DOCS.push(d)}}}
 for(let i=0;i<N;i++)for(const [t,u] of sourcesOf(i))cite(i,t,u)
 for(const e of current.edges)for(const m of (e.source||'').matchAll(/([^·]*?)\s*·?\s*(https?:\/\/\S+)/g))for(const i of [e.a,e.b])cite(i,m[1].trim()||new URL(m[2]).host.replace('www.',''),m[2])
 for(const d of DOCS){d.people=[...d.people];for(const i of d.people)docsOf[i].push(d)}
 for(const a of docsOf)a.sort((x,y)=>/portrait|photo/.test(y.kind)-/portrait|photo/.test(x.kind)||y.images.length-x.images.length||x.year-y.year)}
// The locked copy replaces this with one that decrypts pictures
const asset=window.atlasAsset||(p=>p),FACE={};for(const d of DOCS)if(d.face)FACE[d.people[0]]=asset('docs/'+d.face)
const titleOf=d=>d.key?src(d.key)[0]:d.title[lang==='es'?0:1],textOf=d=>d.key?src(d.key)[2]:d.text[lang==='es'?0:1],host=d=>d.url?new URL(d.url).host.replace('www.',''):''
const KINDS={photo:()=>L('Fotos de la familia','Family photos'),letter:()=>L('Cartas y papeles','Letters and papers'),portrait:()=>L('Retratos','Portraits'),record:()=>L('Actas del registro civil','Civil records'),gazette:()=>L('Boletines oficiales','Official gazettes'),book:()=>L('Libros antiguos','Old books'),web:()=>L('Páginas y archivos','Websites and archives')}
const thumb=d=>asset('docs/t/'+d.id+'.webp'),badge=i=>FACE[i]?'<i class="face" style="background-image:url('+FACE[i]+')"></i>':'<i>'+letters(i)+'</i>'
const card=(d,extra='')=>'<button class="doc '+d.kind+'" data-doc="'+d.id+'"'+extra+' aria-label="'+attr(titleOf(d))+'">'+(d.images.length?'<img loading="lazy" alt="" src="'+thumb(d)+'" width="'+d.images[0][1]+'" height="'+d.images[0][2]+'">':'<span><b>'+esc(titleOf(d))+'</b><small>'+host(d)+'</small></span>')+'</button>'
const docModes=['bubbles','index'],timeModes=['years','walk'],tabOf=m=>docModes.includes(m)?'Documents':timeModes.includes(m)?'Timeline':'Tree',HASH={fan:'abanico',tree:'arbol',years:'cronologia',walk:'camino',bubbles:'documentos',index:'indice'},layer=()=>({fan:$('fan'),tree:world,bubbles:$('web')})[mode]
let bloomed=-1,nodes=null;const last={Tree:'fan',Timeline:'years',Documents:'bubbles'};last[tabOf(mode)]=mode
// One bubble per person, laid out like the tree: older generations higher, bigger with more documents
function drawBubbles(){
 if(!nodes){const ids=[...people.keys()],{x}=arrange(ids,relations(ids,links)),mid=x.get(0)
  nodes=ids.filter(i=>docsOf[i].length&&!regal.has(i)).map(i=>({i,r:17+15*Math.sqrt(docsOf[i].length),tx:(x.get(i)-mid)*(small()?.17:.3),ty:-Math.pow(people[i][1],.72)*(small()?205:150)}));for(const n of nodes){n.x=n.tx;n.y=n.ty}
  const sim=d3.forceSimulation(nodes).stop().force('x',d3.forceX(n=>n.tx).strength(.1)).force('y',d3.forceY(n=>n.ty).strength(.22)).force('apart',d3.forceCollide(n=>n.r+9).iterations(3));for(let k=0;k<260;k++)sim.tick()}
 const at=new Map(nodes.map(n=>[n.i,n]));spots=new Map(nodes.map(n=>[n.i,[n.x,n.y,320]]));bloomed=-1
 box=[Math.min(...nodes.map(n=>n.x-n.r)),Math.min(...nodes.map(n=>n.y-n.r)),Math.max(...nodes.map(n=>n.x+n.r)),Math.max(...nodes.map(n=>n.y+n.r))]
 $('web').innerHTML='<g class="ties">'+nodes.flatMap(n=>up[n.i].filter(p=>at.has(p)).map(p=>{const q=at.get(p),h=(n.y+q.y)/2;return '<path data-a="'+n.i+'" data-b="'+p+'" style="stroke:'+col(p)+'" d="M'+n.x.toFixed(1)+' '+n.y.toFixed(1)+'C'+n.x.toFixed(1)+' '+h.toFixed(1)+' '+q.x.toFixed(1)+' '+h.toFixed(1)+' '+q.x.toFixed(1)+' '+q.y.toFixed(1)+'"/>'})).join('')+'</g>'+nodes.map(n=>{const first=plain(n.i).split(' ').slice(0,2).join(' '),f=Math.min(n.r*.36,n.r*1.75/(first.length*.5)),pic=FACE[n.i]
  return '<g class="bub" data-i="'+n.i+'" role="button" tabindex="0" aria-label="'+attr(plain(n.i))+', '+docsOf[n.i].length+' '+L('documentos','documents')+'" transform="translate('+n.x.toFixed(1)+' '+n.y.toFixed(1)+')"><g class="pop"><circle r="'+n.r.toFixed(1)+'" fill="'+col(n.i)+'"/>'+(pic?'<clipPath id="c'+n.i+'"><circle r="'+(n.r-4).toFixed(1)+'"/></clipPath><image href="'+pic+'" x="'+(4-n.r)+'" y="'+(4-n.r)+'" width="'+(2*n.r-8)+'" height="'+(2*n.r-8)+'" clip-path="url(#c'+n.i+')"/>'
   :'<text class="ini" style="font-size:'+(n.r*.62).toFixed(1)+'px" y="'+(n.r*.12).toFixed(1)+'">'+letters(n.i)+'</text><text class="lbl nm" data-f="'+f.toFixed(1)+'" style="font-size:'+f.toFixed(1)+'px" y="'+(n.r*.56).toFixed(1)+'">'+esc(first)+'</text>')+(docsOf[n.i].length>1?'<g class="cnt" transform="translate('+(n.r*.72).toFixed(1)+' '+(-n.r*.72).toFixed(1)+')"><circle r="11"/><text y="4.5">'+docsOf[n.i].length+'</text></g>':'')+'</g></g>'}).join('')+'<g id="petals"></g>'
 show(box,0,1.1);sharpen();chart()
 if(!still)d3.selectAll('#web .pop').attr('transform','scale(0)').transition().delay(function(){return Math.random()*500}).duration(620).ease(d3.easeBackOut.overshoot(1.4)).attr('transform','scale(1)')}
// Opening a bubble spreads its documents around it
function bloom(i){
 const n=nodes.find(n=>n.i===i);if(!n)return;bloomed=i;hotLine=-1;const ds=docsOf[i],W=176,H=116,seats=[],phone=small()
 if(phone)ds.forEach((_,k)=>{const row=Math.floor(k/2),left=ds.length-row*2;seats.push([left===1?0:(k%2?1:-1)*(W/2+10),n.r+126+row*(H+26)])})
 // Evenly spaced angles can make two wide cards touch on the diagonal, so the ring opens up until none do
 else for(let gap=H+34,clash=true;clash;gap+=12){seats.length=0
  for(let R=n.r+150,k=0;k<ds.length;R+=H+40){const room=Math.max(1,Math.floor(2*Math.PI*R/gap)),m=Math.min(room,ds.length-k);for(let j=0;j<m;j++,k++){const a=-Math.PI/2+(j+.5*(m%2?0:1))*2*Math.PI/m;seats.push([R*Math.cos(a)*1.65,R*Math.sin(a)])}}
  clash=gap<600&&seats.some((s,k)=>seats.slice(k+1).some(c=>Math.abs(s[0]-c[0])<W+10&&Math.abs(s[1]-c[1])<H+10))}
 $('stage').classList.add('bloom');for(const b of $('web').querySelectorAll('.bub'))b.classList.toggle('hot',+b.dataset.i===i)
 $('petals').setAttribute('transform','translate('+n.x+' '+n.y+')')
 $('petals').innerHTML=seats.map(([x,y])=>'<path d="M'+x*n.r/Math.hypot(x,y)+' '+y*n.r/Math.hypot(x,y)+'L'+x+' '+y+'" style="stroke:'+col(i)+'"/>').join('')+ds.map((d,k)=>{const [x,y]=seats[k],im=d.images[0];let body
  if(im){const q=Math.min(W/im[1],H/im[2]),w=im[1]*q,h=im[2]*q;body='<rect x="'+(-w/2-4)+'" y="'+(-h/2-4)+'" width="'+(w+8)+'" height="'+(h+8)+'" rx="4"/><image href="'+thumb(d)+'" x="'+-w/2+'" y="'+-h/2+'" width="'+w+'" height="'+h+'"/>'}
  else{const t=fit(titleOf(d).slice(0,60),W-20,54,false,14);body='<rect x="'+-W/2+'" y="-42" width="'+W+'" height="84" rx="14"/>'+t.ls.map((l,j)=>'<text style="font-size:'+t.f.toFixed(1)+'px" y="'+((j-t.ls.length/2+.5)*t.f*1.12-2).toFixed(1)+'">'+esc(l)+'</text>').join('')+'<text class="y" style="font-size:9px" y="33">'+host(d)+'</text>'}
  return '<g class="petal" data-doc="'+d.id+'" role="button" tabindex="0" aria-label="'+attr(titleOf(d))+'" data-x="'+x+'" data-y="'+y+'" transform="translate('+x+' '+y+')">'+body+'</g>'}).join('')+'<g class="sign" data-open="'+i+'" role="button" tabindex="0" transform="translate(0 '+(n.r+26)+')"><rect x="-118" y="-17" width="236" height="34" rx="17"/><text y="5" style="font-size:'+Math.min(15,440/(plain(i).length+2)).toFixed(1)+'px">'+name(i)+' →</text></g>'
 const wide=Math.max(140,...seats.map(p=>Math.abs(p[0])))+W/2+16,low=Math.max(...seats.map(p=>p[1]))+H/2+14,high=Math.min(-n.r-14,...seats.map(p=>p[1]-H/2-14))
 show([n.x-wide,n.y+high,n.x+wide,n.y+(phone?Math.min(low,n.r+3.4*(H+26)):low)],900,1.7)
 if(!still){d3.selectAll('.petal').attr('transform','translate(0 0) scale(.1)').attr('opacity',0).transition().delay((_,k)=>220+k*35).duration(620).ease(d3.easeBackOut.overshoot(1.1)).attr('opacity',1).attr('transform',function(){return 'translate('+this.dataset.x+' '+this.dataset.y+') scale(1)'})
  d3.selectAll('#petals>path').attr('opacity',0).transition().delay(300).duration(600).attr('opacity',1)}}
function wilt(){if(bloomed<0)return;bloomed=-1;$('stage').classList.remove('bloom');$('petals').innerHTML='';for(const b of $('web').querySelectorAll('.hot'))b.classList.remove('hot')}
// Every document belongs to one family story. Web sources join the story of the closest relative who has one.
const SETS=(bundle?.sets||[]).map(s=>({...s,docs:[],more:[]})),say2=a=>a[lang==='es'?0:1]
{const at=new Map(SETS.map(s=>[s.id,s])),mine=list();for(const d of DOCS)if(at.has(d.set))for(const i of d.people)mine[i].push(d.set)
 const nearest=i=>{const seen=new Set([i]);let ring=[i];while(ring.length){const all=ring.flatMap(j=>mine[j]).filter(s=>s!=='dudas');if(all.length)return d3.greatest(d3.rollup(all,v=>v.length,x=>x),x=>x[1])[0];ring=ring.flatMap(j=>[...up[j],...down[j],...mates[j],...sibs[j]]).filter(j=>!seen.has(j)&&seen.add(j))}}
 for(const d of DOCS){d.set=at.has(d.set)?d.set:d.people.length?nearest(d.people[0]):null;const s=at.get(d.set)||at.get(d.people.length?'dudas':'pedir')||SETS.at(-1);if(s)(d.images.length?s.docs:s.more).push(d)}
 for(const s of SETS)s.docs.sort((a,b)=>(a.year||9999)-(b.year||9999))}
const STORIES=SETS.filter(s=>s.docs.length||s.more.length)
const span=all=>{const own=all.filter(d=>d.kind!=='web'),ds=own.length?own:all,y=ds.map(d=>d.year).filter(Boolean),a=Math.min(...y),b=Math.max(...y);return y.length?a===b?''+a:a+'–'+b:''},tint=s=>'var(--l'+(s.line<0?'x':s.line)+')',papers=n=>n+(n===1?L(' papel',' paper'):L(' papeles',' papers'))
const covers=s=>{const pics=s.docs.filter(d=>/photo|portrait/.test(d.kind)),rest=s.docs.filter(d=>!/photo|portrait/.test(d.kind)),n=rest.length;return [...pics.slice(0,2),...[0,Math.floor(n/2),n-1].map(k=>rest[k])].filter((d,k,a)=>d&&a.indexOf(d)===k).slice(0,4)}
// The list can be ordered by story or by period; the kinds of document are a filter on top of either
let index='set',kinds=new Set(),sifting=false
const okKind=d=>!kinds.size||kinds.has(d.kind)
function crumbs(){$('sort').hidden=mode!=='index';if(mode!=='index')return
 $('sort').innerHTML=[['set',L('Temas','Topics')],['age',L('Épocas','Periods')]].map(([k,t])=>'<button data-by="'+k+'" aria-pressed="'+(k===index)+'">'+t+'</button>').join('')+'<span></span><button data-sift aria-expanded="'+sifting+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4"/></svg>'+L('Filtros','Filters')+(kinds.size?' · '+kinds.size:'')+'</button>'}
const sieve=()=>{if(!sifting)return '';const ds=DOCS.filter(inFam);return '<div class="sieve"><b>'+L('Tipo de documento','Type of document')+'</b><div>'+Object.entries(KINDS).map(([k,t])=>[k,t(),ds.filter(d=>d.kind===k).length]).filter(x=>x[2]||kinds.has(x[0])).map(([k,t,c])=>'<button data-kind="'+k+'" aria-pressed="'+kinds.has(k)+'">'+t+' <small>'+c+'</small></button>').join('')+(kinds.size?'<button class="clear" data-kind="">'+L('Quitar filtros','Clear filters')+'</button>':'')+'</div></div>'}
$('sort').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('sift' in b.dataset){sifting=!sifting;render();return $('sort').querySelector('[data-sift]').focus()}index=b.dataset.by;render()}
// Chapters: every document, by story or by period, for the whole family or one line
// The year someone was active: their own dates, or else those of their closest dated relatives
const active=i=>{const seen=new Set([i]);let ring=[i];while(ring.length){const ys=ring.map(j=>year(j,'birth')?year(j,'birth')+30:year(j,'death')?year(j,'death')-20:est[j]?est[j]+30:0).filter(Boolean);if(ys.length)return d3.median(ys);ring=ring.flatMap(j=>[...mates[j],...sibs[j],...up[j],...down[j]]).filter(j=>!seen.has(j)&&seen.add(j))}return 0}
const lived=d=>/book|portrait|web/.test(d.kind)||!d.year?d.people.length?active(d.people[0]):d.year||0:d.year
const storyLine=d=>SETS.find(s=>s.id===d.set)?.line??-1,inFam=d=>fam<0||storyLine(d)===fam||d.people.some(i=>lineOf(i)===fam)
// What was happening in the world: dated facts tied to families, stories and documents
const WORLD=bundle?.world||{facts:[],contexts:{},sets:{},maps:{},shapes:{}},GLOBE='<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5"/><path d="M2.500 10h15M10 2.500c5 5 5 10 0 15M10 2.500c-5 5-5 10 0 15"/></svg>'
const factLines=f=>WORLD.contexts[f.c].lines,factHue=f=>'var(--l'+(fam>=0&&factLines(f).includes(fam)?fam:factLines(f)[0])+')',factText=f=>f.e.map(p=>say2(p.t)).join(' '),era=WORLD.facts.map((f,i)=>i).sort((a,b)=>WORLD.facts[a].o-WORLD.facts[b].o)
const factRow=(i,mark)=>{const f=WORLD.facts[i];return '<button class="fact" data-fact="'+i+'"><time>'+f.y+'</time><span>'+esc(say2(f.t))+'</span>'+(mark?GLOBE:'<i class="dot" style="background:'+factHue(f)+'"></i>')+'</button>'}
function chapters(){
 const split=(c,ds,fs)=>({...c,docs:ds.filter(d=>d.images.length),more:ds.filter(d=>!d.images.length).sort((a,b)=>(a.year||9999)-(b.year||9999)),facts:fs})
 if(index==='age')return [[1,1500,L('Edad Media','Middle Ages')],[1500,1700,L('Siglos XVI y XVII','16th and 17th centuries')],[1700,1800,L('Siglo XVIII','18th century')],[1800,1900,L('Siglo XIX','19th century')],[1900,1920,'1900–1919'],[1920,1940,'1920–1939'],[1940,1960,'1940–1959'],[1960,3000,L('De 1960 a hoy','1960 to today')],[0,1,L('Sin fecha','No date')]].map(([a,b,name])=>split({id:'y'+a,line:-1,name},DOCS.filter(d=>{const y=lived(d);return y>=a&&y<b&&inFam(d)&&okKind(d)}).sort((x,y)=>lived(x)-lived(y)),era.filter(i=>{const f=WORLD.facts[i];return f.y>=a&&f.y<b&&(fam<0||factLines(f).includes(fam))})))
 return STORIES.map(s=>{const all=[...s.docs,...s.more].filter(inFam),ys=s.docs.map(d=>d.year).filter(Boolean),a=Math.min(...ys)-6,b=Math.max(...ys)+6
  return split({...s,name:say2(s.title),about:say2(s.text)},all.filter(okKind),era.filter(i=>{const f=WORLD.facts[i];return (WORLD.sets[s.id]||[]).includes(f.c)&&factLines(f).includes(s.line)&&f.y>=a&&f.y<=b}))})}
const row=d=>'<button class="paper '+d.kind+'" data-doc="'+d.id+'">'+(d.images.length?'<img loading="lazy" alt="" src="'+thumb(d)+'">':'<i>'+host(d)[0].toUpperCase()+'</i>')+'<span><small>'+[d.kind==='book'&&d.year?L('Libro de ','Book from ')+d.year:d.year||'',d.images.length?'':host(d)].filter(Boolean).join(' · ')+'</small><b>'+esc(titleOf(d))+'</b><span class="say">'+esc((textOf(d)||'').replace(/(?:, | )?\(?https?:\/\/[^\s]+?(\)?)(?=[.,;:]*(?:\s|$))/g,''))+'</span>'+(d.people.length?'<small class="with">'+d.people.slice(0,3).map(i=>'<i class="dot" style="background:'+col(i)+'"></i>'+name(i)).join(' ')+(d.people.length>3?' +'+(d.people.length-3):'')+'</small>':'')+'</span></button>'
// Periods and types have no text of their own: say who appears most
const cast=ds=>{const n=d3.rollup(ds.flatMap(d=>d.people),v=>v.length,i=>i),top=[...n].sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>plain(x[0]));return top.length?(n.size>3?L('Con ','With ')+top.join(', ')+L(' y ',' and ')+(n.size-3)+L(' más.',' more.'):L('Con ','With ')+top.join(', ')+'.'):''}
function drawIndex(show){
 const all=chapters().filter(c=>c.docs.length||c.more.length||index==='age'&&!kinds.size&&c.facts.length),n=all.reduce((a,c)=>a+c.docs.length+c.more.length,0);let at=null
 // In a story the historical dates sit between its papers; in a period they open it
 const inside=c=>{const fs=c.facts,rows=index==='set'?[...c.docs.map(d=>[d.year||9999,1,row(d)]),...fs.map(i=>[WORLD.facts[i].y,0,factRow(i,1)])].sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]).join(''):c.docs.map(row).join('')
  return (index==='age'&&fs.length?'<div class="world"><h4>'+L('Qué pasaba en el mundo','What was happening in the world')+'</h4>'+fs.map(i=>factRow(i)).join('')+'</div>':'')+(rows?'<div class="papers">'+rows+'</div>':'')+(c.more.length?c.docs.length?'<details class="webs"'+(c.id===show?' open':'')+'><summary>'+c.more.length+L(' enlaces a páginas y archivos',' links to pages and archives')+'</summary><div class="papers">'+c.more.map(row).join('')+'</div></details>':'<div class="papers">'+c.more.map(row).join('')+'</div>':'')}
 $('shelf').innerHTML='<div>'+sieve()+'<h2 class="big">'+(fam<0?L('Historias de la familia','Family stories'):esc(lines[fam].name))+'</h2><p class="lead">'+(n?n+L(' fuentes, ',' sources, ')+all.reduce((a,c)=>a+c.docs.length,0)+L(' con imagen',' with images')+(kinds.size?': '+[...kinds].map(k=>KINDS[k]().toLowerCase()).join(', '):'')+'.':L('No hay documentos de ese tipo en esta familia.','This family has no documents of that type.'))+'</p><div class="chaps">'+all.map(c=>{const head=index==='set'&&fam<0&&c.line!==at?'<h3 style="--c:'+tint(c)+'">'+esc(c.line<0?L('Por aclarar','Still unclear'):lines[c.line].name)+'</h3>':'';at=c.line
  return head+'<details class="chap" id="ch-'+c.id+'" style="--c:'+tint(c)+'"'+(c.id===show?' open':'')+'><summary><span class="mini">'+(c.docs.length?covers(c).slice(0,3).reverse().map(d=>'<img loading="lazy" alt="" src="'+thumb(d)+'">').join(''):'<i>www</i>')+'</span><span class="tx"><b>'+esc(c.name)+'</b>'+'<em>'+esc(c.about||cast([...c.docs,...c.more]))+'</em>'+'<small>'+[c.docs.length?papers(c.docs.length):'',index==='set'?span(c.docs):'',c.more.length?c.more.length+(c.more.length===1?L(' enlace',' link'):L(' enlaces',' links')):'',c.facts.length?c.facts.length+(c.facts.length===1?L(' hecho histórico',' historical date'):L(' hechos históricos',' historical dates')):''].filter(Boolean).join(' · ')+'</small></span></summary><div class="in">'+inside(c)+'</div></details>'}).join('')+'</div></div>'
 $('shelf').scrollTop=0;if(show)$('ch-'+show)?.scrollIntoView({block:'start'});else if(!still)move('.chap',{opacity:[0,1],y:[22,0]},{duration:.5,delay:M.stagger(.03),ease:[.2,.8,.2,1]})}
// Document viewer
let looking=null,around=[],came=null
const kin=i=>'<button class="kin" data-i="'+i+'"><i class="dot" style="background:'+col(i)+'"></i><span>'+name(i)+'<small>'+[rel(i),dates(i)].filter(Boolean).join(' · ')+'</small></span></button>'
function look(d,set,from){
 const v=$('viewer'),fresh=v.hidden;v.classList.remove('tale');dated=null;if(fresh)came=document.activeElement;looking=d;if(set)around=set;v.hidden=false
 v.innerHTML='<button class="x" data-v="x" aria-label="'+L('Cerrar','Close')+'">×</button>'+(around.length>1?'<span class="nth">'+(around.indexOf(d)+1)+L(' de ',' of ')+around.length+'</span>'+'<button class="x prev" data-v="-1" aria-label="'+L('Anterior','Previous')+'">←</button><button class="x next" data-v="1" aria-label="'+L('Siguiente','Next')+'">→</button>':'')+'<div class="sheetpic">'+(d.images.length?d.images.map(f=>'<img alt="'+attr(titleOf(d))+'" src="'+asset('docs/'+f[0])+'" width="'+f[1]+'" height="'+f[2]+'">').join(''):'<div class="note"><b>'+esc(titleOf(d))+'</b><small>'+host(d)+'</small></div>')+'</div><div class="about"><small>'+KINDS[d.kind]()+(d.year?' · '+d.year:'')+'</small><h2>'+esc(titleOf(d))+'</h2><p>'+linked(textOf(d)||'')+'</p>'+(SETS.find(s=>s.id===d.set)?.docs.includes(d)?'<button class="see" data-v="set">'+L('Más de «','More of “')+esc(say2(SETS.find(s=>s.id===d.set).title))+L('»','”')+'</button>':'')+(d.credit?'<p><small>'+esc(d.credit)+'</small></p>':'')+(d.url?'<a class="go" target="_blank" rel="noopener noreferrer" href="'+attr(d.url)+'">'+L('Abrir la fuente','Open the source')+' ↗</a>':'')+(d.people.length?'<h3>'+L('Quién aparece','Who it concerns')+'</h3>'+d.people.map(kin).join(''):'')+(fs=>fs.length?'<h3>'+L('Qué pasaba entonces','What was happening then')+'</h3>'+fs.map(i=>factRow(i,1)).join(''):'')(era.filter(i=>WORLD.contexts[WORLD.facts[i].c].docs.includes(d.id)))+'</div>'
 v.querySelector('.x').focus({preventScroll:true})
 if(!still){if(fresh)move(v,{opacity:[0,1]},{duration:.25});const p=v.querySelector('.sheetpic'),r=p.getBoundingClientRect();move(p,from?{x:[from.x+from.width/2-r.x-r.width/2,0],y:[from.y+from.height/2-r.y-r.height/2,0],scale:[Math.max(.08,from.width/r.width),1]}:{opacity:[0,1],x:[30,0]},{type:'spring',stiffness:230,damping:28})}}
// A historical date: what happened, our family then, its papers and its sources
let dated=null
function tale(i){
 const v=$('viewer'),f=WORLD.facts[i],c=WORLD.contexts[f.c],own=era.filter(j=>j!==i&&WORLD.facts[j].c===f.c),ds=c.docs.map(k=>DOCS.find(d=>d.id===k)).filter(Boolean);if(v.hidden)came=document.activeElement;looking=null;dated=i;v.hidden=false;v.classList.add('tale')
 v.innerHTML='<button class="x" data-v="x" aria-label="'+L('Cerrar','Close')+'">×</button><div class="about"><small>'+f.y+'</small><h2>'+esc(say2(f.t))+'</h2><p>'+esc(factText(f))+'</p><div class="ours" style="--c:'+factHue(f)+'"><h3>'+L('En nuestra familia','In our family')+'</h3><p>'+c.family.map(p=>esc(say2(p.t))).join(' ')+'</p></div><button class="see" data-v="map">'+L('Ver en el mapa','See it on the map')+'</button>'
  +(ds.length?'<h3>'+L('Documentos de ese momento','Documents from that time')+'</h3><div class="papers">'+ds.map(row).join('')+'</div>':'')+(c.people.length?'<h3>'+L('En el árbol','In the tree')+'</h3>'+c.people.map(kin).join(''):'')
  +(own.length?'<h3>'+L('Antes y después de esta fecha','Before and after this date')+'</h3>'+own.map(j=>factRow(j)).join(''):'')+'<h3>'+L('La historia completa','The whole story')+'</h3><p>'+esc(say2(c.text))+'</p><h3>'+L('Fuentes','Sources')+'</h3><ul class="from">'+c.sources.map(([n,u])=>'<li>'+(u?'<a target="_blank" rel="noopener noreferrer" href="'+attr(u)+'">'+esc(say2(n))+' ↗</a>':esc(say2(n)))+'</li>').join('')+'</ul></div>'
 v.scrollTop=0;v.querySelector('.about').scrollTop=0;v.querySelector('.x').focus({preventScroll:true})}
function unlook(){$('viewer').hidden=true;$('viewer').classList.remove('tale');looking=dated=null;came?.focus?.({preventScroll:true})}
$('viewer').onclick=e=>{const b=e.target.closest('[data-v],[data-i],[data-fact],[data-doc]');if(!b){if(e.target===$('viewer'))unlook();return}
 if(b.dataset.i){unlook();return open(+b.dataset.i,true)}
 if(b.dataset.fact)return tale(+b.dataset.fact)
 if(b.dataset.doc)return look(DOCS.find(d=>d.id===b.dataset.doc),WORLD.contexts[WORLD.facts[dated].c].docs.map(k=>DOCS.find(d=>d.id===k)).filter(Boolean))
 if(b.dataset.v==='map'){const i=dated;unlook();shut();$('sheet').classList.remove('open');tab='Map';render();return atlasMap.geo(i)}
 if(b.dataset.v==='set'){const id=looking.set;unlook();$('sheet').classList.remove('open');chosen=-1;tab='Documents';index='set';fam=-1;kinds.clear();mode=last.Documents='index';drawn='';history.replaceState(null,'','#indice');render();return drawIndex(id)}
 if(b.dataset.v==='x')return unlook();look(around[(around.indexOf(looking)+ +b.dataset.v+around.length)%around.length])}
// A sideways swipe turns to the next document
{let x=0,y=0;$('viewer').addEventListener('touchstart',e=>{x=e.touches.length>1?NaN:e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});$('viewer').addEventListener('touchend',e=>{const a=e.changedTouches[0].clientX-x,b=e.changedTouches[0].clientY-y;if(Math.abs(a)>70&&Math.abs(a)>2.5*Math.abs(b)&&around.length>1&&(window.visualViewport?.scale||1)<1.05)look(around[(around.indexOf(looking)+(a<0?1:-1)+around.length)%around.length])})}
window.atlasDocs={all:DOCS,of:docsOf,life:i=>lifeOf(i),open:i=>bloom(i)}
// Life events, each with its document when there is one from that year
const when=t=>{const [y,m,d]=t.split('-');return [d&&+d,m&&MONTHS(lang)[m-1],y].filter(Boolean).join(' ')}
function lifeOf(i){
 const m=who(i),out=[],put=(date,text,place)=>{if(date)out.push({date,text,place})}
 put(m.birth,L('Nacimiento','Birth'),m.birthplace);put(m.death,L('Fallecimiento','Death'),m.deathplace)
 for(const e of bundle?.life||[])if(e.people.includes(i))put(e.date,e.text,e.place)
 for(const [y,p,place,title] of events)if(p===i&&!/^(Birth|Death|Nace|Fallece|Muere)/.test(title)){const t=tr(title),own=t.match(/^\d{4}-\d\d-\d\d(?= · )/);put(own?own[0]:''+y,own?t.slice(13).split(' · ')[0]:t,place)}
 for(const c of down[i])if(who(c).birth)put(who(c).birth,L('Nace ','Birth of ')+plain(c),who(c).birthplace)
 return out.sort((a,b)=>a.date.localeCompare(b.date)).map(e=>({...e,doc:docsOf[i].find(d=>d.images.length&&d.year===+e.date.slice(0,4)&&d.kind!=='book')}))}
// Dated moments: dated documents first, then every other dated event
let telling=true
function stories(){
 const out=DOCS.filter(d=>d.year&&/letter|gazette|record/.test(d.kind)).map(d=>({date:''+d.year,text:titleOf(d),more:textOf(d),people:d.people,doc:d})),
  add=(date,text,place,ps)=>{const y=date.slice(0,4);if(!out.some(o=>o.date.slice(0,4)===y&&o.people.some(i=>ps.includes(i))&&(o.doc||o.text===text)))out.push({date,text,place,people:ps})}
 for(const e of bundle?.life||[])add(e.date,e.text,e.place,e.people)
 for(const [y,i,place,title] of events)if(i<N){const parts=tr(title).replace(/^\d{4}-\d\d-\d\d · /,'').split(' · ');if(parts.length>1&&/^\d{1,2} (de )?\p{L}+$|^\p{L}+ \d{1,2}$/u.test(parts[0]))parts.push(parts.shift());const [text,...more]=parts;if(!/^(Nace|Nacimiento|Birth|Born)/.test(text)){add(''+y,text,tr(place||''),[i]);const o=out[out.length-1];if(o.text===text&&more.length)o.more=more.join(' · ')}}
 return out.sort((a,b)=>a.date.localeCompare(b.date))}
const TIMES=()=>[['years',L('Toda la familia','Whole family')],['walk',L('Camino','Path')],['lives',L('Vidas','Lives')]]
document.querySelector('main').addEventListener('click',e=>{const t=e.target.closest('[data-tell]')?.dataset.tell;if(!t||t==='lives')return;telling=true;mode=last.Timeline=t;drawn='';render()})
const HINT={bubbles:()=>L('Cuanto más grande el círculo, más documentos. Pulsa uno para abrirlos.','The bigger the circle, the more documents. Press one to open them.'),index:()=>'',years:()=>'',fan:()=>L('Color más intenso: mejor documentado. «?» es un antepasado por descubrir.','Stronger colour: better documented. “?” is an ancestor still to find.'),tree:()=>L('Línea directa. Cada «+» guarda a hermanos y otras ramas.','Direct line. Each “+” holds siblings and other branches.'),walk:()=>''}
function chrome(){
 const listed=mode==='index',pick=tab==='Timeline'?TIMES():docModes.includes(mode)?[['bubbles',L('Por persona','By person')],['index',L('Historias','Stories')]]:[['fan',L('Abanico','Fan')],['tree',L('Árbol','Tree')]]
 $('modes').innerHTML=pick.map(([k,t])=>'<button data-mode="'+k+'" aria-pressed="'+(k===mode)+'">'+t+'</button>').join('')
 const filter=listed||mode==='years',line=filter?fam:mode==='walk'?lineOf(route.at(-1)):mode==='tree'||mode==='bubbles'?hotLine:-2
 $('legend').innerHTML=(mode==='tree'?'<button data-line="-1" aria-pressed="'+(line===-1&&everyone())+'">'+L('Toda la familia','Whole family')+'</button>':'')+(filter?'<button data-line="-1" aria-pressed="'+(fam<0)+'">'+L('Todas','All')+'</button>':'')+lines.map((l,n)=>'<button data-line="'+n+'" aria-pressed="'+(n===line)+'"><i class="dot" style="background:var(--l'+n+')"></i>'+esc(l.name)+'</button>').join('')
 {const g=$('legend'),b=g.querySelector('[aria-pressed=true]');if(b)g.scrollLeft=b.offsetLeft-(g.clientWidth-b.offsetWidth)/2}
 $('who').placeholder=docModes.includes(mode)?L('Persona o documento','Person or document'):mode==='years'?L('Persona o momento','Person or moment'):L('Buscar persona','Find a person');$('who').setAttribute('aria-label',$('who').placeholder);$('replay').hidden=$('unfold').hidden=mode!=='tree';$('replay').textContent='▶ '+(small()?L('Origen','Replay'):L('Desde el origen','From the start'));$('skip').textContent=L('Saltar','Skip');$('unfold').textContent=!everyone()?L('Abrir todo','Open all'):L('Línea directa','Direct line');$('z-fit').textContent=L('Encajar','Fit');$('z-in').ariaLabel=L('Acercar','Zoom in');$('z-out').ariaLabel=L('Alejar','Zoom out')
 $('hint').textContent=HINT[mode]();const w=timeModes.includes(mode)||mode==='index';$('walk').hidden=!timeModes.includes(mode);$('shelf').hidden=mode!=='index';$('web').style.display=mode==='bubbles'?'':'none';$('canvas').hidden=$('zoomer').hidden=w
 document.querySelector('#fan').style.display=mode==='fan'?'':'none';world.hidden=mode!=='tree';$('ages').hidden=mode!=='tree'
 $('intro').hidden=mode!=='fan'}
// What the map shows: births, deaths, dated moments and journeys, each at a known place
function geography(){
 const U=50,at=new Map(),spots=[],facts=[],seen=new Set(),far=new Set(COUNTRIES.map(c=>c[0]))
 const spot=n=>{if(!places[n])return -1;if(!at.has(n)){const [x,y]=places[n];at.set(n,spots.length);spots.push([n,Math.round(x*U),Math.round(-Math.log(Math.tan(Math.PI/4+y*Math.PI/360))*180/Math.PI*U),far.has(n)])}return at.get(n)}
 const add=(y,i,place,text)=>{const p=place?spot(place):-1,k=[y,i,p,text.slice(0,7)].join();if(p<0||seen.has(k))return;seen.add(k);facts.push([y,i,p,text])}
 people.forEach((_,i)=>{const m=who(i);add(year(i,'birth'),i,m.birthplace,L('Nace','Born'));add(year(i,'death'),i,m.deathplace,L('Muere','Dies'))})
 for(const e of bundle?.events||[])add(+e.year,e.person,e.place,tr(e.title));for(const e of bundle?.life||[])for(const i of e.people)add(+e.date.slice(0,4),i,e.place,e.text)
 for(const j of journeys)for(const s of j.stops)add(s.year,j.person,s.place,s.text)
 return {places:spots,facts:facts.sort((a,b)=>a[0]-b[0]),people:people.map((_,i)=>[plain(i),'','',lineOf(i)]),journeys:journeys.map(j=>[j.person,j.stops.filter(s=>places[s.place]).map(s=>[s.year,spot(s.place),s.text])]).filter(j=>j[1].length),lines:lines.map(l=>l.name),
  world:WORLD.facts.length?{maps:WORLD.maps,shapes:WORLD.shapes,facts:era.map(i=>{const f=WORLD.facts[i],c=WORLD.contexts[f.c],two=a=>a&&say2(a);return {...f,id:i,t:two(f.t),e:factText(f),lines:c.lines,papers:c.docs.length,place:[two(f.place[0]),f.place[1],f.place[2]],arrows:(f.arrows||[]).map(a=>({...a,t:two(a.t)})),towns:(f.towns||[]).map(([n,x,y])=>[two(n),x,y])}}),say:say2}:null}}
let atlasMap=null
const base=render
render=function(){
 document.body.classList.add('framed');const staged=tab==='Tree'||tab==='Documents'||tab==='Timeline'&&telling;document.body.classList.toggle('explore',staged);base()
 $('tell-bar')?.remove();if(tab==='Timeline'&&!telling)document.querySelector('main').insertAdjacentHTML('afterbegin','<div class="tell" id="tell-bar">'+TIMES().map(([k,t])=>'<button data-tell="'+k+'" aria-pressed="'+(k==='lives')+'">'+t+'</button>').join('')+'</div>')
 $('tip').classList.remove('on');if(tab==='Map'&&!document.body.classList.contains('mapping')&&$('sheet').classList.contains('open'))shut();document.body.classList.toggle('mapping',tab==='Map');if(tab==='Map'&&$('atlas')?.lang!==lang){$('atlas')?.remove();$('stage').insertAdjacentHTML('afterend','<div id="atlas" lang="'+lang+'"><div></div></div>');atlasMap=AtlasMap($('atlas').firstChild,{person:i=>open(i),story:tale,data:geography(),L})}
 if(!staged){drawn='';return}
 if(tabOf(mode)!==tab){if(film)film();mode=last[tab];chosen=-1;hotLine=-1;drawn='';$('sheet').classList.remove('open');history.replaceState(null,'','#'+HASH[mode])}
 if(focusId===3&&chosen<0)focusId=0
 chrome();const now=mode+lang+root+(mode==='tree'?[treeState.line,treeState.open.size,treeState.wide===true]:mode==='walk'?route:mode==='years'?[fam,oldFirst]:mode==='index'?[fam,index,sifting,...kinds]:'');if(now===drawn)return
 const same=drawn.startsWith(mode);drawn=now
 $('stage').classList.remove('bloom','own-line');zoomer.translateExtent([[-Infinity,-Infinity],[Infinity,Infinity]]);crumbs();$('mini').hidden=true;$('names').innerHTML=''
 if(mode==='walk')drawWalk()
 else if(mode==='years')drawYears()
 else if(mode==='bubbles')drawBubbles()
 else if(mode==='index')drawIndex()
 else if(mode==='fan')drawFan()
 else{if(!same||drawn.slice(4,6)!==lang){for(const m of [cards,caps,folds,wires]){for(const el of m.values())el.remove();m.clear()}}
  drawTree();chrome();frame(same?700:0)}
 light();own()}
function change(m){if(film)film();if(m==='lives'){telling=false;shut();$('sheet').classList.remove('open');return render()}if(m===mode)return;hotLine=-1;mode=m;last[tabOf(m)]=m;chosen=-1;shut();$('sheet').classList.remove('open');history.replaceState(null,'','#'+HASH[m]);if(!still)M.animate($('canvas'),{opacity:[0,1]},{duration:.5});render()}
for(const id of ['q','year','layer','branch','depth'])$(id).oninput=()=>render()
$('modes').onclick=e=>{const m=e.target.dataset.mode;if(m)change(m)}
$('legend').onclick=e=>{const b=e.target.closest('[data-line]');if(!b)return;const n=+b.dataset.line
 const mine=people.map((_,i)=>i).filter(i=>lineOf(i)===n&&(routes[i]||mode==='bubbles')&&i)
 if(mode==='years'||mode==='index'){fam=n===fam?-1:n;return render()}
 if(mode==='walk'){const end=mine.sort((a,b)=>far[b]-far[a])[0];route=through(end);return render()}
 const zoomIn=()=>{const pts=(n<0?[]:mine).map(i=>spots.get(i)).filter(Boolean);if(!pts.length)return;const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);show([Math.min(...xs)-110,Math.min(...ys)-110,Math.max(...xs)+110,Math.max(...ys)+110],1300)}
 // Whole family means everybody: every generation and every folded group
 if(mode==='tree'&&n<0){shut();hotLine=-1;treeState.line=-1;treeState.open=new Set(people.keys());treeState.wide=true;drawn='';render();own();return show(box,900,1.05)}
 shut();wilt();if(mode==='tree'||mode==='bubbles'){hotLine=n===hotLine?-1:n;own();chrome();return hotLine<0?show(box,1100,1.05):zoomIn()}
 if(root){root=0;render();setTimeout(zoomIn,1700)}else zoomIn()}
const touch=matchMedia('(pointer:coarse)').matches,press=e=>{const sort=e.target.closest('[data-kind]'),past=e.target.closest('[data-fact]')
 if(past)return tale(+past.dataset.fact)
 if(sort){const k=sort.dataset.kind;if(!k)kinds.clear();else if(!kinds.delete(k))kinds.add(k);render();return document.querySelector('.sieve [data-kind="'+k+'"],.sieve button')?.focus()}
 const doc=e.target.closest('[data-doc]'),sign=e.target.closest('[data-open]');if(sign)return open(+sign.dataset.open)
 if(doc){const d=DOCS.find(d=>d.id===doc.dataset.doc);return look(d,mode==='bubbles'?docsOf[bloomed]:mode==='years'?moments().filter(o=>o.doc).map(o=>o.doc):mode==='walk'?docsOf[route[+doc.closest('.step').dataset.k]].filter(d=>d.images.length&&d.kind!=='book'):mode==='index'?[...e.target.closest('.chap').querySelectorAll('[data-doc]')].map(b=>DOCS.find(d=>d.id===b.dataset.doc)):[d],doc.getBoundingClientRect())}
 if(mode==='bubbles'){const b=e.target.closest('.bub');shut();if(b&&+b.dataset.i!==bloomed)return bloom(+b.dataset.i);if(bloomed>=0){wilt();show(box,900,1.1)}return}
 const t=e.target.closest('[data-i]'),u=e.target.closest('[data-up]');
 // Far away, a finger covers many people: the first touch comes closer, the next one opens the card
 if(touch&&(mode==='tree'&&scale<.27||mode==='fan'&&t&&t.dataset.t!==''+root&&(document.querySelector('#fan .lbl[data-t="'+t.dataset.t+'"]')?.dataset.f||20)*scale<6)){shut();const p=d3.pointer(e,$('canvas')),[x,y]=d3.zoomTransform($('canvas')).invert(p);let near=t?+t.dataset.i:-1
  if(mode==='tree')near=[...spots].sort((a,b)=>Math.hypot(a[1][0]-x,a[1][1]-y)-Math.hypot(b[1][0]-x,b[1][1]-y))[0][0];const s=spots.get(near),r=mode==='tree'?330:Math.min(270,s[2]*1.3);return show([s[0]-r,s[1]-r,s[0]+r,s[1]+r],900,mode==='tree'?.7:4)}
 const f=e.target.closest('[data-fold],[data-shut]');if(f)return spread(f)
 if(u)return toggleParents(+u.dataset.up);if(t)open(+t.dataset.i,small());else shut()}
$('canvas').addEventListener('click',e=>{$('tip').classList.remove('on');press(e)});$('canvas').addEventListener('pointermove',e=>{const c=e.pointerType==='mouse'&&!e.buttons&&!film&&(mode==='tree'?scale<.4:mode==='bubbles'?bloomed<0:scale<.7)&&e.target.closest('[data-i]'),tip=$('tip');tip.classList.toggle('on',!!c);if(!c)return
 const r=$('stage').getBoundingClientRect(),i=+c.dataset.i;tip.textContent=mode==='tree'&&stacks.has(i)?stacks.get(i).title+' · '+stacks.get(i).all.length+L(' personas. Pulsa para verlas',' people. Press to see them'):plain(i)+(dates(i)?' · '+dates(i):'');tip.style.transform='translate('+Math.min(e.clientX-r.left+14,r.width-tip.offsetWidth-8)+'px,'+(e.clientY-r.top+18)+'px)'})
$('canvas').addEventListener('pointerleave',()=>$('tip').classList.remove('on'));$('shelf').onclick=press;for(const id of ['fan','web'])$(id).addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();press(e)}})
$('walk').onclick=e=>{if(e.target.closest('[data-flip]')){oldFirst=!oldFirst;return render()}const t=e.target.closest('[data-turn]');if(!t)return press(e);const k=+t.dataset.k;route=[...route.slice(0,k),...best(+t.dataset.turn)];drawn=mode+lang+root+route;chrome();drawWalk(k)}
$('sheet').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='shut')return shut();if(b.id==='tell'){$('sheet').classList.remove('peek');return go(chosen)}if(b.dataset.doc)return look(DOCS.find(d=>d.id===b.dataset.doc),docsOf[chosen],b.getBoundingClientRect());if(b.dataset.part){part=b.dataset.part;return panel(chosen)}if(b.dataset.i)return open(+b.dataset.i,true)
 const i=chosen,to=m=>{tab=tabOf(m);telling=true;mode=last[tab]=m;chosen=-1;$('sheet').classList.remove('open');drawn='';history.replaceState(null,'','#'+HASH[m])}
 if(b.dataset.do==='walk'){const w=through(i);route=[...w.slice(0,-1),...best(i)];to('walk');render();drawWalk(w.length-1)}
 if(b.dataset.do==='docs'){shut();$('sheet').classList.remove('open');tab='Documents';last.Documents=mode='bubbles';drawn='';history.replaceState(null,'','#documentos');render();return bloom(i)}
 if(b.dataset.do==='fan'){root=i===root?0:i;to('fan');render()}
 if(b.dataset.do==='tree'){to('tree');focusId=i;hotLine=-1;if(!cards.size||treeState.line!==-1){treeState.line=-1;treeState.open=new Set(people.keys())}render();setTimeout(()=>open(i,true),still?0:500)}}
$('who').oninput=()=>{const q=norm($('who').value.trim());$('hits').innerHTML=q.length<2?'':people.map((_,i)=>i).filter(i=>q.split(/\s+/).every(w=>norm(plain(i)).includes(w))).slice(0,14).map(i=>'<button data-i="'+i+'"><i class="dot" style="background:'+col(i)+'"></i><span>'+name(i)+'<small>'+[rel(i),dates(i)].filter(Boolean).join(' · ')+'</small></span></button>').join('')+(docModes.includes(mode)?DOCS.filter(d=>q.split(/\s+/).every(w=>norm(titleOf(d)).includes(w))).slice(0,10).map(d=>'<button data-doc="'+d.id+'"><i class="dot" style="background:var(--ink);border-radius:3px"></i><span>'+esc(titleOf(d))+'<small>'+KINDS[d.kind]()+'</small></span></button>').join(''):mode==='years'?moments().map((o,k)=>[o,k]).filter(([o])=>q.split(/\s+/).every(w=>norm(o.text+' '+(o.place||'')).includes(w))).slice(0,12).map(([o,k])=>'<button data-step="'+k+'"><i class="dot" style="background:var(--ink);border-radius:3px"></i><span>'+esc(o.text)+'<small>'+when(o.date)+'</small></span></button>').join(''):'')||'<small style="padding:12px">'+L('No hay nadie con ese nombre.','Nobody has that name.')+'</small>'}
$('hits').onclick=e=>{const j=e.target.closest('[data-step]');if(j){$('who').value='';$('hits').innerHTML='';return document.querySelectorAll('.step')[+j.dataset.step].scrollIntoView({block:'center',behavior:'instant'})}const o=e.target.closest('[data-doc]');if(o){const d=DOCS.find(d=>d.id===o.dataset.doc);$('who').value='';$('hits').innerHTML='';return look(d,[d])}const b=e.target.closest('[data-i]');if(!b)return;const i=+b.dataset.i;$('who').value='';$('hits').innerHTML='';if(mode==='bubbles'&&docsOf[i].length)return bloom(i);if(mode==='fan'&&!spots.has(i)){if(root&&routes[i]){root=0;render()}else{change('tree');return setTimeout(()=>open(i,true),400)}}open(i,true)}
$('replay').onclick=play;$('skip').onclick=()=>film?.()
for(const k of ['pointerdown','wheel'])$('canvas').addEventListener(k,()=>film?.(),{capture:true,passive:true})
$('unfold').onclick=()=>{shut();hotLine=-1;const all=everyone();if(all){treeState.wide=undefined;render()}else setAllOpen(!all)};$('z-in').onclick=()=>stage.transition().duration(still?0:280).call(zoomer.scaleBy,1.5);$('z-out').onclick=()=>stage.transition().duration(still?0:280).call(zoomer.scaleBy,1/1.5);$('z-fit').onclick=()=>{wilt();shut();hotLine=-1;own();chrome();show(box,900,1.1)}
addEventListener('keydown',e=>{if(looking){if(e.key==='Escape')return unlook();const k={ArrowLeft:-1,ArrowRight:1}[e.key];if(k&&around.length>1)look(around[(around.indexOf(looking)+k+around.length)%around.length]);return}
 if(e.key==='Escape'){film?.();if(bloomed>=0&&chosen<0){wilt();show(box,900,1.1)}shut();$('hits').innerHTML=''}});let later;addEventListener('resize',()=>{clearTimeout(later);later=setTimeout(()=>{if((tab==='Tree'||mode==='bubbles'&&bloomed<0)&&chosen<0&&!film)show(box,0,1.1)},200)})
addEventListener('hashchange',()=>{const m=START[location.hash];if(m){tab=tabOf(m);telling=true;if(m===mode)render();else change(m)}})
// First visit: the whole tree and its film. After that the fan opens first.
let newcomer=false;try{newcomer=!still&&!location.hash&&!localStorage.getItem('atlas-seen');localStorage.setItem('atlas-seen','1')}catch{}
if(newcomer)mode=last.Tree='tree'
tab=tabOf(mode)
render();if(newcomer)play()
{const put=(a,b)=>$('intro').innerHTML='<p><strong>'+a+'</strong> '+L('personas','people')+' · <strong>'+b+'</strong> '+L('generaciones','generations')+'</p>';if(still||mode!=='fan')put(N,oldestGen);else M.animate(0,1,{duration:2,ease:[.2,.8,.2,1],onUpdate:k=>put(Math.round(N*k),Math.round(oldestGen*k))})}
}
