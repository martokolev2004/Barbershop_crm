// «Обсидиан» — mounts the live Three.js barber pole over the hero poster (poster.webp).
// The scene is in pole-scene.js; it renders in a worker (OffscreenCanvas) where the browser can,
// otherwise on the main thread. The canvas stays transparent until its first frame is drawn,
// then fades in (~400 ms) over the poster. opts.still: first frame only (used to render poster.webp).
function workerPole(cv, env) {
  return new Promise(resolve => {
    let w, off;
    try { off = cv.transferControlToOffscreen(); w = new Worker(new URL('./pole-worker.js', import.meta.url), { type: 'module' }); }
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

async function mainPole(cv, env) {
  const { buildPole } = await import('./pole-scene.js');
  const ctl = await buildPole({ ...env, canvas: cv });
  return ctl && { send: (type, v) => (type === 'resize' ? ctl.resize(v.w, v.h) : ctl[type] && ctl[type](v)) };
}

// the canvas is only as wide as the pole needs (1:2, like poster.webp), centred in the box
const fit = host => { const h = Math.round(host.clientHeight); return { w: Math.round(Math.min(host.clientWidth, h * 0.5)), h }; };

export async function mountPole(host, opts = {}) {
  const sz = fit(host);
  if (!sz.w || !sz.h) return false;
  const env = {
    ...sz, dpr: window.devicePixelRatio || 1,
    phone: matchMedia('(max-width:600px)').matches,
    reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
    base: new URL('./', import.meta.url).href, still: !!opts.still,
  };
  const canvas = () => {
    const c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    Object.assign(c.style, { position: 'absolute', top: '0', left: '50%', transform: 'translateX(-50%)', width: sz.w + 'px', height: sz.h + 'px', display: 'block', opacity: '0', transition: opts.still ? 'none' : 'opacity .4s ease' });
    host.appendChild(c);
    return c;
  };
  let cv = canvas(), ctl = null;
  if (cv.transferControlToOffscreen && window.Worker && !opts.main) ctl = await workerPole(cv, env);
  if (!ctl) { cv.remove(); cv = canvas(); ctl = await mainPole(cv, env); }
  if (!ctl) { cv.remove(); return false; }

  const poster = host.querySelector('[data-poster]');
  const show = () => { cv.style.opacity = '1'; document.documentElement.dataset.three = 'ready'; };
  const hidePoster = () => { if (poster) poster.style.visibility = 'hidden'; };
  if (opts.still) { show(); hidePoster(); return true; }
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  show();
  await new Promise(r => { cv.addEventListener('transitionend', r, { once: true }); setTimeout(r, 700); });
  hidePoster();

  // the pole turns for a few seconds; scroll, pointer or touch wake it (the box itself has pointer-events:none)
  const wake = () => ctl.send('wake');
  addEventListener('pointermove', wake, { passive: true });
  addEventListener('touchstart', wake, { passive: true });
  addEventListener('scroll', wake, { passive: true });
  let sw = sz.w, sh = sz.h;
  new ResizeObserver(() => {
    const { w, h } = fit(host);
    if (w && h && (w !== sw || h !== sh)) { sw = w; sh = h; cv.style.width = w + 'px'; cv.style.height = h + 'px'; ctl.send('resize', { w, h }); }
  }).observe(host);
  new IntersectionObserver(es => ctl.send('visible', es[0].isIntersecting), { threshold: 0.02 }).observe(host);
  document.addEventListener('visibilitychange', () => ctl.send('hidden', document.hidden));
  ctl.send('go');
  return true;
}
