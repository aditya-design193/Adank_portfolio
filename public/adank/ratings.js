'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const actions=document.querySelector('#contact .contact-actions');
 const shapes={
  Instagram:'M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm1-5h.2',
  WhatsApp:'M4 17a9 9 0 1 1 3 3l-4 1 1-4ZM8.2 7.8c-1.8 2.5 3 8.5 6.9 8.6 1.5.1 2.2-1.4 2.2-2.1l-2.7-1.2-1.3 1.1a9 9 0 0 1-3.1-3.2l1-1.2-1.3-2.6c-.6 0-1 0-1.7.6Z',
  Email:'M4 4.5h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2ZM3 6l9 7 9-7',
  'Send Message':'M2 10 22 2l-8 20-3-9-9-3ZM11 13 22 2',up:'M12 20V4m-7 7 7-7 7 7',
  star:'m12 2 3 6.4 7 .95-5.1 4.95 1.25 7L12 18l-6.15 3.3 1.25-7L2 9.35l7-.95Z'
 };
 function glyph(k){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',shapes[k]);svg.append(path);return svg
 }
 if(actions){
  const main=actions.querySelector('a'),send=$('write'),nodes=[];
  const link=(a,label)=>{
   if(!a)return;
   a.replaceChildren(glyph(label),document.createTextNode(label));a.dataset.channel=label;nodes.push(a)
  };
  link(main,'Instagram');
  link(actions.querySelector('a[href^="https://wa.me/"]'),'WhatsApp');
  link(actions.querySelector('a[href^="mailto:"]'),'Email');
  link(send,'Send Message');
  const ordered=nodes.concat([...actions.children].filter(a=>!nodes.includes(a)));
  actions.replaceChildren(...ordered);
  const shown=ordered.filter(a=>!a.hidden);
  if(shown.length%2)shown.at(-1).classList.add('wide-contact');
  const top=document.querySelector('.footer-inner a');
  if(top){top.setAttribute('aria-label','Back to top');top.replaceChildren(glyph('up'));top.classList.add('return-up','glass')}
 }
 if(!window.ADANK?.server||!$('rate')||location.protocol==='file:')return;
 const box=$('rateBox'),reviews=$('allRatings'),form=$('ratingForm'),send=$('saveRating'),result=$('rateResult');
 let key='',mine=null,choice=0,session=0,loading=false,reviewPage=0;
 const device='adank-review-browser-v1';
 function deviceKey(){
  try{
   const id=localStorage.getItem(device);
   if(/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id))return id;
   const first=crypto.randomUUID();localStorage.setItem(device,first);return first
  }catch{throw Error('Allow site storage in this browser to rate our work.')}
 }
 async function api(data,query=''){
  const r=await fetch('/api/ratings'+query,{method:data?'POST':'GET',headers:{'X-Adank':'1','Content-Type':'application/json'},body:data?JSON.stringify(data):undefined,cache:'no-store',signal:AbortSignal.timeout(12000)});
  const x=await r.json();
  if(!r.ok||x.enabled===false)throw Error(x.error||'Ratings are currently off.');
  return x
 }
 function display(x){
  $('average').textContent=x.count?x.average.toFixed(1)+' / 5':'No ratings yet';
  $('showRatings').title=x.count+' rating'+(x.count===1?'':'s');
  $('rate').hidden=false;document.body.classList.add('show-rating')
 }
 function highlight(node,k){
  [...node.children].forEach((b,i)=>{b.classList.toggle('lit-star',i<k);b.setAttribute('aria-pressed',String(i+1===k))})
 }
 function pick(k){
  choice=k;highlight($('scoreButtons'),k);$('scoreLabel').textContent=k+' out of 5'
 }
 function starRow(id,fn){
  const row=$(id);
  for(let i=1;i<=5;i++){
   const b=document.createElement('button');
   b.type='button';b.append(glyph('star'));b.setAttribute('aria-label',i+(i===1?' star':' stars'));
   if(id==='chooseScore')b.setAttribute('aria-haspopup','dialog');
   b.onclick=()=>fn(i);row.append(b)
  }
 }
 function lock(yes){for(const el of form.elements)el.disabled=yes}
 async function open(k){
  if(loading)return;
  const step=++session;
  form.reset();$('extraReview').open=false;mine=null;pick(k);lock(true);send.textContent='Submit rating';
  result.textContent='Loading…';box.showModal();box.scrollTop=0;
  try{
   key=deviceKey();
   const found=await api({action:'mine',key});
   if(step!==session)return;
   mine=found.mine;
   $('reviewAuthor').value=mine?.author||'';$('reviewNote').value=mine?.note||'';
   $('extraReview').open=!!mine?.note;
   $('reviewHelp').textContent=mine?.note?'Changing this rating sends the review for approval again. Clear the text to leave stars only.':'Stars count right away. Written reviews appear after approval.';
   send.textContent=mine?'Update rating':'Submit rating';
   result.textContent='';lock(false)
  }catch(e){if(step===session)result.textContent=e.message||'Please reopen to retry.'}
 }
 box.addEventListener('close',()=>{session++});
 starRow('chooseScore',open);starRow('scoreButtons',pick);
 form.onsubmit=async e=>{
  e.preventDefault();if(send.disabled||loading)return;
  const step=session;
  const data={action:'save',key,revision:mine?.revision||'',stars:choice,author:$('reviewAuthor').value,note:$('reviewNote').value,website:$('reviewTrap').value};
  loading=true;lock(true);result.textContent='Saving…';
  try{
   const x=await api(data);
   display(x);highlight($('chooseScore'),data.stars);
   if(step!==session)return;
   result.textContent=x.state==='pending'?'Thank you. Your review is awaiting approval.':'Thank you. Your rating is saved.';
   setTimeout(()=>{if(step===session&&box.open)box.close()},1950)
  }catch(err){if(step===session){result.textContent=err.message||'Please try again.';lock(false)}}
  finally{loading=false}
 };
 async function page(before=0){
  const seq=++reviewPage,more=$('nextReviews'),list=$('publicNotes'),state=$('reviewsState');
  if(!before){list.replaceChildren();$('reviewsSummary').textContent=''}
  more.hidden=true;state.textContent='Loading…';
  try{
   const x=await api(null,'?reviews=1'+(before?'&before='+before:''));
   if(seq!==reviewPage)return;
   display(x);
   $('reviewsSummary').textContent=x.count?x.average.toFixed(1)+' / 5 · '+x.count+(x.count===1?' rating':' ratings'):'Be the first to rate our work.';
   for(const review of x.reviews){
    const card=document.createElement('article'),by=document.createElement('strong'),note=document.createElement('p');
    by.textContent=(review.author||'Anonymous')+'  ·  '+review.stars+'/5';note.textContent=review.note;card.append(by,note);list.append(card)
   }
   state.textContent=list.children.length?'':'No published reviews yet.';
   more.hidden=!x.next;if(x.next)more.onclick=()=>page(x.next)
  }catch(e){if(seq===reviewPage)state.textContent=e.message||'Reopen reviews to try again.'}
 }
 $('showRatings').onclick=()=>{reviews.showModal();reviews.scrollTop=0;page()};
 reviews.addEventListener('close',()=>{reviewPage++});
 async function load(){
  try{
   const x=await api();display(x);
   if(localStorage.getItem(device)){
    const y=await api({action:'mine',key:deviceKey()});
    if(y.mine&&!loading&&session===0)highlight($('chooseScore'),y.mine.stars)
   }
  }catch{/* The portfolio and contact stay available when ratings are off. */}
 }
 if('IntersectionObserver' in window){
  const watcher=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)){watcher.disconnect();load()}},{rootMargin:'1000px 0px'});
  watcher.observe($('contact'));watcher.observe(document.querySelector('.image-band'))
 }else load()
})();
