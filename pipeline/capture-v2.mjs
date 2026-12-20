// capture-v2.mjs — reemplazo del modo `video` de tools/capture.mjs (tanda 2, 2026-12-18). Sin npm (Node 22+).
// Mismo proyecto, misma API window.OP, mismos fotogramas (bytes JPEG idénticos, verificado), más rápido:
//   1) el fotograma viaja como BINARIO (canvas.toBlob → fetch POST al servidor local) en vez de base64 dentro de
//      JSON por CDP: −25 a −40 ms/fotograma medidos.
//   2) --workers=N procesos Chrome dibujan fotogramas intercalados (f % N) y Node los reordena hacia UN SOLO ffmpeg
//      (no hay segmentos ni concat; un solo x264 = una sola reserva de memoria del codificador).
//   node tools/capture-v2.mjs video renders/out.mp4 [start end] [--draft] [--workers=auto|1|2] [--transport=jpeg|rgba|cdp]
//   --workers=auto: 2 si MemAvailable > 1,8 GB, si no 1 (más de 2 no gana nada con 4 CPU: medido).
//   --transport=rgba manda píxeles crudos (sin JPEG intermedio: una pérdida menos, MP4 más chico, más RAM/ancho de pipe).
//   --x264-threads=N limita los hilos de x264 (por defecto: automático). --check-md5 imprime el md5 por fotograma.
// Variables: CHROME=/ruta/chrome, FPS=30, QS='&x=1' (se añade a la URL), SERVE_MODULE=/ruta/serve.mjs (banco).
// Si algo falla, tools/capture.mjs sigue intacto: es un archivo aparte.
import { spawn } from 'node:child_process';
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = process.env.ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FPS = +(process.env.FPS || 30);
const CHROME = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'].find((p) => p && fs.existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--') && !a.includes('=')));
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--') && a.includes('=')).map((a) => a.slice(2).split('=')));
const [mode, ...rest] = args.filter((a) => !a.startsWith('--'));
// workers=auto (por defecto): cada Chrome extra pesa ~410 MB (PSS medido). 2 solo si hay memoria de sobra; si no, 1.
const memDisponibleMB = () => { try { return +fs.readFileSync('/proc/meminfo', 'utf8').match(/MemAvailable:\s+(\d+)/)[1] / 1024; } catch { return os.freemem() / 2 ** 20; } };
const WORKERS = opt.workers && opt.workers !== 'auto' ? Math.max(1, +opt.workers) : (memDisponibleMB() > 1800 ? 2 : 1), TRANSPORT = opt.transport || 'jpeg';

// ---------- servidor local: archivos del proyecto + sumidero POST de fotogramas ----------
const frames = new Map(); let onFrame = () => {};
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.otf': 'font/otf',
  '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg' };
const post = (u, buf) => { const m = u.match(/^\/__frame\/(\d+)$/); if (m) { frames.set(+m[1], buf); onFrame(+m[1]); } };
async function serve() {
  if (process.env.SERVE_MODULE) return (await import(pathToFileURL(path.resolve(process.env.SERVE_MODULE)).href)).serve(0, post);
  return new Promise((res) => {
    const srv = http.createServer((req, r) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      if (req.method === 'POST') { const ch = []; req.on('data', (c) => ch.push(c)); req.on('end', () => { post(u, Buffer.concat(ch)); r.writeHead(204); r.end(); }); return; }
      const f = path.join(ROOT, u === '/' ? 'index.html' : u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(f).pipe(r);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

// ---------- Chrome por CDP crudo: igual que capture.mjs ----------
async function openPage(port) {
  if (!CHROME) throw new Error('Chrome no encontrado: CHROME=/ruta/chrome');
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-chrome-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--window-size=540,960', '--disable-dev-shm-usage', ...(process.env.TRES ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--disable-gpu']), '--renderer-process-limit=1', '--disable-extensions', '--mute-audio',
    ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: 'ignore' });
  let dbg; for (let i = 0; i < 600 && !dbg; i++) { try { dbg = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(); } catch { await sleep(100); } }
  if (!dbg) throw new Error('Chrome no arrancó');
  const target = await (await fetch(`http://127.0.0.1:${dbg}/json/new?${encodeURIComponent(`http://127.0.0.1:${port}/index.html?capture=1${process.env.QS || ''}`)}`, { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pend = new Map(), logs = [];
  ws.onmessage = (e) => { const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text)); };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const x = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (x.exceptionDetails) throw new Error(x.exceptionDetails.exception?.description || x.exceptionDetails.text); return x.result.value; };
  await send('Runtime.enable');
  for (let i = 0; ; i++) { const st = await ev('window.OP ? (OP.bootError ? "ERR:" + OP.bootError : OP.ready) : false').catch(() => false);
    if (st === true) break; if (typeof st === 'string') throw new Error('boot: ' + st + '\n' + logs.join('\n')); if (i > 6000) throw new Error('boot timeout'); await sleep(100); }
  const close = () => { try { ws.close(); } catch {} chrome.kill('SIGKILL'); setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} }, 300); };
  return { ev, logs, close };
}
// expresiones por transporte (el fotograma se dibuja con OP.draw: misma función pura que OP.frame)
const EXPR = {
  jpeg: (t, f, q) => `new Promise((ok, ko) => { OP.draw(${t}); document.getElementById('cv').toBlob((b) => fetch('/__frame/${f}', { method: 'POST', body: b }).then(() => ok(1), ko), 'image/jpeg', ${q}); })`,
  rgba: (t, f) => `(() => { OP.draw(${t}); const cv = document.getElementById('cv'); return fetch('/__frame/${f}', { method: 'POST', body: cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data }).then(() => 1); })()`,
  cdp: (t, f, q) => `OP.frame(${t}, ${q})`,
};

if (mode !== 'video') { console.log('uso: node tools/capture-v2.mjs video renders/out.mp4 [start end] [--draft] [--workers=auto|1|2] [--transport=jpeg|rgba|cdp]'); process.exit(0); }
const srv = await serve(), port = srv.address().port;
const pages = await Promise.all(Array.from({ length: WORKERS }, () => openPage(port)));
try {
  const P0 = pages[0], dur = await P0.ev('OP.duration()');
  const [cw, ch] = await P0.ev('[document.getElementById("cv").width, document.getElementById("cv").height]');
  const out = path.resolve(ROOT, rest[0] || 'renders/video.mp4'); fs.mkdirSync(path.dirname(out), { recursive: true });
  const mix = path.join(ROOT, 'data/mix.wav'), hasMix = fs.existsSync(mix), a0 = rest[1] ? +rest[1] : 0, a1 = rest[2] ? Math.min(+rest[2], dur) : dur, n = Math.round((a1 - a0) * FPS);
  const q = flags.has('--draft') ? 0.8 : 0.93;
  const IN = TRANSPORT === 'rgba' ? ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${cw}x${ch}`, '-framerate', String(FPS), '-i', '-'] : ['-f', 'image2pipe', '-framerate', String(FPS), '-i', '-'];
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', ...IN,
    ...(hasMix ? ['-ss', String(a0), '-t', String(a1 - a0), '-i', mix] : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo']), '-map', '0:v', '-map', '1:a',
    '-c:v', 'libx264', '-preset', flags.has('--draft') ? 'ultrafast' : 'veryfast', '-crf', flags.has('--draft') ? '28' : '18', ...(opt['x264-threads'] ? ['-threads', opt['x264-threads']] : []),
    '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now(), md5 = [];
  // escritor en orden: los workers entregan desordenados, ffmpeg recibe 0,1,2,… (cola acotada por AHEAD)
  let next = 0, wake = null; const AHEAD = WORKERS * 3;
  const flush = async () => {
    while (frames.has(next)) { const b = frames.get(next); frames.delete(next);
      if (flags.has('--check-md5')) md5.push(crypto.createHash('md5').update(b).digest('hex'));
      if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once('drain', r));
      next++; if (next % 150 === 0) process.stdout.write(`\r${next}/${n} fotogramas`); wake?.(); }
  };
  let writing = Promise.resolve(); const kick = () => { writing = writing.then(flush); };
  onFrame = kick;
  await Promise.all(pages.map(async (P, w) => {
    for (let f = w; f < n; f += WORKERS) {
      while (f - next > AHEAD) await new Promise((r) => { wake = r; setTimeout(r, 50); });
      const r = await P.ev(EXPR[TRANSPORT](a0 + f / FPS, f, q));
      if (TRANSPORT === 'cdp') { frames.set(f, Buffer.from(r.slice(r.indexOf(',') + 1), 'base64')); kick(); }
    }
  }));
  kick(); await writing;
  if (next !== n) throw new Error(`faltan fotogramas: ${next}/${n}`);
  ff.stdin.end(); const code = await new Promise((r) => ff.on('close', r)); if (code) throw new Error('ffmpeg salió con ' + code);
  if (flags.has('--check-md5')) fs.writeFileSync(out + '.md5.txt', md5.join('\n'));
  const logs = pages.flatMap((p) => p.logs); if (logs.length) console.log('\n' + logs.join('\n'));
  console.log(`\r${out} (${n} fotogramas, ${WORKERS} workers, transporte ${TRANSPORT}, ${hasMix ? 'con data/mix.wav' : 'SIN AUDIO: no hay data/mix.wav'}, ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
} finally { pages.forEach((p) => p.close()); srv.close(); }
