// «Комета» — mounts the live 3D barber station over the hero poster. The scene itself is in
// station-scene.js; it renders in a worker (OffscreenCanvas) where the browser can, otherwise on
// the main thread. The canvas stays transparent until its first frame is drawn, then fades in
// (~400 ms) over the poster (same framing, same first pose). opts.still: first frame only (poster).
function workerStation(cv, env) {
  return new Promise(resolve => {
    let w, off;
    try { off = cv.transferControlToOffscreen(); w = new Worker(new URL('./station-worker.js', import.meta.url), { type: 'module' }); }
    catch (e) { return resolve(null); }
    const fail = () => { w.terminate(); resolve(null); };
    w.onmessage = ({ data }) => {
      if (data.type !== 'frame') return fail();
      resolve({ send: (type, v) => w.postMessage({ type, v }) });
    };
    w.onerror = e => { e.preventDefault(); fail(); };
    w.postMessage({ type: 'init', canvas: off, env }, [off]);
  });
}

async function mainStation(cv, env) {
  const { buildStation } = await import('./station-scene.js');
  const ctl = await buildStation({ ...env, canvas: cv });
  return ctl && { send: (type, v) => ctl[type](v) };
}

export async function mountStation(host, opts = {}) {
  const env = {
    w: host.clientWidth, h: host.clientHeight, dpr: window.devicePixelRatio || 1,
    small: matchMedia('(max-width:600px)').matches,
    reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
    base: new URL('./', import.meta.url).href, still: !!opts.still, maxDpr: opts.maxDpr,
  };
  const canvas = () => {
    const c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    Object.assign(c.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', opacity: '0', transition: opts.still ? 'none' : 'opacity .4s ease' });
    host.appendChild(c);
    return c;
  };
  let cv = canvas(), ctl = null;
  if (cv.transferControlToOffscreen && window.Worker && !opts.main) ctl = await workerStation(cv, env);
  if (!ctl) { cv.remove(); cv = canvas(); ctl = await mainStation(cv, env).catch(() => null); }
  if (!ctl) { cv.remove(); return false; }

  const poster = host.querySelector('[data-poster]');
  const show = () => { cv.style.opacity = '1'; host.classList.add('is-3d'); document.documentElement.dataset.three = 'ready'; };
  const hidePoster = () => { if (poster) poster.style.visibility = 'hidden'; };
  if (opts.still) { show(); hidePoster(); return true; }
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  show();
  await new Promise(r => { cv.addEventListener('transitionend', r, { once: true }); setTimeout(r, 700); });
  hidePoster();

  // pointer over the stage turns the view a little; scroll, pointer and touch wake the slow sway
  host.addEventListener('pointermove', e => {
    const r = host.getBoundingClientRect();
    ctl.send('pointer', { x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 });
  }, { passive: true });
  host.addEventListener('pointerleave', () => ctl.send('pointer', null));
  host.addEventListener('touchstart', () => ctl.send('wake', 4000), { passive: true });
  let vis = true;
  addEventListener('scroll', () => { if (vis) ctl.send('wake', 2500); }, { passive: true });
  let sw = env.w, sh = env.h;
  new ResizeObserver(() => {
    const w = host.clientWidth, h = host.clientHeight;
    if (w !== sw || h !== sh) { sw = w; sh = h; ctl.send('resize', { w, h }); }
  }).observe(host);
  new IntersectionObserver(es => { vis = es[0].isIntersecting; ctl.send('visible', vis); }, { rootMargin: '80px' }).observe(host);
  document.addEventListener('visibilitychange', () => ctl.send('hidden', document.hidden));
  ctl.send('go');
  return true;
}
