import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import worker from './worker.js'
import {tables,schema} from './generated/schema.js'
import {routes} from './adapter.js'
import {initialize,importEmpty,backup,verify} from './portability.js'
const sqlite=new DatabaseSync(':memory:')
const DB={
 prepare(sql){
   const s=sqlite.prepare(sql)
   const bound=(...args)=>({
     bind:bound,first:async()=>s.get(...args),
     all:async()=>({results:s.all(...args)}),
     run:async()=>{const r=s.run(...args);return {meta:{changes:r.changes,last_row_id:r.lastInsertRowid}}}
   })
   return bound()
 },
 async batch(queries){
   assert(queries.length<=50)
   sqlite.exec('BEGIN')
   try{const rows=[];for(const q of queries)rows.push(await q.all());sqlite.exec('COMMIT');return rows}
   catch(e){sqlite.exec('ROLLBACK');throw e}
 }
}
const env={DB,PLIEGO_PASSWORD:crypto.randomUUID(),ALLOW_IMPORT:'yes'}
const request=(path,method='GET',body,key=env.PLIEGO_PASSWORD)=>worker.fetch(new Request('https://example.test'+path,{method,headers:{Authorization:'Bearer '+key},body:body&&JSON.stringify(body)}),env)
assert.equal((await request('/api/backup','GET',null,'incorrect')).status,401)
assert.equal((await request('/migration/init','POST',{})).status,200)
const data={}
for(const [t,cols] of Object.entries(tables)){
 const info=sqlite.prepare('PRAGMA table_info("'+t+'")').all()
 assert.deepEqual(cols,info.map(c=>c.name))
 data[t]=[Object.fromEntries(info.map(c=>[c.name,c.type==='TEXT'?'Línea 1\n"á" 🖋':1]))]
}
Object.assign(data.course_days[0],{criteria:'[]',score_detail:'{}',score_reason:'{}'})
const payload={app:'pliego',version:2,data}
const corrupt=structuredClone(data)
corrupt.narrative_beats[0].narrative_id=100
await assert.rejects(importEmpty(DB,corrupt))
assert.equal((await backup(DB)).data.books.length,0)
assert.equal((await request('/migration/import','POST',payload)).status,200)
assert.equal((await request('/api/books')).status,503)
await assert.rejects(importEmpty(DB,data))
await assert.rejects(verify(DB,corrupt))
assert.equal((await request('/migration/verify','POST',payload)).status,200)
assert.deepEqual(JSON.parse(JSON.stringify((await backup(DB)).data)),data)
assert.equal((await request('/api/session','POST',{password:'incorrecta'},'')).status,401)
const {token} = await (await request('/api/session','POST',{password:env.PLIEGO_PASSWORD},'')).json()
const deviceRequest = (path, method='GET') => worker.fetch(new Request('https://example.test'+path, {
  method, headers: {Authorization:'Session '+token}
}), env)
assert.equal((await deviceRequest('/api/access')).status,200)
assert.equal((await deviceRequest('/api/session','POST')).status,401)
assert.equal((await deviceRequest('/api/session','DELETE')).status,200)
assert.equal((await deviceRequest('/api/access')).status,401)
const {token: secondToken} = await (await request('/api/session','POST')).json()
const access = () => new Request('https://example.test/api/access', {headers:{Authorization:'Session '+secondToken}})
assert.equal((await worker.fetch(access(),{...env,PLIEGO_PASSWORD:crypto.randomUUID()})).status,401)
sqlite.prepare('UPDATE device_sessions SET expires_at=?').run(Date.now()+60000)
assert.equal((await worker.fetch(access(),env)).status,200)
assert(sqlite.prepare('SELECT expires_at FROM device_sessions').get().expires_at > Date.now()+29*86400000)
sqlite.exec('UPDATE device_sessions SET expires_at=0')
assert.equal((await worker.fetch(access(),env)).status,401)
assert(!Object.hasOwn((await backup(DB)).data,'device_sessions'))
let count=0
for(const {parts,method} of routes){
 if(method!=='GET'||parts.includes('search')&&parts.includes('books')||parts.includes('tiktok'))continue
 const path='/'+parts.map(p=>p.startsWith(':')?'1':p).join('/')+'?q=abc'
 const res=await request(path)
 if(res.status>=500)console.log('FAILED',path,await res.text())
 assert(res.status<500,path)
 count++
}
const book=await request('/api/books','POST',{title:'Prueba',author:'María'})
assert.equal(book.status,201)
assert.equal((await book.json()).id,2)
assert.equal((await request('/api/books/2','DELETE')).status,200)
assert.equal((await request('/api/books/2')).status,404)
console.log('OK:',routes.length,'routes;',count,'GET paths; 26 tables; rollback, auth, verification, create and delete.')

// Cada GET vuelve a la base a través del Worker después de la escritura.
const updatedBook = await request('/api/books/1','PUT',{...data.books[0],notes:'Una nota editada',rating:9})
assert.equal(updatedBook.status,200)
assert.equal((await (await request('/api/books/1')).json()).notes,'Una nota editada')
assert.equal((await request('/api/writings/1','PUT',{title:'Diario',content:'Última línea'})).status,200)
assert.equal((await (await request('/api/writings/1')).json()).content,'Última línea')
for (const [path, body, field] of [
  ['/api/reading/sessions', {book_id:1,minutes:15,pages:9,note:'Al releer'}, 'note'],
  ['/api/reading/highlights', {book_id:1,text:'Un fragmento',page:7}, 'text'],
  ['/api/quotes', {book_id:1,text:'Una cita'}, 'text'],
]) {
  assert.equal((await request(path,'POST',body)).status,201)
  const rows = await (await request(path)).json()
  assert(rows.some(row => row[field] === body[field]),path)
}
assert.equal((await request('/api/wishlist/consult','POST',{title:' '})).status,400)
const previousFetch = globalThis.fetch
const previousKey = process.env.GROQ_API_KEY
process.env.GROQ_API_KEY = 'test-only'
try {
  let answer = {title:'Obra de prueba',author:'Autora',premise:'Una lectora llega a una isla.',verdict:'Sí',reason:'Afinidad con tus temas.'}
  globalThis.fetch = async (_url, init) => {
    const {messages} = JSON.parse(init.body)
    const input = JSON.parse(messages[1].content)
    assert.equal(input.history[0].rating,9)
    assert(!('notes' in input.history[0]))
    return Response.json({choices:[{message:{content:JSON.stringify(answer)}}]})
  }
  const consult = () => request('/api/wishlist/consult','POST',{title:'Obra de prueba'})
  assert.deepEqual(await (await consult()).json(),answer)
  answer = {clarify:'¿Quién es el autor?'}
  assert.deepEqual(await (await consult()).json(),answer)
  answer = {}
  assert.equal((await consult()).status,502)
} finally {
  globalThis.fetch = previousFetch
  if (previousKey === undefined) delete process.env.GROQ_API_KEY
  else process.env.GROQ_API_KEY = previousKey
}
assert.equal((await request('/api/notes/1','PUT',{title:'Apunte',content:'Después de cerrar',category:'reflexion'})).status,200)
assert.equal((await (await request('/api/notes')).json()).find(note => note.id === 1).content,'Después de cerrar')
const wish = await request('/api/wishlist','POST',{title:'Próxima lectura',author:'Una autora',cover_url:'https://example.test/cover.jpg',source:'ia'})
assert.equal(wish.status,201)
const wishId = (await wish.json()).id
assert((await (await request('/api/wishlist')).json()).some(row => row.id === wishId && row.title === 'Próxima lectura'))

// Un modelo retirado puede responder 400 o 404. La biblioteca usa el respaldo en ambos casos.
process.env.GROQ_API_KEY = 'test-only'
try {
  for (const [status, code] of [[400, 'model_decommissioned'], [404, 'model_not_found']]) {
    const models = []
    const recommendations = [{title:'Una obra', author:'Una autora', reason:'Por sus temas.'}]
    globalThis.fetch = async (_url, init) => {
      models.push(JSON.parse(init.body).model)
      if (models.length === 1) return Response.json({error:{code, message:'Modelo retirado'}},{status})
      return Response.json({choices:[{message:{content:JSON.stringify({recommendations})}}]})
    }
    const response = await request('/api/books/recommend','POST',{})
    assert.equal(response.status,200)
    assert.deepEqual(await response.json(),recommendations)
    assert.deepEqual(models,['openai/gpt-oss-120b','openai/gpt-oss-20b'])
  }
} finally {
  globalThis.fetch = previousFetch
  if (previousKey === undefined) delete process.env.GROQ_API_KEY
  else process.env.GROQ_API_KEY = previousKey
}
