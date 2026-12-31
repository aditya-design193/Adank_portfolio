import {fail} from './settings.js';
const MiB=1024*1024;
const types={webp:'image/webp',png:'image/png',jpg:'image/jpeg',mp4:'video/mp4',webm:'video/webm'};
export async function inspect(file,cover=false){
 if(!file?.size||file.size>(cover?1.5*MiB:31*MiB))fail(400,cover?'Cover must be under 1.5 MiB.':'Choose a file of up to 31 MiB.');
 const bytes=new Uint8Array(await file.slice(0,20).arrayBuffer()),d=String.fromCharCode(...bytes);
 if(d.startsWith('\xff\xd8\xff'))return 'jpg';
 if(d.startsWith('\x89PNG\r\n\x1a\n'))return 'png';
 if(d.startsWith('RIFF')&&d.slice(8,12)==='WEBP')return 'webp';
 if(!cover&&d.slice(4,8)==='ftyp'&&/^(isom|mp4|iso[2-9]|M4V|avc1|dash)/.test(d.slice(8)))return 'mp4';
 if(!cover&&d.startsWith('\x1a\x45\xdf\xa3'))return 'webm';
 fail(415,'Use JPEG, PNG, WebP, MP4 or WebM.')
}
export async function digest(f){
 const h=await crypto.subtle.digest('SHA-256',await f.arrayBuffer());
 return Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('')
}
function keys(key,size){return size>24*MiB?[key,key+'.part2']:[key]}
export async function storeFile(kv,f,ext){
 const key='uploads/'+crypto.randomUUID()+'.'+ext,paths=keys(key,f.size);
 for(let i=0;i<paths.length;i++){
  try{await kv.put(paths[i],await f.slice(i*24*MiB,(i+1)*24*MiB).arrayBuffer())}
  catch(e){if(i)await kv.delete(paths[0]);throw e}
 }
 return key
}
export async function erase(kv,row){
 const paths=[...new Set([...(row.file?keys(row.file,row.silentSize||row.bytes):[]),...(row.sound?keys(row.sound,row.soundSize):[]),row.cover,row.id==='P097'?'share.jpg':null].filter(Boolean))];
 await Promise.all(paths.map(key=>kv.delete(key)))
}
export async function mediaResponse(req,kv,row,part,owner){
 if(!row||row.deleted||!owner&&row.state!=='In gallery')fail(404,'Unavailable.');
 const sound=row.audio&&row.sound;
 const key=part==='banner'?'share.jpg':part==='small'?row.cover:sound||row.file;
 if(!key)fail(404,'Media is missing.');
 const type=types[key.split('.').pop()];
 if(!type)fail(404,'Unsupported format.');
 const size=part?0:sound?row.soundSize:row.silentSize||row.bytes;
 const h=new Headers({'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-cache, must-revalidate','Cross-Origin-Resource-Policy':'same-site','Accept-Ranges':'bytes'});
 const etag='"adank-'+key.replace(/[^A-Za-z0-9_.-]/g,'_')+'"';
 h.set('ETag',etag);
 if(req.headers.get('If-None-Match')===etag)return new Response(null,{status:304,headers:h});
 const range=req.headers.get('Range');
 if(size)h.set('Content-Length',String(size));
 if(!range&&size<=24*MiB&&req.method!=='HEAD'){
  const stream=await kv.get(key,'stream');
  if(!stream)fail(404,'File unavailable. If newly uploaded, try again in a minute.');
  return new Response(stream,{headers:h})
 }
 let pieces,bytes,total=size;
 if(!total){
  bytes=await kv.get(key,'arrayBuffer');if(!bytes)fail(404,'Unavailable.');
  total=bytes.byteLength
 }
 let start=0,end=total-1;
 if(range){
  const spec=/^bytes=(\d*)-(\d*)$/.exec(range);
  const invalid=()=>new Response(null,{status:416,headers:{'Content-Range':'bytes */'+total}});
  if(!spec||(!spec[1]&&!spec[2]))return invalid();
  if(!spec[1])start=Math.max(0,total-Number(spec[2]));
  else{start=Number(spec[1]);if(spec[2])end=Math.min(end,Number(spec[2]))}
  if(start>end)return invalid();
  h.set('Content-Range','bytes '+start+'-'+end+'/'+total)
 }
 h.set('Content-Length',String(end-start+1));
 const options={status:range?206:200,headers:h};
 if(req.method==='HEAD')return new Response(null,options);
 if(bytes)return new Response(new Uint8Array(bytes,start,end-start+1),options);
 pieces=keys(key,total);const parts=[];
 for(let i=0;i<pieces.length;i++){
  const offset=i*24*MiB;
  if(offset>end||offset+24*MiB<=start)continue;
  const buf=await kv.get(pieces[i],'arrayBuffer');if(!buf)fail(404,'Unavailable.');
  const at=Math.max(0,start-offset),stop=Math.min(buf.byteLength,end-offset+1);
  parts.push(new Uint8Array(buf,at,stop-at));
 }
 return new Response(parts.length===1?parts[0]:new Blob(parts),options)
}

