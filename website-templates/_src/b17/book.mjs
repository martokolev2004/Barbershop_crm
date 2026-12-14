import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from '/home/support/shabloni/_kit/node_modules/playwright-core/index.mjs';
const ROOT='/home/support/shabloni', OUT='/tmp/claude-1001/s/373374073707/scratchpad/';
const MIME={'.js':'text/javascript','.html':'text/html; charset=utf-8'};
const server=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(new URL(q.url,'http://x').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true});
for (const mob of [false,true]){
const ctx=await b.newContext({viewport:mob?{width:390,height:844}:{width:1280,height:800},isMobile:mob,hasTouch:mob,reducedMotion:'reduce'});
const p=await ctx.newPage();p.on('console',m=>m.type()==='error'&&console.log('console',m.text()));p.on('pageerror',e=>console.log('err',e));
await p.goto(`http://127.0.0.1:${server.address().port}/barber/b17/#chas`,{waitUntil:'networkidle'});await p.waitForTimeout(800);
await p.click('#form button[type=submit]');await p.waitForTimeout(400);
console.log('errors shown', await p.$$eval('.fs.bad',e=>e.length));
await p.screenshot({path:OUT+`bk-err-${mob?'m':'d'}.jpg`,type:'jpeg',quality:70});
await p.click('[data-name=svc] .chip >> nth=1');await p.click('[data-name=brb] .chip >> nth=1');
await p.click('[data-name=day] .chip:not([disabled]) >> nth=2');await p.click('[data-name=time] .chip:not([disabled]) >> nth=3');
await p.fill('#nm','Кузман Иванов');await p.fill('#tel','0888 123 456');
await p.click('#form button[type=submit]');await p.waitForTimeout(900);
console.log('pass', await p.$eval('#pass',e=>e.className+' '+e.innerText.slice(0,200).replace(/\n/g,' | ')));
await p.screenshot({path:OUT+`bk-ok-${mob?'m':'d'}.jpg`,type:'jpeg',quality:70});
await ctx.close();}
await b.close();server.close();
