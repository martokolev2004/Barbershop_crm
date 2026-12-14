// «Обороти» — chrome professional hair clipper, engineered like a café-racer engine part.
// This file mounts the live 3D over the hero poster. The scene itself is in clipper-scene.js;
// it renders in a worker (OffscreenCanvas) where the browser can, otherwise on the main thread.
// The canvas stays transparent until its first frame is drawn, then fades in (~400 ms) over the
// poster; only then does the clipper start to sway. opts.still: first frame only (poster).
function workerClipper(cv, env) {
  return new Promise(resolve => {
    let w, off;
    try { off = cv.transferControlToOffscreen(); w = new Worker(new URL('./clipper-worker.js', import.meta.url), { type: 'module' }); }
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

async function mainClipper(cv, env) {
  const { buildClipper } = await import('./clipper-scene.js');
  const ctl = await buildClipper({ ...env, canvas: cv });
  return ctl && { send: (type, v) => (type === 'resize' ? ctl.resize(v.w, v.h) : ctl[type](v)) };
}

export async function mountClipper(host, opts = {}) {
  const env = {
    w: host.clientWidth, h: host.clientHeight, dpr: window.devicePixelRatio || 1,
    small: matchMedia('(max-width:600px)').matches,
    reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
    base: new URL('./', import.meta.url).href, still: !!opts.still, view: opts.view,
  };
  const canvas = () => {
    const c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    Object.assign(c.style, { width: '100%', height: '100%', display: 'block', opacity: '0', transition: opts.still ? 'none' : 'opacity .4s ease' });
    host.appendChild(c);
    return c;
  };
  let cv = canvas(), ctl = null;
  if (cv.transferControlToOffscreen && window.Worker && !opts.main) ctl = await workerClipper(cv, env);
  if (!ctl) { cv.remove(); cv = canvas(); ctl = await mainClipper(cv, env); }
  if (!ctl) { cv.remove(); return false; }

  const poster = host.querySelector('[data-poster]');
  const show = () => { cv.style.opacity = '1'; host.classList.add('gl-on'); document.documentElement.dataset.three = 'ready'; };
  const hidePoster = () => { if (poster) poster.style.visibility = 'hidden'; };
  if (opts.still) { show(); hidePoster(); return true; }
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  show();
  await new Promise(r => { cv.addEventListener('transitionend', r, { once: true }); setTimeout(r, 700); });
  hidePoster();

  // hover (mouse) or tap revs the motor; scroll, pointer and touch keep it swaying for a few seconds
  const setRev = on => {
    ctl.send('rev', on);
    host.dispatchEvent(new CustomEvent('clipper-rev', { detail: on, bubbles: true }));
  };
  const hoverEl = opts.hoverEl || host;
  hoverEl.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') setRev(true); });
  hoverEl.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') setRev(false); });
  let tapT = 0;
  hoverEl.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { setRev(true); clearTimeout(tapT); tapT = setTimeout(() => setRev(false), 1600); } });
  window.addEventListener('scroll', () => ctl.send('wake', 4000), { passive: true });
  window.addEventListener('pointermove', () => ctl.send('pmove'), { passive: true });
  window.addEventListener('touchstart', () => ctl.send('wake', 4000), { passive: true });
  let sw = env.w, sh = env.h;
  new ResizeObserver(() => {
    const w = host.clientWidth, h = host.clientHeight;
    if (w !== sw || h !== sh) { sw = w; sh = h; ctl.send('resize', { w, h }); }
  }).observe(host);
  new IntersectionObserver(es => ctl.send('visible', es[0].isIntersecting), { threshold: 0.02 }).observe(host);
  document.addEventListener('visibilitychange', () => ctl.send('hidden', document.hidden));
  ctl.send('go');
  return { rev: setRev };
}
