#!/usr/bin/env node
// preparar.mjs — de guion.json a build/<id>/: voz frase por frase, tiempos, mezcla. Corre en paralelo con otros (no renderiza).
//   node cuentas/render/preparar.mjs guion.json --voz dir/ [--words words.json]   producción: dir/L01.wav… son VOZ-3 frase por frase (no se tocan)
//   node cuentas/render/preparar.mjs guion.json --voz-guia      muestra: voz guía espeak-ng/mbrola estirada a la duración que
//                                                               el modelo VOZ-3 predice (para que los tiempos sean los de VOZ-3)
// Salida: build/<id>/{guion.json, timing.json, voz/Lxx.wav, data/mix.wav}. Luego: render.mjs (capture-v2 en fila) y hoja.mjs.
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { tiempos, durVoz3, cuentas, palabras, reparto } from '../cuentas.mjs';

const RENDER = path.dirname(fileURLToPath(import.meta.url)), SR = 48000;
const a = process.argv.slice(2), gi = a.find((x) => x.endsWith('.json')), vozDir = a.includes('--voz') ? a[a.indexOf('--voz') + 1] : null, guia = a.includes('--voz-guia'), wordsF = a.includes('--words') ? a[a.indexOf('--words') + 1] : null;
if (!gi || (!vozDir && !guia)) { console.log('uso: preparar.mjs guion.json (--voz dir/ | --voz-guia)'); process.exit(1); }
const G = JSON.parse(fs.readFileSync(gi, 'utf8')), OUT = path.join(RENDER, 'build', G.id), VOZ = path.join(OUT, 'voz');
fs.mkdirSync(path.join(OUT, 'data'), { recursive: true }); fs.mkdirSync(VOZ, { recursive: true });
const run = (cmd, args) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status) throw new Error(cmd + ' ' + args.join(' ') + '\n' + r.stderr); return r; };
const durDe = (f) => +run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout.trim();

// 1 · voz
for (const L of G.lines) {
  const dst = path.join(VOZ, L.id + '.wav');
  if (vozDir) { fs.copyFileSync(path.join(vozDir, L.id + '.wav'), dst); continue; }
  const raw = path.join(VOZ, L.id + '.raw.wav');
  run('espeak-ng', ['-v', 'mb-es2', '-s', '150', '-w', raw, (L.tts || L.text).replace(/\.\.\.$/, '')]);
  run('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse', '-ar', String(SR), '-ac', '1', raw + '.t.wav']);
  const objetivo = durVoz3(L.tts || L.text) - 0.06, real = durDe(raw + '.t.wav');
  let r = real / objetivo; const tempos = []; while (r > 2) { tempos.push(2); r /= 2; } while (r < 0.5) { tempos.push(0.5); r /= 0.5; } tempos.push(r);
  run('ffmpeg', ['-v', 'error', '-y', '-i', raw + '.t.wav', '-af', tempos.map((x) => `atempo=${x.toFixed(4)}`).join(',') + `,apad=whole_dur=${objetivo + 0.06}`, '-ar', String(SR), '-ac', '1', dst]);
  fs.rmSync(raw); fs.rmSync(raw + '.t.wav');
}
// 2 · tiempos (los de la voz que quedó en build/voz: real en producción, modelo VOZ-3 en la muestra)
const { lineas, dur } = tiempos(G, { voz: VOZ });
// palabras: reales con --words (words.json de build_audio.py), si no repartidas por sílabas + pausa en comas
const words = palabras(G, lineas, wordsF ? JSON.parse(fs.readFileSync(wordsF, 'utf8')) : null);
fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({ dur: +dur.toFixed(3), fuente: vozDir ? 'VOZ-3' : 'guia-estirada-a-modelo-VOZ-3', words_reales: !!wordsF, lines: lineas.map((x, i) => ({ i, text: G.lines[i].text, start: +x.s.toFixed(3), end: +x.e.toFixed(3) })), words }, null, 1));
// 7f: el reparto 2D/3D que aprobó el papel viaja con el guion (solo los guiones con contrato «ve», o sea v7): plano7 rechaza un beat 3D fuera de estas frases
const GOUT = G.contrato === 've' ? (() => { const R = reparto(G); return { ...G, reparto3d: { lineas: R.tomas.flatMap((t) => G.lines.slice(t.desde, t.hasta + 1).map((l) => l.id)), maxS: +R.maxS.toFixed(2) } }; })() : G;
fs.writeFileSync(path.join(OUT, 'guion.json'), JSON.stringify(GOUT, null, 1));

// 3 · mezcla: voz + capa de sonido de las cuentas (pregunta = subida corta, premio = toque, payoff = acorde) + cama baja
const N = Math.ceil((dur + 0.2) * SR), mix = new Float32Array(N);
G.lines.forEach((L, i) => {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', path.join(VOZ, L.id + '.wav'), '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'], { maxBuffer: 1 << 28 });
  const v = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length / 4), o = Math.round(lineas[i].s * SR);
  for (let k = 0; k < v.length && o + k < N; k++) mix[o + k] += v[k] * 0.9;
});
const tono = (t0, f0, f1, dd, amp) => { const o = Math.round(t0 * SR), n = Math.round(dd * SR); let ph = 0;
  for (let k = 0; k < n && o + k < N; k++) { const u = k / n, f = f0 + (f1 - f0) * u; ph += 2 * Math.PI * f / SR; mix[o + k] += Math.sin(ph) * amp * Math.min(1, k / (0.01 * SR)) * Math.pow(1 - u, 2.2); } };
G.lines.forEach((L, i) => {
  if ((L.abre || []).length || (L.reabre || []).length) tono(lineas[i].s - 0.05, 300, 620, 0.32, 0.05);
  if (L.payoff) { for (const f of [523, 659, 784]) tono(lineas[i].e, f, f, 0.9, 0.035); }
  else if ((L.premio || 0) >= 2) tono(lineas[i].e - 0.05, 1320, 1180, 0.16, 0.045);
});
for (let k = 0; k < N; k++) { const t = k / SR; mix[k] += 0.012 * (Math.sin(2 * Math.PI * 55 * t) + 0.6 * Math.sin(2 * Math.PI * 82.4 * t)) * (0.7 + 0.3 * Math.sin(2 * Math.PI * 0.07 * t)); }
const hdr = Buffer.alloc(44), body = Buffer.from(mix.buffer);
hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + body.length, 4); hdr.write('WAVE', 8); hdr.write('fmt ', 12); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(3, 20); hdr.writeUInt16LE(1, 22);
hdr.writeUInt32LE(SR, 24); hdr.writeUInt32LE(SR * 4, 28); hdr.writeUInt16LE(4, 32); hdr.writeUInt16LE(32, 34); hdr.write('data', 36); hdr.writeUInt32LE(body.length, 40);
const crudo = path.join(OUT, 'data', 'mix-crudo.wav'); fs.writeFileSync(crudo, Buffer.concat([hdr, body]));
run('ffmpeg', ['-v', 'error', '-y', '-i', crudo, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', String(SR), '-ac', '2', path.join(OUT, 'data', 'mix.wav')]); fs.rmSync(crudo);
const R = cuentas(G, { voz: VOZ });
console.log(`${G.id}: ${G.lines.length} frases, ${dur.toFixed(2)} s, voz ${vozDir ? 'VOZ-3' : 'GUÍA (no VOZ-3)'}, cuentas ${R.estado}${R.fail.length ? ' · ' + R.fail.join(' · ') : ''}`);
