// Usage: node _kit/shoot.mjs b07
// Serves the project root, opens /barber/<code>/ at 1280px and 390px, scrolls through the page,
// saves viewport screenshots to _review/<code>/ and a report.json (console errors, failed requests,
// broken images, horizontal overflow, Latin words). Also writes barber/<code>/thumb.jpg for the catalog.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const code = (process.argv[2] || '').toLowerCase();
if (!/^b\d{2,3}$/.test(code)) { console.error('usage: node _kit/shoot.mjs b07'); process.exit(2); }
const dir = path.join(ROOT, 'barber', code);
if (!fs.existsSync(path.join(dir, 'index.html'))) { console.error('missing ' + dir + '/index.html'); process.exit(2); }
const out = path.join(ROOT, '_review', code);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/favicon.ico') { res.writeHead(204); return res.end(); }
  if (p === '/izbor.php') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end('{"ok":true}'); }
  let f = path.join(ROOT, p);
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/barber/${code}/`;

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true });
const report = { code, url: `/barber/${code}/`, viewports: {} };

for (const [name, vp] of [['desktop', { width: 1280, height: 800 }], ['mobile', { width: 390, height: 844 }]]) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: name === 'mobile', hasTouch: name === 'mobile', locale: 'bg-BG' });
  const page = await ctx.newPage();
  const r = { consoleErrors: [], pageErrors: [], failedRequests: [], brokenImages: [], overflow: null, latinWords: [], shots: [] };
  page.on('console', m => { if (m.type() === 'error') r.consoleErrors.push(m.text().slice(0, 300)); });
  page.on('pageerror', e => r.pageErrors.push(String(e).slice(0, 300)));
  page.on('requestfailed', q => r.failedRequests.push(q.url().slice(0, 200) + ' — ' + (q.failure()?.errorText || '')));
  page.on('response', s => { if (s.status() >= 400) r.failedRequests.push(s.url().slice(0, 200) + ' — HTTP ' + s.status()); });
  try { await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 }); } catch (e) { r.pageErrors.push('load: ' + e.message.slice(0, 200)); }
  await page.addStyleTag({ content: 'html,body{scroll-behavior:auto!important}' }).catch(() => {});
  await page.waitForTimeout(2500);
  // scroll through slowly so scroll-triggered reveals fire
  await page.evaluate(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += 400) { window.scrollTo(0, y); await new Promise(s => setTimeout(s, 110)); } window.scrollTo(0, 0); });
  await page.waitForTimeout(900);
  const info = await page.evaluate(() => {
    const W = window.innerWidth, de = document.documentElement;
    const over = [];
    if (de.scrollWidth > W + 1) for (const el of document.querySelectorAll('body *')) { const b = el.getBoundingClientRect(); if (b.right > W + 1 && b.width > 0 && getComputedStyle(el).position !== 'fixed') { over.push((el.tagName + '.' + [...el.classList].join('.')).slice(0, 80) + ' right=' + Math.round(b.right)); if (over.length > 8) break; } }
    const clipped = [];
    for (const el of document.querySelectorAll('body *')) { if (el.closest('.tvb,.tvm')) continue; const cs = getComputedStyle(el); if (cs.position === 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') continue; const b = el.getBoundingClientRect(); if (b.width < 8 || b.height < 8 || b.right <= W + 1) continue; let p = el.parentElement, scroller = false; while (p && p !== document.body) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || ((o === 'hidden' || o === 'clip') && p.getBoundingClientRect().right <= W + 1 && !/^(H[1-6]|P|LI|A|BUTTON|LABEL|BLOCKQUOTE)$/.test(el.tagName))) { scroller = true; break; } if (getComputedStyle(p).animationName !== 'none') { scroller = true; break; } p = p.parentElement; } if (scroller) continue; if (b.left >= W) continue; clipped.push((el.tagName + '.' + [...el.classList].join('.')).slice(0, 70) + ' right=' + Math.round(b.right) + ' y=' + Math.round(b.top + scrollY)); if (clipped.length > 10) break; }
    const broken = [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.currentSrc).map(i => i.currentSrc.slice(0, 160));
    const text = document.body.innerText || '';
    const latin = [...new Set((text.match(/\b[A-Za-z][A-Za-z'’-]{3,}\b/g) || []))].slice(0, 80);
    return { clipped, height: de.scrollHeight, scrollWidth: de.scrollWidth, overflowEls: over, broken, latin, title: document.title, lang: de.lang };
  });
  r.overflow = info.scrollWidth > vp.width + 1 ? { scrollWidth: info.scrollWidth, elements: info.overflowEls } : null;
  r.clippedRight = info.clipped; r.brokenImages = info.broken; r.latinWords = info.latin; r.pageHeight = info.height; report.title = info.title; report.lang = info.lang;
  // empty vertical bands: stretches >=120px where nothing visible (text, image, svg, canvas, control, background image) sits
  r.emptyBands = await page.evaluate(() => {
    const sy = window.scrollY, iv = [];
    const add = b => { if (b.width > 2 && b.height > 2) iv.push([b.top + sy, b.bottom + sy]); };
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let t; (t = w.nextNode());) { if (!t.textContent.trim()) continue; const el = t.parentElement; if (!el || el.closest('.tvb,.tvm')) continue; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue; const rg = document.createRange(); rg.selectNodeContents(t); for (const b of rg.getClientRects()) add(b); }
    for (const el of document.querySelectorAll('img,svg,canvas,video,iframe,input,button,select,textarea,picture')) { if (el.closest('.tvb,.tvm')) continue; add(el.getBoundingClientRect()); }
    for (const el of document.querySelectorAll('body *')) { if (el.closest('.tvb,.tvm')) continue; const cs = getComputedStyle(el); if (cs.backgroundImage && cs.backgroundImage !== 'none' && !/^linear-gradient|^radial-gradient|^repeating/.test(cs.backgroundImage.trim())) add(el.getBoundingClientRect()); }
    iv.sort((a, b) => a[0] - b[0]);
    const gaps = []; let end = 0;
    for (const [a, b] of iv) { if (a - end >= 120 && end > 0) gaps.push({ fromY: Math.round(end), toY: Math.round(a), px: Math.round(a - end) }); end = Math.max(end, b); }
    const H = document.documentElement.scrollHeight; if (H - end >= 180) gaps.push({ fromY: Math.round(end), toY: H, px: Math.round(H - end), note: 'after last content' });
    return gaps;
  });
  const max = name === 'desktop' ? 14 : 22;
  const n = Math.min(max, Math.ceil(info.height / vp.height));
  for (let i = 0; i < n; i++) {
    await page.evaluate(y => window.scrollTo(0, y), i * vp.height);
    await page.waitForTimeout(650);
    const f = `${name === 'desktop' ? 'd' : 'm'}-${String(i + 1).padStart(2, '0')}.jpg`;
    await page.screenshot({ path: path.join(out, f), type: 'jpeg', quality: 70 });
    r.shots.push(f);
  }
  if (n < Math.ceil(info.height / vp.height)) r.note = `page is ${info.height}px tall; only the first ${n} screens were captured`;
  report.viewports[name] = r;
  await ctx.close();
}

// no-WebGL pass: pages with 3D must fall back with zero console errors
{
  const src = fs.readFileSync(path.join(dir, 'index.html'), 'utf8') + fs.readdirSync(dir).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('');
  if (/three|webgl/i.test(src)) {
    const b2 = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--disable-3d-apis', '--disable-webgl', '--disable-webgl2'] });
    const r = { consoleErrors: [], pageErrors: [] };
    for (const [name, vp] of [['desktop', { width: 1280, height: 800 }], ['mobile', { width: 390, height: 844 }]]) {
      const ctx = await b2.newContext({ viewport: vp, isMobile: name === 'mobile' });
      const page = await ctx.newPage();
      page.on('console', m => { if (m.type() === 'error') r.consoleErrors.push(name + ': ' + m.text().slice(0, 200)); });
      page.on('pageerror', e => r.pageErrors.push(name + ': ' + String(e).slice(0, 200)));
      try { await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 }); } catch {}
      await page.waitForTimeout(2500);
      await page.screenshot({ path: path.join(out, (name === 'desktop' ? 'd' : 'm') + '-nogl.jpg'), type: 'jpeg', quality: 70 });
      await ctx.close();
    }
    await b2.close();
    report.noWebGL = r;
  }
}

// catalog thumbnail: first screen at 1280x800, saved at 640x400
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 0.5 });
  const page = await ctx.newPage();
  try { await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 }); } catch {}
  await page.waitForTimeout(3000);
  await page.addStyleTag({ content: '.tvb{display:none!important}' });
  await page.screenshot({ path: path.join(dir, 'thumb.jpg'), type: 'jpeg', quality: 72 });
  await ctx.close();
}

await browser.close();
server.close();
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
const s = v => report.viewports[v];
console.log(`${code}: title="${report.title}" lang=${report.lang}`);
for (const v of ['desktop', 'mobile']) console.log(`  ${v}: ${s(v).shots.length} shots, height ${s(v).pageHeight}px, console ${s(v).consoleErrors.length}, pageErrors ${s(v).pageErrors.length}, failedReq ${s(v).failedRequests.length}, brokenImg ${s(v).brokenImages.length}, overflow ${s(v).overflow ? 'YES' : 'no'}, clippedRight ${s(v).clippedRight.length}, emptyBands≥120px ${s(v).emptyBands.length}${s(v).emptyBands.length ? ' at y=' + s(v).emptyBands.map(g => g.fromY + '(+' + g.px + ')').join(', ') : ''}`);
if (report.noWebGL) console.log(`  no-WebGL fallback: console ${report.noWebGL.consoleErrors.length}, pageErrors ${report.noWebGL.pageErrors.length} (screens d-nogl.jpg, m-nogl.jpg)`);
console.log(`  latin words: ${report.viewports.mobile.latinWords.join(', ') || '—'}`);
console.log(`  screenshots + report.json in _review/${code}/ ; thumb in barber/${code}/thumb.jpg`);
