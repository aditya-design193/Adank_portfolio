// Signed temporary local identities. No external auth project or network needed.
import {generateKeyPair,SignJWT} from 'jose';
import {authenticate,verifyOwner} from '../portfolio/auth.js';
import {env as local,mem,base,home,studio} from './local.mjs';
import {serve} from '../portfolio/service.js';
import assert from 'node:assert/strict';
const env={...local,FIREBASE_PROJECT_ID:'adank-local',FIREBASE_WEB_API_KEY:'local-fixture-key',ADANK_OWNER_UID:'only-user'};
const {privateKey,publicKey}=await generateKeyPair('RS256');
const clock=Math.floor(Date.now()/1000);
const claims={iat:clock,auth_time:clock,exp:clock+3600,iss:'https://securetoken.google.com/adank-local',aud:env.FIREBASE_PROJECT_ID,sub:env.ADANK_OWNER_UID,firebase:{sign_in_provider:'password'}};
const sign=(custom={},key=privateKey)=>new SignJWT({...claims,...custom}).setProtectedHeader({alg:'RS256',kid:'test'}).sign(key);
const idToken=await sign();
let user={localId:claims.sub,validSince:String(clock-200)},lookups=0,outage=false;
const services={
 key:publicKey,
 send:async(url,options)=>{
  assert.equal(url,'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=local-fixture-key');
  assert.ok(JSON.parse(options.body).idToken);lookups++;
  if(outage)throw Error('Simulated provider outage');
  return Response.json({users:[user]})
 }
};
const origin='https://adank.example';
const call=async(path,data,cookie='',headers={},e=env)=>{
 const r=new Request(origin+path,{method:data?'POST':'GET',headers:{'X-Adank':'1','Content-Type':'application/json',Cookie:cookie,Origin:origin,...headers},body:data?JSON.stringify(data):undefined});
 const auth=await authenticate(r,e,services);
 return auth instanceof Response?auth:serve(r,e,base,home,studio,auth)
};
const status=async(p,n)=>assert.equal((await p).status,n);
const state=async c=>(await call('/auth/state',null,c)).json();
const login=async()=>{
 const r=await call('/auth/session',{idToken});
 assert.equal(r.status,200);
 const set=r.headers.get('Set-Cookie');
 assert.match(set,/^__Host-adank=.+; Path=\/; Max-Age=\d+; Secure; HttpOnly; SameSite=Strict$/);
 assert.ok(!(await r.text()).includes(idToken));return set.split(';')[0]
};
assert.deepEqual(await state(),{signedIn:false,expires:0,apiKey:env.FIREBASE_WEB_API_KEY});
assert.equal(await verifyOwner(idToken,{},publicKey),null);
await status(call('/auth/session',{idToken},'',{Origin:'https://elsewhere.example'}),403);
await status(call('/auth/session',{idToken},'',{'X-Adank':'0'}),403);
await status(call('/auth/session',{idToken},'',{},local),503);
await status(call('/auth/session',{idToken:'wrong'}),403);
for(const fields of [{sub:'other'},{iss:'https://example.test'},{aud:'someone-else'},{exp:clock-1},{auth_time:clock-400},{auth_time:clock+300},{iat:clock-450},{firebase:{sign_in_provider:'anonymous'}},{firebase:{tenant:'some-tenant',sign_in_provider:'password'}}]){
 await status(call('/auth/session',{idToken:await sign(fields)}),403)
}
const unrelated=await generateKeyPair('RS256');
await status(call('/auth/session',{idToken:await sign({},unrelated.privateKey)}),403);
assert.equal(lookups,0);
user.disabled=true;await status(call('/auth/session',{idToken}),403);user.disabled=false;
const cookie=await login();
assert.ok((await state(cookie)).signedIn);
assert.ok(!JSON.stringify(mem.prepare('SELECT * FROM adank_sessions').all()).includes(idToken));
assert.equal((await call('/studio',null,cookie)).headers.get('X-Frame-Options'),'SAMEORIGIN');
await status(call('/studio/api/messages',null,cookie),200);
await status(call('/studio/api/messages',null,cookie+'x'),403);
await status(call('/studio/api/messages',null,cookie,{}, {...env,ADANK_OWNER_UID:'changed'}),403);
await status(call('/studio/api/settings',{tagline:'Saved in test'},cookie),200);
const page=await call('/');
assert.match(await page.text(),/Saved in test/);
assert.ok(!page.headers.get('Content-Security-Policy').includes("script-src 'self' 'unsafe-inline'"));
await status(call('/auth/logout',{},cookie,{Origin:'https://another.example'}),403);
const logout=await call('/auth/logout',{},cookie);
assert.equal(logout.status,200);assert.match(logout.headers.get('Set-Cookie'),/Max-Age=0/);
await status(call('/studio',null,cookie),403);
await status(call('/studio/api/settings',{},cookie),403);
const two=await login();
outage=true;
await status(call('/studio',null,two),503);
await status(call('/'),200);await status(call('/api/media/P102'),200);await status(call('/auth/session',{idToken}),503);
outage=false;
user.validSince=String(clock+5);
await status(call('/studio/api/settings',{},two),403);
assert.equal((await state(two)).signedIn,false);
user.validSince=String(clock-5);
const three=await login();
mem.exec('UPDATE adank_sessions SET expires=1');
await status(call('/studio',null,three),403);
assert.equal((await state(three)).signedIn,false);
console.log('PASS  Firebase-style signed fixtures, owner UID, issuer, audience, expiry, disabled and revoked accounts, origin, session cookies, logout, provider outage and public independence.');
