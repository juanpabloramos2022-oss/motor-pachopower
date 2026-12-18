// check-identidad.mjs — veto de COHERENCIA DE IDENTIDAD sobre la página real del video (tanda 4). Sin npm (Node 22+).
// Abre la página (misma API window.OP que capture-v2), toma muestras con OP.identidad(t) (registro de dibujo +
// máscara con/sin héroe + mundo + tercio inferior), aplica checkIdentidad (kit-visual/identidad.js) y escribe JSON.
//   node tools/check-identidad.mjs [--page=index.html?x=1] [--decl=identidad-decl.json] [--paso=0.5] [--out=identidad.json]
// Variables: CHROME=/ruta/chrome, ROOT=/ruta/proyecto (por defecto: carpeta actual), SERVE_MODULE=/ruta/serve.mjs (banco).
// La página tiene que llamar instrumentarOP(OP, draw, cv). Si no, FAIL (fail-closed): sin registro no hay identidad.
// Sale 0 = PASS/ALERTA, 1 = FAIL, 2 = error de arranque.
import { spawn } from 'node:child_process';
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const { checkIdentidad } = await import(pathToFileURL(path.join(AQUI, 'identidad.js')).href);
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, ...v] = a.slice(2).split('='); return [k, v.join('=') || true]; }));
const ROOT = path.resolve(process.env.ROOT || process.cwd()), PASO = +(opt.paso || 0.5), PAGE = opt.page || 'index.html';
const CHROME = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && fs.existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wav': 'audio/wav', '.png': 'image/png', '.jpg': 'image/jpeg', '.otf': 'font/otf', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };

async function serve() {
  if (process.env.SERVE_MODULE) return (await import(pathToFileURL(path.resolve(process.env.SERVE_MODULE)).href)).serve(0);
  return new Promise((res) => {
    const srv = http.createServer((req, r) => {
      const u = decodeURIComponent(req.url.split('?')[0]), f = path.join(ROOT, u === '/' ? 'index.html' : u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}
const TOPE_CDP = +(process.env.IDENTIDAD_TOPE_CDP || 180000);   // ms por llamada a DevTools
async function abrir(url) {
  if (!CHROME) throw new Error('Chrome no encontrado: CHROME=/ruta/chrome');
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'ident-chrome-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', '--disable-gpu', '--hide-scrollbars',
    '--window-size=540,960', '--disable-dev-shm-usage', '--mute-audio', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore' });
  let dbg; for (let i = 0; i < 600 && !dbg; i++) { try { dbg = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(); } catch { await sleep(100); } }
  if (!dbg) throw new Error('Chrome no arrancó');
  const target = await (await fetch(`http://127.0.0.1:${dbg}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pend = new Map(), logs = [];
  ws.onmessage = (e) => { const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') logs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
  // cada llamada a DevTools tiene tope: un Chromium que se cuelga (renderer muerto por carga, CPU sin GPU) no deja la prueba esperando
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; const t = setTimeout(() => { pend.delete(i); rej(new Error(`CDP sin respuesta a ${method} en ${TOPE_CDP / 1000} s`)); }, TOPE_CDP);
    pend.set(i, { res: (v) => { clearTimeout(t); res(v); }, rej: (e) => { clearTimeout(t); rej(e); } }); try { ws.send(JSON.stringify({ id: i, method, params })); } catch (e) { clearTimeout(t); pend.delete(i); rej(new Error('CDP cerrado: ' + e.message)); } });
  ws.onclose = () => { for (const [i, p] of pend) { pend.delete(i); p.rej(new Error('CDP cerrado')); } };
  const ev = async (expr) => { const x = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (x.exceptionDetails) throw new Error(x.exceptionDetails.exception?.description || x.exceptionDetails.text); return x.result.value; };
  await send('Runtime.enable');
  for (let i = 0; ; i++) { const st = await ev('window.OP ? (OP.bootError ? "ERR:" + OP.bootError : OP.ready) : false').catch(() => false);
    if (st === true) break; if (typeof st === 'string') throw new Error('boot: ' + st); if (logs.length) throw new Error('boot: ' + logs[0]); if (i > 1200) throw new Error('boot timeout'); await sleep(100); }
  return { ev, close: () => { try { ws.close(); } catch {} chrome.kill('SIGKILL'); setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} }, 300); } };
}

/** corre la puerta sobre una página; si Chromium se cuelga o se cae (CDP), reintenta UNA vez con un navegador nuevo */
export async function correr(op = {}) {
  try { return await correrUnaVez(op); }
  catch (e) { if (!/CDP|Chrome no arrancó|boot timeout/.test(String(e.message))) throw e; return await correrUnaVez(op); }
}
async function correrUnaVez({ page = PAGE, decl = null, paso = PASO } = {}) {
  const srv = await serve(), url = `http://127.0.0.1:${srv.address().port}/${page}`;
  const P = await abrir(url);
  try {
    const tiene = await P.ev('typeof OP.identidad === "function"');
    if (!tiene) return { veredicto: 'FAIL', fails: ['la página no expone OP.identidad (falta instrumentarOP en main.js): sin registro no hay veto de identidad'], alertas: [] };
    const D = decl || await P.ev('OP.decl ? OP.decl() : null');
    if (!D) return { veredicto: 'FAIL', fails: ['sin declaración de identidad (formato/escenas): fail-closed'], alertas: [] };
    const dur = await P.ev('OP.duration()'), ts = [0];
    for (let t = paso; t < dur - 0.05; t += paso) ts.push(+t.toFixed(3));
    for (const e of D.escenas || []) { const m = +((e.t0 + e.t1) / 2).toFixed(3); if (m < dur && !ts.includes(m)) ts.push(m); }
    ts.sort((a, b) => a - b);
    const muestras = [], t0 = Date.now();
    for (const t of ts) muestras.push(await P.ev(`OP.identidad(${t}, { formato: ${JSON.stringify(D.formato)}, tPrevio: ${Math.max(0, t - 0.5)} })`));
    const r = checkIdentidad(D, muestras);
    r.video = D.video || page; r.ms_por_muestra = Math.round((Date.now() - t0) / ts.length); r.muestras = muestras;
    return r;
  } finally { P.close(); srv.close(); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  try {
    const decl = opt.decl ? JSON.parse(fs.readFileSync(opt.decl, 'utf8')) : null;
    const r = await correr({ decl });
    const { muestras, ...resumen } = r;
    if (opt.out) fs.writeFileSync(opt.out, JSON.stringify(r, null, 1));
    console.log(JSON.stringify(resumen, null, 1));
    process.exit(r.veredicto === 'FAIL' ? 1 : 0);
  } catch (e) { console.error('ERROR', e.message); process.exit(2); }
}
