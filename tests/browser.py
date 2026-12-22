"""Run after node build.mjs. Uses synthetic fixtures only, with an in-memory SQLite database."""
import os, subprocess, urllib.request, urllib.error, json
from playwright.sync_api import sync_playwright
server=subprocess.Popen(['node','tests/local.mjs','--serve'],stdout=subprocess.PIPE,text=True)
try:
 assert 'passed' in server.stdout.readline()
 port=int(server.stdout.readline())
 def forward(route):
  req=route.request
  headers={k:v for k,v in req.all_headers().items() if k in ['origin','content-type','x-atlas-edit','sec-fetch-site']}
  url=req.url.replace('https://atlas.test/',f'http://127.0.0.1:{port}/')
  assert url.startswith('http://127.0.0.1:')
  try: res=urllib.request.urlopen(urllib.request.Request(url,req.post_data_buffer,headers))
  except urllib.error.HTTPError as error: res=error
  route.fulfill(status=res.status,body=res.read(),content_type=res.headers['Content-Type'])
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
  def client(width):
   p=b.new_page(viewport={'width':width,'height':800})
   p.set_default_timeout(4000)
   p.on('pageerror',lambda e: print('browser error',e))
   p.route('**/*',forward)
   p.goto('https://atlas.test/')
   p.wait_for_selector('#archiveTools',state='visible')
   return p
  def click(p,label): p.get_by_role('button',name=label,exact=True).first.click()
  def fill(p,key,value): p.fill('#fields [name='+key+']',value)
  def save(p):
   p.click('#commit')
   p.wait_for_selector('#editor',state='hidden')
  a=client(1280)
  c=client(390)
  # One client uses English, the other keeps the Spanish default.
  assert c.locator('html').get_attribute('lang')=='es'
  assert a.locator('.card:not(.focus)').count()==6
  assert c.evaluate('document.documentElement.scrollWidth<=innerWidth')
  click(a,'English')
  click(a,'Full tree')
  assert a.locator('.node').count()==13
  with open('research/archival-items.json') as file:
   items=json.load(file)
  for tab in ['Documents','Timeline']:
   click(a,tab)
   for item in items:
    a.fill('#q',item['reference' if tab=='Documents' else 'title'])
    assert item['title'] in a.locator('#view').inner_text()
  a.fill('#q','')
  click(a,'Family')
  click(c,'Editar perfil')
  fill(c,'name','Stale')
  for i,role in enumerate(['parent','child','spouse','sibling']):
   click(a,'Add relative')
   a.select_option('[name=role]',role)
   fill(a,'name','Relative '+str(i))
   fill(a,'birth','1990-01-02')
   fill(a,'birthplace','<img src=x>')
   if i==0: fill(a,'generation','6')
   save(a)
   assert a.locator('.node').count()==14+i
  c.click('#commit')
  c.get_by_text('Otro dispositivo',exact=False).wait_for()
  click(c,'Cancelar')
  c.reload()
  c.wait_for_selector('#archiveTools')
  click(c,'Árbol completo')
  assert c.locator('.node').count()==17
  click(c,'Editar perfil')
  fill(c,'name','Edited root')
  save(c)
  c.fill('#q','Relative 3')
  assert c.locator('.node').count()==1
  click(c,'Editar perfil')
  fill(c,'notes','Research note')
  save(c)
  click(c,'Editar vínculo')
  c.select_option('[name=status]','verified')
  fill(c,'source','Source example')
  save(c)
  assert 'Source example' in c.locator('#side').inner_text()
  for tab in ['Mapa','Cronología','Documentos','Familia']:
   click(c,tab)
   if tab=='Cronología':
    assert 'Relative 3' in c.locator('#view').inner_text()
    assert c.locator('#view img').count()==0
  with c.expect_download() as download: click(c,'Descargar copia')
  data=json.loads(download.value.path().read_text())
  assert len(data['tree']['members'])==17
  click(c,'Historial y restaurar')
  fill(c,'rev','0')
  save(c)
  assert c.locator('.node').count()==13
  click(c,'Historial y restaurar')
  fill(c,'rev',str(data['version']))
  save(c)
  a.reload()
  a.wait_for_selector('#archiveTools')
  click(a,'Full tree')
  assert a.locator('.node').count()==17 and 'Edited root' in a.locator('.node.active').inner_text()
  print('Two clients, conflicts, persistence, graph, profiles, views, backup and restore passed')
finally:
 server.terminate()
 server.wait()
