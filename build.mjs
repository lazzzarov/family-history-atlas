import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
const read = path => readFileSync(path,'utf8')
const page = read('index.html')
const validation = page.split('// Begin shared validation')[1].split('// End shared validation')[0]
mkdirSync('dist/server',{recursive:true})
writeFileSync('dist/server/index.js', [
  'const html = '+JSON.stringify(page),
  'const schema = '+JSON.stringify(read('migrations/0001_history.sql')),
  validation,
  page.slice(page.indexOf('const people='),page.indexOf('const places=')),
  page.slice(page.indexOf('const original='),page.indexOf('function install(')),
  read('worker/import.mjs'),read('worker/handler.mjs')
].join('\n'))
