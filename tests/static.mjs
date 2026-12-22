import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {prepare,check} from '../build-static.mjs'
const data=JSON.parse(readFileSync(new URL('../data/family.json',import.meta.url),'utf8'))
check(data)
// Synthetic people keep this test independent of the family.
const person=(name,extra={})=>({name,birth:'',death:'',birthplace:'',deathplace:'',notes:'',source:'',status:'family',generation:0,branch:'',...extra})
const secret={birth:'1990-02-03',birthplace:'SECRETPLACE',notes:'SECRETNOTE',source:'SECRETSOURCE'}
const sample={tree:{members:[person('Living',secret),person('Dead',{birth:'1900',death:'1980',notes:'Kept'}),person('Old',{birth:'1850',notes:'Kept'}),
 person('Undated',{generation:2,notes:'SECRETNOTE'}),person('Listed',{generation:3,notes:'SECRETNOTE'}),person('Famous',{birth:'1944'})],
 edges:[{a:0,b:1,type:'parent',status:'family',source:'SECRETSOURCE'}]},
 places:{},events:[{year:1990,person:0,place:'',title:'SECRETEVENT'},{year:1920,person:1,place:'',title:'Kept'}],
 life:[{people:[0],date:'1990',text:'SECRETLIFE'},{people:[1,0],date:'1920',text:'Kept'}],docs:[{people:[4],title:['SECRETDOC'],images:[]}],
 journeys:[{person:0,stops:[{text:'SECRETTRIP'}]}],lines:[],living:[4],publicFigures:[5]}
const page=prepare(sample,false),text=JSON.stringify(page)
assert(!/SECRET|1990/.test(text),'Living details leaked')
assert(page.readOnly&&page.tree.members[0].name==='Living'&&page.tree.edges.length===1)
assert.equal(page.tree.members[1].notes,'Kept')
assert.equal(page.tree.members[2].birth,'1850')
assert.equal(page.tree.members[5].birth,'1944')
assert.equal(page.events.length,1)
assert.deepEqual([page.life.length,page.life[0].people,page.docs.length],[1,[1],0])
assert(!('living' in page))
assert(JSON.stringify(prepare(sample,true)).includes('SECRETNOTE'))
assert.equal(sample.tree.members[0].birth,'1990-02-03')
// The real data: nobody without a death date may keep a modern birth date unless listed as a public figure.
prepare(data,false).tree.members.forEach((m,i)=>assert(m.death||!m.birth||+m.birth.slice(0,4)<1920||data.publicFigures.includes(i),'Living birth date in public copy'))
console.log('Static data, references and living-person privacy passed')
