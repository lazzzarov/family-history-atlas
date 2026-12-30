"""Checks the fan, path and branch tree on the real public build: layout, folding, routes and search."""
import subprocess
from os import environ
from sys import argv
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
# With a width (1280 or 390) only that screen is checked, on the build already there, so both can run side by side.
if len(argv)<2:subprocess.run(['node','build-static.mjs'],cwd=root,check=True)
LAYOUT='''()=>{const n=[...document.querySelectorAll('.node')].map(e=>[e.offsetLeft,e.offsetTop]);let clash=0
n.forEach((a,i)=>n.forEach((b,j)=>{if(i<j&&Math.abs(a[0]-b[0])<187&&Math.abs(a[1]-b[1])<94)clash++}));return [n.length,clash]}'''
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=environ.get('CHROMIUM'))
 for width in [int(w) for w in argv[1:]] or (1280,390):
  page=browser.new_page(viewport={'width':width,'height':850},reduced_motion='reduce')
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto((root/'dist/public/index.html').as_uri())
  total=page.evaluate('people.length')
  # Fan: every ancestor of the starting person has a cell, and choosing one opens their profile.
  want=page.evaluate("(()=>{const s=new Set([0]);for(const i of s)if(!bundle.crown.includes(i))for(const e of links)if(kind(e)==='parent'&&e[0]===i)s.add(e[1]);return [...s]})()")
  assert set(want)==set(page.evaluate("[...document.querySelectorAll('.cell')].map(e=>+e.dataset.i)"))
  assert not page.evaluate("[...document.querySelectorAll('#fan path')].filter(e=>/NaN/.test(e.getAttribute('d'))||!e.getAttribute('d')).length")
  for i in want[::9]:
   page.evaluate('i=>pick(i)',i)
   assert page.inner_text('#sheet h2')==page.evaluate('i=>plain(i)',i)
   assert page.locator('.cell.hot').count()>1 or i==0
  page.fill('#who','clara zilberman')
  page.locator('#hits button').first.click()
  assert 'Clara Zilberman (Lessner)' in page.inner_text('#sheet')
  # Path: goes through the chosen person, and switching branch changes the rest.
  # On a phone the person opens as a small card first; reading on shows everything.
  if page.locator('#sheet.peek').count():page.click('#tell')
  assert page.locator('#sheet.peek').count()==0
  page.click('[data-do=walk]')
  assert page.locator('.step h3').all_inner_texts()[-2:]==['Clara Zilberman (Lessner)','Noe Zilberman']
  page.locator('.turn').first.click()
  assert page.locator('.step').count()>5
  assert page.locator('nav button.active').inner_text()=='Cronología'
  page.click('nav button:nth-child(1)');page.click('[data-mode=tree]')
  for line in page.evaluate('[-1,...lines.keys()]'):
   page.evaluate('n=>{setBranch(n);setAllOpen(false)}',line)
   closed,clash=page.evaluate(LAYOUT)
   assert closed and not clash,(width,line,'closed')
   page.evaluate('setAllOpen(true)')
   # Someone with a single partner is drawn beside them, unless that partner had others.
   apart=page.evaluate('''()=>{const at=i=>{const e=document.querySelector(`[data-id="${i}"]`);return e&&[e.offsetLeft,e.offsetTop]}
const mates=new Map();for(const e of links)if(kind(e)==='spouse')for(const [x,y] of [[e[0],e[1]],[e[1],e[0]]])mates.set(x,[...mates.get(x)||[],y])
const row=[...document.querySelectorAll('.node')].map(e=>[e.offsetLeft,e.offsetTop]),out=[]
for(const [i,js] of mates)if(js.length===1&&mates.get(js[0]).length===1&&!links.some(e=>kind(e)==='parent'&&e[0]===i)){const p=at(i),q=at(js[0]);if(p&&q&&row.some(r=>r[1]===p[1]&&r[0]>Math.min(p[0],q[0])&&r[0]<Math.max(p[0],q[0])))out.push(people[i][0])}
return out}''')
   assert not apart,(width,line,apart)
   # Nobody stands between two children of the same couple, except whoever married them.
   mixed=page.evaluate('''()=>{const v=branchView(people.map((_,i)=>i),links),s=new Set(v.shown),r=relations(v.shown,links.filter(e=>s.has(e[0])&&s.has(e[1]))),out=[]
for(const row of arrange(v.shown,r).rows.slice(-2)){const at=new Map();row.forEach((i,k)=>{const f=r.parents.get(i);if(f.length===2){const n=f.join();at.set(n,[...at.get(n)||[],k])}})
 for(const [n,ks] of at)for(let k=ks[0];k<ks.at(-1);k++)if(!ks.includes(k)&&!r.partners.get(row[k]).some(j=>r.parents.get(j).join()===n))out.push(plain(row[k]))}
return out}''')
   assert not mixed,(width,line,mixed)
   opened,clash=page.evaluate(LAYOUT)
   assert opened>=closed and not clash,(width,line,'open')
   assert not page.locator('.stack').count(),'Open all leaves nobody folded'
   if line<0: assert opened==total,'Some people cannot be reached'
   else: assert page.evaluate('n=>lines[n].people.every(i=>document.querySelector(`[data-id="${i}"]`))',line)
   page.evaluate('setAllOpen(false)')
   for i in page.evaluate('[...document.querySelectorAll("[data-up]")].map(e=>+e.dataset.up)'):
    page.evaluate('i=>toggleParents(i)',i)
    assert page.get_attribute(f'[data-up="{i}"]','aria-expanded')=='true'
    # Opening may also fold a large group, so look for the parents instead of counting cards.
    assert page.evaluate('i=>links.some(e=>kind(e)==="parent"&&e[0]===i&&document.querySelector(`[data-id="${e[1]}"]`))',i),(line,i)
    page.evaluate('i=>toggleParents(i)',i)
    assert page.evaluate(LAYOUT)[0]==closed,(line,i)
  # Selecting anyone, however old, must bring their card on screen.
  for i in range(total):
   page.evaluate('i=>{setBranch(0);pick(i)}',i)
   assert page.locator('.node.active').count()==1,i
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  # Year labels on the timeline must not run into each other.
  page.click('#shut')
  page.locator('#nav button').nth(2).click()
  page.click('#modes [data-mode=lives]')
  spots=page.evaluate("[...document.querySelectorAll('.grid b')].map(e=>{const r=e.getBoundingClientRect();return [r.left,r.right]}).sort((a,b)=>a[0]-b[0])")
  assert spots and all(x[1]<=y[0] for x,y in zip(spots,spots[1:])),('years',width)
  assert not errors,errors
 # With motion on, cards must all be visible again once the animations end.
 page=browser.new_page(viewport={'width':1280,'height':850})
 page.goto((root/'dist/public/index.html').as_uri()+'#arbol')
 for line in (0,2,5):
  page.evaluate('n=>setBranch(n)',line)
  page.wait_for_timeout(300)
  page.evaluate('setAllOpen(true)')
  page.wait_for_timeout(2600)
  assert page.evaluate("[...document.querySelectorAll('.node,.wire')].every(e=>+getComputedStyle(e).opacity===1)"),('hidden cards',line)
 # First visit plays the film once, from the oldest ancestor to today, and ends with everybody on screen.
 page=browser.new_context(viewport={'width':1280,'height':850}).new_page()
 page.goto((root/'dist/public/index.html').as_uri())
 assert page.locator('.filming').count()==1
 page.wait_for_function("!document.querySelector('.filming')",timeout=25000)
 page.wait_for_timeout(2600)
 assert page.locator('.wait').count()==0
 assert page.evaluate("[...document.querySelectorAll('.node')].length>300&&[...document.querySelectorAll('.node')].every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})")
 page.click('#legend [data-line="2"]')
 assert page.locator('.node.own').count()==page.evaluate('[...document.querySelectorAll(".node")].filter(e=>lineOf(+e.dataset.id)===2).length')
 # The tree starts with the direct line: everybody on screen is an ancestor, a brother or sister of the starting person, or a bubble.
 assert not page.evaluate('''()=>{const line=new Set([0]);for(const i of line)for(const e of links)if(kind(e)==='parent'&&e[0]===i)line.add(e[1]);const ps=[...links].filter(e=>kind(e)==='parent'&&e[0]===0).map(e=>e[1])
return [...document.querySelectorAll('.node:not(.stack)')].map(e=>+e.dataset.id).filter(i=>!line.has(i)&&!ps.every(p=>links.some(e=>kind(e)==='parent'&&e[0]===i&&e[1]===p))).map(plain)}''')
 # One press opens a side branch and another closes it.
 before=page.locator('.node').count();assert page.locator('.stack').count()>5
 page.evaluate("[...document.querySelectorAll('.stack')].find(e=>/Docio Rosado/.test(e.textContent)).click()")
 assert page.locator('.node').count()>before and page.locator('.fold:not([data-shut=crown])').count()==1
 page.evaluate("document.querySelector('.fold:not([data-shut=crown])').click()")
 assert page.locator('.node').count()==before and page.locator('.fold:not([data-shut=crown])').count()==0
 # The oldest royal couple keeps its ancestors in one bubble; each of them still has a complete fan.
 assert page.evaluate("[...document.querySelectorAll('.stack')].some(e=>/Otros antepasados de Enrique II/.test(e.textContent)&&+e.dataset.count>200)")
 # The main royal lines are part of the direct line; the rest waits in a bubble, and all of them fold into one.
 assert page.evaluate("bundle.trunk.every(i=>document.querySelector(`.node[data-id='${i}']`))")
 page.evaluate("[...document.querySelectorAll('.stack')].find(e=>/Otros antepasados/.test(e.textContent)).click()")
 assert page.locator('.node').count()>before+200
 page.evaluate("document.querySelector('[data-shut=crown]').click()")
 assert page.locator('.node').count()==before-page.evaluate('bundle.trunk.length')
 page.evaluate("[...document.querySelectorAll('.stack')].find(e=>+e.dataset.count>300).click()")
 assert page.locator('.node').count()==before
 # Each bubble says how many people it holds, and "whole family" brings all of them out.
 held=page.evaluate("[...document.querySelectorAll('.stack')].reduce((n,e)=>n+ +e.dataset.count-1,0)")
 assert before+held==page.evaluate('people.length')
 page.click('#legend [data-line="-1"]')
 assert page.locator('.node').count()==page.evaluate('people.length') and page.locator('.stack').count()==0
 # Family lines never share the same stretch of a row.
 mixed=page.evaluate('''()=>{const {land}=territories(people.map((_,i)=>i),relations(people.map((_,i)=>i),links)),rows=new Map(),out=[]
for(const e of [...document.querySelectorAll('.node')].sort((a,b)=>a.offsetLeft-b.offsetLeft)){const y=e.offsetTop,v=rows.get(y)||[];rows.set(y,v);const n=land.get(+e.dataset.id);if(v.at(-1)!==n)v.push(n)}
for(const v of rows.values())if(new Set(v).size<v.length)out.push(v);return out}''')
 assert not mixed,mixed
 page.evaluate("open(bundle.crown[0],true)")
 page.click('[data-do=fan]')
 page.wait_for_timeout(1500)
 assert page.evaluate("(()=>{const s=new Set([bundle.crown[0]]);for(const i of s)for(const e of links)if(kind(e)==='parent'&&e[0]===i)s.add(e[1]);const on=new Set([...document.querySelectorAll('.cell')].map(e=>+e.dataset.i));return s.size>200&&[...s].every(i=>on.has(i))})()"),'royal ancestors missing from their fan'
 page.reload()
 assert page.locator('.filming').count()==0
 # A long story stays inside the window and scrolls to its end.
 page.evaluate("open(people.findIndex((_,i)=>plain(i)==='Leon Lazarov'),true)")
 page.wait_for_timeout(1500)
 box=page.locator('#sheet').bounding_box()
 assert box['y']>=0 and box['y']+box['height']<=850,('panel off screen',box)
 page.mouse.move(box['x']+200,box['y']+box['height']-120)
 page.mouse.wheel(0,5000)
 page.wait_for_timeout(500)
 assert page.evaluate("$('sheet').scrollTop>0&&$('facts').getBoundingClientRect().bottom<=innerHeight"),'story cut off'
 browser.close()
print('Fan, path and branch tree: nobody missing, no overlaps, folding, selection and timeline years passed')
