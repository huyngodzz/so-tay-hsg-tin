// Chạy một test; trang chính sẽ tắt worker này nếu quá giờ.
import { WASI, File, OpenFile, ConsoleStdout } from './wasi/index.js';
onmessage = async ({ data: { m, inp } }) => {
  const d = new TextDecoder(); let out = '', n = 0, t = performance.now(), v;
  const so = new ConsoleStdout(b => { n += b.length; if (n > 2e7) throw Error('OUT'); out += d.decode(b, { stream: true }); });
  try {
    const w = new WASI([], [], [new OpenFile(new File(new TextEncoder().encode(inp))), so, new ConsoleStdout(() => {})]);
    const i = await WebAssembly.instantiate(m, { wasi_snapshot_preview1: w.wasiImport });
    postMessage('go'); t = performance.now(); const c = w.start(i); v = { v: c ? 'R' : 'O', e: c ? 'main trả về ' + c + ', phải là return 0' : '' };
  } catch (e) { v = { v: 'R', e: String(e.message) }; }
  postMessage({ ...v, out, ms: performance.now() - t });
};
