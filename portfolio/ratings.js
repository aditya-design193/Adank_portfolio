import {fail} from './settings.js';
import {digest} from './storage.js';

// Separate from portfolio_changes, contact, media and sessions. Only the owner can initialize.
const create = [
 "CREATE TABLE IF NOT EXISTS adank_ratings (id INTEGER PRIMARY KEY, browser TEXT NOT NULL UNIQUE, stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5), author TEXT NOT NULL, note TEXT NOT NULL, state TEXT NOT NULL, revision TEXT NOT NULL, updated INTEGER NOT NULL)",
 "CREATE INDEX IF NOT EXISTS adank_rating_state ON adank_ratings(state,id)"
];
const field=(v,n)=>{
 if(v==null)return '';
 if(typeof v!=='string'||v.length>n) fail(400,'Check the length of your review and name.');
 return v.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim();
};
const hash=s=>digest(new Blob([s]));
const changed=r=>(r.meta?.changes??r.changes)>0;
const toggled="COALESCE((SELECT n FROM counts WHERE id='ratings.enabled'),0)=1";
function refresh(db){
 return ['count(*)','COALESCE(sum(stars),0)'].map((expr,i)=>db.prepare(
  "INSERT OR REPLACE INTO counts(id,n) SELECT 'ratings."+(i?'sum':'count')+"',"+expr+" FROM adank_ratings"));
}
async function summary(db){
 const rows=(await db.prepare("SELECT id,n FROM counts WHERE id IN ('ratings.enabled','ratings.sum','ratings.count')").all()).results;
 const get=k=>rows.find(x=>x.id==='ratings.'+k)?.n||0,count=get('count');
 return {enabled:get('enabled')===1,ready:rows.some(x=>x.id==='ratings.enabled'),count,average:count?Math.round(get('sum')*10/count)/10:null}
}
async function page(db,url,admin){
 const limit=10,before=Number(url.searchParams.get('before')||Number.MAX_SAFE_INTEGER);
 if(!Number.isSafeInteger(before)||before<1)fail(400,'Invalid page.');
 const bucket=admin?url.searchParams.get('filter')||'pending':'published';
 const rules={pending:"state='pending'",published:"state='published'",declined:"state='declined'",all:'1=1'};
 if(!Object.hasOwn(rules,bucket))fail(400,'Invalid filter.');
 const cols='id,stars,author,note,updated'+(admin?',state,revision':'');
 const rows=(await db.prepare('SELECT '+cols+' FROM adank_ratings WHERE '+rules[bucket]+' AND id<? ORDER BY id DESC LIMIT 11').bind(before).all()).results;
 return {reviews:rows.slice(0,limit),next:rows.length>limit?rows[limit-1].id:null}
}
async function throttle(db,req,now){
 const slot=Math.floor(now/60000);
 const bucket='rating:'+await hash(slot+'|'+(req.headers.get('CF-Connecting-IP')||'local'));
 const old=await db.prepare('SELECT n FROM limits WHERE id=?').bind(bucket).first();
 if(old?.n>=8)fail(429,'Please wait a minute before trying again.');
 const r=await db.prepare("INSERT INTO limits(id,deadline,n) VALUES(?,?,1) ON CONFLICT(id) DO UPDATE SET n=n+1 WHERE n<8").bind(bucket,(slot+1)*60000).run();
 if(!changed(r))fail(429,'Please wait a minute before trying again.');
 if(!old)await db.prepare("DELETE FROM limits WHERE id LIKE 'rating:%' AND deadline<=?").bind(now).run()
}
export async function ratings({req,db,url,admin,owner,read,body,json}){
 const {method}=req;
 if(admin&&!owner)fail(403,'Owner access required.');
 if(!['GET','POST'].includes(method))fail(405,'Unsupported method.');
 if(method==='POST'&&(!/^application\/json\b/i.test(req.headers.get('content-type')||'')||Number(req.headers.get('content-length'))>6000))fail(400,'Invalid rating request.');
 const x=method==='POST'?await body(4000):null;
 if(admin){
  if(method==='GET'){
   const s=await summary(db);
   if(!s.ready)return json({...s,pending:0,reviews:[],next:null});
   const pending=(await db.prepare("SELECT count(*) AS n FROM adank_ratings WHERE state='pending'").first()).n;
   return json({...s,pending,...await page(db,url,true)})
  }
  if(x.action==='toggle'&&typeof x.enabled==='boolean'){
   if(x.enabled)for(const q of create)await db.prepare(q).run();
   if(!x.enabled&&!(await summary(db)).ready)return json({ok:true});
   await db.prepare("INSERT OR REPLACE INTO counts(id,n) VALUES('ratings.enabled',?)").bind(+x.enabled).run();
   return json({ok:true})
  }
  if(!Number.isSafeInteger(x.id)||typeof x.revision!=='string'||x.revision.length!==36)fail(400,'Choose a rating.');
  let res;
  if(x.action==='remove'){
   [res]=await db.batch([db.prepare("DELETE FROM adank_ratings WHERE id=? AND revision=?").bind(x.id,x.revision),...refresh(db)])
  }else if(['publish','decline'].includes(x.action)){
   res=await db.prepare("UPDATE adank_ratings SET state=?,revision=? WHERE id=? AND revision=? AND note<>''").bind(x.action==='publish'?'published':'declined',crypto.randomUUID(),x.id,x.revision).run()
  }else fail(400,'Unknown action.');
  if(!changed(res))fail(409,'This review has changed. Refresh and check it again.');
  return json({ok:true})
 }
 const s=await summary(db);
 if(!s.enabled||(await read('settings'))?.maintenance){
  if(method==='GET')return json({enabled:false});
  fail(403,'Ratings are currently closed.')
 }
 if(method==='GET'){
  const out={enabled:true,count:s.count,average:s.average};
  return json(url.searchParams.get('reviews')==='1'?{...out,...await page(db,url,false)}:out)
 }
 if(typeof x.key!=='string'||!(/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/).test(x.key)||x.website)fail(400,'Use this browser to rate the portfolio.');
 const key=await hash('adank-rating|'+x.key);
 const prior=await db.prepare('SELECT stars,author,note,state,revision,updated FROM adank_ratings WHERE browser=?').bind(key).first();
 if(x.action==='mine')return json({mine:prior||null});
 if(x.action!=='save'||!Number.isInteger(x.stars)||x.stars<1||x.stars>5)fail(400,'Choose between one and five stars.');
 if((prior?.revision||'')!==x.revision)fail(409,'Your rating has changed. Reopen the form.');
 const note=field(x.note,500),author=note?field(x.author,50):'',now=Date.now();
 if(prior&&prior.stars===x.stars&&prior.author===author&&prior.note===note)return json({average:s.average,count:s.count,state:prior.state});
 const state=note?'pending':'empty',revision=crypto.randomUUID();
 await throttle(db,req,now);
 // A stale edit never creates a replacement for a removed review. Editing resets moderation.
 const stmt=prior?
  db.prepare('UPDATE adank_ratings SET stars=?,author=?,note=?,state=?,revision=?,updated=? WHERE browser=? AND revision=? AND '+toggled)
   .bind(x.stars,author,note,state,revision,now,key,x.revision):
  db.prepare('INSERT OR IGNORE INTO adank_ratings(browser,stars,author,note,state,revision,updated) SELECT ?,?,?,?,?,?,? WHERE '+toggled)
   .bind(key,x.stars,author,note,state,revision,now);
 const [saved]=await db.batch([stmt,...refresh(db)]);
 if(!changed(saved))fail(409,'Ratings changed. Reload this page.');
 const {average,count}=await summary(db);
 return json({average,count,state})
}
