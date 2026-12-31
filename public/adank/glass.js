
/* A single glass highlight follows the selected link, pointer or keyboard. */
(()=>{
'use strict';
const nav=document.querySelector('#navLinks'),profile=document.querySelector('#profileMenu');
const items=[...nav.querySelectorAll('a,button')];
const small=matchMedia('(max-width:1050px)'),less=matchMedia('(prefers-reduced-motion:reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
const links=items.filter(a=>a.hash);
const sections=links.map(a=>document.getElementById(a.hash.slice(1)));
const lens=document.createElement('span'),beam=document.createElement('i');
lens.className='nav-lens';lens.setAttribute('aria-hidden','true');lens.append(beam);nav.append(lens);
const setOrder=nodes=>[...nodes].forEach((a,index)=>a.style.setProperty('--index',Math.min(7,index)));
setOrder(items);setOrder(profile.querySelectorAll('a,button'));
const cat=document.querySelector('#albums');
const tagTabs=()=>setOrder(cat.querySelectorAll('.album'));
new MutationObserver(tagTabs).observe(document.querySelector('#albumList'),{childList:true});
let hovered=null,focused=null,here=null,shown=null,shineAnim,aimFrame,spyFrame,resetFrame;
let mouse=0,pressed=null,releaseTimer;
const galleryButton=nav.querySelector('[data-collections]');
function release(){
 clearTimeout(releaseTimer);
 pressed=null;pick();position()
}
function follow(a){
 pressed=a;
 // The tapped tab stays lit while intervening sections pass under the header.
 clearTimeout(releaseTimer);
 releaseTimer=setTimeout(release,1700);
 position()
}
addEventListener('scrollend',()=>{if(pressed&&!cat.open)release()});
for(const event of ['wheel','touchstart'])addEventListener(event,e=>{
 if(pressed&&!nav.contains(e.target)&&!cat.open)release()
},{passive:true});
cat.addEventListener('close',release);
const position=(fresh=false)=>{
 const target=hovered||focused||pressed||here;
 if(!nav.offsetWidth||!target){
  if(shown)shown.classList.remove('lit');
  lens.classList.remove('on');shown=null;return
 }
 if(!fresh&&target===shown)return;
 const instant=fresh||!shown;
 if(shown)shown.classList.remove('lit');
 if(instant)lens.classList.add('place');
 lens.style.setProperty('--x',target.offsetLeft+'px');lens.style.setProperty('--y',target.offsetTop+'px');
 lens.style.setProperty('--w',target.offsetWidth+'px');lens.style.setProperty('--h',target.offsetHeight+'px');
 target.classList.add('lit');shown=target;
 if(instant){
  void lens.offsetWidth;
  lens.classList.remove('place')
 }
 lens.classList.add('on');
 if(!less.matches&&beam.animate&&!fresh){
  shineAnim?.cancel();
  shineAnim=beam.animate([{transform:'translateX(-100%)'},{transform:'translateX(105%)'}],{duration:540,easing:'cubic-bezier(.22,.61,.31,1)'});
 }
};
function pick(){
 let active=null;
 const edge=Math.max(Math.min(175,innerHeight*.29),(small.matches?document.querySelector('#top'):nav).getBoundingClientRect().bottom+23);
 for(let i=0;i<sections.length;i++){
  const r=sections[i].getBoundingClientRect();
  if(r.top<=edge&&r.bottom>edge)active=links[i]
 }
 const atEnd=scrollY+innerHeight>=document.documentElement.scrollHeight-5;
 if(atEnd)active=links.find(a=>a.hash==='#contact');
 if(here!==active){
  here=active;
  links.forEach(a=>a===here?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
  position()
 }
}
function schedule(){if(!spyFrame)spyFrame=requestAnimationFrame(()=>{spyFrame=0;pick()})}
for(const a of items){
 a.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'&&fine.matches){hovered=a;position()}});
 a.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'){focused=hovered=null;follow(a)}
  else{hovered=a;position()}
 });
 a.addEventListener('focus',()=>{if(a.matches(':focus-visible')){focused=a;position()}});
 a.addEventListener('blur',()=>{focused=null;requestAnimationFrame(()=>position())});
 a.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  if(!fine.matches)hovered=null;
  if(a===galleryButton){
   clearTimeout(releaseTimer);pressed=a;position()
  }else follow(a)
 });
}
nav.addEventListener('pointermove',e=>{
 if(less.matches||!fine.matches||!shown)return;
 mouse=e.clientX;
 if(aimFrame)return;
 aimFrame=requestAnimationFrame(()=>{
  aimFrame=0;if(!shown)return;
  const x=mouse-nav.getBoundingClientRect().left;
  const clamp=x=>Math.max(0,Math.min(100,x))+'%';
  nav.style.setProperty('--shine',clamp(x*100/nav.offsetWidth));
  lens.style.setProperty('--glint',clamp((x-shown.offsetLeft)*100/shown.offsetWidth))
 })
},{passive:true});
function restore(){hovered=null;nav.style.removeProperty('--shine');lens.style.removeProperty('--glint');position()}
nav.addEventListener('pointerleave',restore);
nav.addEventListener('pointercancel',()=>{restore();release()});
function refresh(){
 if(resetFrame)return;
 resetFrame=requestAnimationFrame(()=>{resetFrame=0;pick();position(true)})
}
new ResizeObserver(refresh).observe(nav);
new MutationObserver(()=>{hovered=null;focused=null;refresh()}).observe(nav,{attributes:true,attributeFilter:['class']});
new ResizeObserver(schedule).observe(document.querySelector('main'));
addEventListener('resize',refresh,{passive:true});addEventListener('scroll',schedule,{passive:true});
addEventListener('hashchange',schedule);document.fonts?.ready.then(refresh);refresh();
small.addEventListener('change',()=>{hovered=focused=null;refresh()});
const reveal=new IntersectionObserver(entries=>{
 let delays=0;
 for(const e of entries){
  if(!e.isIntersecting)continue;
  const node=e.target;reveal.unobserve(node);
  if(less.matches||!node.animate||!node.isConnected)continue;
  let delay=Math.min(delays++,4)*46;
  node.animate([{opacity:.1,translate:'0 15px'},{opacity:1,translate:'0 0'}],{duration:490,delay,easing:'cubic-bezier(.19,.7,.25,1)',fill:'backwards'})
 }
},{rootMargin:'0px 0px 18px 0px',threshold:.025});
const track=node=>{if(!less.matches)reveal.observe(node)};
const cards='.tile,.film';
document.querySelectorAll('.gallery-head,.story>.section-title,.feature,.vfilters,.founders,.about-copy,#contact,'+cards).forEach(track);
const updateCards=new MutationObserver(changes=>{
 for(const change of changes){
  for(const old of change.removedNodes){
   if(old.nodeType!==1)continue;
   reveal.unobserve(old);old.querySelectorAll(cards).forEach(n=>reveal.unobserve(n))
  }
  for(const node of change.addedNodes){
   if(node.nodeType!==1)continue;
   if(node.matches(cards))track(node)
  }
 }
});
for(const panel of document.querySelectorAll('#wall,#movieWall'))updateCards.observe(panel,{childList:true,subtree:true});
function changeStill(){
 if(less.matches)return;
 for(const item of document.querySelectorAll('#featureImg,#featureCategory,#featureTitle,#featureCopy')){
  if(!item.animate)continue;
  const img=item.id==='featureImg';
  item.getAnimations().filter(a=>a.id==='still-fade').forEach(a=>a.cancel());
  item.animate([{opacity:.24,translate:img?'0px 0px':'0 7px'},{opacity:1,translate:'0px 0px'}],{id:'still-fade',duration:img?450:375,easing:'ease-out'})
 }
}
new MutationObserver(changeStill).observe(document.querySelector('#featureTitle'),{childList:true});
less.addEventListener('change',()=>{
 if(less.matches){
  reveal.disconnect();shineAnim?.cancel();
  if(document.querySelector('#pause').getAttribute('aria-label')==='Pause slideshow')document.querySelector('#pause').click()
 }
});
})();


// Keep navigation open and reachable while focus is inside either popover.
(()=>{
 const q=id=>document.getElementById(id);
 const head=q('top'), toggle=q('menuToggle'), nav=q('navLinks'), profile=q('profileMenu');
 const small=matchMedia('(max-width:1050px)');
 let last=scrollY, direction=0, distance=0;
 function close(restore=false){
  if(!nav.classList.contains('menu-open'))return;
  nav.classList.remove('menu-open');toggle.setAttribute('aria-expanded','false');
  if(restore)toggle.focus({preventScroll:true});
 }
 function reveal(){head.classList.remove('tucked');last=scrollY;distance=0}
 toggle.onclick=()=>{
  reveal();
  if(nav.classList.contains('menu-open'))return close(true);
  nav.classList.add('menu-open');toggle.setAttribute('aria-expanded','true');nav.scrollTop=0;
  if(toggle.matches(':focus-visible'))nav.querySelector('a').focus({preventScroll:true})
 };
 document.addEventListener('click',e=>{
  if(toggle.contains(e.target))return;
  if(!nav.contains(e.target)||e.target.closest('a,button'))close()
 });
 document.addEventListener('focusin',e=>{
  if(head.contains(e.target))reveal();
  if(!nav.contains(e.target)&&!toggle.contains(e.target))close()
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close(true)});
 small.addEventListener('change',()=>{close();reveal()});
 addEventListener('scroll',()=>{
  if(!small.matches||nav.classList.contains('menu-open')||!profile.hidden||document.querySelector('dialog[open]'))return reveal();
  const pos=Math.max(0,Math.min(scrollY,document.documentElement.scrollHeight-innerHeight));
  const delta=pos-last;last=pos;
  if(pos<90)return reveal();
  if(direction!==Math.sign(delta)){direction=Math.sign(delta);distance=0}
  distance+=Math.abs(delta);
  if(distance>(delta>0?28:9))head.classList.toggle('tucked',delta>0)
 },{passive:true})
})();
