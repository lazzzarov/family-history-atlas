import os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
url=(root/'dist/public/index.html').as_uri()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
 for width,height in ((1280,850),(390,844)):
  page=browser.new_page(viewport={'width':width,'height':height},reduced_motion='reduce')
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url+'#documentos')
  # Everyone with a document has a bubble; bubbles never overlap; more documents means a bigger bubble.
  assert page.evaluate("""()=>{const b=[...document.querySelectorAll('.bub')].map(e=>{const m=e.transform.baseVal[0].matrix;return {i:+e.dataset.i,x:m.e,y:m.f,r:+e.querySelector('circle').getAttribute('r')}})
   const royal=reach(bundle.crown.flatMap(i=>links.filter(e=>kind(e)==='parent'&&e[0]===i).map(e=>e[1])),i=>links.filter(e=>kind(e)==='parent'&&e[0]===i).map(e=>e[1]));return b.length===atlasDocs.of.filter((d,i)=>d.length&&!royal.has(i)).length&&b.every((a,k)=>b.slice(k+1).every(c=>Math.hypot(a.x-c.x,a.y-c.y)>=a.r+c.r-1&&(atlasDocs.of[a.i].length<=atlasDocs.of[c.i].length||a.r>c.r)))}"""),('bubbles',width)
  assert page.locator('#web .bub image').count()==page.evaluate('atlasDocs.all.filter(d=>d.face).length')
  for i in page.evaluate("[...document.querySelectorAll('.bub')].map(e=>+e.dataset.i)"):
   page.evaluate('i=>atlasDocs.open(i)',i)
   assert page.evaluate("""i=>{const r=[...document.querySelectorAll('.petal>rect,.sign>rect')].map(e=>e.getBoundingClientRect())
    return r.length===atlasDocs.of[i].length+1&&r.every((a,k)=>r.slice(k+1).every(c=>a.right<=c.left+1||c.right<=a.left+1||a.bottom<=c.top+1||c.bottom<=a.top+1))}""",i),('documents',i,width)
  page.fill('#who','alberto baeza flores');page.click('#hits [data-i]')
  page.locator('.petal').first.dispatch_event('click')
  assert page.locator('#viewer img').first.evaluate('e=>e.decode().then(()=>e.naturalWidth>300)')
  page.keyboard.press('ArrowRight');page.keyboard.press('Escape')
  assert page.locator('#viewer').is_hidden()
  page.locator('.sign').dispatch_event('click')
  assert page.locator('.lifeline li').count()>8 and page.locator('.strip .doc').count()>5
  # Stories open as a list. Whatever the order, every document is there once.
  page.click('#shut');page.click('#modes button:nth-child(2)');assert page.locator('#shelf').is_visible()
  total=page.evaluate('atlasDocs.all.length')
  every=page.evaluate('atlasDocs.all.map(d=>d.id).sort()');held=lambda:page.evaluate("[...document.querySelectorAll('#shelf .paper')].map(e=>e.dataset.doc).sort()")
  for order in('age','set'):page.click(f'#sort [data-by={order}]');assert held()==every and len(every)==total,(order,width)
  assert page.locator('.chap').count()==page.evaluate('bundle.sets.length')
  page.locator('.chap>summary').first.click();page.locator('.paper').first.click()
  assert page.locator('#viewer').is_visible() and '1 de' in page.inner_text('#viewer .nth')
  page.click('#viewer [data-v=set]');assert page.locator('.chap[open]').count()==1
  # The family menu keeps only that family's stories.
  for n in page.evaluate('[...lines.keys()]'):
   page.click(f'#legend [data-line="{n}"]')
   assert page.locator('.chap').count()>=page.evaluate('n=>bundle.sets.filter(s=>s.line===n).length',n)>0
   assert page.get_attribute(f'#legend [data-line="{n}"]','aria-pressed')=='true'
  page.click('#legend [data-line="-1"]')
  # Types filter either order, add up, and can be cleared.
  for order in('age','set'):
   page.click(f'#sort [data-by={order}]')
   if order=='age':page.click('#sort [data-sift]')
   page.click('.sieve [data-kind=letter]');a=page.locator('.paper').count();page.click('.sieve [data-kind=photo]');b=page.locator('.paper').count()
   assert [a,b]==page.evaluate("[/letter/,/letter|photo/].map(k=>atlasDocs.all.filter(d=>k.test(d.kind)).length)"),(order,a,b)
   page.click('.sieve .clear');assert page.locator('.paper').count()==total
  page.click('#sort [data-sift]');assert page.locator('.sieve').count()==0
  # Historical dates: all in the periods, some inside the stories, each with its sources, and tied to its documents.
  page.click('#sort [data-by=age]');facts=page.evaluate('bundle.world.facts.length');assert page.locator('#shelf .fact').count()==facts>50
  page.click('#sort [data-by=set]');assert page.locator('#shelf .papers>.fact').count()>20
  page.locator('#shelf .fact').first.dispatch_event('click');assert page.locator('.tale .from li').count()>0 and page.locator('.tale .ours p').inner_text()
  page.locator('.tale .paper').first.click();assert page.locator('#viewer .fact').count()>0
  page.locator('#viewer .fact').first.click();page.click('.tale [data-v=map]');assert page.locator('.am .date.now').count()==1
  page.click('nav button:nth-child(4)')
  assert page.evaluate("Promise.all(atlasDocs.all.flatMap(d=>d.images.map(f=>{const i=new Image();i.src='docs/'+f[0];return i.decode()}))).then(()=>true)")
  page.click('nav button:nth-child(1)');assert page.locator('#fan').is_visible()
  page.click('nav button:nth-child(4)');assert page.locator('#shelf').is_visible()
  page.get_by_text('English').click();page.click('#sort [data-sift]')
  assert 'Letters and papers' in page.inner_text('.sieve');page.click('#sort [data-sift]')
  # The timeline tells every dated letter and gazette, newest or oldest first, by family, and still offers the life bars.
  page.click('nav button:nth-child(3)')
  told=lambda:page.evaluate("[...document.querySelectorAll('.step.ev h3')].map(e=>e.textContent)")
  first=told();page.click('[data-flip]');assert told()==first[::-1] and len(first)>100
  assert page.locator('.step.ev .doc').count()==page.evaluate("atlasDocs.all.filter(d=>d.year&&/letter|gazette|record/.test(d.kind)).length")
  page.locator('.step.ev .doc').first.click();assert page.locator('#viewer').is_visible();page.keyboard.press('Escape')
  page.click('#legend [data-line="0"]');assert 0<len(told())<len(first);page.click('#legend [data-line="-1"]')
  page.fill('#who','mistral');assert page.locator('#hits [data-step]').count()>0;page.locator('#hits [data-step]').first.click()
  # The map counts the same people whatever the language, and a place leads to a person.
  page.click('nav button:nth-child(2)');page.wait_for_selector('#atlas .pin')
  count=page.inner_text('.am .head small');assert int(count.split()[0])>80,count
  page.click('#lang');page.wait_for_selector('#atlas .pin');assert [w for w in page.inner_text('.am .head small').split() if w.isdigit()]==[w for w in count.split() if w.isdigit()]
  # Geopolitics: one line per date in either language, borders before and after, arrows with their legend.
  page.click('.am [data-mode="1"]');assert page.locator('.dates .date').count()==facts
  dated=page.evaluate("bundle.world.facts.map(f=>f.t[0])");assert all(x in page.evaluate("document.querySelector('.dates').textContent") for x in dated)
  for title in('Rumanía deporta judíos a Transnistria','Rusia se queda con Besarabia'):
   page.locator('.dates .date>button',has_text=title).dispatch_event('click');assert page.locator('.legend svg').count()==1,title
   page.click('.am [data-ba="1"]');assert page.locator('.legend svg').count()==0;page.click('.am [data-ba="0"]')
  page.click('.am .next [data-geo]:last-child');assert page.locator('.date.now').count()==1
  page.click('.am [data-mode="0"]');page.wait_for_selector('.am [data-place]',state='attached')
  page.locator('.am [data-place]').first.dispatch_event('click');page.locator('.am [data-who]').first.dispatch_event('click')
  assert page.locator('#sheet.open').is_visible();page.click('#shut')
  page.click('nav button:nth-child(3)');page.click('#modes [data-mode=lives]');assert page.locator('.life').count()>50
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert not errors,errors
 # Living private people never get dated life events beyond what the public copy holds.
 assert page.evaluate("people.every((_,i)=>current.members[i].birth||current.members[i].death||!atlasDocs.life(i).some(e=>/^(Nacimiento|Birth)$/.test(e.text)))")
 browser.close()
print('Documents: bubbles, opened documents, viewer, stories, timeline, map and life events passed')
