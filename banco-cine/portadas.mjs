// portadas.mjs — banco del FRAME 0 (frente 4): renderiza hoy (A) + 3 composiciones, mide por píxeles y arma la hoja.
//   node banco-cine/portadas.mjs [--stick]   → out/frame0-*.jpg, out/frame0-hoja.jpg, out/frame0-medidas.json
import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { serve, BANCO } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const stick = process.argv.includes('--stick'), suf = stick ? '-stick' : '';
const OUT = path.join(BANCO, 'out'); fs.mkdirSync(OUT, { recursive: true });
const srv = await serve(0), b = await chromium.launch({ args: ['--disable-gpu'] });
const p = await b.newPage({ viewport: { width: 540, height: 960 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://127.0.0.1:${srv.address().port}/portada.html${stick ? '?perfil=stick' : ''}`);
await p.waitForFunction(() => window.OP?.ready, null, { timeout: 60000 }).catch(() => {});
if (errs.length) { console.error(errs); process.exit(1); }
const vs = await p.evaluate(() => BENCH.variantes), res = [], files = [];
for (const v of vs) {
  const r = await p.evaluate((v) => BENCH.evaluar(v), v);
  r.ms_dibujo = +(await p.evaluate((v) => BENCH.ms(v), v)).toFixed(2);
  r.ms_medir = +(await p.evaluate((v) => BENCH.msMedir(v), v)).toFixed(1);
  const d1 = await p.evaluate((v) => BENCH.frame(v), v), d2 = await p.evaluate((v) => BENCH.frame(v), v);
  r.determinista = d1 === d2;
  const f = path.join(OUT, `frame0-${v}${suf}.jpg`); fs.writeFileSync(f, Buffer.from(d1.slice(d1.indexOf(',') + 1), 'base64')); files.push(f);
  r.md5 = crypto.createHash('md5').update(d1).digest('hex').slice(0, 12);
  r.veredicto = [...r.estaticos, ...r.vetos].some((x) => x.nivel === 'FAIL') ? 'FAIL' : [...r.estaticos, ...r.vetos].length ? 'ALERTA' : 'PASS';
  res.push(r); console.log(v.padEnd(9), r.veredicto.padEnd(6), JSON.stringify(r.medidas), r.ms_dibujo + ' ms', [...r.estaticos, ...r.vetos].map((x) => x.msg).join(' | '));
}
fs.writeFileSync(path.join(OUT, `frame0-medidas${suf}.json`), JSON.stringify(res, null, 1));
// hoja: las 4 a tamaño de celular + fila con el recorte 4:5 de la cuadrícula (portada del perfil) a 1/3
const hoja = path.join(OUT, `frame0-hoja${suf}.jpg`), inp = files.flatMap((f) => ['-i', f]);
const etiquetas = vs.map((v, i) => `[${i}:v]split[a${i}][b${i}];[a${i}]scale=360:640,drawtext=text='${v}':x=10:y=10:fontsize=34:fontcolor=white:box=1:boxcolor=black@0.6[t${i}];[b${i}]crop=1080:1350:0:285,scale=360:450[c${i}]`).join(';');
const fil = `${etiquetas};${vs.map((_, i) => `[t${i}]`).join('')}hstack=inputs=${vs.length}[fila1];${vs.map((_, i) => `[c${i}]`).join('')}hstack=inputs=${vs.length},pad=iw:ih+8:0:8:black[fila2];[fila1][fila2]vstack`;
const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...inp, '-filter_complex', fil, '-frames:v', '1', '-q:v', '3', hoja]);
if (r.status) console.error(String(r.stderr)); else console.log(hoja);
await b.close(); srv.close();
