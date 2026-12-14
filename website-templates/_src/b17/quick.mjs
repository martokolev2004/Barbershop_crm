// quick screenshots of b17 at given scroll positions: node quick.mjs desktop|mobile y1 y2 ...
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from '/home/support/shabloni/_kit/node_modules/playwright-core/index.mjs';
const ROOT='/home/support/shabloni';
const MIME={'.js':'text/javascript','.html':'text/html; charset=utf-8','.svg':'image/svg+xml'};
const server=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(new URL(q.url,'http://x').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true});
const mob=process.argv[2]==='mobile';
const ctx=await b.newContext({viewport:mob?{width:390,height:844}:{width:1280,height:800},isMobile:mob,hasTouch:mob});
const p=await ctx.newPage();p.on('console',m=>m.type()==='error'&&console.log('console',m.text()));p.on('pageerror',e=>console.log('err',e));
await p.goto(`http://127.0.0.1:${server.address().port}/barber/b17/`,{waitUntil:'networkidle'});await p.waitForTimeout(2000);
const ys=process.argv.slice(3).map(Number);
for(const y of ys){ if(isNaN(y)){ // selector
  } await p.evaluate(y=>window.scrollTo(0,y),y);await p.waitForTimeout(1200);console.log('scrollY',await p.evaluate(()=>scrollY));
  await p.screenshot({path:`/tmp/claude-1001/s/373374073707/scratchpad/q-${mob?'m':'d'}-${y}.jpg`,type:'jpeg',quality:75});}
await b.close();server.close();
