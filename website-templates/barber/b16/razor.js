// «Северняк» — hand-forged straight razor resting on a two-layer slate hone, in Three.js.
// This file mounts the live 3D over the hero poster. The scene itself is in razor-scene.js;
// it renders in a worker (OffscreenCanvas) where the browser can, otherwise on the main thread.
// The canvas stays transparent until its first frame is drawn, then fades in (~400 ms) over the
// poster; only then does the razor open and the glint run. opts.still: first frame only (poster).
function workerRazor(cv, env) {
  return new Promise(resolve => {
    let w, off;
    try { off = cv.transferControlToOffscreen(); w = new Worker(new URL('./razor-worker.js', import.meta.url), { type: 'module' }); }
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

async function mainRazor(cv, env) {
  const { buildRazor } = await import('./razor-scene.js');
  const ctl = await buildRazor({ ...env, canvas: cv });
  return ctl && { send: (type, v) => (type === 'resize' ? ctl.resize(v.w, v.h) : ctl[type](v)) };
}

export async function mountRazor(host, opts = {}) {
  const env = {
    w: host.clientWidth, h: host.clientHeight, dpr: window.devicePixelRatio || 1,
    phone: matchMedia('(max-width:600px)').matches,
    reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
    base: new URL('./', import.meta.url).href, still: !!opts.still,
  };
  const canvas = () => {
    const c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    Object.assign(c.style, { width: '100%', height: '100%', display: 'block', opacity: '0', transition: opts.still ? 'none' : 'opacity .4s ease' });
    host.appendChild(c);
    return c;
  };
  let cv = canvas(), ctl = null;
  if (cv.transferControlToOffscreen && window.Worker && !opts.main) ctl = await workerRazor(cv, env);
  if (!ctl) { cv.remove(); cv = canvas(); ctl = await mainRazor(cv, env); }
  if (!ctl) { cv.remove(); return false; }

  const poster = host.querySelector('[data-poster]');
  const show = () => { cv.style.opacity = '1'; host.classList.add('gl-on'); document.documentElement.dataset.three = 'ready'; };
  const hidePoster = () => { if (poster) poster.style.visibility = 'hidden'; };
  if (opts.still) { show(); hidePoster(); return true; }
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  show();
  await new Promise(r => { cv.addEventListener('transitionend', r, { once: true }); setTimeout(r, 700); });
  hidePoster();

  // the razor opens and the glint runs once; pointer, touch or scroll wake it for a few seconds
  const wake = () => ctl.send('wake');
  host.addEventListener('pointermove', wake, { passive: true });
  host.addEventListener('touchstart', wake, { passive: true });
  window.addEventListener('scroll', wake, { passive: true });
  host.addEventListener('click', () => ctl.send('click'));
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
