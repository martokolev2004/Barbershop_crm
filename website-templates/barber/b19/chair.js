// «Парола» — mounts the live 3D chair over the hero poster. The scene itself is in chair-scene.js;
// it renders in a worker (OffscreenCanvas) where the browser can, otherwise on the main thread.
// The canvas stays transparent until its first frame is drawn, then fades in (~400 ms) over the
// poster; only then does the chair start to swivel. Drag swivels it (vertical swipes still scroll).
function workerChair(cv, env) {
  return new Promise(resolve => {
    let w, off;
    try { off = cv.transferControlToOffscreen(); w = new Worker(new URL('./chair-worker.js', import.meta.url), { type: 'module' }); }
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

async function mainChair(cv, env) {
  const { buildChair } = await import('./chair-scene.js');
  const ctl = await buildChair({ ...env, canvas: cv });
  return ctl && { send: (type, v) => (type === 'resize' ? ctl.resize(v.w, v.h) : ctl[type](v)) };
}

export async function mountChair(host, opts = {}) {
  const env = {
    w: host.clientWidth, h: host.clientHeight, dpr: window.devicePixelRatio || 1,
    small: opts.small ?? matchMedia('(max-width:600px)').matches,
    reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
    base: new URL('./', import.meta.url).href, still: !!opts.still, keep: !!opts.keep,
    pixelRatio: opts.pixelRatio, yaw: opts.yaw,
  };
  const canvas = () => {
    const c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    Object.assign(c.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', opacity: '0', transition: opts.still ? 'none' : 'opacity .4s ease' });
    host.appendChild(c);
    return c;
  };
  let cv = canvas(), ctl = null;
  if (cv.transferControlToOffscreen && window.Worker && !opts.main) ctl = await workerChair(cv, env);
  if (!ctl) { cv.remove(); cv = canvas(); ctl = await mainChair(cv, env); }
  if (!ctl) { cv.remove(); return false; }

  const poster = host.querySelector('[data-poster]');
  const show = () => { cv.style.opacity = '1'; host.classList.add('gl-on'); document.documentElement.dataset.three = 'ready'; };
  const hidePoster = () => { if (poster) poster.style.visibility = 'hidden'; };
  if (opts.still) { show(); hidePoster(); return true; }
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  show();
  await new Promise(r => { cv.addEventListener('transitionend', r, { once: true }); setTimeout(r, 700); });
  hidePoster();

  // drag to swivel (horizontal only; vertical swipes still scroll)
  cv.style.touchAction = 'pan-y';
  cv.style.cursor = 'grab';
  let dx0 = null;
  cv.addEventListener('pointerdown', e => { dx0 = e.clientX; cv.style.cursor = 'grabbing'; ctl.send('dragStart'); });
  window.addEventListener('pointermove', e => {
    if (dx0 !== null) ctl.send('dragMove', e.clientX - dx0);
    else ctl.send('pmove');
  }, { passive: true });
  const end = () => { if (dx0 !== null) { dx0 = null; cv.style.cursor = 'grab'; ctl.send('dragEnd'); } };
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  window.addEventListener('scroll', () => ctl.send('wake', 5000), { passive: true });
  window.addEventListener('touchstart', () => ctl.send('wake', 5000), { passive: true });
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
