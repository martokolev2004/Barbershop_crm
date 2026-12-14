// Usage: node _kit/perf3d.mjs b18 [b15 ...]
// Measures how a 3D template OPENS, at 1280x800 and 390x844 (no cache):
//   poster  – ms until the hero poster image (<img data-poster>) is painted (complete + visible)
//   ready   – ms until the live 3D is shown (the page sets document.documentElement.dataset.three = 'ready')
//   blocked – total main-thread long-task time in the first 10 s (sum of tasks > 50 ms)
//   longest – the longest single main-thread task in the first 10 s
// This machine renders WebGL in software (SwiftShader), so numbers are worse than on a real phone/laptop:
// compare against the baseline in _kit/PERF3D.md, not against zero.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const codes = process.argv.slice(2).map(c => c.toLowerCase()).filter(c => /^b\d{2,3}$/.test(c));
if (!codes.length) { console.error('usage: node _kit/perf3d.mjs b18 [b15 ...]'); process.exit(2); }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.ktx2': 'application/octet-stream', '.hdr': 'application/octet-stream' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/favicon.ico') { res.writeHead(204); return res.end(); }
  let f = path.join(ROOT, p);
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true });

const views = { desktop: { width: 1280, height: 800 }, mobile: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } };
for (const code of codes) {
  for (const [vn, v] of Object.entries(views)) {
    const { width, height, ...rest } = v;
    const ctx = await browser.newContext({ viewport: { width, height }, ...rest });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 100)); });
    page.on('pageerror', e => errors.push(e.message.slice(0, 100)));
    await page.addInitScript(() => {
      window.__lt = []; window.__poster = 0; window.__ready = 0;
      new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
      const tick = () => {
        const t = performance.now();
        if (!window.__poster) {
          const im = document.querySelector('img[data-poster]');
          if (im && im.complete && im.naturalWidth && im.getBoundingClientRect().height > 0 && getComputedStyle(im).visibility !== 'hidden') window.__poster = Math.round(t);
        }
        if (!window.__ready && document.documentElement.dataset.three === 'ready') window.__ready = Math.round(t);
        if (t < 15000) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.goto(`${base}/barber/${code}/`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForTimeout(10000);
    const r = await page.evaluate(() => {
      const lt = window.__lt.filter(([s]) => s < 10000);
      return { poster: window.__poster, ready: window.__ready, blocked: lt.reduce((a, [, d]) => a + d, 0), longest: Math.max(0, ...lt.map(([, d]) => d)), mode: document.documentElement.dataset.three || '' };
    });
    console.log(`${code} ${vn.padEnd(7)} poster ${String(r.poster || '—').padStart(5)}ms  ready ${String(r.ready || '—').padStart(5)}ms  blocked ${String(r.blocked).padStart(5)}ms  longest ${String(r.longest).padStart(5)}ms  three=${r.mode || '—'}  errors ${errors.length}${errors.length ? ' · ' + errors.join(' | ') : ''}`);
    await ctx.close();
  }
}
await browser.close(); server.close();
