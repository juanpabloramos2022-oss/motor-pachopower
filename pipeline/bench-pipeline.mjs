// bench-pipeline.mjs — auditoría medida del pipeline de render de pachopower (tanda 2, 2026-12-18).
// Usa el MISMO arranque que tools/capture.mjs (Chrome headless por CDP crudo, sin npm) contra el banco de motion.
//   node pipeline/bench-pipeline.mjs [etapas|transporte|x264|paralelo|720|todo] [--v=motion|piloto] [--n=120]
// Salida: tabla en consola + pipeline/resultados-<fecha>.json. Variables: CHROME=/ruta/chrome, FFMPEG=ffmpeg.
import { spawn, spawnSync, execSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { serve } from '../banco-motion/serve.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const MODE = args.find((a) => !a.startsWith('--')) || 'todo', V = opt.v || 'motion', N = +(opt.n || 120);
const FF = process.env.FFMPEG || 'ffmpeg';
const CHROME = [process.env.CHROME, '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => p && fs.existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TICK = +execSync('getconf CLK_TCK').toString() || 100;
const R = { fecha: new Date().toISOString(), cpu: os.cpus()[0].model, ncpu: os.cpus().length, ramGiB: +(os.totalmem() / 2 ** 30).toFixed(1), node: process.version,
  ffmpeg: spawnSync(FF, ['-version']).stdout.toString().split('\n')[0], variante: V };

// ---------------- POST sumidero: el navegador manda bytes binarios (sin base64) ----------------
let sink = null;   // (url, buf) => void
const srv = await serve(0, (u, buf) => sink && sink(u, buf)), PORT = srv.address().port;

// ---------------- Chrome por CDP crudo (idéntico a capture.mjs, + ?qs) ----------------
async function openPage(qs = '') {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'bpp-chrome-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--window-size=540,960', '--disable-dev-shm-usage', '--disable-gpu', '--renderer-process-limit=1', '--disable-extensions', '--mute-audio',
    ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: 'ignore' });
  let dbg; for (let i = 0; i < 600 && !dbg; i++) { try { dbg = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(); } catch { await sleep(100); } }
  if (!dbg) throw new Error('Chrome no arrancó');
  const target = await (await fetch(`http://127.0.0.1:${dbg}/json/new?${encodeURIComponent(`http://127.0.0.1:${PORT}/index.html?capture=1&v=${V}${qs}`)}`, { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pend = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const x = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (x.exceptionDetails) throw new Error(x.exceptionDetails.exception?.description || x.exceptionDetails.text); return x.result.value; };
  for (let i = 0; ; i++) { const st = await ev('window.OP ? (OP.bootError ? "ERR:" + OP.bootError : OP.ready) : false').catch(() => false); if (st === true) break;
    if (typeof st === 'string') throw new Error(st); if (i > 600) throw new Error('boot timeout'); await sleep(100); }
  const close = () => { try { ws.close(); } catch {} chrome.kill('SIGKILL'); setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} }, 300); };
  return { ev, close, pid: chrome.pid };
}

// ---------------- medición de CPU y memoria por árbol de procesos (/proc) ----------------
function procTree(root) {
  const kids = new Map();
  for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue;
    try { const st = fs.readFileSync(`/proc/${d}/stat`, 'utf8'), ppid = +st.slice(st.lastIndexOf(')') + 2).split(' ')[1]; (kids.get(ppid) || kids.set(ppid, []).get(ppid)).push(+d); } catch {} }
  const out = [], st = [root]; while (st.length) { const p = st.pop(); out.push(p); st.push(...(kids.get(p) || [])); } return out;
}
const cpuOf = (pids) => pids.reduce((s, p) => { try { const f = fs.readFileSync(`/proc/${p}/stat`, 'utf8').slice(fs.readFileSync(`/proc/${p}/stat`, 'utf8').lastIndexOf(')') + 2).split(' '); return s + (+f[11] + +f[12]) / TICK; } catch { return s; } }, 0);
const rssOf = (pids) => pids.reduce((s, p) => { try { const m = fs.readFileSync(`/proc/${p}/status`, 'utf8').match(/VmRSS:\s+(\d+)/); return s + (m ? +m[1] / 1024 : 0); } catch { return s; } }, 0);

const b64 = (d) => Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');
const fmt = (x) => (typeof x === 'number' ? x.toFixed(1) : x);
const tabla = (titulo, filas) => { console.log(`\n== ${titulo} ==`); for (const f of filas) console.log('  ' + f.map((c, i) => String(fmt(c)).padEnd(i ? 14 : 44)).join('')); };
const ffmpegEnc = (out, inArgs, { preset = 'veryfast', crf = 18, vf = null, threads = null } = {}) => spawn(FF, ['-v', 'error', '-y', ...inArgs,
  ...(vf ? ['-vf', vf] : []), '-c:v', 'libx264', '-preset', preset, '-crf', String(crf), ...(threads ? ['-threads', String(threads)] : []), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out],
  { stdio: ['pipe', 'ignore', 'inherit'] });
const writeAll = async (ff, buf) => { if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); };
// cola corta hacia ffmpeg: Chrome sigue dibujando mientras ffmpeg traga (hasta ~3 fotogramas en vuelo)
const encolar = async (ff, buf, lim) => { ff.stdin.write(buf); if (ff.stdin.writableLength > lim) await new Promise((r) => ff.stdin.once('drain', r)); };
const closeFF = async (ff) => { ff.stdin.end(); return new Promise((r) => ff.on('close', r)); };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'bpp-'));

// ================= 1 · ETAPAS dentro del navegador (sin CDP): dibujo, JPEG, PNG, RGBA, toBlob =================
async function etapas() {
  const P = await openPage(); const dur = await P.ev('OP.duration()');
  const r = await P.ev(`(async () => {
    const cv = document.getElementById('cv'), c = cv.getContext('2d'), N = ${N}, sync = () => c.getImageData(0, 0, 1, 1);
    for (let k = 0; k < 10; k++) { OP.draw(k * 0.9); sync(); }
    const T = async (f, n = N) => { const t0 = performance.now(); for (let k = 0; k < n; k++) await f((k % N) / 30); return (performance.now() - t0) / n; };
    const o = {};
    o.dibujo = await T((t) => { OP.draw(t); sync(); });
    o.dibujo_jpeg93 = await T((t) => { OP.draw(t); return cv.toDataURL('image/jpeg', 0.93).length; });
    o.dibujo_jpeg80 = await T((t) => { OP.draw(t); return cv.toDataURL('image/jpeg', 0.80).length; });
    o.dibujo_png = await T((t) => { OP.draw(t); return cv.toDataURL('image/png').length; }, 30);
    o.dibujo_rgba = await T((t) => { OP.draw(t); return c.getImageData(0, 0, cv.width, cv.height).data.length; }, 60);
    o.dibujo_toBlob_jpeg93 = await T((t) => { OP.draw(t); return new Promise((res) => cv.toBlob((b) => res(b.size), 'image/jpeg', 0.93)); }, 60);
    o.jpeg93_bytes = cv.toDataURL('image/jpeg', 0.93).length * 0.75; o.png_bytes = cv.toDataURL('image/png').length * 0.75;
    // WebCodecs: ¿hay codificador por software en este Chromium sin GPU?
    o.webcodecs = {};
    if (window.VideoEncoder) for (const [k, codec] of [['h264', 'avc1.640028'], ['vp9', 'vp09.00.40.08'], ['av1', 'av01.0.08M.08']])
      try { o.webcodecs[k] = (await VideoEncoder.isConfigSupported({ codec, width: cv.width, height: cv.height, bitrate: 8e6, framerate: 30, hardwareAcceleration: 'prefer-software' })).supported; } catch (e) { o.webcodecs[k] = 'error'; }
    // WebCodecs: codificar de verdad 60 fotogramas en el navegador (VideoFrame del canvas → VideoEncoder)
    o.webcodecs_ms = {};
    for (const [k, codec] of [['h264', 'avc1.42E032'], ['h264_high', 'avc1.640032'], ['vp9', 'vp09.00.40.08']]) {
      try {
        const cfg = { codec, width: cv.width, height: cv.height, bitrate: 12e6, framerate: 30, hardwareAcceleration: 'prefer-software', latencyMode: 'quality', ...(k.startsWith('h264') ? { avc: { format: 'annexb' } } : {}) };
        if (!(await VideoEncoder.isConfigSupported(cfg)).supported) { o.webcodecs_ms[k] = 'no'; continue; }
        let bytes = 0; const enc = new VideoEncoder({ output: (ch) => { bytes += ch.byteLength; }, error: (e) => { o.webcodecs_ms[k] = String(e); } });
        enc.configure(cfg); const n = 60, t0 = performance.now();
        for (let i = 0; i < n; i++) { OP.draw(i / 30); const vf = new VideoFrame(cv, { timestamp: i * 33333 }); enc.encode(vf, { keyFrame: i === 0 }); vf.close(); while (enc.encodeQueueSize > 2) await new Promise((r) => setTimeout(r, 0)); }
        await enc.flush(); const ms = (performance.now() - t0) / n; enc.close();
        o.webcodecs_ms[k] = { ms_con_dibujo: +ms.toFixed(1), kbps: Math.round(bytes * 8 / (n / 30) / 1000) };
      } catch (e) { o.webcodecs_ms[k] = 'error ' + e.message; }
    }
    return o;
  })()`);
  P.close(); R.etapas = r;
  tabla(`ETAPAS en el navegador (${V}, ${N} fotogramas, ms/fotograma, sin CDP)`, [
    ['dibujo (draw + rasterizado forzado)', r.dibujo],
    ['dibujo + toDataURL JPEG 0.93', r.dibujo_jpeg93, `JPEG ≈ ${(r.dibujo_jpeg93 - r.dibujo).toFixed(1)}`],
    ['dibujo + toDataURL JPEG 0.80', r.dibujo_jpeg80],
    ['dibujo + toDataURL PNG', r.dibujo_png, `PNG ≈ ${(r.dibujo_png - r.dibujo).toFixed(1)}`],
    ['dibujo + getImageData RGBA (crudo)', r.dibujo_rgba, `RGBA ≈ ${(r.dibujo_rgba - r.dibujo).toFixed(1)}`],
    ['dibujo + toBlob JPEG 0.93 (async)', r.dibujo_toBlob_jpeg93],
    ['tamaño JPEG 0.93 / PNG (KB)', r.jpeg93_bytes / 1024, r.png_bytes / 1024],
    ['WebCodecs soportado (h264/vp9/av1)', JSON.stringify(r.webcodecs)],
    ...Object.entries(r.webcodecs_ms).map(([k, v]) => [`WebCodecs ${k} (dibujo+codif.)`, typeof v === 'object' ? v.ms_con_dibujo : v, typeof v === 'object' ? `${v.kbps} kbps` : ''])]);
  return dur;
}

// ================= 2 · TRANSPORTE Chrome→Node, sin ffmpeg (lo que capture.mjs paga por fotograma) =================
async function transporte() {
  const P = await openPage(); const res = {}; const n = Math.min(N, 120);
  await P.ev('OP.frame(0.5, 0.93)');
  // A · actual: CDP Runtime.evaluate → base64 en JSON → Buffer
  let t0 = performance.now(), bytes = 0; for (let k = 0; k < n; k++) bytes += b64(await P.ev(`OP.frame(${k / 30}, 0.93)`)).length; res.cdp_base64_jpeg = (performance.now() - t0) / n;
  // B · toBlob JPEG → fetch POST binario a Node
  let got = 0; sink = (u, buf) => { got += buf.length; };
  t0 = performance.now(); for (let k = 0; k < n; k++) await P.ev(`new Promise((ok) => { OP.draw(${k / 30}); document.getElementById('cv').toBlob((b) => fetch('/sink', { method: 'POST', body: b }).then(ok), 'image/jpeg', 0.93); })`);
  res.post_blob_jpeg = (performance.now() - t0) / n;
  // C · RGBA crudo → POST binario (8,3 MB/fotograma, sin compresión ni pérdida)
  t0 = performance.now(); for (let k = 0; k < n; k++) await P.ev(`(() => { OP.draw(${k / 30}); const cv = document.getElementById('cv'); return fetch('/sink', { method: 'POST', body: cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data }).then(() => 1); })()`);
  res.post_rgba = (performance.now() - t0) / n;
  // D · CDP base64 de PNG (para comparar)
  t0 = performance.now(); for (let k = 0; k < 30; k++) b64(await P.ev(`(OP.draw(${k / 30}), document.getElementById('cv').toDataURL('image/png'))`)); res.cdp_base64_png = (performance.now() - t0) / 30;
  sink = null; P.close(); R.transporte = res;
  tabla('TRANSPORTE Chrome→Node (ms/fotograma, dibujo incluido, sin ffmpeg)', [
    ['A · CDP base64 JPEG 0.93 (capture.mjs hoy)', res.cdp_base64_jpeg], ['B · toBlob JPEG → POST binario', res.post_blob_jpeg],
    ['C · getImageData RGBA → POST binario', res.post_rgba], ['D · CDP base64 PNG', res.cdp_base64_png]]);
}

// ================= 3 · x264 solo (desde fotogramas ya capturados en memoria) =================
async function x264() {
  const P = await openPage(); const n = 90, jpgs = [], raws = [];
  for (let k = 0; k < n; k++) jpgs.push(b64(await P.ev(`OP.frame(${k / 30}, 0.93)`)));
  let got = null; sink = (u, buf) => { got = buf; };
  for (let k = 0; k < 30; k++) { await P.ev(`(() => { OP.draw(${k / 30}); const cv = document.getElementById('cv'); return fetch('/sink', { method: 'POST', body: cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data }).then(() => 1); })()`); raws.push(got); }
  sink = null; P.close();
  const REP = 3, res = {}; // cada prueba alimenta n×REP fotogramas lo más rápido posible
  const run = async (nombre, inArgs, frames, o) => {
    const out = path.join(TMP, 'x.mp4'), ff = ffmpegEnc(out, inArgs, o), t0 = performance.now(), pids = () => procTree(ff.pid);
    let cpu = 0; const h = setInterval(() => { cpu = Math.max(cpu, cpuOf(pids())); }, 100);
    for (let r = 0; r < REP; r++) for (const f of frames) await writeAll(ff, f);
    await closeFF(ff); clearInterval(h); const ms = (performance.now() - t0) / (frames.length * REP);
    res[nombre] = { ms, cpu_ms: cpu * 1000 / (frames.length * REP), kb_s: fs.statSync(out).size / 1024 / (frames.length * REP / 30) }; return res[nombre];
  };
  const MJ = ['-f', 'image2pipe', '-framerate', '30', '-i', '-'], RAW = ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', '1080x1920', '-framerate', '30', '-i', '-'];
  await run('jpeg→x264 ultrafast crf18', MJ, jpgs, { preset: 'ultrafast' });
  await run('jpeg→x264 superfast crf18', MJ, jpgs, { preset: 'superfast' });
  await run('jpeg→x264 veryfast crf18 (hoy)', MJ, jpgs, { preset: 'veryfast' });
  await run('jpeg→x264 faster crf18', MJ, jpgs, { preset: 'faster' });
  await run('jpeg→x264 medium crf18', MJ, jpgs, { preset: 'medium' });
  await run('rgba→x264 veryfast crf18', RAW, raws, { preset: 'veryfast' });
  await run('jpeg→x264 veryfast 1 hilo', MJ, jpgs, { preset: 'veryfast', threads: 1 });
  // decodificar JPEG solo (lo que ffmpeg gasta antes de x264)
  { const ff = spawn(FF, ['-v', 'error', ...MJ, '-f', 'null', '-'], { stdio: ['pipe', 'ignore', 'inherit'] }); const t0 = performance.now(); let cpu = 0; const h = setInterval(() => { cpu = Math.max(cpu, cpuOf(procTree(ff.pid))); }, 100);
    for (let r = 0; r < REP; r++) for (const f of jpgs) await writeAll(ff, f); await closeFF(ff); clearInterval(h); res['jpeg decode solo (-f null)'] = { ms: (performance.now() - t0) / (n * REP), cpu_ms: cpu * 1000 / (n * REP), kb_s: 0 }; }
  R.x264 = res;
  tabla('FFMPEG solo, 1080×1920 (ms/fotograma reloj · ms CPU/fotograma · KB/s del MP4)', Object.entries(res).map(([k, v]) => [k, v.ms, v.cpu_ms, v.kb_s]));
}

// ================= 4 · PIPELINE completo, 1..4 procesos Chrome en paralelo (segmentos + concat sin recodificar) =================
async function segmento(i, a0, a1, transport, preset, qs = '', scale = null) {
  const P = await openPage(qs), out = path.join(TMP, `seg${i}.mp4`);
  const IN = transport === 'rgba' ? ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', qs.includes('rs=') ? '720x1280' : '1080x1920', '-framerate', '30', '-i', '-'] : ['-f', 'image2pipe', '-framerate', '30', '-i', '-'];
  const ff = ffmpegEnc(out, IN, { preset, vf: scale }); const md5 = [];
  if (transport !== 'jpeg') sink = sink || ((u, buf) => { const k = u.split('/')[2]; SINKS.get(k)?.(buf); });
  for (let f = a0; f < a1; f++) {
    let buf;
    if (transport === 'rgba') { const llega = new Promise((ok) => SINKS.set(`${i}`, ok));
      await P.ev(`(() => { OP.draw(${f / 30}); const cv = document.getElementById('cv'); return fetch('/sink/${i}', { method: 'POST', body: cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data }).then(() => 1); })()`); buf = await llega; }
    else if (transport === 'jpegpost') { const llega = new Promise((ok) => SINKS.set(`${i}`, ok));
      await P.ev(`new Promise((ok) => { OP.draw(${f / 30}); document.getElementById('cv').toBlob((b) => fetch('/sink/${i}', { method: 'POST', body: b }).then(() => ok(1)), 'image/jpeg', 0.93); })`); buf = await llega; }
    else buf = b64(await P.ev(`OP.frame(${f / 30}, 0.93)`));
    md5.push(crypto.createHash('md5').update(buf).digest('hex').slice(0, 10));
    await encolar(ff, buf, buf.length * 3);
  }
  await closeFF(ff); P.close(); return { out, md5, pid: ff.pid };
}
const SINKS = new Map();
async function pipeline(nombre, workers, { transport = 'jpeg', preset = 'veryfast', frames, qs = '', scale = null } = {}) {
  const per = Math.ceil(frames / workers), t0 = performance.now();
  const segs = await Promise.all(Array.from({ length: workers }, async (_, i) => {
    const a0 = i * per, a1 = Math.min(frames, a0 + per); return segmento(i, a0, a1, transport, preset, qs, scale);
  }));
  const list = path.join(TMP, 'list.txt'), out = path.join(TMP, `${nombre.replace(/\W+/g, '_')}.mp4`);
  fs.writeFileSync(list, segs.map((s) => `file '${s.out}'`).join('\n'));
  spawnSync(FF, ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', out]);
  const wall = (performance.now() - t0) / 1000;
  return { nombre, workers, wall, ms_fot: wall * 1000 / frames, md5: segs.flatMap((s) => s.md5), out, mb: fs.statSync(out).size / 2 ** 20 };
}
// pico de RAM real: suma de RSS de todos los chrome del perfil bpp + ffmpeg mientras corre
// pico de RAM real: suma de PSS (memoria compartida repartida, no contada N veces como RSS) de todo Chrome del perfil bpp + ffmpeg
function ramGlobal() {
  let peak = 0;
  const h = setInterval(() => { let tot = 0;
    for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue;
      try { const cmd = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8'); if (!(cmd.includes('bpp-chrome') || cmd.startsWith(FF) || cmd.includes('/ffmpeg\0') || cmd.startsWith('ffmpeg'))) continue;
        const m = fs.readFileSync(`/proc/${d}/smaps_rollup`, 'utf8').match(/^Pss:\s+(\d+)/m); if (m) tot += +m[1] / 1024; } catch {} }
    peak = Math.max(peak, tot); }, 250);
  return () => { clearInterval(h); return Math.round(peak); };
}

async function paralelo(dur) {
  const frames = Math.round(dur * 30), filas = [], res = {};
  let ref = null, refRaw = null;
  const J = { transport: 'jpegpost' }, RG = { transport: 'rgba' };
  for (const [nombre, w, o] of [['1 proceso · JPEG CDP · veryfast (hoy)', 1, {}], ['2 procesos · JPEG CDP', 2, {}],
    ['1 proceso · JPEG POST binario', 1, J], ['2 procesos · JPEG POST', 2, J], ['3 procesos · JPEG POST', 3, J], ['4 procesos · JPEG POST', 4, J],
    ['1 proceso · RGBA POST', 1, RG], ['2 procesos · RGBA POST', 2, RG], ['3 procesos · RGBA POST', 3, RG]]) {
    const stop = ramGlobal(); const r = await pipeline(nombre, w, { frames, ...o }); r.ram = stop();
    if (o.transport !== 'rgba') { if (!ref) ref = r.md5; r.determinista = r.md5.every((m, k) => m === ref[k]) ? 'SI' : `NO (${r.md5.filter((m, k) => m !== ref[k]).length} distintos)`; }
    else { if (!refRaw) refRaw = r.md5; r.determinista = r.md5.every((m, k) => m === refRaw[k]) ? 'SI (vs RGBA 1 proc.)' : 'NO'; }
    res[nombre] = { wall_s: r.wall, ms_fot: r.ms_fot, ram_MB: r.ram, mp4_MB: r.mb, determinista: r.determinista };
    filas.push([nombre, r.wall, r.ms_fot, r.ram, r.determinista]);
  }
  R.paralelo = { frames, res };
  tabla(`PIPELINE COMPLETO ${frames} fotogramas (${V}) → MP4 · seg. reloj · ms/fotograma · pico RAM MB · fotogramas idénticos al de 1 proceso`, filas);
  const base = res['1 proceso · JPEG CDP · veryfast (hoy)'].ms_fot;
  console.log(`  → proyección a 1821 fotogramas (60 s) en ESTA máquina: hoy ${(base * 1821 / 1000).toFixed(0)} s; mejor: ${(Math.min(...Object.values(res).map((x) => x.ms_fot)) * 1821 / 1000).toFixed(0)} s`);
}

// ================= 5 · 720p + escalado vs 1080p nativo (tiempo y calidad SSIM/PSNR) =================
async function p720(dur) {
  const frames = Math.min(Math.round(dur * 30), 150), res = {};
  const nat = await pipeline('nativo1080', 1, { frames, preset: 'veryfast' });
  const lo = await pipeline('render720_upscale', 1, { frames, qs: '&rs=0.6667', preset: 'veryfast', scale: 'scale=1080:1920:flags=lanczos' });
  const lo720 = await pipeline('render720_entrega720', 1, { frames, qs: '&rs=0.6667', preset: 'veryfast' });
  // calidad: referencia = render nativo en PNG sin pérdida (mismo t) contra cada salida decodificada
  const P = await openPage(); const ref = path.join(TMP, 'ref'); fs.mkdirSync(ref, { recursive: true });
  const ts = [15, 45, 75, 105, 135].filter((f) => f < frames);
  for (const f of ts) fs.writeFileSync(path.join(ref, `r${f}.png`), b64(await P.ev(`(OP.draw(${f / 30}), document.getElementById('cv').toDataURL('image/png'))`)));
  P.close();
  const calidad = (mp4, up) => ts.map((f) => { const r = spawnSync(FF, ['-v', 'info', '-i', mp4, '-i', path.join(ref, `r${f}.png`), '-lavfi', `[0]select=eq(n\\,${f})${up ? ',scale=1080:1920:flags=lanczos' : ''},format=rgb24[a];[1]format=rgb24[b];[a][b]ssim;[0]select=eq(n\\,${f})${up ? ',scale=1080:1920:flags=lanczos' : ''},format=rgb24[c];[1]format=rgb24[d];[c][d]psnr`, '-frames:v', '1', '-f', 'null', '-'], { encoding: 'utf8' });
    return [+(r.stderr.match(/SSIM.*All:([\d.]+)/) || [])[1], +(r.stderr.match(/PSNR.*average:([\d.]+)/) || [])[1]]; });
  const avg = (a, i) => a.reduce((s, x) => s + x[i], 0) / a.length;
  const qn = calidad(nat.out, false), ql = calidad(lo.out, false), q7 = calidad(lo720.out, true);
  res.nativo = { ms_fot: nat.ms_fot, ssim: avg(qn, 0), psnr: avg(qn, 1), mb: nat.mb };
  res.render720_up1080 = { ms_fot: lo.ms_fot, ssim: avg(ql, 0), psnr: avg(ql, 1), mb: lo.mb };
  res.render720_entrega720 = { ms_fot: lo720.ms_fot, ssim: avg(q7, 0), psnr: avg(q7, 1), mb: lo720.mb };
  // dibujo solo a 720 vs 1080
  const P2 = await openPage('&rs=0.6667'); res.dibujo720 = await P2.ev(`(() => { const c = document.getElementById('cv').getContext('2d'); for (let k = 0; k < 8; k++) OP.draw(k); const t0 = performance.now(); for (let k = 0; k < 90; k++) { OP.draw(k / 30); c.getImageData(0, 0, 1, 1); } return (performance.now() - t0) / 90; })()`); P2.close();
  fs.copyFileSync(lo.out, path.join(TMP, 'keep720up.mp4')); fs.copyFileSync(nat.out, path.join(TMP, 'keep1080.mp4'));
  R.p720 = res;
  tabla(`720p vs 1080p (${frames} fotogramas · ms/fotograma · SSIM y PSNR contra PNG nativo sin pérdida · MB)`, [
    ['1080 nativo → x264 (hoy)', res.nativo.ms_fot, res.nativo.ssim.toFixed(4), res.nativo.psnr, res.nativo.mb],
    ['720 dibujado → lanczos 1080 → x264', res.render720_up1080.ms_fot, res.render720_up1080.ssim.toFixed(4), res.render720_up1080.psnr, res.render720_up1080.mb],
    ['720 dibujado → entrega 720 (medido a 1080)', res.render720_entrega720.ms_fot, res.render720_entrega720.ssim.toFixed(4), res.render720_entrega720.psnr, res.render720_entrega720.mb],
    ['dibujo solo a 720 (ms)', res.dibujo720]]);
}

try {
  if (!CHROME) throw new Error('no encuentro Chrome: CHROME=/ruta');
  let dur = 10;
  if (['etapas', 'todo'].includes(MODE)) dur = await etapas(); else { const P = await openPage(); dur = await P.ev('OP.duration()'); P.close(); }
  if (['transporte', 'todo'].includes(MODE)) await transporte();
  if (['x264', 'todo'].includes(MODE)) await x264();
  if (['paralelo', 'todo'].includes(MODE)) await paralelo(dur);
  if (['720', 'todo'].includes(MODE)) await p720(dur);
  const f = path.join(HERE, `resultados-${MODE}-${V}.json`); fs.writeFileSync(f, JSON.stringify(R, null, 1)); console.log('\n→', f);
} finally { srv.close(); if (!opt.keep) fs.rmSync(TMP, { recursive: true, force: true }); else console.log('tmp:', TMP); }
