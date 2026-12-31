// The browser sends the password directly to Firebase. ADANK only receives
// a short-lived ID token. D1 stores a digest, never a password or reusable token.
import {importX509,jwtVerify} from 'jose';
const certsURL='https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const cookieName='__Host-adank';
const common={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'};
const reply=(data,status=200,cookie)=>Response.json(data,{status,headers:{...common,...(cookie?{'Set-Cookie':cookie}:{})}});
const cookie=(value,age)=>cookieName+'='+value+'; Path=/; Max-Age='+age+'; Secure; HttpOnly; SameSite=Strict';
const blocked=()=>reply({error:'Sign in with the portfolio owner account.'},403);
const unavailable=()=>reply({error:'Sign-in is temporarily unavailable. Try again shortly.'},503);
const now=()=>Math.floor(Date.now()/1000);
export const configured=env=>!!(env.DB&&env.FIREBASE_PROJECT_ID&&env.FIREBASE_WEB_API_KEY&&env.ADANK_OWNER_UID);
const readToken=req=>(req.headers.get('Cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1);
const tokenFormat=t=>typeof t==='string'&&t.length>30&&t.length<=3900&&/^[\w-]+\.[\w-]+\.[\w-]+$/.test(t);
async function fingerprint(token){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}

let keys,validUntil=0,updated=0;
async function googleKey({kid,alg}){
 if(typeof kid!=='string'||!/^[a-z0-9_-]{1,128}$/i.test(kid)||alg!=='RS256')throw Error('Bad key');
 const t=now();
 if(!keys||validUntil<=t||(!keys.has(kid)&&t-updated>30)){
  const response=await fetch(certsURL,{redirect:'manual',signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw Error('Could not load signing certificates');
  const maxAge=Number(response.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1]||300);
  const raw=await response.json();
  keys=new Map(Object.entries(raw));updated=t;validUntil=t+Math.max(0,maxAge-Number(response.headers.get('age')||0))
 }
 const pem=keys.get(kid);
 if(!pem)throw Error('Unknown signing key');
 if(typeof pem!=='string')return pem;
 const key=await importX509(pem,'RS256');
 if(keys.get(kid)===pem)keys.set(kid,key);
 return key
}
// Dependencies are injected by local tests only. Worker entry points use Google.
export async function verifyOwner(token,env,key=googleKey){
 if(!configured(env)||!tokenFormat(token))return null;
 try{
  const {payload:p}=await jwtVerify(token,key,{algorithms:['RS256'],issuer:'https://securetoken.google.com/'+env.FIREBASE_PROJECT_ID,
   audience:env.FIREBASE_PROJECT_ID,requiredClaims:['iat','exp','sub','auth_time'],maxTokenAge:300});
  if(p.aud!==env.FIREBASE_PROJECT_ID||p.sub!==env.ADANK_OWNER_UID||p.firebase?.sign_in_provider!=='password'||p.firebase?.tenant)return null;
  if(!Number.isSafeInteger(p.auth_time)||p.auth_time>now()||now()-p.auth_time>300||!Number.isSafeInteger(p.exp))return null;
  return p
 }catch{return null}
}
async function active(env,token,authTime,send){
 const res=await send('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(env.FIREBASE_WEB_API_KEY),{
  method:'POST',redirect:'manual',signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token})
 });
 if(res.status>=500||res.status===429)throw Error('Account check unavailable');
 if(!res.ok)return false;
 const u=(await res.json()).users?.[0];
 return !!u&&u.localId===env.ADANK_OWNER_UID&&!u.disabled&&!u.tenantId&&Number(u.validSince||0)<=authTime
}
async function revoke(env,token){
 if(tokenFormat(token))await env.DB.prepare('DELETE FROM adank_sessions WHERE digest=?').bind(await fingerprint(token)).run()
}
async function session(req,env,send){
 const token=readToken(req);
 if(!configured(env)||!tokenFormat(token))return null;
 const row=await env.DB.prepare('SELECT expires,auth_time FROM adank_sessions WHERE digest=? AND owner=? AND project=? AND expires>?')
  .bind(await fingerprint(token),env.ADANK_OWNER_UID,env.FIREBASE_PROJECT_ID,now()).first();
 if(!row)return null;
 const path=new URL(req.url).pathname;
 // Private writes, the dashboard and the inbox also require an active Firebase account.
 if(/^\/studio(?:\/|$)/.test(path)&&!path.startsWith('/studio/api/media/')){
  if(!await active(env,token,row.auth_time,send)){await revoke(env,token);return null}
 }
 return row
}
export async function authenticate(req,env,{key,send=fetch,loopbackPreview=false}={}){
 const url=new URL(req.url),path=url.pathname;
 const auth=path.startsWith('/auth/');
 try{
  if(!auth)return !!(await session(req,env,send));
  if(path==='/auth/state'&&req.method==='GET'){
   const user=await session(req,env,send);
   return reply({signedIn:!!user,expires:user?.expires||0,apiKey:configured(env)?env.FIREBASE_WEB_API_KEY:''})
  }
  const secure=url.protocol==='https:'||(loopbackPreview&&url.origin==='http://localhost:4178');
  if(req.method!=='POST'||!secure||req.headers.get('Origin')!==url.origin||req.headers.get('X-Adank')!=='1')return blocked();
  if(path==='/auth/logout'){
   await revoke(env,readToken(req));
   return reply({ok:true},200,cookie('',0))
  }
  if(path!=='/auth/session')return reply({error:'Unavailable.'},404);
  if(!configured(env))return unavailable();
  if(!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||'')||Number(req.headers.get('Content-Length'))>5000)return blocked();
  let token;
  try{const raw=await req.text();if(raw.length>5000)return blocked();token=JSON.parse(raw).idToken}catch{return blocked()}
  const p=await verifyOwner(token,env,key);
  if(!p||!await active(env,token,p.auth_time,send))return blocked();
  const expires=Math.min(p.exp,now()+3600),age=expires-now();
  if(age<1)return blocked();
  const digest=await fingerprint(token);
  await env.DB.batch([
   env.DB.prepare('DELETE FROM adank_sessions WHERE expires<=?').bind(now()),
   env.DB.prepare('INSERT OR REPLACE INTO adank_sessions (digest,owner,project,auth_time,expires) VALUES (?,?,?,?,?)')
    .bind(digest,env.ADANK_OWNER_UID,env.FIREBASE_PROJECT_ID,p.auth_time,expires)
  ]);
  return reply({ok:true,expires},200,cookie(token,age))
 }catch{
  return auth||path==='/studio'||path.startsWith('/studio/')?unavailable():false
 }
}
