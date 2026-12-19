import { AsyncLocalStorage } from 'node:async_hooks'
export const context = new AsyncLocalStorage()
export const routes = []
export function Router(base) {
  return Object.fromEntries(['get','post','put','delete','patch'].map(method =>
    [method, (path,handle) => {
      const parts=(base+path).split('/').filter(Boolean)
      routes.push({method:method.toUpperCase(),parts,handle})
    }]))
}
export const db = {
  prepare(sql) {
    const statement=context.getStore().prepare(sql)
    const bind=(...args)=>args.length?statement.bind(...args.map(x=>x??null)):statement
    return {
      bind,
      get:async (...args)=>(await bind(...args).first())??undefined,
      all:async (...args)=>(await bind(...args).all()).results,
      run:async (...args)=>{
        const {meta}=await bind(...args).run()
        return {lastInsertRowid:meta.last_row_id,changes:meta.changes}
      }
    }
  },
  batch:items=>items.length?context.getStore().batch(items):[]
}
export async function dispatch(request,url,body) {
  const parts=url.pathname.split('/').filter(Boolean)
  for(const route of routes){
    if(route.method!==request.method||parts.length!==route.parts.length)continue
    const params={}
    if(!route.parts.every((v,i)=>v.startsWith(':')?
      (params[v.slice(1)]=decodeURIComponent(parts[i]),true):v===parts[i]))continue
    let status=200, response
    const res={
      status(n){status=n;return this},
      json(payload){response=Response.json(payload??null,{status});return response}
    }
    await route.handle({body,params,query:Object.fromEntries(url.searchParams)},res)
    if(!response)throw Error('Empty response')
    return response
  }
  return Response.json({error:'Ruta inexistente'},{status:404})
}
