import {ratings} from './ratings.js';
import {text,validate,preferences,publicSettings,validMail,fail} from './settings.js';
import {inspect,storeFile,erase,mediaResponse,digest} from './storage.js';

const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'DENY','Permissions-Policy':'geolocation=(), camera=(), microphone=()'};
const json=(obj,status=200)=>Response.json(obj,{status,headers});
const clean=x=>JSON.stringify(x).replaceAll('<','\\u003c');
const attr=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const visible=x=>x?.state==='In gallery'&&!x.deleted;
// Only the private Studio may be embedded, and only by this exact origin.
function webPage(template,method,{editor=false,privatePage=false,status=200,payload,meta=''}={}){
 const nonce=crypto.randomUUID().replaceAll('-','');
 const h={...headers,'Content-Type':'text/html;charset=utf-8',
  'X-Frame-Options':editor?'SAMEORIGIN':'DENY',
  'Content-Security-Policy':"default-src 'self'; script-src 'self' 'nonce-"+nonce+"'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' https://identitytoolkit.googleapis.com; font-src 'self'; frame-src 'self'; frame-ancestors "+(editor?"'self'":"'none'")+"; object-src 'none'; form-action 'self'; base-uri 'none'"};
 if(privatePage||status!==200)h['X-Robots-Tag']='noindex, nofollow';
 const html=template.replaceAll('<script>', '<script nonce="'+nonce+'">').replace('__CATALOGUE__',()=>clean(payload)).replace('<!--meta-->',()=>meta);
 return new Response(method==='HEAD'?null:html,{status,headers:h})
}
const maintenance=`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>ADANK · Gallery paused</title><link rel="stylesheet" href="/adank/photo.css"></head>
<body class="paused-gallery"><main>
<button id="manage" aria-haspopup="dialog"><img src="/adank/profile.webp" width="80" height="80" alt="ADANK">Manage portfolio</button>
<h1>ADANK</h1><p>The gallery will be back soon.</p></main>
<script>window.ADANK={server:true,paused:true};</script><script src="/adank/owner.js"></script></body></html>`;
const prepared=new WeakMap();
function indexOf(base){
 if(!prepared.has(base))prepared.set(base,new Map([...base.photos,...base.movies].map(x=>[x.id,x])));
 return prepared.get(base)
}
export function groups(items,names,settings,admin){
 const keys=new Set(items.flatMap(x=>[x.category,...(x.extra||[])]));
 const order=settings.albums.map(a=>a.name);
 const result=[];
 for(const key of new Set([...order,...keys])){
  if(!keys.has(key))continue;
  const info=settings.albums.find(x=>x.name===key);
  if(!admin&&info?.hidden)continue;
  result.push([key,info?.title||(Object.hasOwn(names,key)?names[key]:key)])
 }
 return Object.fromEntries(result)
}
function pageHead(url,rows,settings){
 const work=rows.find(p=>p.id===url.searchParams.get('work')),album=url.searchParams.get('collection');
 const cfg=settings.albums.find(a=>a.name===album);
 const matching=album&&!cfg?.hidden?rows.filter(p=>p.category===album||p.extra?.includes(album)):[];
 const item=work||matching.find(p=>p.id===cfg?.cover)||matching[0];
 const title=work?.title||(matching.length?(cfg?.title||album):'ADANK · Aditya Raj & Ankush Raj');
 const cover=item?.poster||item?.src||(rows.some(p=>p.id==='P097')?'/api/banner':'/adank/profile.webp');
 const desc=work?.story||(!work&&matching.length&&cfg?.story)||'Photography & Cinematography · Two lenses. One story.';
 const tags={'og:type':'website','og:site_name':'ADANK','og:title':title,'og:description':desc,'og:image':new URL(cover,url).href,'og:url':url.href};
 return Object.entries(tags).map(([k,v])=>'<meta property="'+k+'" content="'+attr(v)+'">').join('')+'<meta name="twitter:card" content="summary_large_image">'
}
function expose(p){
 const {file,cover,sound,bytes,silentSize,soundSize,upload,sha,revision,...row}=p;
 return row
}
export async function serve(req,env,base,home,studio,owner=false){
 try{
 const db=env.DB,kv=env.MEDIA,url=new URL(req.url),path=url.pathname.replace(/\/$/,'')||'/',method=req.method;
 const admin=path==='/studio'||path.startsWith('/studio/');
 if(admin&&!owner)fail(403,'Sign in through the ADANK profile to manage the portfolio.');
 if(!db||!kv)fail(503,'Storage needs to be configured.');
 if(method==='POST'&&(req.headers.get('X-Adank')!=='1'||req.headers.get('Origin')!==url.origin))fail(403,'Please use this site.');
 const defaults=indexOf(base);
 const read=async id=>{
  const r=await db.prepare('SELECT content FROM portfolio_changes WHERE id=?').bind(id).first();
  return r?JSON.parse(r.content):defaults.get(id)
 };
 const put=(key,obj)=>db.prepare('INSERT INTO portfolio_changes(id,content,updated) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET content=excluded.content,updated=excluded.updated').bind(key,JSON.stringify(obj),Date.now());
 // A settings save may only replace the version loaded by this Studio tab.
 const currentVersion="COALESCE((SELECT json_extract(content,'$.settingsVersion') FROM portfolio_changes WHERE id='settings'),'')";
 const settingsWrite=(settings,expected)=>db.prepare(`
  INSERT INTO portfolio_changes(id,content,updated)
  SELECT 'settings',?,? WHERE ${currentVersion}=?
  ON CONFLICT(id) DO UPDATE SET content=excluded.content,updated=excluded.updated
 `).bind(JSON.stringify(settings),Date.now(),text(expected,50));
 const verifyWrite=result=>{
  if((result.meta?.changes??result.changes)===0)fail(409,'Settings changed in another tab. Reload Studio before saving. Your newer settings are safe.')
 };
 // On restore the batch installs its version first. A stale tab then changes no rows.
 const change=(row,old,restoreVersion='')=>db.prepare(`
  INSERT INTO portfolio_changes(id,content,updated)
  SELECT ?,?,? WHERE ?='' OR ${currentVersion}=?
  ON CONFLICT(id) DO UPDATE SET content=excluded.content,updated=excluded.updated
  WHERE COALESCE(json_extract(portfolio_changes.content,'$.revision'),0)=?
   AND COALESCE(json_extract(portfolio_changes.content,'$.deleted'),0)=0
 `).bind(row.id,JSON.stringify({...row,revision:(old.revision||0)+1}),Date.now(),restoreVersion,restoreVersion,old.revision||0);
 const save=async(row,old)=>{
  const out=await change(row,old).run();if((out.meta?.changes??out.changes)===0)fail(409,'Changed in another window. Reload and try again.');
  return {...row,revision:(old.revision||0)+1}
 };
 const body=async(limit=60000)=>{
  const raw=await req.text();if(raw.length>limit)fail(413,'Request too large.');
  try{const x=JSON.parse(raw);if(x&&typeof x==='object')return x}catch{}
  fail(400,'Invalid request')
 };
 if(path==='/api/ratings'||path==='/studio/api/ratings')return await ratings({req,db,url,admin,owner,read,body,json});
 const catalogue=async()=>{
  const edits=await db.prepare('SELECT id,content FROM portfolio_changes ORDER BY updated DESC').all();
  const map=new Map(defaults),newIds=[];let settings=preferences();
  for(const r of edits.results){
   const x=JSON.parse(r.content);
   if(r.id==='settings'){settings=preferences(x);if(path==='/studio')settings.settingsVersion=x.settingsVersion||'';continue}
   map.set(r.id,x);if(x.upload&&!x.deleted)newIds.push(r.id)
  }
  const items=[...newIds,...base.photoOrder,...base.videoOrder].map(id=>map.get(id)).filter(x=>x&&!x.deleted);
  return {items,settings}
 };
 if(method==='GET'||method==='HEAD'){
  if(path.startsWith('/api/media/')||path.startsWith('/studio/api/media/')||path==='/api/banner'){
   const banner=path==='/api/banner',m=banner?['','P097','banner']:/^\/api\/media\/([PVU][A-Za-z0-9]+)(?:-(small))?$/.exec(path.replace(/^\/studio\//,'/'));
   if(!m)fail(404,'Unavailable.');
   const [item,prefs]=await Promise.all([read(m[1]),read('settings')]);
   if(!owner&&prefs?.maintenance)fail(503,'Gallery paused.');
   return await mediaResponse(req,kv,item,m[2],owner)
  }
  if(path==='/'||path==='/studio'||path==='/studio/preview'){
   const {items,settings}=await catalogue(),editor=path==='/studio';
   if(settings.maintenance&&!owner)return webPage(maintenance,method,{status:503});
   const all=items.filter(x=>editor||visible(x)).sort((a,b)=>Number(!!b.pin)-Number(!!a.pin));
   const rows=editor?all.map(item=>{
    const x={...item};for(const k of ['src','thumb','poster'])if(x[k])x[k]='/studio'+x[k];return x
   }):all.map(expose),photos=rows.filter(x=>!x.kind),movies=rows.filter(x=>x.kind);
   const payload={server:true,owner,homeSlides:base.homeSlides.filter(id=>photos.some(p=>p.id===id&&visible(p))),settings:editor?settings:publicSettings(settings,rows),collections:groups(photos,base.collections,settings,editor),filmGroups:groups(movies,base.filmGroups,settings,editor),photos,movies,photoOrder:photos.map(x=>x.id),videoOrder:movies.map(x=>x.id)};
   const template=editor?studio:home.replaceAll('adank_143',()=>settings.contact.showInstagram?settings.contact.instagram:'hidden');
   return webPage(template,method,{meta:pageHead(url,rows.filter(visible),settings),editor,privatePage:admin||owner,payload})
  }
  if(path==='/studio/api/messages'){
   const rows=await db.prepare('SELECT * FROM inbox ORDER BY created DESC LIMIT 200').all();
   const v=await db.prepare("SELECT n FROM counts WHERE id='views'").first();
   return json({views:v?.n||0,inbox:rows.results.map(x=>({...JSON.parse(x.content),id:x.id,created:x.created,read:x.seen}))})
  }
  fail(404,'Unavailable.')
 }
 if(method!=='POST')fail(405,'Unsupported method.');
 if(path==='/api/contact'){
  const prefs=preferences(await read('settings')),c=prefs.contact;
  if(!c.form||prefs.maintenance)fail(403,'Contact form is closed.');
  const x=await body(5000),name=text(x.name,80),email=text(x.email,180),message=text(x.message,2000);
  if(!name||!validMail(email)||message.length<5||x.website)fail(400,'Check the contact details.');
  const fresh=await db.prepare('SELECT COUNT(*) AS n FROM inbox WHERE created>?').bind(Date.now()-60000).first();
  if(fresh.n>=8)fail(429,'Try again in a minute.');
  await db.prepare('INSERT INTO inbox (id,content,created) VALUES (?,?,?)').bind(crypto.randomUUID(),JSON.stringify({name,email,message,topic:text(x.topic,64),date:text(x.date,18),location:text(x.location,100)}),Date.now()).run();
  return json({ok:true})
 }
 if(path==='/api/view'){
  if(!owner)await db.prepare("INSERT INTO counts (id,n) VALUES ('views',1) ON CONFLICT(id) DO UPDATE SET n=n+1").run();
  return json({ok:true})
 }
 if(!admin||!owner||!path.startsWith('/studio/api/'))fail(403,'Only the owner can make changes.');
 const route=path.slice('/studio/api/'.length);
 if(route==='read'){
  const x=await body();await db.prepare('UPDATE inbox SET seen=? WHERE id=?').bind(x.read?1:0,text(x.id)).run();return json({ok:true})
 }
 if(route==='settings'){
  const x=await body(),p={...preferences(x),settingsVersion:crypto.randomUUID()};
  // Check changed lists only. Hiding an old cover must not block a Contact edit.
  const current=preferences(await read('settings'));
  if(p.portrait&&p.portrait!==current.portrait){
   const portrait=await read(p.portrait);
   if(!visible(portrait)||portrait.kind)fail(400,'Choose a visible photo for About or use the original portrait.')
  }
  for(const device of ['mobile','desktop']){
   if(JSON.stringify(x[device]??[])===JSON.stringify(current[device]))continue;
   if(x[device]!=null&&(!Array.isArray(x[device])||x[device].length>4||x[device].length!==p[device].length||new Set(p[device]).size!==p[device].length))
    fail(400,'Choose up to four different photos per screen.');
   for(const id of p[device]){
    const item=await read(id);
    if(!visible(item)||item.kind)fail(400,'A slide is no longer in the gallery. Refresh Studio and choose an available photo.')
   }
  }
  verifyWrite(await settingsWrite(p,x.settingsVersion).run());
  return json(p)
 }
 if(route==='restore'){
  const x=await body(900000),old=await catalogue();
  if(x.format!=='ADANK-1'||!Array.isArray(x.rows)||x.rows.length>900)fail(400,'Choose a valid ADANK backup.');
  const saved=new Map(x.rows.map(a=>[a.id,a])),edits=[];
  const restored={...preferences(x.settings),settingsVersion:crypto.randomUUID()};
  for(const a of old.items){
   if(!saved.has(a.id))continue;
   const cfg=saved.get(a.id);
   const row=validate(a,{...a,...cfg,pin:cfg.pin===true,download:cfg.download===true,audio:!!a.sound&&(cfg.audio??a.audio)});
   edits.push(change(row,a,restored.settingsVersion))
  }
  if(!edits.length)fail(400,'No matching works.');
  const [result,...applied]=await db.batch([settingsWrite(restored,x.expectedVersion),...edits]);
  verifyWrite(result);
  return json({count:applied.filter(r=>(r.meta?.changes??r.changes)>0).length})
 }
 if(route==='edit'||route==='delete'){
  const x=await body(),old=await read(text(x.id));
  if(!old?.id||old.deleted)fail(404,'Missing work.');
  if((x.revision||0)!==(old.revision||0))fail(409,'This work has changed. Please reload.');
  if(route==='edit')return json(await save(validate(old,x),old));
  if(x.confirm!=='DELETE '+old.id)fail(400,'Confirm the exact item before deletion.');
  const tomb={id:old.id,deleted:true,purge:old};
  await save(tomb,old);
  try{await erase(kv,old);await put(old.id,{id:old.id,deleted:true}).run()}
  catch{return json({ok:true,pending:true})}
  return json({ok:true})
 }
 if(route==='cleanup'){
  const result=await db.prepare("SELECT id,content FROM portfolio_changes WHERE json_extract(content,'$.deleted')=1").all();
  let count=0;
  for(const x of result.results){const row=JSON.parse(x.content);if(!row.purge)continue;
   await erase(kv,row.purge);await put(x.id,{id:x.id,deleted:true}).run();count++
  }
  return json({count})
 }
 if(route==='upload'||route==='version'||route==='poster'){
  if(Number(req.headers.get('content-length'))>33*1024*1024)fail(413,'Upload limit exceeded.');
  const form=await req.formData(),main=form.get('work'),ext=await inspect(main,route==='poster');
  const film=ext==='mp4'||ext==='webm',sound=form.get('approved')==='yes',silent=form.get('silent')==='yes';
  if(film&&sound===silent)fail(400,'Confirm the sound status of this video.');
  if(route!=='upload'){
   const old=await read(text(form.get('id')));
   if(!old?.kind||old.deleted)fail(404,'Choose a film.');
   if(route==='version'&&!film)fail(400,'Choose a video.');
   if(route==='version'&&Math.abs(Number(form.get('duration'))-old.duration)>2)fail(400,'Choose the same film with matching duration.');
   const next={...old},key=await storeFile(kv,main,ext),remove={};
   if(route==='poster'){remove.cover=old.cover;next.cover=key}
   else if(sound){remove.sound=old.sound;remove.soundSize=old.soundSize;next.sound=key;next.soundSize=main.size;next.audio=true}
   else{remove.file=old.file;remove.bytes=old.silentSize||old.bytes;next.file=key;next.silentSize=main.size;next.audio=false}
   const changed=await save(next,old);
   if(remove.cover||remove.sound||remove.file)await erase(kv,remove);
   return json(changed)
  }
  const cover=form.get('cover'),coverExt=await inspect(cover,true),hash=await digest(main),id='U'+hash.slice(0,32);
  const common=await catalogue();
  if(common.items.some(x=>x.sha===hash||x.id===id))fail(409,'This file is already in the library.');
  const size=k=>Math.min(16000,Math.max(1,Number(form.get(k))||1)),src='/api/media/'+id;
  const row={id,sha:hash,upload:true,state:'Draft',title:text(form.get('title'),95)||'New work',category:'Unassigned',src,bytes:main.size,width:size('width'),height:size('height'),thumbWidth:size('small')};
  if(film)Object.assign(row,{poster:src+'-small',duration:size('duration'),audio:sound,kind:'Reels',angle:0});else row.thumb=src+'-small';
  const key=await storeFile(kv,main,ext);
  if(film&&sound){row.sound=key;row.soundSize=main.size}else row.file=key;
  try{
   row.cover=await storeFile(kv,cover,coverExt);
   await put(id,row).run()
  }catch(e){await erase(kv,row);throw e}
  return json(row)
 }
 fail(404,'Unknown operation.')
 }catch(e){return json({error:e.status?e.message:'Could not finish the request. Please retry.'},e.status||500)}
}

