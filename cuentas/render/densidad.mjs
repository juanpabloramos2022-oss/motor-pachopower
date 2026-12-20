#!/usr/bin/env node
// densidad.mjs (tanda 7e.4) — mide sobre el MP4 REAL cuánto cambia lo que se ve. Mismo ffmpeg que PLAN-V7 §1.1: 2 fps, cambio de plano = escena > 0,12.
//   node cuentas/render/densidad.mjs <video.mp4> [--eps 0.35] [--out densidad.json]
// (a) cambio de plano: fotogramas a 2 fps donde `select='gt(scene,0.12)'` dispara. «Cambio cada» = duración / nº de cambios (el mismo cálculo de la tabla de §1.1). También reporta el hueco más largo.
// (b) medios segundos quietos: pares de fotogramas vecinos a 2 fps cuya diferencia media (gris 96×170, solo la banda de escena y 25–90 % del alto: el subtítulo de arriba y la UI de abajo no cuentan) es < eps niveles de gris.
// Puerta (7e.4): cambio cada ≤ 3,0 s. «Quietos» solo se informa (ver nota en el código; retirada en 7f). Sale con código 1 si falla la puerta.
import { spawnSync } from 'node:child_process'; import fs from 'node:fs';
export const U = { cadaMax: 3.0, quietosMax: 0.03, escena: 0.12, fps: 2, eps: 0.35 };
const a = process.argv.slice(2), mp4 = a.find((x) => !x.startsWith('--') && a[a.indexOf(x) - 1] !== '--eps' && a[a.indexOf(x) - 1] !== '--out'), opt = (k, d = null) => (a.includes(k) ? a[a.indexOf(k) + 1] : d);
if (!mp4) { console.log('uso: densidad.mjs <video.mp4> [--eps n] [--out densidad.json]'); process.exit(2); }
if (opt('--eps')) U.eps = +opt('--eps');
const dur = +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4], { encoding: 'utf8' }).stdout.trim();
// (a) cambios de plano
const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', mp4, '-an', '-vf', `fps=${U.fps},select='gt(scene,${U.escena})',showinfo`, '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 });
const cambios = [...(r.stderr || '').matchAll(/pts_time:([\d.]+)/g)].map((m) => +m[1]).filter((t) => t > 0.01);
const puntos = [0, ...cambios, dur], huecos = puntos.slice(1).map((t, i) => t - puntos[i]), cada = cambios.length ? dur / cambios.length : dur;
// (b) medios segundos quietos
const W = 96, H = 170, y0 = Math.round(H * 0.25), y1 = Math.round(H * 0.9), SZ = W * H;
const raw = spawnSync('ffmpeg', ['-v', 'error', '-i', mp4, '-an', '-vf', `fps=${U.fps},scale=${W}:${H},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 }).stdout, N = Math.floor(raw.length / SZ);
let quietos = 0; const lista = [];
for (let i = 1; i < N; i++) { let s = 0; for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) s += Math.abs(raw[i * SZ + y * W + x] - raw[(i - 1) * SZ + y * W + x]); const d = s / ((y1 - y0) * W); if (d < U.eps) { quietos++; lista.push(+(i / U.fps).toFixed(1)); } }
const fq = N > 1 ? quietos / (N - 1) : 0, fallos = [];
if (cada > U.cadaMax) fallos.push(`cambio de plano cada ${cada.toFixed(2)} s (máximo ${U.cadaMax})`);
// «Quietos ≤ 3 %» RETIRADA como puerta (7f, medido en muestras/7f-quietos-medicion.json): con diferencia media de gris entre medios segundos, v6 y v7 dan 0 % a eps 0,35 y 1; a eps 2 v6 1,0 % y v7 9,3 %; a eps 3 7,2 % y 20,6 %: v7 sale MÁS «quieto» que v6 en cualquier eps y en rachas, porque sus planos cortos y figuras pequeñas cambian pocos píxeles. No discrimina en el sentido útil; se informa, no bloquea.
const R = { mp4, dur: +dur.toFixed(2), umbrales: U, cambios: cambios.length, cada: +cada.toFixed(2), hueco_max: +Math.max(...huecos).toFixed(2), medios_segundos: N - 1, quietos, quietos_pct: +(100 * fq).toFixed(1), quietos_en: lista.slice(0, 20), veredicto: fallos.length ? 'FAIL' : 'OK', fallos };
if (opt('--out')) fs.writeFileSync(opt('--out'), JSON.stringify(R, null, 1));
console.log(JSON.stringify({ ...R, quietos_en: lista.length > 12 ? lista.slice(0, 12).concat('…') : lista, umbrales: undefined }));
process.exit(fallos.length ? 1 : 0);
