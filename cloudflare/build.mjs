import {readFileSync as read, writeFileSync as write, mkdirSync,readdirSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {parse} from 'acorn'
const src=f=>read('../backend/src/'+f+'.ts','utf8')
const mounts=[...src('index').matchAll(/app\.use\("([^"]+)", (\w+Router)\)/g)].filter(m=>m[2]!=='backupRouter')
const schema=src('db').split('db.exec(`').at(-1).split('`);')[0].replace(/\/\*[^]*?\*\//g,'').replace(/--[^\n]*/g,'').trim()
const tables=Object.fromEntries([...schema.matchAll(/CREATE TABLE IF NOT EXISTS (\w+)\s*\(([^]*?)\);/g)].map(([,name,fields])=>[name, [...fields.matchAll(/^\s*(\w+)\s+(?:INTEGER|TEXT|REAL|BLOB|NUMERIC)\b/gmi)].map(m=>m[1])]))
if(Object.keys(tables).length!==27)throw Error('Review schema changes')
const progressSchema=schema.split(';').find(s=>s.includes('CREATE TABLE IF NOT EXISTS reading_checkpoints'))
mkdirSync('generated',{recursive:true})
write('generated/progressSchema.js','export default '+JSON.stringify(progressSchema))
write('generated/schema.js','export const schema='+JSON.stringify(schema)+';\nexport const tables='+JSON.stringify(tables,null,2))
write('generated/db.js','export {db} from "../adapter.js"')
let index=''
for(const dir of ['config','data','services','routes']){
 mkdirSync('generated/'+dir,{recursive:true})
 for(const file of readdirSync('../backend/src/'+dir).filter(f=>f.endsWith('.ts')&&!f.endsWith('.d.ts')&&f!=='backup.ts')){
  const name=dir+'/'+file.slice(0,-3)
  let s=stripTypeScriptTypes(src(name),{mode:'transform'})
  if(dir==='routes'){
   const router=s.match(/export const (\w+Router) = Router\(/)[1]
   const path=mounts.find(m=>m[2]===router)[1]
   index+='import "./'+name+'.js";\n'
   s=s.replace('from "express"','from "../../adapter.js"').replace('Router();','Router("'+path+'");')
   if(file==='flashcards.ts')s=s.replace(/const tx = db.transaction[^]*?tx\(cards\);/,'await db.batch(cards.filter(c=>c.front && c.back).map(c=>insert.bind(book.id,book.title,c.front,c.back)));')
   if(file==='narratives.ts')s=s.replace(/\(r.ramas \?\? \[\]\).slice\(0, 3\).forEach\(\(rama, i\)=>\{([^]*?)\}\);/,'for(const [i,rama] of (r.ramas??[]).slice(0,3).entries()){$1}').replace(/\(beats \?\? \[\]\).forEach\(\(b, i\)=>\{([^]*?)\}\);/,'for(const [i,b] of (beats??[]).entries()){$1}').replace('if (!b?.title) return;', 'if (!b?.title) continue;')
   if(/\.transaction\(|\.forEach\(/.test(s))throw Error('Review batch conversion: '+file)
   // Insert await only at database calls and their helper functions.
   const edits=[]
   function visit(n,fn){
    if(!n || !n.type)return
    if(/Function/.test(n.type))fn=n
    if(n.type==='CallExpression'){
     const callee=s.slice(n.callee.start,n.callee.end)
     if(/^(db\.prepare\([\s\S]*\)|insert|upd|del)\.(run|get|all)$/.test(callee)||/^(allBeats|maxChildPosition|beatPath|deleteBeatTree|touch|insertTree|getNote|row)$/.test(callee)){
      if(!fn)throw Error('Missing scope')
      if(!fn.async){edits.push([fn.start,'async ']);fn.async=true}
      edits.push([n.start,'(await '],[n.end,')'])
     }
    }
    for(const x of Object.values(n))if(Array.isArray(x))x.forEach(y=>visit(y,fn));else if(typeof x==='object')visit(x,fn)
   }
   visit(parse(s,{ecmaVersion:'latest',sourceType:'module'}))
   for(const [i,v] of edits.sort((a,b)=>b[0]-a[0]))s=s.slice(0,i)+v+s.slice(i)
   parse(s,{ecmaVersion:'latest',sourceType:'module'})
  }
  write('generated/'+name+'.js',s)
 }
}
write('generated/routes.js',index)
write('generated/page.js','export default '+JSON.stringify(read('migration.html','utf8')))
