import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from '/home/support/shabloni/_kit/node_modules/playwright-core/index.mjs';
const ROOT='/home/support/shabloni';
const MIME={'.js':'text/javascript','.html':'text/html; charset=utf-8'};
const server=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(new URL(q.url,'http://x').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--disable-webgl']});
const p=await b.newPage({viewport:{width:1280,height:800}});
await p.goto(`http://127.0.0.1:${server.address().port}/barber/b17/`,{waitUntil:'networkidle'});
await p.evaluate(async()=>{const h=document.documentElement.scrollHeight;for(let y=0;y<h;y+=400){scrollTo(0,y);await new Promise(s=>setTimeout(s,80));}scrollTo(0,0)});await p.waitForTimeout(1000);
console.log(await p.evaluate(()=>{const iv=[];const add=(b,n)=>{if(b.width>2&&b.height>2)iv.push([b.top+scrollY,b.bottom+scrollY,n])};
const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);for(let t;(t=w.nextNode());){if(!t.textContent.trim())continue;const el=t.parentElement;if(el.closest('.tvb,.tvm'))continue;const cs=getComputedStyle(el);if(cs.visibility==='hidden'||+cs.opacity===0)continue;const rg=document.createRange();rg.selectNodeContents(t);for(const b of rg.getClientRects())add(b,t.textContent.trim().slice(0,30));}
for(const el of document.querySelectorAll('img,svg,canvas,iframe,input,button')){if(el.closest('.tvb,.tvm'))continue;add(el.getBoundingClientRect(),el.tagName+'.'+el.getAttribute('class'));}
iv.sort((a,b)=>a[0]-b[0]);const out=[];let end=0,last='';for(const [a,b,n] of iv){if(a-end>=100&&end>0)out.push(Math.round(end)+' +'+Math.round(a-end)+' after['+last+'] before['+n+']');if(b>end){end=b;last=n}}return out.join('\n')}));
await b.close();server.close();
