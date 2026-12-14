// «Контур» — mounts the live 3D neck duster over the hero poster (same object, same framing).
// The scene (duster-scene.js) renders in a worker where the browser can, otherwise on the main
// thread. The canvas stays transparent until its first frame is drawn, then fades in over the
// poster (~400 ms) and the poster is hidden. opts.still: first frame only (used to make the poster).
function inWorker(cv, env) {
  return new Promise(resolve => {
    let w, off;
    try { off = cv.transferControlToOffscreen(); w = new Worker(new URL('./duster-worker.js', import.meta.url), { type: 'module' }); }
    catch (e) { return resolve(null); }
    const fail = () => { w.terminate(); resolve(null); };
    w.onmessage = ({ data }) => { if (data.type !== 'frame') return fail(); resolve({ send: (type, v) => w.postMessage({ type, v }) }); };
    w.onerror = e => { e.preventDefault(); fail(); };
    w.postMessage({ type: 'init', canvas: off, env }, [off]);
  });
}
async function onMain(cv, env) {
  const { buildDuster } = await import('./duster-scene.js');
  const ctl = await buildDuster({ ...env, canvas: cv });
  return ctl && { send: (type, v) => ctl[type](v) };
}

export async function mountDuster(host, opts = {}) {
  const env = {
    w: host.clientWidth, h: host.clientHeight, dpr: window.devicePixelRatio || 1,
    small: matchMedia('(max-width:600px)').matches,
    reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
    base: new URL('./', import.meta.url).href, still: !!opts.still,
  };
  const make = () => {
    const c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    c.className = 'gl';
    Object.assign(c.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', opacity: '0', transition: opts.still ? 'none' : 'opacity .4s ease' });
    host.appendChild(c);
    return c;
  };
  let cv = make(), ctl = null;
  if (cv.transferControlToOffscreen && window.Worker && !opts.main) ctl = await inWorker(cv, env);
  if (!ctl) { cv.remove(); cv = make(); ctl = await onMain(cv, env); }
  if (!ctl) { cv.remove(); return false; }

  const poster = host.querySelector('[data-poster]');
  const show = () => { cv.style.opacity = '1'; host.classList.add('gl-on'); document.documentElement.dataset.three = 'ready'; };
  if (opts.still) { show(); if (poster) poster.style.visibility = 'hidden'; return true; }
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  show();
  await new Promise(r => { cv.addEventListener('transitionend', r, { once: true }); setTimeout(r, 700); });
  if (poster) poster.style.visibility = 'hidden';

  // scroll, touch and pointer keep it turning for a few seconds; the pointer leans it a little
  window.addEventListener('scroll', () => ctl.send('wake', 4000), { passive: true });
  window.addEventListener('touchstart', () => ctl.send('wake', 4000), { passive: true });
  host.closest('section').addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = host.getBoundingClientRect();
    ctl.send('pointer', ((e.clientX - r.left) / r.width - 0.5) * 2);
  }, { passive: true });
  let sw = env.w, sh = env.h;
  new ResizeObserver(() => {
    const w = host.clientWidth, h = host.clientHeight;
    if (w && h && (w !== sw || h !== sh)) { sw = w; sh = h; ctl.send('resize', { w, h }); }
  }).observe(host);
  new IntersectionObserver(es => ctl.send('visible', es[0].isIntersecting), { threshold: 0.02 }).observe(host);
  document.addEventListener('visibilitychange', () => ctl.send('hidden', document.hidden));
  ctl.send('go');
  return true;
}
