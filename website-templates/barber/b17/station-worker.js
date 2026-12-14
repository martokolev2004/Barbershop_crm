// «Комета» — renders the barber station in a worker (OffscreenCanvas), so the page's main thread
// stays free while the 3D builds and animates. Driven by station.js.
import { buildStation } from './station-scene.js';

let ctl = null;
self.onmessage = async ({ data }) => {
  if (data.type === 'init') {
    try { ctl = await buildStation({ ...data.env, canvas: data.canvas }); } catch (e) { ctl = false; }
    self.postMessage({ type: ctl ? 'frame' : 'fail' });
    return;
  }
  if (ctl && typeof ctl[data.type] === 'function') ctl[data.type](data.v);
};
