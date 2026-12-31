import {DatabaseSync} from 'node:sqlite';
import {readFileSync as read,existsSync} from 'node:fs';
import {serve} from '../portfolio/service.js';
export const base=JSON.parse(read('portfolio/base.json')),home=read('portfolio/home.html','utf8'),studio=read('portfolio/studio.html','utf8');
export const mem=new DatabaseSync(':memory:');
mem.exec(read('schema.sql','utf8'));
export const DB={
 prepare(sql){
  const q=mem.prepare(sql);
  const bound=(...args)=>({run:()=>q.run(...args),first:()=>q.get(...args),all:()=>({results:q.all(...args)})});
  return {...bound(),bind:bound}
 },
 batch(queries){mem.exec('BEGIN');try{const a=queries.map(q=>q.run());mem.exec('COMMIT');return a}catch(e){mem.exec('ROLLBACK');throw e}}
};
const store=new Map();
export const MEDIA={
 async get(k,type){
  const buf=store.has(k)?store.get(k):existsSync('demo-media/'+k)?read('demo-media/'+k):null;
  if(!buf)return null;
  return type==='stream'?new Response(buf).body:new Response(buf).arrayBuffer()
 },
 async put(k,v){store.set(k,v)},async delete(k){store.set(k,null)}
};
export const env={DB,MEDIA};
export const call=(path,owner=false,data=null,headers={},method=data?'POST':'GET')=>{
 const o='https://adank.example';
 return serve(new Request(o+path,{method,headers:{...(data?{Origin:o,'X-Adank':'1'}:{}),...headers},body:data?data instanceof FormData?data:JSON.stringify(data):undefined}),env,base,home,studio,owner)
};
export const decode=async res=>JSON.parse((await res.text()).split('window.ADANK=')[1].split(';</script>')[0]);

