// Fan chart, classic tree and family path for the published site.
// Loaded after index.html's own script and shares its people, links and lines.
// Uses D3 (zoom, arcs) and Motion (springs, staggered entrances), both kept in vendor/.
{
const M=window.Motion,still=matchMedia('(prefers-reduced-motion:reduce)').matches
const L=(es,en)=>lang==='es'?es:en
const move=(el,to,how)=>still?M.animate(el,to,{duration:0}):M.animate(el,to,how)
const N=people.length,list=()=>Array.from({length:N},()=>[]),up=list(),down=list(),mates=list(),sibs=list(),proof={}
const put=(m,a,b)=>{if(a!==b&&!m[a].includes(b))m[a].push(b)}
for(const e of links){const [a,b,s]=e,k=kind(e);if(k==='parent'){put(up,a,b);put(down,b,a);proof[a+'-'+b]=s}else{const m=k==='spouse'?mates:sibs;put(m,a,b);put(m,b,a)}}
up.forEach((ps,c)=>{if(ps[1]!=null){put(mates,ps[0],ps[1]);put(mates,ps[1],ps[0])}for(const p of ps)for(const o of down[p])put(sibs,c,o)})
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
const deep=new Map(),depth=i=>{if(!deep.has(i))deep.set(i,1+Math.max(-1,...up[i].map(depth)));return deep.get(i)}
const best=i=>{const p=[...up[i]].sort((a,b)=>depth(b)-depth(a))[0];return p==null?[i]:[i,...best(p)]}
const through=i=>{const find=(a,t)=>{if(a===i)return t;for(const p of up[a]){const r=find(p,[...t,p]);if(r)return r}};return find(0,[0])}
const attr=s=>esc(s).replaceAll('"','&quot;')

document.body.insertAdjacentHTML('beforeend','<div id="stage"><div id="ages"></div><div id="canvas"><svg id="fan" role="group"><g></g></svg><div id="world"><svg></svg></div></div><div id="walk" hidden></div><div id="intro"></div><div class="pill" id="modes"></div><div class="pill" id="find"><input id="who" type="search" autocomplete="off"></div><div id="hits"></div><p id="hint"></p><div id="tip"></div><div id="film"><div></div><button id="skip"></button></div><div class="pill" id="legend"></div><div class="pill" id="zoomer"><button id="replay"></button><button id="unfold"></button><button id="z-out">−</button><button id="z-fit"></button><button id="z-in">+</button></div></div><aside id="sheet"></aside>')
document.querySelector('header').after($('stage'))
let mode=({'#abanico':'fan','#arbol':'tree','#camino':'walk'})[location.hash]||'fan',root=0,chosen=-1,spots=new Map(),box,route=best(0),drawn='',rowsAt=[],ageTags=[],scale=1,painted=1,settle=0,hotLine=-1,film=null
const ROWH=182
treeState.line=-1;treeState.open=new Set(people.keys())
const g=d3.select('#fan g'),stage=d3.select('#canvas'),world=$('world')
const zoomer=d3.zoom().scaleExtent([.015,14]).on('zoom',e=>{const t=e.transform,el=mode==='fan'?$('fan'):world;scale=t.k
 // While moving, the drawing is one layer the graphics card slides around; it is redrawn sharp when it stops or the size changes a lot.
 if(t.k>painted*2.2||t.k<painted/2.2||!settle){el.classList.remove('moving');painted=t.k;requestAnimationFrame(()=>settle&&el.classList.add('moving'))}
 clearTimeout(settle);settle=setTimeout(()=>{settle=0;painted=scale;el.classList.remove('moving');if(mode==='fan')sharpen()},160)
 el.style.transform='translate('+t.x+'px,'+t.y+'px) scale('+t.k+')'
 if(mode==='tree'){world.classList.toggle('tiny',t.k<.27);const every=Math.ceil(26/((ROWH)*t.k));ageTags.forEach((s,j)=>{const y=t.y+rowsAt[j][0]*t.k-11,on=(rowsAt.length-1-j)%every===0&&y>-30&&y<innerHeight;s.style.visibility=on?'':'hidden';if(on)s.style.transform='translateY('+y.toFixed(1)+'px)'})}})
stage.call(zoomer).on('dblclick.zoom',null)
// Names appear only once they are large enough to read
let waiting=false
function sharpen(){if(waiting)return;waiting=true;requestAnimationFrame(()=>{waiting=false;for(const x of document.querySelectorAll('.lbl'))x.classList.toggle('far',x.dataset.f*scale<4.6)})}
const area=()=>[$('canvas').clientWidth,$('canvas').clientHeight],small=()=>innerWidth<=850
function show(b,ms=800,max=5){const [w,h]=area(),top=small()?118:66,low=small()?170:mode==='tree'?116:92,k=Math.max(.015,Math.min(max,(w-40)/(b[2]-b[0]),(h-top-low)/(b[3]-b[1])))
 const t=d3.zoomIdentity.translate(w/2-k*(b[0]+b[2])/2,top+(h-top-low)/2-k*(b[1]+b[3])/2).scale(k);(ms&&!still?stage.transition().duration(ms).ease(d3.easeCubicInOut):stage).call(zoomer.transform,t)}

// Splits a name so that it fills its box
function fit(text,w,h,extra,max){let top;for(let n=1;n<=3;n++){const aim=text.length/n,ls=[''];for(const x of text.split(' ')){if(ls.at(-1)&&ls.length<n&&(ls.at(-1)+x).length>aim+1)ls.push(x);else ls[ls.length-1]+=(ls.at(-1)?' ':'')+x}
 const f=Math.min(max,w/(Math.max(...ls.map(x=>x.length))*.5),h/((ls.length+(extra?.85:0))*1.12));if(!top||f>top.f)top={f,ls}}return top}
function label(x,y,turn,text,sub,w,h,max,key,ring){const {f,ls}=fit(text,w,h,sub,max),n=ls.length+(sub?.85:0),lh=f*1.1
 return '<g class="lbl" data-t="'+key+'" data-r="'+ring+'" data-f="'+f.toFixed(2)+'" transform="translate('+x+' '+y+') rotate('+turn+')" text-anchor="middle">'+ls.map((t,j)=>'<text style="font-size:'+f.toFixed(2)+'px" y="'+((j-n/2+.78)*lh).toFixed(2)+'">'+esc(t)+'</text>').join('')+(sub?'<text class="y" style="font-size:'+(f*.68).toFixed(2)+'px" y="'+((ls.length-n/2+.6)*lh).toFixed(2)+'">'+sub+'</text>':'')+'</g>'}

function drawFan(){
 const make=(i,n)=>{const t={i,n,up:i<0?[]:up[i].slice(0,2).map(p=>make(p,n+1))};if(i>=0&&n<5)while(t.up.length<2)t.up.push({i:-1,n:n+1,up:[],w:1});t.w??=Math.max(1,t.up.reduce((s,x)=>s+x.w,0));return t}
 const R=[86];for(let n=0;n<40;n++)R.push(R.at(-1)+128*.957**n)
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
 cell.filter(d=>d.i>=0).attr('data-i',d=>d.i).attr('tabindex',0).attr('role','button').attr('aria-label',d=>plain(d.i)).attr('fill',d=>col(d.i)).attr('fill-opacity',d=>d.fade)
 // The fan opens ring by ring from the centre
 if(still)cell.attr('d',d=>arc(d.shape))
 else cell.attr('d',d=>arc({...d.shape,startAngle:d.m,endAngle:d.m})).attr('opacity',0).transition().delay(d=>d.n*70).duration(780).ease(d3.easeCubicOut).attr('opacity',1)
  .attrTween('d',d=>k=>arc({innerRadius:86+(d.shape.innerRadius-86)*(.55+.45*k),outerRadius:86+(d.shape.outerRadius-86)*(.55+.45*k),startAngle:d.m+(d.shape.startAngle-d.m)*k,endAngle:d.m+(d.shape.endAngle-d.m)*k}))
  .on('end',function(){this.removeAttribute('opacity')})
 g.node().insertAdjacentHTML('beforeend','<circle class="cell" r="80" data-i="'+root+'" data-t="'+root+'" fill="'+col(root)+'" role="button" tabindex="0" aria-label="'+attr(plain(root))+'"/>'+label(0,0,0,plain(root),dates(root),128,90,21,root,0)+text.join(''))
 if(!still)d3.selectAll('.lbl').style('opacity',0).transition().delay(function(){return 380+this.dataset.r*70}).duration(500).style('opacity',1).on('end',function(){this.style.opacity=''})
 box=[-100,-100,100,90];for(const c of cells){if(c.i<0)continue;for(const a of [c.shape.startAngle,c.m,c.shape.endAngle]){const x=c.shape.outerRadius*Math.sin(a),y=-c.shape.outerRadius*Math.cos(a);box=[Math.min(box[0],x),Math.min(box[1],y),Math.max(box[2],x),Math.max(box[3],y)]}}
 const near=R[Math.min(depth(root),small()?3:6)]
 show(box,0);sharpen();setTimeout(()=>mode==='fan'&&chosen<0&&show([-near,-near,near,near*.32],1500),still?0:1500)}

// Classic tree: index.html decides who is shown and where; this draws and animates it.
const cards=new Map(),caps=new Map(),wires=new Map()
function drawTree(anchor){
 const v=branchView(people.map((_,i)=>i),links),shown=new Set(v.shown),r=relations(v.shown,links.filter(e=>shown.has(e[0])&&shown.has(e[1])))
 const {levels,rows,x}=arrange(v.shown,r),left=Math.min(...x.values())-120,pos=new Map(),high=ROWH
 rows.forEach((ids,j)=>ids.forEach(i=>pos.set(i,[Math.round(x.get(i)-left),j*high+80])))
 rowsAt=levels.map((n,j)=>[j*high+80,generation(n)]);$('ages').innerHTML=rowsAt.map(a=>'<span>'+a[1]+'</span>').join('');ageTags=[...$('ages').children];spots=new Map([...pos].map(([i,[a,b]])=>[i,[a,b,430]]))
 box=[0,0,Math.max(...[...pos.values()].map(p=>p[0]))+120,rows.length*high-20]
 world.style.width=box[2]+'px';world.style.height=box[3]+'px'
 const fresh=[],keep=(map,key,make)=>{let el=map.get(key);if(!el){el=make();map.set(key,el);fresh.push(el)}return el}
 const old=new Map([...cards].map(([i,el])=>[i,[el.offsetLeft,el.offsetTop]]))
 for(const [map,has] of [[cards,i=>pos.has(i)],[caps,i=>v.toggles.has(i)]])for(const [i,el] of map)if(!has(i)){el.remove();map.delete(i)}
 const first=!cards.size
 for(const [i,[a,b]] of pos){
  const el=keep(cards,i,()=>{const b=document.createElement('button');b.dataset.id=b.dataset.i=i;world.append(b);return b})
  el.className='node '+who(i).status+(i===focusId?' active':'');el.style.cssText='left:'+(a-NODE_W/2)+'px;top:'+(b-NODE_H/2)+'px;--c:'+col(i)
  el.innerHTML='<i>'+letters(i)+'</i><span>'+name(i)+'<small>'+dates(i)+'</small></span>'
  const was=old.get(i);if(was&&!still&&pos.size<90&&(was[0]!==a-NODE_W/2||was[1]!==b-NODE_H/2))move(el,{x:[was[0]-a+NODE_W/2-(anchor?.dx||0),0],y:[was[1]-b+NODE_H/2-(anchor?.dy||0),0]},{duration:.55,ease:[.2,.8,.2,1]}).then(()=>el.style.opacity='')
 }
 for(const [i,on] of v.toggles){const [a,b]=pos.get(i),el=keep(caps,i,()=>{const b=document.createElement('button');b.dataset.up=i;world.append(b);return b})
  el.className='up';el.style.cssText='left:'+a+'px;top:'+(b-NODE_H/2-27)+'px;--c:'+col(i);el.setAttribute('aria-expanded',on)
  el.textContent=on?'−':'+'+up[i].length;el.title=(on?L('Ocultar a los padres de ','Hide the parents of '):L('Ver a los padres de ','Show the parents of '))+plain(i);el.setAttribute('aria-label',el.title)}
 // Soft curves from each couple to its children
 const want=new Map(),side=(a,b)=>pos.get(a)[1]===pos.get(b)[1]&&Math.abs(pos.get(a)[0]-pos.get(b)[0])<SLOT*1.6
 const curve=(a,b,c,d)=>{const h=(d-b)*.5;return 'M'+a+' '+b+'C'+a+' '+(b+h)+' '+c+' '+(d-h)+' '+c+' '+d}
 for(const [c,ps] of r.parents){const [cx,cy]=pos.get(c),top=cy-NODE_H/2,pair=ps.length===2&&side(...ps)
  if(pair){const s=ps.map(p=>proof[c+'-'+p]).sort((a,b)=>FADE[a]-FADE[b])[0],[p,q]=ps.map(p=>pos.get(p));want.set(c+'<'+ps.join(),[curve((p[0]+q[0])/2,p[1],cx,top),col(ps[0]),s,c,ps])}
  else for(const p of ps){const [px,py]=pos.get(p);want.set(c+'<'+p,[curve(px,py+NODE_H/2,cx,top),col(p),proof[c+'-'+p],c,[p]])}}
 for(const [a,bs] of r.partners)for(const b of bs)if(a<b){const p=pos.get(a),q=pos.get(b),near=side(a,b);want.set(a+'='+b,[near?'M'+p[0]+' '+p[1]+'H'+q[0]:'M'+p[0]+' '+(p[1]+NODE_H/2)+'Q'+(p[0]+q[0])/2+' '+(Math.max(p[1],q[1])+NODE_H/2+34)+' '+q[0]+' '+(q[1]+NODE_H/2),'#d9a5b4','mate',a,[b]])}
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
 return pos}
toggleParents=i=>{
 const a=spots.get(i),t=d3.zoomTransform($('canvas')),group=treeState.groups.get(i),on=group.some(j=>treeState.open.has(j))
 for(const j of group)on?treeState.open.delete(j):treeState.open.add(j)
 const before=cards.get(i),x=before.offsetLeft,y=before.offsetTop
 // The pressed card stays under the finger while its ancestors appear above it
 branchView(people.map((_,i)=>i),links)
 const probe=drawTree(),dx=probe.get(i)[0]-NODE_W/2-x,dy=probe.get(i)[1]-NODE_H/2-y
 stage.call(zoomer.transform,t.translate(-dx,-dy));light()}

function drawWalk(jump){
 const end=route.at(-1),n=route.length-1,title=n?L('De ','From ')+plain(0).split(' ')[0]+L(' a ',' to ')+plain(end):plain(0),grad=route.map((i,k)=>col(i)+' '+(k/Math.max(1,n)*100).toFixed(1)+'%').join(',')
 $('walk').innerHTML='<div><h2 class="big">'+title.split(' ').map(w=>'<span>'+esc(w)+' </span>').join('')+'</h2><p class="lead">'+n+L(' generaciones y unos ',' generations and about ')+Math.round((2000-est[end])/10)*10+L(' años. En cada paso puedes cambiar de rama.',' years. You can change branch at every step.')+'</p><div class="steps"><div id="clock"><b></b><small></small></div><div id="rail" style="--grad:'+grad+'"><i></i><i></i></div>'+route.map((i,k)=>{
  const m=who(i),before=route[k-1],other=before==null?null:up[before].find(x=>x!==i),s=before==null?'':say(proof[before+'-'+i])
  return '<section class="step" data-k="'+k+'" style="--c:'+col(i)+'"><h3><button data-i="'+i+'">'+name(i)+'</button></h3><small>'+[rel(i),s&&L('enlace ','link: ')+s.toLowerCase(),esc(m.birthplace),dates(i)].filter(Boolean).join(' · ')+'</small>'+(story(i)?'<p>'+esc(story(i))+'</p>':'')+(other!=null?'<button class="turn" data-turn="'+other+'" data-k="'+k+'">'+L('Seguir por ','Follow ')+name(other)+' →</button>':'')+'</section>'}).join('')+'</div></div>'
 const steps=[...document.querySelectorAll('.step')],rail=$('rail').lastChild
 let shown=-1,num=0
 const tick=()=>{const mid=innerHeight*.42,k=Math.max(0,steps.findLastIndex(s=>s.getBoundingClientRect().top<mid)),R=$('rail').getBoundingClientRect()
  rail.style.transform='scaleY('+Math.max(0,Math.min(1,(mid-R.top)/R.height))+')'
  if(k===shown)return;shown=k;steps.forEach((s,j)=>s.classList.toggle('now',j===k))
  const i=route[k],y=year(i,'birth'),clock=$('clock'),to=y||est[i],b=clock.firstChild;clock.lastChild.textContent=k?k+L(k>1?' generaciones atrás':' generación atrás',k>1?' generations back':' generation back'):''
  if(!k)b.textContent=L('Hoy','Today');else if(!y)b.textContent=century(to);else if(still||!num)b.textContent=y;else M.animate(num,to,{duration:.6,onUpdate:v=>{if(shown===k)b.textContent=Math.round(v)}})
  num=to;$('walk').style.background='color-mix(in srgb,'+col(i)+' 16%,transparent)'}
 $('walk').onscroll=tick;$('walk').scrollTop=0
 if(!still){move('#walk h2.big span',{opacity:[0,1],filter:['blur(12px)','blur(0px)'],y:[24,0]},{duration:.7,delay:M.stagger(.07)})
  steps.forEach((s,k)=>{if(k!==jump)M.inView(s,()=>{M.animate(s,{opacity:[0,1],x:[46,0]},{duration:.65,ease:[.2,.8,.2,1]})},{root:$('walk'),margin:'0px 0px -8% 0px'})})}
 if(jump!=null)steps[jump]?.scrollIntoView({block:'center',behavior:'instant'});tick()}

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
function own(){const on=mode==='tree'&&hotLine>=0;$('stage').classList.toggle('own-line',on);if(!on)return
 for(const [i,el] of cards)el.classList.toggle('own',lineOf(i)===hotLine);for(const el of wires.values())el.classList.toggle('own',lineOf(+el.dataset.a)===hotLine)}
// Opening film: follows the longest known line from the oldest ancestor down to today, then shows everyone.
function play(){
 if(film)film();shut();chosen=-1;hotLine=-1;focusId=0
 if(mode!=='tree'||treeState.line!==-1||treeState.open.size<N){mode='tree';treeState.line=-1;treeState.open=new Set(people.keys());drawn='';render()}
 light();own();stage.interrupt()
 const line=best(0).reverse(),pts=line.map(i=>spots.get(i)),rowOf=i=>Math.round((spots.get(i)[1]-80)/ROWH),late=[]
 const add=(row,el)=>{(late[row]??=[]).push(el);el.classList.add('wait')}
 for(const [i,el] of cards)add(rowOf(i),el);for(const [i,el] of caps)add(rowOf(i),el);for(const el of wires.values())add(rowOf(+el.dataset.a),el)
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
function go(i,ms=900){const s=spots.get(i);if(!s||mode==='walk')return;const [x,y,r]=s,off=!small()&&chosen>=0?r*.5:0,low=small()&&chosen>=0?r*.9:0;show([x-r+off,y-r*.7+low,x+r+off,y+r*.7+low],ms,mode==='tree'?1.15:5)}

// Person panel
let part='story'
const story=i=>{const bio=i===0?'':lang==='es'&&people[i][4]?ES_BIOS[i]:people[i][4];return [bio,who(i).notes].filter(Boolean).join('\n').replace(/https?:\/\/\S+/g,'').replace(/\n{2,}/g,'\n').trim()}
function sourcesOf(i){const s=who(i).source||'',out=[],add=(t,u)=>{if(!out.some(o=>o[0]===t&&o[1]===u))out.push([t,u])}
 if(/^[A-Za-z]{1,20}$/.test(s))for(const k of s){if(sources[k])add(src(k)[0],sources[k][3]||'')}
 else for(const t of s.split(' · ')){const u=t.match(/https?:\/\/\S+/)?.[0];if(u){const last=out.at(-1);if(last&&!last[1])last[1]=u;else add(new URL(u).host.replace('www.',''),u)}else if(t.trim())add(t.trim(),'')}
 for(const k of people[i][3]||'')if(sources[k]&&!out.some(o=>o[1]===sources[k][3]))add(src(k)[0],sources[k][3]||'')
 for(const u of (who(i).notes.match(/https?:\/\/\S+/g)||[]))if(!out.some(o=>o[1]===u))add(new URL(u).host.replace('www.',''),u)
 return out}
function panel(i,arrive){
 const m=who(i),box=$('sheet'),opened=box.classList.contains('open'),kin=(t,a)=>a.length?'<h3>'+t+'</h3>'+a.map(j=>'<button class="kin" data-i="'+j+'"><i class="dot" style="background:'+col(j)+'"></i><span>'+name(j)+'<small>'+dates(j)+'</small></span></button>').join(''):''
 const way=routes[i]?through(i):null,rows=[[L('Nacimiento','Birth'),m.birth,m.birthplace],[L('Fallecimiento','Death'),m.death,m.deathplace],[L('Certeza','Certainty'),say(m.status)]].map(([a,...b])=>[a,b.filter(Boolean).join(' · ')]).filter(x=>x[1])
 const body={story:()=>'<dl>'+rows.map(x=>'<dt>'+x[0]+'</dt><dd>'+esc(x[1])+'</dd>').join('')+'</dl><p>'+(esc(story(i))||L('Todavía no hay una historia escrita.','No story written yet.'))+'</p>'+(way&&way.length>2?'<div class="path"><strong>'+(routes[i]>1?routes[i]+L(' caminos os unen. Uno de ellos:',' routes connect you. One of them:'):L('Vuestro parentesco','How you are related'))+'</strong><br>'+way.map(name).join(' → ')+'</div>':''),
  family:()=>kin(L('Padres','Parents'),up[i])+kin(L('Parejas','Partners'),mates[i])+kin(L('Hijos','Children'),down[i])+kin(L('Hermanos','Siblings'),sibs[i])||'<p>'+L('Sin parientes registrados.','No relatives recorded.')+'</p>',
  sources:()=>sourcesOf(i).map(([t,u])=>/^https?:/.test(u)?'<a class="src" target="_blank" rel="noopener noreferrer" href="'+attr(u)+'">'+esc(t)+' ↗</a>':'<p>'+esc(t)+'</p>').join('')||'<p>'+L('Relato familiar.','Family memory.')+'</p>'}[part]()
 box.style.setProperty('--c',col(i));box.setAttribute('aria-label',plain(i))
 box.innerHTML='<button id="shut" aria-label="'+L('Cerrar','Close')+'">×</button><div class="who-is"><i>'+letters(i)+'</i><div><h2>'+name(i)+'</h2><small>'+[rel(i),dates(i)].filter(Boolean).join(' · ')+'</small></div></div><div class="acts">'+(routes[i]&&i?'<button data-do="walk">'+L('Recorrer el camino','Walk the path')+'</button>':'')+(up[i].length?'<button data-do="fan">'+(i===root&&root?L('Volver al inicio','Back to the start'):L('Su abanico','Their fan'))+'</button>':'')+'<button data-do="tree">'+L('Ver en el árbol','Show in tree')+'</button></div><div class="tabs" role="tablist">'+[['story',L('Historia','Story')],['family',L('Familia','Family')],['sources',L('Fuentes','Sources')]].map(([k,t])=>'<button role="tab" data-part="'+k+'" aria-selected="'+(k===part)+'">'+t+'</button>').join('')+'</div><div id="facts">'+body+'</div>'
 box.classList.add('open')
 if(!opened)move(box,small()?{y:['105%','0%'],x:'0%'}:{x:['105%','0%'],y:'0%'},{type:'spring',stiffness:260,damping:30})
 if(arrive&&!still)move('#sheet .who-is,#sheet .acts,#sheet .tabs,#facts>*',{opacity:[0,1],y:[16,0]},{duration:.4,delay:M.stagger(.045,{startDelay:opened?0:.12})})}
function shut(){if(!$('sheet').classList.contains('open'))return;chosen=-1;light();const done=()=>{if(chosen<0)$('sheet').classList.remove('open')};move($('sheet'),small()?{y:'105%'}:{x:'105%'},{duration:.25}).then(done)}
function open(i,travel){film?.();if(hotLine>=0){hotLine=-1;own();if(tab==='Tree')chrome()}chosen=i;focusId=i;panel(i,true);if(tab!=='Tree')return
 if(mode==='tree'&&(travel||!cards.has(i))){treeState.seen=null;drawTree()}
 if(mode==='tree')for(const [j,el] of cards)el.classList.toggle('active',j===i)
 light();if(travel)go(i)}
pick=i=>{open(i,true)}

const HINT={fan:()=>L('Color más intenso: mejor documentado. «?» es un antepasado por descubrir.','Stronger colour: better documented. “?” is an ancestor still to find.'),tree:()=>L('Acércate para leer los nombres o pulsa una ficha. Los puntos marcan enlaces sin confirmar.','Zoom in to read names, or press a card. Dotted lines are unproven links.'),walk:()=>''}
function chrome(){
 $('modes').innerHTML=[['fan',L('Abanico','Fan')],['tree',L('Árbol','Tree')],['walk',L('Camino','Path')]].map(([k,t])=>'<button data-mode="'+k+'" aria-pressed="'+(k===mode)+'">'+t+'</button>').join('')
 const line=mode==='tree'?hotLine:-2
 $('legend').innerHTML=lines.map((l,n)=>'<button data-line="'+n+'" aria-pressed="'+(n===line)+'"><i class="dot" style="background:var(--l'+n+')"></i>'+esc(l.name)+'</button>').join('')+(mode==='tree'?'<button data-line="-1" aria-pressed="'+(line===-1)+'">'+L('Toda la familia','Whole family')+'</button>':'')
 $('who').placeholder=L('Buscar persona','Find a person');$('who').setAttribute('aria-label',$('who').placeholder);$('replay').hidden=$('unfold').hidden=mode!=='tree';$('replay').textContent='▶ '+(small()?L('Origen','Replay'):L('Desde el origen','From the start'));$('skip').textContent=L('Saltar','Skip');$('unfold').textContent=treeState.open.size<N?L('Abrir todo','Open all'):L('Plegar','Fold');$('z-fit').textContent=L('Ver todo','See all');$('z-in').ariaLabel=L('Acercar','Zoom in');$('z-out').ariaLabel=L('Alejar','Zoom out')
 $('hint').textContent=HINT[mode]();const w=mode==='walk';$('walk').hidden=!w;$('canvas').hidden=$('zoomer').hidden=w
 document.querySelector('#fan').style.display=mode==='fan'?'':'none';world.hidden=mode!=='tree';$('ages').hidden=mode!=='tree'
 $('intro').hidden=mode!=='fan'}
const base=render
render=function(){
 document.body.classList.add('framed');document.body.classList.toggle('explore',tab==='Tree');base()
 if(tab!=='Tree'){drawn='';return}
 if(focusId===3&&chosen<0)focusId=0
 chrome();const now=mode+lang+root+(mode==='tree'?[treeState.line,treeState.open.size]:mode==='walk'?route:'');if(now===drawn)return
 const same=drawn.startsWith(mode);drawn=now
 if(mode==='walk')drawWalk()
 else if(mode==='fan')drawFan()
 else{if(!same||drawn.slice(4,6)!==lang){for(const m of [cards,caps,wires]){for(const el of m.values())el.remove();m.clear()}}
  drawTree();chrome();frame(same?700:0)}
 light();own()}
function change(m){if(film)film();if(m===mode)return;hotLine=-1;mode=m;chosen=-1;shut();$('sheet').classList.remove('open');history.replaceState(null,'','#'+({fan:'abanico',tree:'arbol',walk:'camino'})[m]);if(!still)M.animate($('canvas'),{opacity:[0,1]},{duration:.5});render()}
for(const id of ['q','year','layer','branch','depth'])$(id).oninput=()=>render()
$('modes').onclick=e=>{const m=e.target.dataset.mode;if(m)change(m)}
$('legend').onclick=e=>{const b=e.target.closest('[data-line]');if(!b)return;const n=+b.dataset.line
 const mine=people.map((_,i)=>i).filter(i=>lineOf(i)===n&&routes[i]&&i)
 if(mode==='walk'){const end=mine.sort((a,b)=>far[b]-far[a])[0];route=through(end);return render()}
 const zoomIn=()=>{const pts=(n<0?[]:mine).map(i=>spots.get(i)).filter(Boolean);if(!pts.length)return;const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);show([Math.min(...xs)-110,Math.min(...ys)-110,Math.max(...xs)+110,Math.max(...ys)+110],1300)}
 shut();if(mode==='tree'){hotLine=n===hotLine?-1:n;own();chrome();return hotLine<0?show(box,1100,1.05):zoomIn()}
 if(root){root=0;render();setTimeout(zoomIn,1700)}else zoomIn()}
const press=e=>{const t=e.target.closest('[data-i]'),u=e.target.closest('[data-up]');if(u)return toggleParents(+u.dataset.up);if(t)open(+t.dataset.i);else shut()}
$('canvas').addEventListener('click',press);$('canvas').addEventListener('pointermove',e=>{const c=e.pointerType==='mouse'&&!e.buttons&&!film&&(mode==='tree'?scale<.4:scale<.7)&&e.target.closest('[data-i]'),tip=$('tip');tip.classList.toggle('on',!!c);if(!c)return
 const r=$('stage').getBoundingClientRect(),i=+c.dataset.i;tip.textContent=plain(i)+(dates(i)?' · '+dates(i):'');tip.style.transform='translate('+Math.min(e.clientX-r.left+14,r.width-tip.offsetWidth-8)+'px,'+(e.clientY-r.top+18)+'px)'})
$('canvas').addEventListener('pointerleave',()=>$('tip').classList.remove('on'));$('fan').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();press(e)}})
$('walk').onclick=e=>{const t=e.target.closest('[data-turn]');if(!t)return press(e);const k=+t.dataset.k;route=[...route.slice(0,k),...best(+t.dataset.turn)];drawn=mode+lang+root+route;drawWalk(k)}
$('sheet').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='shut')return shut();if(b.dataset.part){part=b.dataset.part;return panel(chosen)}if(b.dataset.i)return open(+b.dataset.i,true)
 const i=chosen,to=m=>{tab='Tree';mode=m;chosen=-1;$('sheet').classList.remove('open');drawn='';history.replaceState(null,'','#'+({fan:'abanico',tree:'arbol',walk:'camino'})[m])}
 if(b.dataset.do==='walk'){const w=through(i);route=[...w.slice(0,-1),...best(i)];to('walk');render();drawWalk(w.length-1)}
 if(b.dataset.do==='fan'){root=i===root?0:i;to('fan');render()}
 if(b.dataset.do==='tree'){to('tree');focusId=i;hotLine=-1;if(!cards.size||treeState.line!==-1){treeState.line=-1;treeState.open=new Set(people.keys())}render();setTimeout(()=>open(i,true),still?0:500)}}
$('who').oninput=()=>{const q=norm($('who').value.trim());$('hits').innerHTML=q.length<2?'':people.map((_,i)=>i).filter(i=>q.split(/\s+/).every(w=>norm(plain(i)).includes(w))).slice(0,14).map(i=>'<button data-i="'+i+'"><i class="dot" style="background:'+col(i)+'"></i><span>'+name(i)+'<small>'+[rel(i),dates(i)].filter(Boolean).join(' · ')+'</small></span></button>').join('')||'<small style="padding:12px">'+L('No hay nadie con ese nombre.','Nobody has that name.')+'</small>'}
$('hits').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const i=+b.dataset.i;$('who').value='';$('hits').innerHTML='';if(mode==='fan'&&!spots.has(i)){if(root&&routes[i]){root=0;render()}else{change('tree');return setTimeout(()=>open(i,true),400)}}open(i,true)}
$('replay').onclick=play;$('skip').onclick=()=>film?.()
for(const k of ['pointerdown','wheel'])$('canvas').addEventListener(k,()=>film?.(),{capture:true,passive:true})
$('unfold').onclick=()=>{shut();hotLine=-1;setAllOpen(treeState.open.size<N)};$('z-in').onclick=()=>stage.transition().duration(still?0:280).call(zoomer.scaleBy,1.5);$('z-out').onclick=()=>stage.transition().duration(still?0:280).call(zoomer.scaleBy,1/1.5);$('z-fit').onclick=()=>{hotLine=-1;own();chrome();show(box,900,1.1)}
addEventListener('keydown',e=>{if(e.key==='Escape'){film?.();shut();$('hits').innerHTML=''}});let later;addEventListener('resize',()=>{clearTimeout(later);later=setTimeout(()=>{if(tab==='Tree'&&mode!=='walk'&&chosen<0&&!film)show(box,0,1.1)},200)})
addEventListener('hashchange',()=>{const m=({'#abanico':'fan','#arbol':'tree','#camino':'walk'})[location.hash];if(m){tab='Tree';change(m)}})
// First visit: the whole tree and its film. After that the fan opens first.
let newcomer=false;try{newcomer=!still&&!location.hash&&!localStorage.getItem('atlas-seen');localStorage.setItem('atlas-seen','1')}catch{}
if(newcomer)mode='tree'
render();if(newcomer)play()
{const put=(a,b)=>$('intro').innerHTML='<p><strong>'+a+'</strong> '+L('personas','people')+' · <strong>'+b+'</strong> '+L('generaciones','generations')+'</p>';if(still||mode!=='fan')put(N,oldestGen);else M.animate(0,1,{duration:2,ease:[.2,.8,.2,1],onUpdate:k=>put(Math.round(N*k),Math.round(oldestGen*k))})}
}
