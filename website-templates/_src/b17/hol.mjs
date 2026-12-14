import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from '/home/support/shabloni/_kit/node_modules/playwright-core/index.mjs';
const ROOT='/home/support/shabloni', OUT='/tmp/claude-1001/s/373374073707/scratchpad/b17/';
const MIME={'.js':'text/javascript','.html':'text/html; charset=utf-8'};
const server=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(new URL(q.url,'http://x').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--disable-webgl']});
for (const [mob,clock] of [[false,null],[true,'2026-12-27T10:00:00']]){
const ctx=await b.newContext({viewport:mob?{width:390,height:844}:{width:1280,height:800},isMobile:mob,reducedMotion:'reduce'});
if(clock) await ctx.addInitScript(`{const T=new Date('${clock}').getTime();const D=Date;const off=T-D.now();globalThis.Date=class extends D{constructor(...a){super(...(a.length?a:[D.now()+off]))}static now(){return D.now()+off}}}`);
const p=await ctx.newPage();p.on('pageerror',e=>console.log('err',e));
await p.goto(`http://127.0.0.1:${server.address().port}/barber/b17/#chas`,{waitUntil:'networkidle'});await p.waitForTimeout(800);
console.log(mob?'mobile from 27 Dec:':'desktop today:', await p.$$eval('[data-name=day] .chip',cs=>cs.map(c=>c.getAttribute('aria-label')+(c.disabled?' [X]':'')).join(' | ')));
await p.click('[data-name=svc] .chip >> nth=0');await p.click('[data-name=brb] .chip >> nth=3');
const f=await p.$('#f-day'); await f.screenshot({path:OUT+`days-${mob?'m':'d'}.png`});
await ctx.close();}
await b.close();server.close();
