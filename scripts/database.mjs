import {DatabaseSync} from 'node:sqlite';
export class LocalD1 {
 constructor(file=':memory:'){this.sqlite=new DatabaseSync(file);this.sqlite.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;')}
 prepare(sql){
  const db=this.sqlite;
  function create(args=[]){
   const bind=(...values)=>create(values.map(v=>v===undefined?null:v));
   const call=(method)=>{let s=db.prepare(sql);return s[method](...args)};
   return {bind,first:async()=>call('get')||null,all:async()=>({results:call('all')}),run:async()=>({meta:call('run')}),
    _run:()=>{let s=db.prepare(sql);return s.reader?s.all(...args):s.run(...args)}};
  }return create();
 }
 async batch(stmts){
  this.sqlite.exec('BEGIN IMMEDIATE');
  try{let out=stmts.map(s=>({meta:s._run()}));this.sqlite.exec('COMMIT');return out}
  catch(e){this.sqlite.exec('ROLLBACK');throw e}
 }
 close(){this.sqlite.close()}
}
