import {authenticate} from './portfolio/auth.js';
import {serve} from './portfolio/service.js';
import catalogue from './portfolio/base.json';
import home from './portfolio/home.html';
import studio from './portfolio/studio.html';

export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname.startsWith('/adank/'))return env.ASSETS.fetch(request);
  if(url.pathname==='/robots.txt')return new Response('User-agent: *\nDisallow: /studio\n',{headers:{'Content-Type':'text/plain'}});
  const owner=await authenticate(request,env);
  if(owner instanceof Response)return owner;
  return serve(request,env,catalogue,home,studio,owner)
 }
};
