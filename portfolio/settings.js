export function fail(status,reason){throw Object.assign(new Error(reason),{status})}
export const text=(raw,n=100)=>String(raw??'').trim().slice(0,n);
const pick=(value,list,fallback)=>list.includes(value)?value:fallback;
const clamp=(n,def,max,min=1)=>Math.min(max,Math.max(min,Number.parseInt(n,10)||def));
const safeName=v=>!!v&&!['__proto__','constructor','prototype'].includes(v);
const values=(a,n=10)=>Array.isArray(a)?a.slice(0,n).map(v=>text(v,65)).filter(safeName):[];
const url=v=>{
 if(!v)return '';
 try{const u=new URL(v);if(u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<450)return u.href}catch{}
 fail(400,'Use a full https:// link.')
};
export const validMail=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
function contact(raw={}){
 const instagram=text(raw.instagram,44).replace(/^@/,'')||'adank_143';
 const email=text(raw.email,180),whatsapp=text(raw.whatsapp,40).replace(/[ +()-]/g,'');
 if(!/^[\w.]{1,30}$/.test(instagram))fail(400,'Check the Instagram username.');
 if(email&&!validMail(email))fail(400,'Check your public email address.');
 if(whatsapp&&!/^\d{7,15}$/.test(whatsapp))fail(400,'WhatsApp needs a country code and number.');
 const youtube=url(raw.youtube);
 if(youtube&&!/^(www\.|m\.)?(youtube\.com|youtu\.be)$/.test(new URL(youtube).hostname))fail(400,'Check the YouTube link.');
 const links=(Array.isArray(raw.links)?raw.links:[]).slice(0,5).map(x=>({title:text(x.title,45),url:url(x.url),show:x.show===true})).filter(x=>x.title&&x.url);
 const result={instagram,showInstagram:raw.showInstagram!==false,email,showEmail:!!email&&raw.showEmail===true,
  whatsapp,showWhatsApp:!!whatsapp&&raw.showWhatsApp===true,youtube,showYouTube:!!youtube&&raw.showYouTube===true,
  links,form:raw.form!==false,heading:text(raw.heading,80),message:text(raw.message,420),thanks:text(raw.thanks,220)};
 if(!result.form&&!result.showInstagram&&!result.showWhatsApp&&!result.showEmail&&!result.showYouTube&&!links.some(x=>x.show))fail(400,'Keep at least one contact method visible.');
 return result
}
export function preferences(x={}){
 const albums=(Array.isArray(x.albums)?x.albums:[]).slice(0,80).map(a=>({name:text(a.name,65),title:text(a.title,80),cover:text(a.cover,46),story:text(a.story,320),date:text(a.date,32),place:text(a.place,95),download:a.download===true,hidden:a.hidden===true})).filter(a=>safeName(a.name));
 return {aboutHeading:text(x.aboutHeading,65),aboutNames:text(x.aboutNames,110),showAboutInstagram:x.showAboutInstagram!==false,showQuote:x.showQuote!==false,
  about:text(x.about,700),tagline:text(x.tagline,115),seconds:clamp(x.seconds,8,25,4),auto:x.auto!==false,motion:x.motion!==false,accent:/^#[0-9a-f]{6}$/i.test(x.accent)?x.accent:'#73e4df',
  mobile:values(x.mobile,4),desktop:values(x.desktop,4),logo:text(x.logo,55),maintenance:x.maintenance===true,
  framing:pick(x.framing,['center','left','right','top','bottom'],'center'),font:pick(x.font,['original','classic','modern'],'original'),
  heroFilm:text(x.heroFilm,55),portrait:text(x.portrait,55),quote:text(x.quote,100),cameras:text(x.cameras,170),showCameras:x.showCameras!==false,
  band:text(x.band,55),bandText:text(x.bandText,160),stills:values(x.stills,18),featuredFilm:text(x.featuredFilm,55),
  phoneBatch:clamp(x.phoneBatch,8,24,4),deskBatch:clamp(x.deskBatch,18,48,6),contact:contact(x.contact),albums}
}
export function publicSettings(prefs,works){
 const s=structuredClone(prefs),c=s.contact;
 for(const [flag,field] of [['showInstagram','instagram'],['showEmail','email'],['showWhatsApp','whatsapp'],['showYouTube','youtube']])if(!c[flag])delete c[field];
 c.links=c.links.filter(x=>x.show);
 const visible=new Set(works.map(p=>p.id)),names=new Set(works.flatMap(p=>[p.category,...(p.extra||[])]));
 s.albums=s.albums.filter(a=>!a.hidden&&names.has(a.name)).map(a=>({...a,cover:visible.has(a.cover)?a.cover:''}));
 for(const key of ['band','portrait','logo','featuredFilm','heroFilm'])if(!visible.has(s[key]))s[key]='';
 const photos=new Set(works.filter(p=>!p.kind).map(p=>p.id));
 if(!photos.has(s.portrait))s.portrait='';
 for(const key of ['mobile','desktop'])s[key]=[...new Set(s[key])].filter(id=>photos.has(id));
 s.stills=s.stills.map(id=>photos.has(id)?id:'');
 return s
}
export function validate(row,x){
 const title=text(x.title,110),category=text(x.category,65);
 const state=pick(x.state,['In gallery','Hidden','Draft'],'Draft');
 if(!title||!safeName(category)||(state==='In gallery'&&category==='Unassigned'))fail(400,'Choose a title and collection.');
 const movie={};
 if(row.kind){
  movie.kind=pick(x.kind,['Reels','Films','Video posts'],row.kind);
  movie.angle=pick(x.angle,[0,90,180,-90],row.angle);
  movie.audio=x.audio===undefined?!!row.audio:x.audio===true;
  if(movie.audio&&!row.sound)fail(400,'Add an approved sound version first.');
  if(!movie.audio&&!row.file&&state==='In gallery')fail(400,'Add a silent version or select approved sound first.')
 }
 return {...row,...movie,title,category,extra:values(x.extra,5).filter(k=>k!==category),tags:text(x.tags,230),story:text(x.story,500),camera:text(x.camera,100),location:text(x.location,100),date:text(x.date,24),state,pin:x.pin===true,download:x.download===true}
}

