// «Бербер» — mounts the live kolonya bottle over the hero poster. The scene is in bottle-scene.js;
// it renders in a worker (OffscreenCanvas) where the browser can, otherwise on the main thread.
// The canvas stays transparent until its first frame is drawn, then fades in (~400 ms) over the
// poster, and only then does the bottle start to turn. opts.still: first frame only (poster bake).
function workerBottle(cv, env) {
  return new Promise(resolve => {
    let w, off;
    try { off = cv.transferControlToOffscreen(); w = new Worker(new URL('./bottle-worker.js', import.meta.url), { type: 'module' }); }
    catch (e) { return resolve(null); }
    const fail = () => { w.terminate(); resolve(null); };
    w.onmessage = ({ data }) => {
      if (data.type !== 'frame') return fail();
      resolve({ send: (type, v) => w.postMessage(type === 'resize' ? { type, ...v } : { type, v }) });
    };
    w.onerror = e => { e.preventDefault(); fail(); };
    w.postMessage({ type: 'init', canvas: off, env }, [off]);
  });
}

async function mainBottle(cv, env) {
  const { buildBottle } = await import('./bottle-scene.js');
  const ctl = await buildBottle({ ...env, canvas: cv });
  return ctl && { send: (type, v) => (type === 'resize' ? ctl.resize(v.w, v.h) : ctl[type](v)) };
}

export async function mountBottle(host, opts = {}) {
  const env = {
    w: host.clientWidth, h: host.clientHeight, dpr: window.devicePixelRatio || 1,
    small: matchMedia('(max-width:600px)').matches,
    reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
    base: new URL('./', import.meta.url).href, still: !!opts.still, keep: !!opts.keep, pr: opts.pr, sign: !!opts.sign,
  };
  const canvas = () => {
    const c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    c.className = 'gl';
    Object.assign(c.style, { opacity: '0', transition: opts.still ? 'none' : 'opacity .4s ease' });
    host.appendChild(c);
    return c;
  };
  let cv = canvas(), ctl = null;
  if (cv.transferControlToOffscreen && window.Worker && !opts.main) ctl = await workerBottle(cv, env);
  if (!ctl) { cv.remove(); cv = canvas(); ctl = await mainBottle(cv, env); }
  if (!ctl) { cv.remove(); return false; }

  const poster = host.querySelector('[data-poster]');
  const show = () => { cv.style.opacity = '1'; host.classList.add('gl-on'); document.documentElement.dataset.three = 'ready'; };
  const hidePoster = () => { if (poster) poster.style.visibility = 'hidden'; };
  if (opts.still) { show(); hidePoster(); return true; }
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  show();
  await new Promise(r => { cv.addEventListener('transitionend', r, { once: true }); setTimeout(r, 700); });
  hidePoster();

  window.addEventListener('scroll', () => ctl.send('wake', 3500), { passive: true });
  window.addEventListener('pointermove', () => ctl.send('pmove'), { passive: true });
  window.addEventListener('touchstart', () => ctl.send('wake', 3500), { passive: true });
  let sw = env.w, sh = env.h;
  new ResizeObserver(() => {
    const w = host.clientWidth, h = host.clientHeight;
    if (w !== sw || h !== sh) { sw = w; sh = h; ctl.send('resize', { w, h }); }
  }).observe(host);
  new IntersectionObserver(es => ctl.send('visible', es[0].isIntersecting), { threshold: 0.02 }).observe(host);
  document.addEventListener('visibilitychange', () => ctl.send('hidden', document.hidden));
  ctl.send('go');
  return true;
}
