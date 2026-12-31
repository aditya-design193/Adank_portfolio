'use strict';
(()=>{
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],el=(t,c='')=>{const a=document.createElement(t);a.className=c;return a};
const art={
 prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',close:'M5 5l14 14M19 5L5 19',play:'M7 4v16l13-8z',pause:'M8 5v14M16 5v14',
 like:'M12 21C-7 8 7 0 12 7 17 0 31 8 12 21Z',full:'M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6',rotate:'M20 7a9 9 0 1 0 1 8M20 2v6h-6',zoom:'M17 17l5 5M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15M7 10.5h7M10.5 7v7',minus:'M17 17l5 5M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15M7 10.5h7',
 mute:'M4 9h4l5-4v14l-5-4H4z M17 10l5 5m0-5l-5 5',audio:'M4 9h4l5-4v14l-5-4H4z M16 8q4 4 0 8 M19 5q7 7 0 14',
 search:'M18 10A8 8 0 1 1 2 10a8 8 0 0 1 16 0M16 16l6 6',
 masonry:'M3 3h7v11H3z M14 3h7v5h-7z M3 18h7v3H3z M14 12h7v9h-7z',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'
};
function icon(a,k,label){a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+art[k]+'"/></svg>';if(label)a.setAttribute('aria-label',label)}
all('[data-icon]').forEach(b=>icon(b,b.dataset.icon));
const {photos,movies,collections,filmGroups,photoOrder,videoOrder}=window.ADANK;
const data=Object.fromEntries([...photos,...movies].map(e=>[e.id,e]));
const photoList=photoOrder.map(id=>data[id]),videoList=videoOrder.map(id=>data[id]);
const conf=window.ADANK.settings||{},live=location.protocol!=='file:'&&window.ADANK.server;
$('#manage').hidden=!live&&!window.ADANK.owner;
const contact=conf.contact||{};
const ig=contact.instagram||'adank_143',handle='@'+ig;
for(const a of all('a[href*="instagram.com/"]')){
 const title=(a.classList.contains('insta-handle')||a.closest('.band-copy')?'':'Instagram · ')+handle;
 (a.querySelector('span')||a).textContent=title;
 a.href='https://www.instagram.com/'+ig+'/';a.hidden=contact.showInstagram===false;
 a.setAttribute('aria-label',handle+' on Instagram (opens in a new tab)');a.title=handle
}
if(contact.heading)$('#contactHeading').textContent=$('#contactTitle').textContent=contact.heading;
if(contact.message)$('#contactNote').textContent=contact.message;
const extraLinks=[
 [contact.showWhatsApp&&contact.whatsapp?'https://wa.me/'+contact.whatsapp:null,'WhatsApp'],
 [contact.showEmail&&contact.email?'mailto:'+contact.email:null,'Email'],
 [contact.showYouTube&&contact.youtube,'YouTube'],
 ...(contact.links||[]).map(x=>[x.show&&x.url,x.title])
];
for(const [href,title] of extraLinks){
 if(!href||!title||!(/^(https:\/\/|mailto:)/i.test(href)))continue;
 const a=el('a','button button-outline');a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=title;
 $('.contact-actions').append(a)
}
$('#write').hidden=!live||contact.form===false;
if(!live&&contact.showInstagram===false&&!extraLinks.some(x=>x[0]))$('#contactNote').textContent='The contact form is available on the online portfolio.';
if(conf.aboutHeading)$('#aboutTitle').textContent=conf.aboutHeading;
if(conf.aboutNames)$('#about .lead').textContent=conf.aboutNames;
if(conf.showAboutInstagram===false)$('#about .about-social').hidden=true;
$('#storyQuote').hidden=conf.showQuote===false;
if(conf.cameras)$('#cameras p').textContent=conf.cameras;
$('#cameras').hidden=conf.showCameras===false;
if(conf.quote)$('#storyQuote').textContent=conf.quote;
if(conf.bandText)$('.band-copy p').textContent=conf.bandText;
const background=data[conf.band||'P001']||photoList[0];
if(background&&!background.kind)$('#bandImage').style.setProperty('--band-photo','url("'+background.src+'")');
if(conf.portrait&&data[conf.portrait]&&!data[conf.portrait].kind){
 const im=$('#portrait img');im.src=data[conf.portrait].src;im.width=data[conf.portrait].width;im.height=data[conf.portrait].height;
}
if(conf.portrait||conf.aboutNames){
 const name=$('#about .lead').textContent;
 $('#portrait').setAttribute('aria-label','Open photo · '+name);
 $('#portrait img').alt=name
}
if(conf.font==='modern')document.documentElement.style.setProperty('--serif','Inter, Arial, sans-serif');
if(conf.font==='classic')document.documentElement.style.setProperty('--serif','Georgia, serif');
if(conf.motion===false)document.documentElement.classList.add('still-mode');
if(conf.framing&&conf.framing!=='center')document.documentElement.style.setProperty('--hero-focus',conf.framing);
if(conf.about)$('#ourStory').textContent=conf.about;
if(conf.tagline)$('.hero-tagline').textContent=conf.tagline;
if(conf.accent)document.documentElement.style.setProperty('--aqua',conf.accent);
if(conf.logo&&data[conf.logo])$('#profile img').src=data[conf.logo].src;
const imgPath=p=>p.poster||p.thumb||p.src;
const full=(p)=>p.src, thumb=(p,alt='',load='lazy')=>{const el=new Image();el.alt=alt;el.loading=load;el.decoding='async';if(p.thumb&&p.thumb!==p.src&&p.width>680){el.sizes='(max-width:680px) 45vw, (max-width:930px) 46vw, 400px';el.srcset=p.thumb+' '+(p.thumbWidth||Math.max(1,Math.min(640,Math.round(760*p.width/p.height))))+'w, '+p.src+' '+p.width+'w'}el.src=imgPath(p);return el};
const time=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0');
const mobile=matchMedia('(max-width:680px)'),narrow=matchMedia('(max-width:930px)');
const reduced=conf.motion===false||matchMedia('(prefers-reduced-motion: reduce)').matches;
const profile=$('#profileMenu'),profileButton=$('#profile'),albums=$('#albums'),viewer=$('#viewer');
function setProfile(open){
 profile.hidden=!open;
 profileButton.setAttribute('aria-expanded',String(open))
}
profileButton.onclick=()=>setProfile(profile.hidden);
document.addEventListener('click',e=>{if(!profile.hidden&&!profileButton.contains(e.target))setProfile(false)});
document.addEventListener('focusin',e=>{
 if(!profile.hidden&&!profile.contains(e.target)&&e.target!==profileButton)setProfile(false)
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!profile.hidden){setProfile(false);profileButton.focus({preventScroll:true})}
});
let liked=new Set();
try{liked=new Set(JSON.parse(localStorage.getItem('adank-gallery-likes')||'[]').filter(k=>!!data[k]))}catch{}
function likeCount(){$('#savedCount').textContent=liked.size}likeCount();
$('#logoView').onclick=()=>show([{id:'profile',standalone:true,src:$('#profile img').src,title:'ADANK',category:'Aditya Raj & Ankush Raj'}],0);
const portrait=$('#portrait');
portrait.onclick=()=>show([{
 id:'founders',standalone:true,src:portrait.querySelector('img').src,
 title:$('#about .lead').textContent,category:$('#aboutTitle').textContent
}],0);
$('#saved').onclick=()=>openAlbums('saved');
all('[data-collections]').forEach(b=>b.onclick=()=>openAlbums('photos'));
$('#filmGroups').onclick=()=>openAlbums('movies');
all('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
albums.addEventListener('click',e=>{if(e.target===albums){const r=albums.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)albums.close()}});
function openAlbums(what){
 const box=$('#albumList'),isPhoto=what==='photos';
 box.replaceChildren();$('#albumTitle').textContent=what==='saved'?'Favourites':isPhoto?'Collections':'Cinematography';
 function entry(p,title,sub,fn){
  const b=el('button','album'),t=el('span'),small=el('small');t.textContent=title;small.textContent=sub;t.append(small);b.append(thumb(p),t);b.onclick=()=>{albums.close();fn()};box.append(b)
 }
 if(what==='saved'){
  let list=Array.from(liked).reverse().map(id=>data[id]);
  if(!list.length)box.textContent='Use the heart in the viewer to save photos and films on this device.';
  list.forEach((p,i)=>entry(p,p.title,p.category,()=>show(list,i)))
 }else{
  let list=isPhoto?photos:movies,groups=isPhoto?collections:filmGroups;
  if(!list.length)box.textContent='No works in this section yet.';else entry(list[0],isPhoto?'All photos':'All videos',list.length+' works',()=>isPhoto?filterPhotos(''):filterFilms('',true));
  for(const [name,series] of Object.entries(groups)){
   let m=list.filter(p=>p.category===name||p.extra?.includes(name));if(!m.length)continue;
   const mixed=isPhoto&&Object.hasOwn(filmGroups,name)?movies.filter(p=>p.category===name||p.extra?.includes(name)):[];
   const cfg=conf.albums?.find(a=>a.name===name);entry([...m,...mixed].find(x=>x.id===cfg?.cover)||m[0],cfg?.title||series,(isPhoto?name+' · ':'')+m.length+(isPhoto?' photos':' videos')+(mixed.length?' · '+mixed.length+' videos':''),()=>isPhoto?filterPhotos(name):filterFilms(name,true))
  }
 }
 albums.showModal();albums.scrollTop=0
}
const home=$('#home'),bar=$('#slideProgress'),slides=$('#heroSlides'),pause=$('#pause');
let slide=0,stop=reduced||conf.auto===false,timer,away=false;
const coverScreen=matchMedia('(max-width:680px), (orientation:portrait)');
let frames=[],movingCover;
const moving=data[conf.heroFilm];
document.documentElement.style.setProperty('--duration',(conf.seconds||8)+'s');
function mountSlides(){
 const requested=conf[coverScreen.matches?'mobile':'desktop'];
 const valid=ids=>[...new Set(ids||[])].filter(id=>data[id]&&!data[id].kind).slice(0,4);
 const selectedFrames=valid(requested), defaults=valid(window.ADANK.homeSlides);
 const next=selectedFrames.length?selectedFrames:defaults.length?defaults:photoList.slice(0,1).map(p=>p.id);
 if(next.length&&next.join()===frames.join())return;
 clearTimeout(timer);
 if(movingCover){movingCover.pause();movingCover.removeAttribute('src');movingCover.load();movingCover=null}
 frames=next;slide=0;
 bar.replaceChildren(pause);slides.replaceChildren();
 frames.forEach((id,i)=>{
  const div=el('div','hero-slide'),img=new Image(),p=data[id];
  div.dataset.photo=id;img.alt='';img.fetchPriority=i===0?'high':'low';
  img.src=full(p);div.append(img);slides.append(div);
  if(frames.length>1){
   const b=el('button','progress-bar');b.type='button';
   b.setAttribute('aria-label','Slideshow image '+(i+1));
   b.title=p.category+' · '+p.id;b.append(el('i'));b.onclick=()=>goto(i);bar.append(b)
  }
 });
 if(moving?.kind&&!moving.audio&&!moving.angle&&frames.length&&!reduced&&conf.auto!==false&&!navigator.connection?.saveData){
  const clip=el('video','movingCover');clip.loop=true;clip.playsInline=true;clip.muted=true;
  clip.setAttribute('muted','');clip.preload='none';clip.src=moving.src;
  clip.onplaying=()=>clip.classList.add('visible');
  clip.onerror=()=>clip.classList.remove('visible');
  slides.firstElementChild.append(clip);movingCover=clip
 }
 pause.hidden=bar.hidden=frames.length<2&&!movingCover;
 goto(0)
}
function goto(i){
 if(!frames.length)return;clearTimeout(timer);slide=(i+frames.length)%frames.length;
 [...slides.children].forEach((e,n)=>e.classList.toggle('active',n===slide));
 all('.progress-bar').forEach((e,n)=>{e.classList.toggle('active',n===slide);e.setAttribute('aria-current',n===slide?'true':'false');if(n===slide)e.replaceChildren(el('i'))});
 const rest=stop||away||document.hidden||viewer.open||albums.open;
 if(movingCover){if(slide===0&&!rest) movingCover.play().catch(()=>{});else movingCover.pause()}
 home.classList.toggle('paused',rest);bar.classList.toggle('stopped',rest);
 icon(pause,stop?'play':'pause',stop?'Play slideshow':'Pause slideshow');
 if(!rest&&frames.length>1)timer=setTimeout(()=>goto(slide+1),(conf.seconds||8)*1000)
}
pause.onclick=()=>{stop=!stop;goto(slide)};
mountSlides();coverScreen.addEventListener('change',mountSlides);
new IntersectionObserver(([e])=>{away=!e.isIntersecting;goto(slide)}).observe(home);
new MutationObserver(()=>goto(slide)).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
function scrollUI(){
 const y=scrollY,top=$('#top');top.classList.toggle('scrolled',y>60);
 $('#scrollMeter').style.transform='scaleX('+y/Math.max(1,document.documentElement.scrollHeight-innerHeight)+')';
 if(!reduced&&y<innerHeight)slides.style.transform='translateY('+y*.1+'px)'
}
addEventListener('scroll',scrollUI,{passive:true});scrollUI();
let mode='masonry',selected='',matches=[],displayed=[],cols=[],heights=[];
const wall=$('#wall'),search=$('#search'),more=$('#loadPhotos');
// Fix the batch at first paint. Scroll, resize, rotating a phone and the filmstrip
// can never increase the active selection.
const phoneLayout=window.ADANK.phonePreview||narrow.matches||matchMedia('(pointer:coarse) and (max-width:1100px)').matches;
const batchSize=phoneLayout?(conf.phoneBatch||8):(conf.deskBatch||18);
const shareAlbum=$('#shareCollection');
function collectionURL(key){
 const u=new URL(location.pathname,location.href);if(key)u.searchParams.set('collection',key);return u
}
shareAlbum.onclick=async()=>{
 const shareURL=collectionURL(selected);shareURL.pathname='/';const url=shareURL.href;
 try{if(navigator.share)await navigator.share({title:$('#galleryTitle').textContent,url});
 else{await navigator.clipboard.writeText(url);shareAlbum.textContent='Link copied';setTimeout(()=>shareAlbum.textContent='Share collection',1900)}}
 catch(e){if(e.name!=='AbortError')prompt('Copy the collection link',url)}
};
function filterPhotos(name){if(live){const u=collectionURL(name);if(!name)u.hash='gallery';history.replaceState({},'',u)}selected=name;search.value='';drawPhotos();$('#gallery').scrollIntoView({block:'start'})}
function drawPhotos(){
 const query=search.value.toLowerCase().trim().replace(/\s+/g,' ');
 const list=(selected?photoList.filter(p=>p.category===selected||p.extra?.includes(selected)):photoList).slice();
 if(selected&&Object.hasOwn(filmGroups,selected))list.push(...videoList.filter(p=>p.category===selected||p.extra?.includes(selected)));
 if($('#sort').value==='title')list.sort((a,b)=>a.title.localeCompare(b.title));if($('#sort').value==='number')list.sort((a,b)=>a.id.localeCompare(b.id));
 matches=list.filter(p=>[p.title,p.category,p.id,p.tags,p.story,...(p.extra||[]),collections[p.category]].join(' ').toLowerCase().includes(query));
 const albumCfg=conf.albums?.find(a=>a.name===selected);
 $('#galleryTitle').textContent=selected?(albumCfg?.title||collections[selected]):'Photography';
 const note=[albumCfg?.place,albumCfg?.date,albumCfg?.story].filter(Boolean).join(' · ');
 $('#albumStory').hidden=!note;$('#albumStory').textContent=note;
 shareAlbum.hidden=!selected||!live;
 $('#showAll').hidden=!selected&&!query;
 $('#empty').hidden=matches.length>0;
 displayed=matches.slice(0,batchSize);
 layoutSelection()
}
function layoutSelection(){
 wall.replaceChildren();wall.classList.toggle('squares',mode==='grid');
 cols=[];heights=[];
 if(mode==='masonry')for(let i=0;i<(narrow.matches?2:3);i++){const col=el('div','photo-col');cols.push(col);wall.append(col);heights.push(0)}
 renderSelection(0)
}
function renderSelection(from){
 for(let i=from;i<displayed.length;i++){
  const p=displayed[i],b=el('button','tile'),img=thumb(p,p.title),caption=el('span','caption'),meta=el('small');
  img.width=p.width||720;img.height=p.height||960;if(p.kind){const label=el('span','clipLabel');label.textContent='▷ Film';b.append(label)}caption.textContent=p.title;meta.textContent=p.category;caption.append(meta);b.append(img,caption);
  b.setAttribute('aria-label','View '+p.title+' · '+p.id);b.onclick=()=>show(displayed,i);
  if(mode==='grid')wall.append(b);
  else{let j=heights.indexOf(Math.min(...heights));cols[j].append(b);heights[j]+=(p.height/p.width||1.34)+.05}
 }
 const count=displayed.length;
 more.hidden=count>=matches.length;
 const unit=matches.some(p=>p.kind)?'works':matches.length===1?'photo':'photos';
 $('#photoCount').textContent=(count<matches.length?count+' of ':'')+matches.length+' '+unit;
}
// Only an intentional button activation can add a batch. Keep already rendered tiles in place.
more.addEventListener('click',event=>{
 if(!event.isTrusted||more.hidden)return;
 const start=displayed.length;
 displayed.push(...matches.slice(start,start+batchSize));
 renderSelection(start)
});
$('#sort').onchange=()=>drawPhotos();
search.oninput=()=>drawPhotos();$('#showAll').onclick=()=>filterPhotos('');
['grid','masonry'].forEach(key=>$('#'+key).onclick=()=>{mode=key;['grid','masonry'].forEach(k=>$('#'+k).setAttribute('aria-pressed',k===key));layoutSelection()});
narrow.addEventListener('change',layoutSelection);drawPhotos();
const reel=['P088','P215','P126','P165','P002','P078','P147','P046','P010','P205','P102','P233'].map(id=>data[id]).filter(Boolean);
[...reel,...reel].forEach((p,i)=>{const b=el('button');b.append(thumb(p,p.title));b.onclick=()=>show(reel,i%reel.length);if(i>=reel.length)b.tabIndex=-1;$('#filmstripTrack').append(b)});
const defaultStills=[
 ['P193','Every few steps, the afternoon sun breaks through the roof and draws another line across the platform.'],
 ['P233','Two small hands reach through a train window. For a second, the rest of the carriage disappears.'],
 ['P215','A man pedals past the shops. The signs blur into strips of colour, but his shadow keeps up.'],
 ['P102','Two figures stand on the far bank. Look below the waterline and the whole tree appears again.'],
 ['P046','In a crowd washed in blue, one small flame lights the hands nearest to it.'],
 ['P177','A figure stands at the roadside. The cars leave two red lines behind.']
].filter(([id])=>data[id]);
const stories=conf.stills?.length?conf.stills.filter(id=>data[id]&&!data[id].kind).map(id=>[id,defaultStills.find(x=>x[0]===id)?.[1]||'']):defaultStills;
$('#cinematic').hidden=!stories.length;
let still=0;
function storyAt(n){
 if(!stories.length)return;still=(n+stories.length)%stories.length;const [id,copy]=stories[still],p=data[id];$('#featureImg').src=p.src;$('#featureImg').alt=p.title;
 $('#featureCategory').textContent=p.category;$('#featureTitle').textContent=p.title;$('#featureCopy').textContent=p.story||copy;$('#storyCounter').textContent=(still+1)+' / '+stories.length;
}
$('#storyPrev').onclick=()=>storyAt(still-1);$('#storyNext').onclick=()=>storyAt(still+1);$('#featureFrame').onclick=()=>show(stories.map(([id])=>data[id]),still);storyAt(0);
let vlist=[],shown=0;
function filterFilms(key='',go=false){
 vlist=key?movies.filter(p=>p.kind===key||(key==='Films'&&p.category==='Short Films')||(key!=='Video posts'&&(p.category===key||p.extra?.includes(key)))):videoList;
 const group=Object.hasOwn(filmGroups,key),cfg=conf.albums?.find(a=>a.name===key);
 const info=group?[cfg?.title||key,cfg?.place,cfg?.date,cfg?.story].filter(Boolean).join(' · '):'';
 $('#filmStory').hidden=!info;$('#filmStory').textContent=info;
 const shareFilms=$('#shareFilms');shareFilms.hidden=!group||!live;
 shareFilms.onclick=async()=>{
  const u=collectionURL(key);u.pathname='/';u.searchParams.set('section','film');const url=u.href;
  try{if(navigator.share)await navigator.share({title:cfg?.title||key,url});else{await navigator.clipboard.writeText(url);shareFilms.textContent='Link copied';setTimeout(()=>shareFilms.textContent='Share collection',1600)}}
  catch(e){if(e.name!=='AbortError')prompt('Copy the link',url)}
 };
 if(go&&live){const u=group?collectionURL(key):collectionURL('');if(group)u.searchParams.set('section','film');else u.hash='films';history.replaceState({},'',u)}
 if(conf.featuredFilm){vlist=vlist.slice().sort((a,b)=>Number(b.id===conf.featuredFilm)-Number(a.id===conf.featuredFilm))}
 $('#movieWall').replaceChildren();$('#filmCount').textContent=(key?key+' · ':'')+vlist.length+' videos';
 $('#vfilters').replaceChildren();
 for(const f of [...new Set(['','Reels','Films','Video posts',...(key?[key]:[])])]){
  const b=el('button','filter-btn');b.textContent=f||'All videos';b.classList.toggle('active',f===key);b.setAttribute('aria-pressed',key===f);b.onclick=()=>filterFilms(f);$('#vfilters').append(b)
 }
 shown=0;moreFilms();if(go)$('#films').scrollIntoView({block:'start'})
}
function moreFilms(){
 let end=Math.min(vlist.length,shown+(mobile.matches?4:6));
 for(let n=shown;n<end;n++){
  const p=vlist[n],b=el('button','film'),cover=el('span','poster'),play=el('span','icon glass'),duration=el('time'),title=el('strong'),category=el('small');
  icon(play,'play');duration.textContent=time(Math.round(p.duration));title.textContent=p.title;category.textContent=p.category;cover.append(thumb(p),play,duration);b.append(cover,title,category);b.onclick=()=>show(vlist,n);$('#movieWall').append(b);
 }
 shown=end;$('#loadVideos').hidden=shown>=vlist.length;$('#loadVideos').textContent='More videos · '+shown+' of '+vlist.length;
}
filterFilms();$('#loadVideos').onclick=moreFilms;
const screen=$('#screen'),play=$('#play'),mute=$('#mute'),scrub=$('#scrub'),like=$('#vlike'),zoom=$('#vzoom');
let playlist=[],pos=0,video=null,angle=0,start=null,unmuted=false;
function stopMedia(){if(video){const old=video;video=null;old.pause();old.removeAttribute('src');old.load()}screen.replaceChildren();screen.classList.remove('zoomed');screen.scrollTop=screen.scrollLeft=0}
let autoTimer;
function autoPause(){clearInterval(autoTimer);autoTimer=null;icon($('#vplay'),'play','Start photo slideshow')}
$('#vplay').onclick=()=>{if(autoTimer)return autoPause();icon($('#vplay'),'pause','Pause photo slideshow');autoTimer=setInterval(()=>{if(!document.hidden&&viewer.open)step(1)},(conf.seconds||8)*1000)};
function show(list,i){
 playlist=list.slice();pos=i;if(!viewer.open){viewer.showModal();lastUrl=location.href;historyAdded=false}render()
}
function step(n){if(playlist.length<2)return;pos=(pos+n+playlist.length)%playlist.length;render()}
function updateLike(){const on=liked.has(playlist[pos].id);like.setAttribute('aria-pressed',on);like.setAttribute('aria-label',on?'Remove from favourites':'Save to favourites');likeCount()}
function render(){
 stopMedia();const p=playlist[pos];let isMovie=!!p.kind;
 $('#vtitle').textContent=p.title;$('#vmeta').textContent=p.category+(p.standalone?'':' · '+p.id)+(isMovie&&!p.audio?' · Silent':'');
 $('#vdesc').textContent=[p.story,p.camera,p.location,p.date].filter(Boolean).join(' · ');$('#vdesc').hidden=!$('#vdesc').textContent;
 $('#vplay').hidden=isMovie||playlist.length<2;$('#download').hidden=!(p.download||(!p.standalone&&conf.albums?.some(a=>a.download&&(a.name===p.category||p.extra?.includes(a.name)))));$('#download').href=p.src;$('#vnotice').textContent='';
 $('#share').hidden=!live||p.standalone;
 updateLink(p);
 $('#vposition').textContent=p.standalone?'ADANK':(pos+1)+' / '+playlist.length;
 $('#vprev').hidden=$('#vnext').hidden=playlist.length<=1;
 $('#vrotate').hidden=$('#player').hidden=!isMovie;zoom.hidden=isMovie;like.hidden=!!p.standalone;updateLike();
 if(isMovie){autoPause();playVideo(p);return}
 icon(zoom,'zoom','Zoom photo');
 const im=new Image();im.decoding='async';im.fetchPriority='high';im.src=p.src;im.alt=p.title;
 im.onerror=()=>{if(im.isConnected)$('#vnotice').textContent='Could not load this photo. Reopen it to retry.'};im.draggable=false;screen.append(im);
 resetZoom();im.onclick=e=>{if(e.pointerType==='mouse'&&e.detail===1)toggleZoom(e)};
}
zoom.onclick=toggleZoom;
like.onclick=()=>{
 let id=playlist[pos].id;if(liked.has(id))liked.delete(id);else liked.add(id);
 try{localStorage.setItem('adank-gallery-likes',JSON.stringify([...liked]))}catch{}
 updateLike()
};
function fit(){
 if(!video)return;
 let rotated=angle%180!==0,w=screen.clientWidth,h=screen.clientHeight;
 Object.assign(video.style,{width:(rotated?h:w)+'px',height:(rotated?w:h)+'px',transform:'translate(-50%,-50%) rotate('+angle+'deg)'})
}
new ResizeObserver(fit).observe(screen);
function togglePlay(){if(!video)return;if(video.paused)video.play().catch(()=>{});else video.pause()}
function playVideo(p){
 const v=el('video'),overlay=el('button','icon glass playBig');video=v;angle=p.angle;icon(overlay,'play','Play video');overlay.onclick=togglePlay;
 v.playsInline=true;v.preload='metadata';v.muted=!unmuted;v.setAttribute('aria-label',p.title);v.controls=false;
 v.src=p.src;screen.append(v,overlay);fit();v.onclick=togglePlay;
 mute.hidden=!p.audio;
 function paint(){
  if(video!==v)return;
  let duration=Number.isFinite(v.duration)?v.duration:p.duration;
  icon(play,v.paused?'play':'pause',v.paused?'Play':'Pause');icon(mute,v.muted?'mute':'audio',v.muted?'Unmute':'Mute');overlay.hidden=!v.paused;
  scrub.max=duration;scrub.value=v.currentTime;$('#time').textContent=time(v.currentTime)+' / '+time(Math.round(duration))
 }
 v.onpause=v.onplay=v.onloadedmetadata=v.onvolumechange=v.onended=paint;paint();
 v.ontimeupdate=()=>{if(video===v){scrub.value=v.currentTime;$('#time').textContent=time(v.currentTime)+' / '+time(Math.round(Number(scrub.max)))}};
 v.onerror=()=>{if(video===v){overlay.hidden=true;$('#vmeta').textContent='This clip is not supported by this browser. Try Edge or Chrome.'}};
 v.play().catch(paint)
}
play.onclick=togglePlay;mute.onclick=()=>{if(video){video.muted=!video.muted;unmuted=!video.muted}};
scrub.oninput=()=>{if(video)video.currentTime=+scrub.value};$('#vrotate').onclick=()=>{angle=(angle+90)%360;fit()};
function leaveFull(){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
const immers=$('#vfull');immers.hidden=!document.fullscreenEnabled;
immers.onclick=async()=>{if(document.fullscreenElement)return leaveFull();try{await $('#stage').requestFullscreen()}catch{immers.hidden=true}};
document.addEventListener('fullscreenchange',()=>{
 const stage=$('#stage'),fs=!!document.fullscreenElement;
 viewer.classList.toggle('stage-full',fs);
 if(fs){stage.append($('#player'));stage.append($('#vrotate'))}
 else{stage.after($('#player'));$('.actions').prepend($('#vrotate'))}
 fit();
});
$('#vnext').onclick=()=>step(1);$('#vprev').onclick=()=>step(-1);
viewer.onclose=()=>{autoPause();leaveFull();stopMedia();if(historyAdded){historyAdded=false;history.back()}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)video?.pause();goto(slide)});
viewer.addEventListener('keydown',e=>{
 if(e.target===scrub)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
 if(e.key===' '&&video&&!e.target.closest('button')){e.preventDefault();togglePlay()}
 if(e.key==='Escape'&&document.fullscreenElement)leaveFull()
});
let scale=1,tx=0,ty=0,drag=null,pair=null,tap=null,lastUrl='',historyAdded=false;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function paintZoom(){
 const im=screen.querySelector('img');if(!im)return;
 const w=screen.clientWidth,h=screen.clientHeight,r=Math.min(w/(im.naturalWidth||w),h/(im.naturalHeight||h));
 const dx=Math.max(0,(r*im.naturalWidth*scale-w)/2),dy=Math.max(0,(r*im.naturalHeight*scale-h)/2);
 tx=clamp(tx,-dx,dx);ty=clamp(ty,-dy,dy);
 im.style.setProperty('transform','translate3d('+tx+'px,'+ty+'px,0) scale('+scale+')','important');
 im.style.cursor=scale>1?'zoom-out':'zoom-in';icon(zoom,scale>1?'minus':'zoom',scale>1?'Fit photo':'Zoom photo');
}
function resetZoom(){scale=1;tx=ty=0;drag=pair=tap=null;paintZoom()}
function changeScale(z,x,y){
 const box=screen.getBoundingClientRect(),next=clamp(z,1,5),k=next/scale;
 tx=tx*k+((x??(box.left+box.width/2))-box.left-box.width/2)*(1-k);
 ty=ty*k+((y??(box.top+box.height/2))-box.top-box.height/2)*(1-k);scale=next;paintZoom()
}
function toggleZoom(e){if(video)return;if(scale>1)resetZoom();else changeScale(2.4,e?.target?.tagName==='IMG'?e.clientX:null,e?.target?.tagName==='IMG'?e.clientY:null)}
const distance=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
screen.addEventListener('touchstart',e=>{
 const t=e.touches;
 if(t.length===2&&!video){pair={d:distance(t)||1,s:scale};drag=tap=null;return}
 if(t.length!==1)return;
 drag={x:t[0].clientX,y:t[0].clientY,tx,ty,t:performance.now()};
},{passive:true});
screen.addEventListener('touchmove',e=>{
 const t=e.touches;
 if(pair&&t.length===2){changeScale(pair.s*distance(t)/pair.d,(t[0].clientX+t[1].clientX)/2,(t[0].clientY+t[1].clientY)/2)}
 else if(drag&&t.length===1&&!video&&scale>1){tx=drag.tx+t[0].clientX-drag.x;ty=drag.ty+t[0].clientY-drag.y;paintZoom()}
},{passive:true});
screen.addEventListener('touchcancel',()=>{pair=drag=tap=null});
screen.addEventListener('touchend',e=>{
 if(pair){if(!e.touches.length){pair=null;if(scale<1.04)resetZoom()}return}
 if(!drag||e.touches.length)return;
 const end=e.changedTouches[0],dx=end.clientX-drag.x,dy=end.clientY-drag.y,now=performance.now(),elapsed=now-drag.t;drag=null;
 if(!video&&Math.hypot(dx,dy)<13&&elapsed<310){
  if(tap&&now-tap.t<320&&Math.hypot(tap.x-end.clientX,tap.y-end.clientY)<38){scale>1?resetZoom():changeScale(2.4,end.clientX,end.clientY);tap=null}
  else tap={x:end.clientX,y:end.clientY,t:now};
  return
 }
 if(scale>1&&!video)return;
 if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.3)step(dx<0?1:-1);
 else if(Math.abs(dy)>55&&Math.abs(dy)>Math.abs(dx)*1.3){if(video)step(dy<0?1:-1);else if(dy>80)viewer.close()}
},{passive:true});
let mouseDown,suppress=false;
screen.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&!video&&scale>1){mouseDown={x:e.clientX,y:e.clientY,tx,ty};e.target.setPointerCapture(e.pointerId)}});
screen.addEventListener('pointermove',e=>{if(mouseDown&&e.buttons){const dx=e.clientX-mouseDown.x,dy=e.clientY-mouseDown.y;tx=mouseDown.tx+dx;ty=mouseDown.ty+dy;if(Math.hypot(dx,dy)>5)suppress=true;paintZoom()}});
screen.addEventListener('pointerup',()=>{mouseDown=null;setTimeout(()=>suppress=false,1)});
screen.addEventListener('click',e=>{if(suppress)e.stopImmediatePropagation()},true);
function swipe(target,fn){
 let from;target.addEventListener('touchstart',e=>{from=e.touches.length===1?e.touches[0]:null},{passive:true});
 target.addEventListener('touchend',e=>{if(!from)return;const dx=e.changedTouches[0].clientX-from.clientX,dy=e.changedTouches[0].clientY-from.clientY;if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5)fn(dx<0?1:-1);from=null},{passive:true})
}
swipe(home,n=>goto(slide+n));swipe($('#featureFrame'),n=>storyAt(still+n));
function updateLink(p){
 if((p.id==='founders'||!live)&&!historyAdded){
  // Android Back should dismiss the portrait in place, even in the local preview.
  try{if(!history.state?.portrait)history.pushState({portrait:p.id==='founders'},'');historyAdded=true}catch{}
 }
 if(p.standalone||!live)return;
 const u=new URL(location.href);u.hash='';u.search='';u.searchParams.set('work',p.id);
 if(!historyAdded){history.pushState({work:p.id},'',u);historyAdded=true}else history.replaceState({work:p.id},'',u)
}
addEventListener('popstate',()=>{if(viewer.open){historyAdded=false;viewer.close()}else if(history.state?.portrait)portrait.click();else if(live)linkedWork()});
function linkedWork(){
 const p=data[new URL(location.href).searchParams.get('work')];if(!p?.id)return;
 const list=p.kind?videoList:displayed.includes(p)?displayed:[p];
 history.replaceState({},'',location.pathname+(p.kind?'#films':'#gallery'));show(list,list.indexOf(p))
}
$('#share').onclick=async()=>{
 const p=playlist[pos],url=new URL('/?work='+p.id,location.href).href;try{if(navigator.share)await navigator.share({title:p.title+' · ADANK',url});else{await navigator.clipboard.writeText(url);$('#vnotice').textContent='Link copied'}}catch(e){if(e.name!=='AbortError')$('#vnotice').textContent='Copy the link from the address bar.'}
};

const exit=el('button','icon glass exit-full');icon(exit,'full','Exit fullscreen');exit.onclick=leaveFull;$('#stage').append(exit);
const mail=$('#mail');
$('#write').onclick=()=>$('#message').showModal();
mail.onsubmit=async e=>{
 e.preventDefault();const b=mail.querySelector('button');b.disabled=true;$('#result').textContent='Sending…';
 try{const r=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json','X-Adank':'1'},body:JSON.stringify(Object.fromEntries(new FormData(mail)))});if(!r.ok)throw Error();mail.reset();$('#result').textContent=contact.thanks||'Thank you. Your message reached the ADANK inbox.'}
 catch{$('#result').textContent='Could not send. Your text is saved here. Please retry.'}finally{b.disabled=false}
};
if(live){
 const uri=new URL(location.href);const album=uri.searchParams.get('collection');
 if(album&&Object.hasOwn(filmGroups,album)&&(uri.searchParams.get('section')==='film'||!Object.hasOwn(collections,album)))filterFilms(album,true);else if(album&&Object.hasOwn(collections,album))filterPhotos(album);
 if(uri.searchParams.has('work'))linkedWork();
 if(!window.ADANK.owner)fetch('/api/view',{method:'POST',headers:{'X-Adank':'1'}}).catch(()=>{})
}
})();

