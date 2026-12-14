// «Контур» — renders the neck-duster scene in a worker (OffscreenCanvas), so the page's main
// thread stays free while the 3D builds and turns. Driven by duster.js.
import { buildDuster } from './duster-scene.js';

let ctl = null;
self.onmessage = async ({ data }) => {
  if (data.type === 'init') {
    try { ctl = await buildDuster({ ...data.env, canvas: data.canvas }); } catch (e) { ctl = false; }
    self.postMessage({ type: ctl ? 'frame' : 'fail' });
    return;
  }
  if (ctl && typeof ctl[data.type] === 'function') ctl[data.type](data.v);
};
