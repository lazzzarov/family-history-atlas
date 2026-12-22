import {readFileSync} from "node:fs"
const src=readFileSync(new URL("./index.html",import.meta.url),"utf8").split("<script>")[1].split("</script>")[0]
const setup="const values={q:'',depth:4,year:2026,branch:''},el={}\nconst document={getElementById(id){return el[id]??={value:values[id],checked:false}}}\n"
const checks="function check(x){if(!x)throw Error('assertion failed: '+x)}\ncheck(filter(false,2026,'',4).edges.length===3)\ncheck(filter(true,2026,'',4).edges.length===12)\ncheck(filter(true,2026,'m',4).ids.length===4)\ncheck(filter(true,1939,'',4).ids.length===2)\nfor(let [a,b,s,k] of links)check(people[a][1]+1===people[b][1]&&[...k].every(c=>sources[c]))\nfor(let e of events)check((!e[2]||places[e[2]])&&[...e[4]].every(c=>sources[c]))\n$('raw').value=JSON.stringify({names:people.map(()=>'<b>'),year:2000,city:'Madrid'})\napply();check(name(0)==='&lt;b&gt;')\nfor(tab of ['Tree','Map','Timeline','Documents'])for(let y of [1914,1939,1970,2026])for(let b of ['','p','m'])for(let a of [false,true]){$('layer').checked=a;$('year').value=y;$('branch').value=b;render();check($('view').innerHTML.length>0)}\n"
new Function(setup+src+checks)()
console.log("Passed: evidence links, filters, overlay, 96 view combinations")
const spanish="for(const e of events)if(!ES[e[3]])throw Error('Untranslated event: '+e[3])\nfor(const k in sources)if(ES_SOURCES[k]?.length!==3)throw Error('Untranslated source: '+k)\nif(ES_BIOS.length!==people.length)throw Error('Untranslated profile')\n"
new Function(setup+src+spanish)()
const html=readFileSync(new URL("./index.html",import.meta.url),"utf8")
const dictionary=new Function(setup+src+'return ES')()
const used=[...html.matchAll(/data-[tp]="([^"]+)"/g),...html.matchAll(/\btr\('([^']+)'\)/g)].map(m=>m[1].replaceAll('&amp;','&'))
for(const text of used)if(!dictionary[text])throw Error('Missing Spanish: '+text)
console.log("Passed: Spanish coverage")
