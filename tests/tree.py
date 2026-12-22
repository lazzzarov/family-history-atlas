"""Checks the branch tree on the real public build: layout, folding and search."""
import subprocess
from os import environ
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
subprocess.run(['node','build-static.mjs'],cwd=root,check=True)
LAYOUT='''()=>{const n=[...document.querySelectorAll('.node')].map(e=>[e.offsetLeft,e.offsetTop]);let clash=0
n.forEach((a,i)=>n.forEach((b,j)=>{if(i<j&&Math.abs(a[0]-b[0])<187&&Math.abs(a[1]-b[1])<94)clash++}));return [n.length,clash]}'''
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=environ.get('CHROMIUM'))
 for width in (1280,390):
  page=browser.new_page(viewport={'width':width,'height':850})
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto((root/'dist/public/index.html').as_uri())
  page.get_by_role('button',name='Árbol completo',exact=True).click()
  total=page.evaluate('people.length')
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
   opened,clash=page.evaluate(LAYOUT)
   assert opened>=closed and not clash,(width,line,'open')
   if line<0: assert opened==total,'Some people cannot be reached'
   else: assert page.evaluate('n=>lines[n].people.every(i=>document.querySelector(`[data-id="${i}"]`))',line)
   page.evaluate('setAllOpen(false)')
   for i in page.evaluate('[...document.querySelectorAll("[data-up]")].map(e=>+e.dataset.up)'):
    page.evaluate('i=>toggleParents(i)',i)
    assert page.get_attribute(f'[data-up="{i}"]','aria-expanded')=='true'
    assert page.evaluate(LAYOUT)[0]>closed
    page.evaluate('i=>toggleParents(i)',i)
    assert page.evaluate(LAYOUT)[0]==closed,(line,i)
  # Selecting anyone, however old, must bring their card on screen.
  for i in range(total):
   page.evaluate('i=>{setBranch(0);pick(i)}',i)
   assert page.locator('.node.active').count()==1,i
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  # Year labels on the timeline must not run into each other.
  page.locator('#nav button').nth(2).click()
  spots=page.evaluate("[...document.querySelectorAll('.grid b')].map(e=>{const r=e.getBoundingClientRect();return [r.left,r.right]}).sort((a,b)=>a[0]-b[0])")
  assert spots and all(x[1]<=y[0] for x,y in zip(spots,spots[1:])),('years',width)
  assert not errors,errors
 browser.close()
print('Branch tree: no overlaps, everyone reachable, timeline years, folding and selection passed')
