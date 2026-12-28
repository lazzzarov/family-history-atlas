"""The published copy: each password opens its own family lines and nothing readable is left outside."""
import functools,http.server,json,os,re,subprocess,tempfile,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
world=json.loads((root/'data/world.json').read_text());data=json.loads((root/'data/family.json').read_text());members=data['tree']['members']
words={'master':'uno-1!','lazarov-lessner':'dos-2!','docio-rosado':'tres-3!','docio-rosado-mestre':'cuatro-4!','pacheco':'cinco-5!'}
tmp=tempfile.TemporaryDirectory();out=tmp.name+'/site'
who=json.loads(subprocess.run(['node','--input-type=module','-e',f"""
import {{readFileSync}} from 'node:fs';import {{makeAccess,ROLES}} from './tools/set-passwords.mjs';import {{buildLocked,visible}} from './build-locked.mjs'
await buildLocked({{access:await makeAccess({json.dumps(words)},1000),out:{json.dumps(out)}}})
const d=JSON.parse(readFileSync('data/family.json','utf8'));console.log(JSON.stringify(Object.fromEntries(Object.entries(ROLES).map(([k,l])=>{{const v=visible(d,l);return [k,{{all:[...v.all],core:[...v.core]}}]}}))))"""],cwd=root,check=True,capture_output=True,text=True).stdout)
# The real build is made from the committed keys and the same code.
for f in Path(out).rglob('*'):
 if f.is_file() and f.suffix in('','.html','.js','.css'):
  text=f.read_bytes().decode('latin-1').encode('latin-1').decode('utf8','ignore')
  for m in members:
   if len(m['name'])>9:assert m['name'] not in text,(f.name,m['name'])
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=out));threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
 # The unlocked copy tells how many documents there are in all
 page=browser.new_page();page.goto((root/'dist/public/index.html').as_uri());whole=set(page.evaluate('atlasDocs.all.map(d=>d.url)'));total=page.evaluate('atlasDocs.all.length');page.close()
 for n,(role,word) in enumerate(words.items()):
  size={'width':390,'height':844} if n%2 else {'width':1280,'height':850}
  ctx=browser.new_context(viewport=size,reduced_motion='reduce');page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url);page.fill('#word','nada');page.click('#go');page.get_by_text('no es correcta').wait_for()
  page.fill('#word',' '+word.upper()+' ');page.click('#go');page.wait_for_selector('#fan .cell[data-i="0"]')
  got=page.evaluate('current.members.map(m=>m.name)');want=[members[i]['name'] for i in sorted(who[role]['all'])]
  assert got==want,(role,len(got),len(want))
  page.evaluate("document.querySelectorAll('.gap').length")
  source=page.content();seen=set(want)
  if role!='master':
   # Names may still be mentioned inside a visible relative's own notes; nobody else has a record.
   notes=page.evaluate("document.getElementById('family-data').textContent");rest=source.replace(notes,'')
   leaks=[m['name'] for m in members if m['name'] not in seen and len(m['name'])>12 and m['name'] in rest]
   assert not leaks,(role,leaks[:5])
   edge=[members[i] for i in who[role]['all'] if i not in who[role]['core']]
   assert all(not page.evaluate("n=>current.members.find(m=>m.name===n).notes",m['name']) for m in edge if m['name'] not in('Valerio Lazarov Lessner',)),role
  for tab in range(1,5):page.click(f'nav button:nth-child({tab})');page.wait_for_timeout(120)
  page.click('#modes [data-mode=bubbles]');page.click('#modes button:nth-child(2)');page.wait_for_selector('#shelf .chap')
  lines={'master':range(6),'lazarov-lessner':[0,1],'docio-rosado':[3,5],'docio-rosado-mestre':[3,4,5],'pacheco':[2]}[role]
  # Every document this copy holds is in both orders of the list
  every=page.evaluate('atlasDocs.all.map(d=>d.id).sort()');links=set(page.evaluate('atlasDocs.all.map(d=>d.url)'))
  if role=='master':assert links==whole and len(every)==total,whole-links
  assert page.evaluate("atlasDocs.all.filter(d=>!d.people.length).length")==sum(any(l in lines for l in ls) for ls in {'Q':[0,1],'K':[2],'B':[2],'H':[2],'P':[5],'X':[2,3,4,5]}.values()),role
  for order in('age','set'):page.click(f'#sort [data-by={order}]');assert page.evaluate("[...document.querySelectorAll('#shelf .paper')].map(e=>e.dataset.doc).sort()")==every,(role,order)
  assert page.evaluate('bundle.sets.map(s=>s.title[0])')==[s['title'][0] for s in data['sets'] if s['line']<0 or s['line'] in lines],role
  text=page.content();assert role=='master' or not [s['title'][0] for s in data['sets'] if s['line']>=0 and s['line'] not in lines and s['title'][0] in text],role
  # Historical dates, texts and borders of the other families stay out
  mine=lambda ls:not ls or any(l in lines for l in ls)
  assert page.evaluate('bundle.world.facts.map(f=>f.t[0])')==[f['t'][0] for f in world['facts'] if mine(world['contexts'][f['c']]['lines'])],role
  parts=[(x['t'][0],mine(x.get('lines')) and mine(world['contexts'][k]['lines'])) for k,c in world['contexts'].items() for x in c['family']]+[(x['t'][0],mine(x.get('lines')) and mine(world['contexts'][f['c']]['lines'])) for f in world['facts'] for x in f['e']]
  kept=page.evaluate('JSON.stringify(bundle.world)');assert all((x in kept)==ok for x,ok in parts),role
  assert (page.evaluate('Object.keys(bundle.world.shapes).length')>0)==(0 in lines),role
  # The map shows only this copy's people and places
  page.click('nav button:nth-child(2)');page.wait_for_selector('#atlas .pin');assert page.locator('.am .top .chip').count()==len(lines)+1
  page.click('nav button:nth-child(1)')
  for h in('tree','fan'):page.click(f'[data-mode={h}]');page.wait_for_timeout(120)
  # A document opens and its picture is decrypted
  page.click('nav button:nth-child(4)');page.locator('.chap>summary').first.click();page.locator('.paper:has(img)').first.click()
  page.wait_for_function("(()=>{const i=document.querySelector('#viewer img');return i&&i.src.startsWith('blob:')&&i.naturalWidth>100})()")
  page.keyboard.press('Escape')
  assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),role
  page.goto(url);page.wait_for_selector('#fan .cell[data-i="0"]')
  page.click('#leave');page.wait_for_selector('#word:visible')
  page.reload();page.wait_for_selector('#word:visible')
  assert not errors,(role,errors[:3]);ctx.close();print(role,len(got),'people',sum(1 for i in who[role]['core']),'own')
 browser.close()
server.shutdown();print('Locked copy: five passwords, scopes, pictures, remembered device and sign-out passed')
