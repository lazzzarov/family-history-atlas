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
   return b.length===atlasDocs.of.filter(d=>d.length).length&&b.every((a,k)=>b.slice(k+1).every(c=>Math.hypot(a.x-c.x,a.y-c.y)>=a.r+c.r-1&&(atlasDocs.of[a.i].length<=atlasDocs.of[c.i].length||a.r>c.r)))}"""),('bubbles',width)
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
  page.click('#shut');page.click('[data-mode=wall]')
  assert page.locator('.pin').count()==page.evaluate('atlasDocs.all.filter(d=>d.images.length).length')
  assert page.evaluate("Promise.all(atlasDocs.all.flatMap(d=>d.images.map(f=>{const i=new Image();i.src='docs/'+f[0];return i.decode()}))).then(()=>true)")
  page.click('[data-mode=index]');assert page.locator('.line').count()==page.evaluate('atlasDocs.all.length')
  page.click('nav button:nth-child(1)');assert page.locator('#fan').is_visible()
  page.click('nav button:nth-child(4)');assert page.locator('#shelf').is_visible()
  page.click('[data-lang=en]') if page.locator('[data-lang=en]').count() else page.get_by_text('English').click()
  assert 'Letters and papers' in page.inner_text('#shelf')
  # The timeline tells every dated letter and gazette, oldest first, and still offers the life bars.
  page.click('nav button:nth-child(3)')
  years=[int(x) for x in page.locator('.stories .yr').all_inner_texts() if x]
  assert years==sorted(years) and len(years)>40,years[:5]
  assert page.locator('.stories .doc').count()==page.evaluate("atlasDocs.all.filter(d=>d.year&&(d.kind==='letter'||d.kind==='gazette')).length")
  page.locator('.stories .doc').first.click();assert page.locator('#viewer').is_visible();page.keyboard.press('Escape')
  page.fill('#q','mistral');assert 0<page.locator('.stories li').count()<10
  page.fill('#q','');page.click('[data-tell=""]');assert page.locator('.life').count()>50
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert not errors,errors
 # Living private people never get dated life events beyond what the public copy holds.
 assert page.evaluate("people.every((_,i)=>current.members[i].birth||current.members[i].death||!atlasDocs.life(i).some(e=>/^(Nacimiento|Birth)$/.test(e.text)))")
 browser.close()
print('Documents: bubbles, opened documents, viewer, gallery, index and life events passed')
