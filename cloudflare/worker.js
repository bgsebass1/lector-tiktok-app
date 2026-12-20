import page from "./generated/page.js"
import './generated/routes.js'
import {context,dispatch} from './adapter.js'
import {initialize,backup,importEmpty,verify} from './portability.js'
import {timingSafeEqual,createHash} from 'node:crypto'
const digest=x=>createHash('sha256').update(x).digest()
const fail=(error,status)=>Response.json({error},{status})
async function serve(req,env){
  const url=new URL(req.url), path=url.pathname, method=req.method
  if(method==='OPTIONS')return new Response(null,{status:204})
  if(path==='/migration'&&method==='GET'&&env.ALLOW_IMPORT==='yes')return new Response(page,{headers:{'Content-Type':'text/html;charset=utf-8','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self' https://lector-tiktok-app-production.up.railway.app; frame-ancestors 'none'; form-action 'none'"}})
  if(path==='/api/health')return Response.json({status:'ok',configured:!!env.DB&&!!(env.PLIEGO_PASSWORD?.trim().length>=16)})
  const secret=(env.PLIEGO_PASSWORD||'').trim()
  if(!env.DB||!(secret.length>=16))return fail('Configuración pendiente',503)
  if(!timingSafeEqual(digest(req.headers.get('Authorization')||''),digest('Bearer '+secret)))return fail('Contraseña incorrecta',401)
  const DB=env.DB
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
  if(method==='GET'&&['/api/backup','/api/export-all'].includes(path))return Response.json(await backup(DB))
  if(!(await DB.prepare('SELECT verified FROM pliego_import WHERE id=1').first())?.verified)return fail('Verificación pendiente',503)
  if(path==='/api/access')return Response.json({ok:true})
  if(['/api/import-all','/api/restore'].includes(path))return fail('La restauración requiere una base vacía para conservar la anterior.',409)
  return context.run(DB,()=>dispatch(req,url,body))
}
export default {
  async fetch(req,env){
    const allowedList=(env.APP_ORIGIN||'https://lector-tiktok-app-two.vercel.app').split(',').map(s=>s.trim()).filter(Boolean)
    const origin=req.headers.get('Origin')
    const selfOrigin=new URL(req.url).origin
    if(origin&&!allowedList.includes(origin)&&origin!==selfOrigin)return fail('Origen no permitido',403)
    const corsOrigin=origin&&allowedList.includes(origin)?origin:allowedList[0]
    let res
    try{res=await serve(req,env)}catch{res=fail('Operación interrumpida. Revisa la configuración y el formato de los datos.',500)}
    const headers=new Headers(res.headers)
    headers.set('Access-Control-Allow-Origin',corsOrigin)
    headers.set('Vary','Origin')
    headers.set('Access-Control-Allow-Methods','GET, POST, PATCH, PUT, DELETE, OPTIONS')
    headers.set('Access-Control-Allow-Headers','Content-Type, Authorization')
    headers.set('Cache-Control','no-store')
    return new Response(res.body,{status:res.status,headers})
  }
}
