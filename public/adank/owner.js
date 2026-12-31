'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const app=window.ADANK, demo=!!app.demo&&!app.server;
 if(!app.server&&!demo)return;
 const trigger=$('manage'),logout=$('ownerLogout');
 const sheet=document.createElement('dialog');
 sheet.id='ownerSheet';sheet.setAttribute('aria-labelledby','ownerTitle');
 sheet.innerHTML=`
  <div class="owner-mark"><img alt="" width="49" height="49"><span>ADANK</span>
   <button type="button" class="owner-close" aria-label="Close sign-in" autofocus><svg viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
  </div>
  <h2 id="ownerTitle">Manage portfolio</h2><p id="ownerNote"></p>
  <form id="ownerForm" method="post">
   <div class="owner-field"><label for="ownerEmail">Admin email</label>
    <input type="email" id="ownerEmail" name="email" autocomplete="username" inputmode="email" placeholder="you@example.com" autocapitalize="none" spellcheck="false" required maxlength="254"></div>
   <div class="owner-field" id="ownerSecret"><label for="ownerPassword">Password</label>
    <input type="password" id="ownerPassword" name="password" placeholder="Enter your password" autocomplete="current-password" required maxlength="4096">
    <button id="ownerReveal" type="button" aria-label="Show password" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></button>
   </div>
   <p id="ownerStatus" role="status" tabindex="-1"></p>
   <button id="ownerSubmit" type="submit"><span>Sign in</span><svg viewBox="0 0 24 24"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></button>
   <button id="ownerMode" type="button">Forgot password?</button>
  </form>`;
 document.body.append(sheet);
 const email=$('ownerEmail'),pwd=$('ownerPassword'),status=$('ownerStatus'),mode=$('ownerMode'),reveal=$('ownerReveal');
 const form=$('ownerForm'),submit=$('ownerSubmit'),label=submit.querySelector('span');
 sheet.querySelector('img').src=$('profile')?.querySelector('img')?.src||trigger.querySelector('img')?.src||'/adank/profile.webp';
 let reset=false,busy=false;
 const say=(msg='',ok=false)=>{status.textContent=msg;status.classList.toggle('success',ok)};
 const show=visible=>{
  pwd.type=visible?'text':'password';reveal.setAttribute('aria-pressed',String(visible));
  reveal.setAttribute('aria-label',visible?'Hide password':'Show password')
 };
 function wait(flag){
  busy=flag;form.setAttribute('aria-busy',String(flag));mode.disabled=submit.disabled=flag;
  sheet.querySelector('.owner-close').disabled=flag;
  label.textContent=reset?(flag?'Sending…':'Send reset link'):flag?'Signing in…':demo?'Open demo':'Sign in'
 }
 function screen(forgot=false){
  reset=forgot;show(false);say();wait(false);
  $('ownerTitle').textContent=forgot?'Reset password':'Manage portfolio';
  $('ownerNote').textContent=demo?'Offline preview · Sample details only. No email will be sent.':forgot?'Enter your admin email to request a password reset link.':'';
  $('ownerSecret').hidden=forgot;pwd.disabled=forgot||demo;
  mode.textContent=forgot?'Back to sign in':'Forgot password?';
  pwd.value=demo?'preview':'';
  if(demo){email.value='owner@example.test';email.disabled=true;reveal.disabled=true}
 }
 function promptOwner(message=''){
  screen();say(message);
  if(!sheet.open)sheet.showModal()
 }
 reveal.onclick=()=>show(pwd.type==='password');
 mode.onclick=()=>{screen(!reset);if(!demo)email.focus()};
 sheet.querySelector('.owner-close').onclick=()=>sheet.close();
 sheet.oncancel=e=>{if(busy)e.preventDefault()};
 sheet.onclose=()=>{form.reset();show(false);if(!document.querySelector('#adankStudio[open]'))($('profile')||trigger).focus({preventScroll:true})};
 trigger.hidden=false;
 if(demo){
  // Offline only. Demo actions send no network requests.
  trigger.onclick=e=>{e.preventDefault();promptOwner()};
  // A file preview can allow scripts but disallow native form submissions.
  // All demo actions stay local and require no credentials.
  submit.type='button';
  submit.onclick=()=>{
   if(reset){say('Preview only. The connected site sends a reset link by email.',true);return}
   parent.postMessage('adank-edit-preview','*')
  };
  return
 }
 // ONLINE
 let frame,deadline,watch,starting=false;
 const studio=document.createElement('dialog');
 studio.id='adankStudio';studio.setAttribute('aria-label','Manage portfolio');
 studio.innerHTML='<div class="studio-wait"><span role="status">Opening Studio…</span><button type="button">Back to portfolio</button></div>';
 document.body.append(studio);
 const sessionLink=()=>window.location.reload();
 studio.querySelector('button').onclick=sessionLink;
 studio.oncancel=e=>{e.preventDefault();sessionLink()};
 const error=message=>Object.assign(new Error(message),{userMessage:message});
 async function request(path,data){
  const res=await fetch('/auth/'+path,{method:data?'POST':'GET',headers:{'X-Adank':'1',...(data?{'Content-Type':'application/json'}:{})},
   body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(18000),cache:'no-store',redirect:'error'});
  const body=await res.json();
  if(!res.ok)throw error(body.error||'Please try again.');
  return body
 }
 async function firebase(apiKey,action,body){
  if(!apiKey)throw error('Owner sign-in needs to be connected in setup.');
  const res=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:'+action+'?key='+encodeURIComponent(apiKey),{
   method:'POST',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(12000),
   headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  });
  const result=await res.json();
  if(res.ok)return result;
  const reason=String(result.error?.message||'').split(' ')[0];
  if(reason==='EMAIL_NOT_FOUND'&&action==='sendOobCode')return {};
  if(res.status===429||reason==='TOO_MANY_ATTEMPTS_TRY_LATER')throw error('Too many attempts. Wait a few minutes before trying again.');
  if(action==='sendOobCode')throw error('Could not send a reset link. Check the address or try later.');
  if(['EMAIL_NOT_FOUND','INVALID_PASSWORD','INVALID_LOGIN_CREDENTIALS','USER_DISABLED','INVALID_EMAIL'].includes(reason))throw error('Check your email and password, then try again.');
  throw error('Sign-in is unavailable. Check the Firebase settings or try again later.')
 }
 function expired(message='Your session ended. Please sign in again.'){
  clearTimeout(deadline);clearTimeout(watch);
  frame?.remove();frame=null;studio.close();
  if(logout)logout.hidden=true;
  promptOwner(message)
 }
 function openStudio(expires){
  if(logout)logout.hidden=false;
  if(sheet.open)sheet.close();
  document.querySelectorAll('video').forEach(v=>v.pause());
  frame?.remove();frame=document.createElement('iframe');
  frame.title='ADANK Studio';frame.src='/studio';frame.allowFullscreen=true;
  studio.append(frame);studio.showModal();
  clearTimeout(watch);clearTimeout(deadline);
  watch=setTimeout(()=>expired('Studio took too long to open. Check your connection and try again.'),25000);
  deadline=setTimeout(()=>expired(),Math.max(1000,expires*1000-Date.now()));
  frame.onload=()=>{
   if(frame&&!frame.contentDocument?.getElementById('studioLogout'))expired('Could not open Studio. Check your account and connection.')
  }
 }
 async function signOut(){
  try{await request('logout',{});location.replace('/')}
  catch{alert('Sign out did not complete. Check your connection and try again.')}
 }
 if(logout){logout.hidden=!app.owner;logout.onclick=signOut}
 window.addEventListener('message',e=>{
  if(!frame||e.origin!==location.origin||e.source!==frame.contentWindow)return;
  if(e.data==='adank-ready'){clearTimeout(watch);frame.classList.add('ready');frame.focus()}
  if(e.data==='adank-home')sessionLink();
  if(e.data==='adank-logout')signOut();
  if(e.data==='adank-expired')expired()
 });
 window.addEventListener('pageshow',e=>{if(e.persisted&&(app.owner||frame))location.reload()});
 trigger.onclick=async e=>{
  e.preventDefault();if(starting)return;
  if(!app.owner&&!frame){promptOwner();return}
  starting=true;
  try{const s=await request('state');if(s.signedIn)openStudio(s.expires);else promptOwner()}
  catch{promptOwner('Could not check your session. Try again.')}
  finally{starting=false}
 };
 form.onsubmit=async e=>{
  e.preventDefault();if(busy)return;
  wait(true);say();
  try{
   const user=email.value.trim(),{apiKey}=await request('state');
   if(reset){
    await firebase(apiKey,'sendOobCode',{email:user,requestType:'PASSWORD_RESET'});
    screen(false);say('If this account exists, check your inbox and spam folder for the reset link.',true);return
   }
   const {idToken}=await firebase(apiKey,'signInWithPassword',{email:user,password:pwd.value,returnSecureToken:true});
   pwd.value='';
   const result=await request('session',{idToken});
   openStudio(result.expires)
  }catch(err){
   pwd.value='';show(false);say(err.userMessage||'Check your connection and try again.');status.focus()
  }finally{wait(false)}
 }
})();
