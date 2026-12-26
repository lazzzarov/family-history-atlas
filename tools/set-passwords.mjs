// Sets the site's passwords. Reads one "role password" per line from standard input:
//   node tools/set-passwords.mjs < passwords.txt
// data/access.json keeps a public key per role and its private key sealed with the password.
// Passwords are never stored: keep them somewhere safe and never commit them.
import {writeFileSync,readFileSync} from 'node:fs'
import {webcrypto as c} from 'node:crypto'
export const ROLES={master:[0,1,2,3,4,5],'lazarov-lessner':[0,1],'docio-rosado':[3,5],'docio-rosado-mestre':[3,4,5],pacheco:[2]}
export const plainWord=w=>w.normalize('NFD').toLowerCase().replace(/[-\s\u0300-\u036f]/g,'')
const b64=x=>Buffer.from(x).toString('base64'),ITERATIONS=600000
export async function makeAccess(words,iterations=ITERATIONS){
 const salt=c.getRandomValues(new Uint8Array(16)),roles=[]
 for(const [id,lines] of Object.entries(ROLES)){
  if(!words[id])throw Error('Missing password: '+id)
  const base=await c.subtle.importKey('raw',new TextEncoder().encode(plainWord(words[id])),'PBKDF2',false,['deriveKey'])
  const lock=await c.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations},base,{name:'AES-GCM',length:256},false,['wrapKey'])
  const pair=await c.subtle.generateKey({name:'RSA-OAEP',modulusLength:3072,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['wrapKey','unwrapKey'])
  const iv=c.getRandomValues(new Uint8Array(12))
  roles.push({id,lines,publicKey:b64(await c.subtle.exportKey('spki',pair.publicKey)),iv:b64(iv),privateKey:b64(await c.subtle.wrapKey('pkcs8',pair.privateKey,lock,{name:'AES-GCM',iv}))})
 }
 if(new Set(Object.values(words).map(plainWord)).size!==roles.length)throw Error('Two roles share a password')
 return {salt:b64(salt),iterations,roles}
}
if(process.argv[1]?.endsWith('set-passwords.mjs')){
 const words=Object.fromEntries(readFileSync(0,'utf8').trim().split('\n').map(l=>{const [id,...w]=l.trim().split(/\s+/);return [id,w.join(' ')]}))
 writeFileSync('data/access.json',JSON.stringify(await makeAccess(words),null,1)+'\n')
 console.log('Saved data/access.json')
}
