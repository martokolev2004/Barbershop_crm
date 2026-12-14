// «Северняк» — renders the razor scene in a worker (OffscreenCanvas), so the page's main thread
// stays free while the 3D builds and animates. Driven by razor.js.
import { buildRazor } from './razor-scene.js';

let ctl = null;
self.onmessage = async ({ data }) => {
  if (data.type === 'init') {
    try { ctl = await buildRazor({ ...data.env, canvas: data.canvas }); } catch (e) { ctl = false; }
    self.postMessage({ type: ctl ? 'frame' : 'fail' });
    return;
  }
  if (!ctl) return;
  if (data.type === 'resize') ctl.resize(data.w, data.h);
  else if (typeof ctl[data.type] === 'function') ctl[data.type](data.v);
};
