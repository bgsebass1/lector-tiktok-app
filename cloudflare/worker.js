import progressSchema from './generated/progressSchema.js'
const upgraded = new WeakSet()
async function ensureProgress(DB) {
  if (upgraded.has(DB)) return
  await DB.prepare(progressSchema).run()
  upgraded.add(DB)
}
import page from "./generated/page.js"
import './generated/routes.js'
import {checkSession,issueSession,revokeSession,sessionSchema} from './generated/services/deviceSessions.js'
import {context,dispatch,db} from './adapter.js'
import {initialize,backup,importEmpty,verify} from './portability.js'
import {timingSafeEqual,createHash} from 'node:crypto'
const digest=x=>createHash('sha256').update(x).digest()
const fail=(error,status)=>Response.json({error},{status})
async function serve(req,env){
  const url=new URL(req.url), path=url.pathname, method=req.method
  if(method==='OPTIONS')return new Response(null,{status:204})
  if(path==='/migration'&&method==='GET'&&env.ALLOW_IMPORT==='yes')return new Response(page,{headers:{'Content-Type':'text/html;charset=utf-8','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self' https://lector-tiktok-app-production.up.railway.app; frame-ancestors 'none'; form-action 'none'"}})
  if(path==='/api/health')return Response.json({status:'ok',configured:!!env.DB&&!!env.PLIEGO_PASSWORD})
  if(!env.DB||!(env.PLIEGO_PASSWORD?.length>=16))return fail('Configuración pendiente',503)
  const DB=env.DB, header=req.headers.get('Authorization')||''
  const login=path==='/api/session'&&method==='POST'
  const credentials=login ? await req.json().catch(()=>null) : null
  const owner=typeof credentials?.password==='string'
    ? timingSafeEqual(digest(credentials.password),digest(env.PLIEGO_PASSWORD))
    : timingSafeEqual(digest(header),digest('Bearer '+env.PLIEGO_PASSWORD))
  if(login&&owner){
    await DB.prepare(sessionSchema).run()
    return Response.json(await context.run(DB,()=>issueSession(db,env.PLIEGO_PASSWORD)))
  }
  if(login)return fail('Contraseña incorrecta',401)
  if(!owner){
    if(!header.startsWith('Session ')||!path.startsWith('/api/'))return fail('Contraseña incorrecta',401)
    if(!await DB.prepare("SELECT 1 FROM sqlite_master WHERE name='device_sessions' AND type='table'").first())return fail('Sesión caducada',401)
    if(!await context.run(DB,()=>checkSession(db,header,env.PLIEGO_PASSWORD,path==="/api/access")))return fail('Contraseña incorrecta',401)
    if(path==='/api/session'){
      if(method!=='DELETE')return fail('Se requiere la contraseña de Pliego.',401)
      await context.run(DB,()=>revokeSession(db,header,env.PLIEGO_PASSWORD))
      return Response.json({ok:true})
    }
  }
  let body={}
  if(method!=='GET'&&method!=='HEAD'){
    try{body=JSON.parse((await req.text())||'{}')}catch{return fail('JSON inválido',400)}
  }
  if(method==='POST'&&['/migration/init','/migration/import','/migration/verify'].includes(path)){
    if(env.ALLOW_IMPORT!=='yes')return fail('Importación cerrada',403)
    if(path.endsWith('/init')){await initialize(DB); return Response.json({initialized:true})}
    if(body.app!=='pliego'||body.version!==2)return fail('Formato incompatible',400)
    if(path.endsWith('/import')){
      await importEmpty(DB,body.data)
      return Response.json({pendingVerification:true})
    }
    return Response.json({verified:await verify(DB,body.data)})
  }
  if(path.startsWith('/api/reading/') || ['/api/backup','/api/export-all'].includes(path)) await ensureProgress(DB)
  if(method==='GET'&&['/api/backup','/api/export-all'].includes(path))return Response.json(await backup(DB))
  if(!(await DB.prepare('SELECT verified FROM pliego_import WHERE id=1').first())?.verified)return fail('Verificación pendiente',503)
  if(path==='/api/access')return Response.json({ok:true})
  if(['/api/import-all','/api/restore'].includes(path))return fail('La restauración requiere una base vacía para conservar la anterior.',409)
  return context.run(DB,()=>dispatch(req,url,body))
}
export default {
  async fetch(req,env){
    const allowed=env.APP_ORIGIN||'https://lector-tiktok-app-two.vercel.app'
    const origin=req.headers.get('Origin')
    if(origin&&origin!==allowed&&origin!==new URL(req.url).origin)return fail('Origen no permitido',403)
    let res
    try{res=await serve(req,env)}catch{res=fail('Operación interrumpida. Revisa la configuración y el formato de los datos.',500)}
    const headers=new Headers(res.headers)
    headers.set('Access-Control-Allow-Origin',allowed)
    headers.set('Access-Control-Allow-Methods','GET, POST, PATCH, PUT, DELETE, OPTIONS')
    headers.set('Access-Control-Allow-Headers','Content-Type, Authorization')
    headers.set('Cache-Control','no-store')
    return new Response(res.body,{status:res.status,headers})
  }
}
