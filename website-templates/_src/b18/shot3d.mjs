// node _src/b18/shot3d.mjs [w] [h] [out] [rev]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from '/home/support/shabloni/_kit/node_modules/playwright-core/index.mjs';
const ROOT='/home/support/shabloni';
const [w=1280,h=800,out='/tmp/claude-1001/s/373374073707/scratchpad/c.png',rev='0',qs=''] = process.argv.slice(2);
const server=http.createServer((req,res)=>{let p=decodeURIComponent(new URL(req.url,'http://x').pathname);let f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}res.writeHead(200,{'content-type':f.endsWith('.js')||f.endsWith('.mjs')?'text/javascript':f.endsWith('.html')?'text/html':'application/octet-stream'});fs.createReadStream(f).pipe(res);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:+w,height:+h}});
p.on('console',m=>console.log('console',m.type(),m.text()));p.on('pageerror',e=>console.log('pageerror',e.message));
await p.goto(`http://127.0.0.1:${server.address().port}/_src/b18/cliptest.html?${qs}`,{waitUntil:'networkidle'});
await p.waitForTimeout(2500);
if(rev==='1') await p.evaluate(()=>window.api&&window.api.rev(true));
await p.waitForTimeout(300);
await p.screenshot({path:out});
await b.close(); server.close();
