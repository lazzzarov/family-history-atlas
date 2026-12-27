// The family map: pale land, one ring per place, a list of places and journeys. Drawn on canvas, moved with D3.
// Its data comes from the page, so a copy for some families only ever shows their places.
window.AtlasMap=function(root,{person=()=>{},data:A,L=es=>es}={}){
const NOW=new Date().getFullYear(),css=getComputedStyle(document.documentElement),tone=k=>[...A.lines.keys(),'x'].map(n=>css.getPropertyValue('--'+k+n).trim()),INK=tone('l'),DEEP=tone('d'),shade=(c,l)=>c[l<0?c.length-1:l],calm=matchMedia('(prefers-reduced-motion:reduce)').matches
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),hue=l=>shade(INK,l)
root.classList.add('am');root.innerHTML='<canvas></canvas><div class="pins"></div><div class="top" role="group" aria-label="'+L('Filtros','Filters')+'"></div><div class="zoom"><button data-z="1.9" aria-label="'+L('Acercar','Zoom in')+'">+</button><button data-z=".53" aria-label="'+L('Alejar','Zoom out')+'">−</button><button data-z="0" aria-label="'+L('Ver todo','See all')+'"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 2H2v5M13 2h5v5M7 18H2v-5M13 18h5v-5"/></svg></button></div><section class="sheet"><button class="grab" aria-label="'+L('Abrir o cerrar la ficha','Open or close the panel')+'"></button><div class="body" style="display:contents"></div></section>'
const $=s=>root.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d'),pins=$('.pins'),sheet=$('.sheet')
const people=n=>n===1?L(' persona',' person'):L(' personas',' people'),land=LAND.map(([b,d])=>[b,new Path2D(d)])
const AREAS={Mundo:[-4700,-3300,2900,2500],España:[-520,-2520,240,-2010],Rumanía:[1080,-2850,1470,-2520],Cuba:[-4350,-1420,-3250,-520],Chile:[-3720,1560,-3380,2120],Israel:[1650,-1980,1860,-1740]}
let t=d3.zoomIdentity,w=0,h=0,line=-1,year=NOW,place=-1,cluster=null,only=-1,trip=null,open=false,kinds=[],drawn='',frame=0
const steps=[1200,1400,1600,1700,1800,1850,...d3.range(1870,2030,10)],step=y=>steps.findIndex((s,i)=>y<(steps[i+1]||9999))
const wide=()=>w>=760,low=()=>wide()?0:open?sheet.offsetHeight:peek(),peek=()=>trip?204:176
const inLine=i=>line<0||A.people[i][3]===line
const facts=()=>A.facts.filter(f=>(!f[0]||f[0]<=year)&&(only>=0?f[1]===only:inLine(f[1])))
function paint(){frame=0;const dpr=Math.min(devicePixelRatio||1,2.5);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h)
 const [x0,y0]=t.invert([0,0]),[x1,y1]=t.invert([w,h]);ctx.setTransform(dpr*t.k,0,0,dpr*t.k,dpr*t.x,dpr*t.y)
 ctx.fillStyle='#f4f2e8';ctx.strokeStyle='#c3c4b2';ctx.lineWidth=.9/t.k;ctx.lineJoin='round'
 for(const [b,p] of land)if(b[2]>x0&&b[0]<x1&&b[3]>y0&&b[1]<y1){ctx.fill(p);ctx.stroke(p)}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.textAlign='center';ctx.font='500 13px Inter,system-ui,sans-serif';ctx.fillStyle='#8a8d7c'
 const taken=[];for(const [n,x,y,rank] of [...COUNTRIES].sort((a,b)=>a[3]-b[3]))if(t.k>.045*2**(rank-1)){const [a,b]=t.apply([x,y]),m=ctx.measureText(n).width/2+8;if(a<0||a>w||b<0||b>h||taken.some(q=>Math.abs(q[0]-a)<q[2]+m&&Math.abs(q[1]-b)<20))continue;taken.push([a,b,m]);ctx.fillText(n,a,b)}
 if(trip||only<0&&line<0&&place<0&&!cluster)for(const [n,j] of A.journeys.entries()){if(trip&&trip.n!==n)continue
  const s=j[1].filter(x=>x[0]<=year);ctx.strokeStyle=shade(DEEP,A.people[j[0]][3]);ctx.lineWidth=trip?3:1.6;ctx.globalAlpha=trip?1:.4;ctx.lineCap='round'
  for(let i=1;i<(trip?trip.at+1:s.length);i++){const [,a,b]=A.places[s[i-1][1]],[,c,d]=A.places[s[i][1]],[p,q]=t.apply([a,b]),[u,v]=t.apply([c,d]);ctx.beginPath();ctx.moveTo(p,q);ctx.quadraticCurveTo((p+u)/2,(q+v)/2-Math.hypot(u-p,v-q)*.2,u,v);ctx.stroke()}ctx.globalAlpha=1}
 for(const e of pins.children){const [a,b]=t.apply([+e.dataset.x,+e.dataset.y]);e.style.transform='translate('+a.toFixed(1)+'px,'+b.toFixed(1)+'px)';e.style.visibility=a<-60||a>w+60||b<-60||b>h+60?'hidden':''}}
// Pins closer than a fingertip join into one; they separate as you get closer.
function group(){const q=2**(Math.round(Math.log2(t.k)*3)/3),by=d3.group(facts(),f=>f[2]),key=[q,line,year,only,place,trip&&trip.n+'.'+trip.at,cluster].join();if(key===drawn)return;drawn=key
 const pts=[...by].map(([i,fs])=>({i:[i],fs,x:A.places[i][1],y:A.places[i][2],n:new Set(fs.map(f=>f[1])).size})).sort((a,b)=>b.n-a.n)
 const stops=trip&&new Set(A.journeys[trip.n][1].slice(0,trip.at+1).map(s=>s[1])),out=[]
 for(const p of trip?pts.filter(p=>stops.has(p.i[0])):pts){const c=!trip&&out.find(o=>Math.hypot(o.x-p.x,o.y-p.y)*q<40);if(c){c.i.push(...p.i);c.fs=c.fs.concat(p.fs)}else out.push(p)}
 kinds=out;const boxes=out.map(o=>[o.x*q-19,o.y*q-19,o.x*q+19,o.y*q+19])
 pins.innerHTML=out.map((o,k)=>{const ps=[...new Set(o.fs.map(f=>f[1]))],n=ps.length,many=o.i.length>1||n>1,r=many?Math.min(21,14+Math.sqrt(n)*1.1):9,cs=d3.rollups(ps,v=>v.length,i=>A.people[i][3]).sort((a,b)=>b[1]-a[1]);let a=0
  const ring='conic-gradient('+cs.map(([l,c])=>hue(l)+' '+a/n*360+'deg '+(a+=c)/n*360+'deg').join()+')',nm=o.i.length>1?A.places[o.i[0]][0]+L(' y ',' and ')+(o.i.length-1)+L(' más',' more'):A.places[o.i[0]][0],len=nm.length*7.1
  const side=[[o.x*q+r+4,o.y*q-9,o.x*q+r+6+len,o.y*q+9],[o.x*q-r-6-len,o.y*q-9,o.x*q-r-4,o.y*q+9]].findIndex(b=>!boxes.some((c,j)=>j!==k&&b[0]<c[2]&&b[2]>c[0]&&b[1]<c[3]&&b[3]>c[1]))
  if(side>=0)boxes.push(side?[o.x*q-r-6-len,o.y*q-9,o.x*q-r-4,o.y*q+9]:[o.x*q+r+4,o.y*q-9,o.x*q+r+6+len,o.y*q+9])
  return '<button class="pin'+(many?'':' one')+(o.i.length===1&&A.places[o.i[0]][3]?' wide':'')+(o.i.length===1&&o.i[0]===place?' on':'')+'" data-k="'+k+'" data-x="'+o.x+'" data-y="'+o.y+'" style="--r:'+r+'px" aria-label="'+esc(nm)+', '+n+people(n)+'"><i style="width:'+2*r+'px;height:'+2*r+'px;background:'+ring+'"><b>'+n+'</b></i>'+(side>=0?'<span'+(side?' class="l"':'')+'>'+esc(nm)+'</span>':'')+'</button>'}).join('')}
const draw=()=>{group();frame||=requestAnimationFrame(paint)}
const zoom=d3.zoom().scaleExtent([.03,4]).translateExtent([[-6400,-4400],[3100,3400]]).on('zoom',e=>{t=e.transform;draw()}).on('start',e=>{if(e.sourceEvent&&open&&!wide()&&!trip)lift(false)})
const stage=d3.select(canvas).call(zoom)
pins.addEventListener('wheel',e=>{e.preventDefault();canvas.dispatchEvent(new WheelEvent('wheel',e))},{passive:false})
let aim=null;function fly(b,max=1.1,ms=900){aim=[b,max];if(!w)return;const L=wide()?392:30,R=wide()?80:30,T=74,B=low()+34,k=Math.max(.03,Math.min(max,(w-L-R)/Math.max(1,b[2]-b[0]),Math.max(60,h-T-B)/Math.max(1,b[3]-b[1]))),z=d3.zoomIdentity.translate(L+(w-L-R)/2-k*(b[0]+b[2])/2,T+Math.max(60,h-T-B)/2-k*(b[1]+b[3])/2).scale(k)
 ;(ms&&!calm?stage.transition().duration(ms).ease(d3.easeCubicInOut):stage).call(zoom.transform,z)}
const hull=is=>{const p=is.map(i=>A.places[i]);return [d3.min(p,q=>q[1]),d3.min(p,q=>q[2]),d3.max(p,q=>q[1]),d3.max(p,q=>q[2])]}
function lift(on){open=on;sheet.style.translate=on?'0 0':'0 '+(sheet.offsetHeight-peek())+'px';root.style.setProperty('--low',(wide()?0:on?Math.min(sheet.offsetHeight,h-190):peek())+'px')}
const who=(f,where)=>'<button data-who="'+f[1]+'"><span class="y">'+(f[0]||L('s. f.','n. d.'))+'</span><i class="dot" style="--c:'+hue(A.people[f[1]][3])+'"></i><span>'+esc(A.people[f[1]][0])+'<small>'+esc(f[3])+(where?' · '+esc(A.places[f[2]][0]):'')+'</small></span></button>'
function bars(){const at0=place>=0?[place]:cluster,fs=A.facts.filter(f=>f[0]&&(!at0||at0.includes(f[2]))&&(only>=0?f[1]===only:inLine(f[1]))),n=steps.map((_,i)=>fs.filter(f=>step(f[0])===i).length),m=Math.max(1,...n),at=step(year)
 return '<div class="time"><div class="bars" role="slider" tabindex="0" aria-label="'+L('Año','Year')+'" aria-valuemin="0" aria-valuemax="'+(steps.length-1)+'" aria-valuenow="'+at+'" aria-valuetext="'+L('Hasta ','Until ')+Math.min(NOW,steps[at+1]||NOW)+'">'+n.map((c,i)=>'<i class="'+(i<=at?'in':'')+'" style="height:'+(c/m*100)+'%"></i>').join('')+'</div><div class="ends"><span>1200</span><b>'+(year>=2020?L('Todas las épocas','All periods'):L('Hasta ','Until ')+year)+'</b><span>'+L('hoy','today')+'</span></div></div>'}
function body(){const B=$('.body'),fs=facts();let s
 if(trip){const j=A.journeys[trip.n],x=j[1][trip.at];s='<div class="head"><div><h2>'+esc(A.people[j[0]][0])+'</h2><small>'+L('Parada ','Stop ')+(trip.at+1)+L(' de ',' of ')+j[1].length+'</small></div><button class="round" data-do="back" aria-label="'+L('Cerrar el viaje','Close the journey')+'">×</button></div><div class="steps" style="--c:'+hue(A.people[j[0]][3])+'">'+j[1].map((_,i)=>'<i class="'+(i<=trip.at?'in':'')+'"></i>').join('')+'</div><div class="trip"><button class="round" data-step="-1" aria-label="'+L('Parada anterior','Previous stop')+'"'+(trip.at?'':' disabled style="opacity:.35"')+'>←</button><p><b>'+x[0]+' · '+esc(A.places[x[1]][0])+'</b>'+esc(x[2])+'</p><button class="round" data-step="1" aria-label="'+L('Parada siguiente','Next stop')+'"'+(trip.at<j[1].length-1?'':' disabled style="opacity:.35"')+'>→</button></div><div class="list">'+j[1].map((q,i)=>'<button data-stop="'+i+'"'+(i===trip.at?' aria-current="step"':'')+'><span class="y">'+q[0]+'</span><span>'+esc(A.places[q[1]][0])+'<small>'+esc(q[2])+'</small></span></button>').join('')+'</div>'}
 else{const at=place>=0?[place]:cluster,here=at?fs.filter(f=>at.includes(f[2])):fs,np=new Set(here.map(f=>f[1])).size,pl=new Set(here.map(f=>f[2])).size
  s='<div class="head"><div><h2>'+esc(place>=0?A.places[place][0]:cluster?A.places[cluster[0]][0]+L(' y alrededores',' and nearby'):only>=0?A.people[only][0]:line>=0?A.lines[line]:L('La familia en el mapa','The family on the map'))+'</h2><small>'+(place>=0?np+people(np)+(A.places[place][3]?L(' · solo se conoce el país',' · only the country is known'):''):pl+(pl===1?L(' lugar',' place'):L(' lugares',' places'))+' · '+np+people(np))+'</small></div>'+(at||only>=0?'<button class="round" data-do="back" aria-label="'+L('Volver al mapa','Back to the map')+'">×</button>':'')+'</div>'
  s+=bars()+'<div class="list">'
  if(at)s+=here.map(f=>who(f,cluster)).join('')||'<p>'+L('Nada antes de ','Nothing before ')+year+'.</p>'
  else if(only>=0)s+=here.map(f=>who(f,1)).join('')
  else{s+='<div class="go">'+Object.keys(AREAS).filter(k=>k==='Mundo'||A.places.some(p=>p[1]>=AREAS[k][0]&&p[1]<=AREAS[k][2]&&p[2]>=AREAS[k][1]&&p[2]<=AREAS[k][3])).map(k=>'<button data-area="'+k+'">'+L(k,{Mundo:'World',España:'Spain',Rumanía:'Romania'}[k]||k)+'</button>').join('')+'</div>'+(A.journeys.length?'<h3>'+L('Seguir un viaje','Follow a journey')+'</h3><div class="go">'+A.journeys.map((j,n)=>'<button data-trip="'+n+'">'+esc(A.people[j[0]][0])+'</button>').join('')+'</div>':'')+'<h3>'+L('Lugares','Places')+'</h3>'+d3.rollups(fs,v=>[new Set(v.map(f=>f[1])).size,d3.extent(v.filter(f=>f[0]),f=>f[0])],f=>f[2]).sort((a,b)=>b[1][0]-a[1][0]).map(([i,[n,[a,b]]])=>'<button data-place="'+i+'"><span>'+esc(A.places[i][0])+'<small>'+(a?a===b?a:a+'–'+b:L('sin fecha','no date'))+'</small></span><b>'+n+'</b></button>').join('')}
  s+='<p><small>'+L('Contornos: Natural Earth, dominio público. La posición de los pueblos es aproximada.','Outlines: Natural Earth, public domain. Village positions are approximate.')+'</small></p></div>'}
 B.innerHTML=s;const l=B.querySelector('.bars');if(l){const set=x=>{const r=l.getBoundingClientRect(),i=Math.max(0,Math.min(steps.length-1,Math.floor((x-r.left)/r.width*steps.length)));pick(i)}
  const pick=i=>{const y=i===steps.length-1?NOW:steps[i+1]-1;if(y!==year){year=y;draw();for(const [n,e] of [...l.children].entries())e.className=n<=i?'in':'';l.nextSibling.children[1].textContent=y>=2020?L('Todas las épocas','All periods'):L('Hasta ','Until ')+y}}
  l.onpointerdown=e=>{l.setPointerCapture(e.pointerId);set(e.clientX);l.onpointermove=m=>set(m.clientX)};l.onpointerup=l.onpointercancel=()=>{l.onpointermove=null;body()}
  l.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();pick(Math.max(0,Math.min(steps.length-1,step(year)+d)));body();$('.bars').focus()}}}}
function chips(){$('.top').innerHTML='<button class="chip" data-line="-1" aria-pressed="'+(line<0&&only<0)+'">'+L('Todos','All')+'</button>'+A.lines.map((n,i)=>'<button class="chip" data-line="'+i+'" aria-pressed="'+(line===i)+'"><i class="dot" style="--c:'+hue(i)+'"></i>'+esc(n)+'</button>').join('')}
const all=()=>{chips();body();draw()}
const view=()=>{const p=[...new Set(facts().map(f=>f[2]))];if(line<0&&only<0)return AREAS.Mundo;return p.length?hull(p):AREAS.Mundo}
const api={
 place(i){place=i;cluster=null;trip=null;all();lift(true);const p=A.places[i];fly([p[1]-60,p[2]-60,p[1]+60,p[2]+60],Math.max(.8,t.k))},
 person(i){only=i;line=-1;place=-1;cluster=null;trip=null;year=NOW;all();lift(false);fly(view(),.6)},
 area(k){place=-1;cluster=null;trip=null;all();lift(false);fly(AREAS[k])},
 trip(n,at=0){trip={n,at};only=line=place=-1;cluster=null;year=NOW;all();lift(false);const s=A.journeys[n][1],b=hull([s[Math.max(0,at-1)][1],s[at][1]]);fly([b[0]-80,b[1]-80,b[2]+80,b[3]+80],.7,at?1100:800)},
 home(){line=only=place=-1;cluster=trip=null;year=NOW;all();lift(false);fly(AREAS.Mundo)}}
root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset
 if(D.z)return +D.z?stage.transition().duration(calm?0:260).call(zoom.scaleBy,+D.z):fly(view())
 if(D.line!=null){line=+D.line;only=place=-1;cluster=trip=null;all();lift(false);return fly(view(),.7)}
 if(D.k!=null){const o=kinds[+D.k];if(o.i.length===1)return api.place(o.i[0]);const b=hull(o.i);if(t.k<2.6&&Math.max(b[2]-b[0],b[3]-b[1])>6){if(wide()||open){place=-1;cluster=o.i;body()}return fly([b[0]-14,b[1]-14,b[2]+14,b[3]+14],3)}place=-1;cluster=o.i;all();return lift(true)}
 if(D.place)return api.place(+D.place);if(D.area)return api.area(D.area);if(D.trip)return api.trip(+D.trip);if(D.step)return api.trip(trip.n,trip.at+ +D.step)
 if(D.stop)return api.trip(trip.n,+D.stop);if(D.who)return person(+D.who,api);if(D.do==='back'){if(place>=0||cluster){place=-1;cluster=null;all();return lift(false)}return api.home()}})
// The sheet follows the finger
{const g=$('.grab');let y0=0,from=0,moved=0;g.onpointerdown=e=>{g.setPointerCapture(e.pointerId);y0=e.clientY;from=open?0:sheet.offsetHeight-peek();moved=0;root.classList.add('moving')}
 g.onpointermove=e=>{if(!g.hasPointerCapture(e.pointerId))return;moved=e.clientY-y0;sheet.style.translate='0 '+Math.max(0,Math.min(sheet.offsetHeight-peek(),from+moved))+'px'}
 g.onpointerup=g.onpointercancel=()=>{root.classList.remove('moving');lift(Math.abs(moved)<6?!open:moved<0)};g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();lift(!open)}}}
const size=new ResizeObserver(()=>{const nw=root.clientWidth,nh=root.clientHeight;if(!nw||!nh||nw===w&&nh===h)return;const first=!w;w=nw;h=nh;const dpr=Math.min(devicePixelRatio||1,2.5);canvas.width=w*dpr;canvas.height=h*dpr;zoom.extent([[0,0],[w,h]]);lift(open);if(first)fly(...(aim||[AREAS.Mundo,1.1]),0);draw()});size.observe(root)
all();return api}
