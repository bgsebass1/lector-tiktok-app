import {schema,tables} from './generated/schema.js'
const names=Object.keys(tables)
const q=s=>'"'+s+'"'
export async function backup(DB) {
  const rows=await DB.batch(names.map(t=>DB.prepare('SELECT * FROM '+q(t)+' ORDER BY 1')))
  return {app:'pliego',version:2,exported_at:new Date().toISOString(),data:Object.fromEntries(names.map((t,i)=>[t,rows[i].results]))}
}
export function normalized(data){
  if(!Array.isArray(data?.books)||!data.books.length)throw Error('Missing books')
  for(const t of Object.keys(data))if(!Object.hasOwn(tables,t))throw Error('Unexpected table')
  return Object.fromEntries(names.map(t=>{
    const rows=data[t]??(['narratives','narrative_beats','reading_checkpoints'].includes(t)?[]:null)
    if(!Array.isArray(rows))throw Error('Missing table: '+t)
    const cols=tables[t]
    const sorted=rows.map(row=>{
      if(!Number.isSafeInteger(row[cols[0]])||Object.keys(row).length!==cols.length||
        !cols.every(c=>Object.hasOwn(row,c)&&(row[c]===null||['number','string'].includes(typeof row[c]))))
        throw Error('Invalid row: '+t)
      return Object.fromEntries(cols.map(c=>[c,row[c]]))
    }).sort((a,b)=>a[cols[0]]-b[cols[0]])
    return [t,sorted]
  }))
}
// A D1 batch is transactional. A CHECK constraint aborts concurrent or repeated imports.
// Every identifier here comes from the fixed application schema, never from the upload.
export async function initialize(DB){
  const statements=schema.split(';').map(x=>x.trim()).filter(Boolean)
  statements.push('CREATE TABLE IF NOT EXISTS pliego_import (id INTEGER PRIMARY KEY CHECK(id=1), verified INTEGER NOT NULL DEFAULT 0)')
  await DB.batch(statements.map(s=>DB.prepare(s)))
}
export async function importEmpty(DB,source){
  const data=normalized(source)
  const exists=names.map(t=>'EXISTS(SELECT 1 FROM '+q(t)+')').join(' OR ')
  const writes=[DB.prepare('INSERT INTO pliego_import(id) SELECT CASE WHEN '+exists+' THEN 0 ELSE 1 END')]
  for(const t of names){
    if(!data[t].length)continue
    const cols=tables[t]
    const extract=cols.map(c=>"json_extract(value,'$."+c+"')").join(',')
    const sql='INSERT INTO '+q(t)+' ('+cols.map(q).join(',')+') SELECT '+extract+' FROM json_each(?)'
    writes.push(DB.prepare(sql).bind(JSON.stringify(data[t])))
  }
  await DB.batch(writes)
}
export async function verify(DB,source){
  const expected=normalized(source)
  const actual=normalized((await backup(DB)).data)
  if(JSON.stringify(expected)!==JSON.stringify(actual))throw Error('Verification failed')
  await DB.prepare('UPDATE pliego_import SET verified=1 WHERE id=1').run()
  return Object.fromEntries(names.map(t=>[t,actual[t].length]))
}
