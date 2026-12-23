import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import worker from './worker.js'
import {tables,schema} from './generated/schema.js'
import {routes} from './adapter.js'
import {initialize,importEmpty,backup,verify,normalized} from './portability.js'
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
// A legacy backup has no checkpoints. A saved range survives reload and retries.
const legacy=structuredClone(data)
delete legacy.reading_checkpoints
const initial=await (await request('/api/reading/stats')).json()
const update={book_id:2,previous_id:0,request_key:crypto.randomUUID(),start_page:1,end_page:80,total_pages:160,finished:false,minutes:47}
const save=body=>request('/api/reading/progress','POST',body)
assert.equal((await save({...update,end_page:161})).status,400)
const first=await (await save(update)).json()
assert(first.id>0)
assert.equal((await (await save(update)).json()).id,first.id)
assert.equal((await save({...update,request_key:crypto.randomUUID()})).status,409)
assert.equal((await (await request('/api/reading/progress?bookId=2')).json())[0].end_page,80)
const last={...update,previous_id:first.id,request_key:crypto.randomUUID(),start_page:80,end_page:160,minutes:45,finished:true}
assert.equal((await save({...last,start_page:70})).status,409)
const finished=await (await save(last)).json()
assert.equal(finished.finished,1)
assert.equal((await save({...last,previous_id:finished.id,start_page:160,request_key:crypto.randomUUID()})).status,409)
const timed=await (await request('/api/reading/sessions?bookId=2')).json()
assert.deepEqual(timed.map(s=>s.pages).sort(),[79,80])
const stats=await (await request('/api/reading/stats')).json()
assert.equal(stats.totalMinutes-initial.totalMinutes,92)
assert.equal(stats.totalSessions-initial.totalSessions,2)
assert.equal((await backup(DB)).data.reading_checkpoints.length,3)
const plainBook=await (await request('/api/books','POST',{title:'Sin cronómetro',author:'María'})).json()
assert.equal((await save({...update,book_id:plainBook.id,request_key:crypto.randomUUID(),minutes:null})).status,200)
assert.deepEqual(await (await request('/api/reading/sessions?bookId='+plainBook.id)).json(),[])
assert.equal((await (await request('/api/reading/stats')).json()).totalMinutes,stats.totalMinutes)
assert.equal(normalized(legacy).reading_checkpoints.length,0)
assert.equal((await request('/api/books/2','DELETE')).status,200)
assert.equal((await request('/api/books/2')).status,404)
console.log('OK:',routes.length,'routes;',count,'GET paths; 27 tables; rollback, auth, verification, create and delete.')
