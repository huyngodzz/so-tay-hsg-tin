// -flto: không có thì mảng toàn cục trên 10 MB làm trình biên dịch treo (nó ghi cả mảng rỗng ra file tạm).
// Biên dịch C++ bằng Clang (YoWASP, chạy bằng WebAssembly). Tệp lớn để dạng .gz, tải một lần rồi giữ trong máy.
const F = self.fetch.bind(self), BIG = 25.5;
let got = 0;
self.fetch = async u => {
  u = String(u.url || u);
  if (!/llvm\.core\.wasm$|\.tar$/.test(u)) return F(u);
  const c = await self.caches?.open('clang-22').catch(() => null);
  let r = await c?.match(u + '.gz');
  if (!r) { r = await F(u + '.gz'); if (!r.ok) throw Error('Không tải được trình biên dịch (' + r.status + ')'); c?.put(u + '.gz', r.clone()).catch(() => {}); }
  const count = new TransformStream({ transform(b, k) { got += b.length; postMessage({ p: got / 1048576, of: BIG }); k.enqueue(b); } });
  return new Response(r.body.pipeThrough(count).pipeThrough(new DecompressionStream('gzip')), { headers: { 'content-type': u.endsWith('wasm') ? 'application/wasm' : 'application/x-tar' } });
};
const ready = Promise.all([import('./clang.js'), F('bits.h').then(r => r.text())]);
onmessage = async ({ data: { id, src } }) => {
  const d = new TextDecoder(); let err = '', t = performance.now(), m = null;
  try {
    const [{ runClang }, bits] = await ready;
    const o = await runClang(['clang++', '-std=c++17', '-O2', '-flto', '-fno-exceptions', '-Wall', '-Wno-sign-compare', '-Wno-unused', '-fno-caret-diagnostics', '-isystem', 'inc', '-Wl,-z,stack-size=67108864', '-Wl,--max-memory=268435456', 'a.cpp', '-o', 'a.wasm'],
      { 'a.cpp': src, inc: { bits: { 'stdc++.h': bits } } }, { stdout: null, stderr: b => { if (b) err += d.decode(b, { stream: true }); }, fetchProgress: () => {} });
    m = await WebAssembly.compile(o['a.wasm']);
  } catch (e) { if (!err) err = String(e?.message || e); }
  postMessage({ id, m, err, ms: performance.now() - t });
};
