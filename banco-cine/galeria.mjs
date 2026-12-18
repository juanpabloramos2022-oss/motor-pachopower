// galeria.mjs — galería de emociones (Inside Out | Stick) a intensidad 0,9: node banco-cine/galeria.mjs out.jpg
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { spawnSync } from 'node:child_process'; import path from 'node:path';
import { serve, BANCO } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = path.resolve(process.argv[2] || path.join(BANCO, 'out/galerias.jpg')), srv = await serve(0), b = await chromium.launch(), p = await b.newPage();
const parts = [];
for (const pf of ['', '&perfil=stick']) {
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?galeria=1&rs=0.5${pf}`);
  await p.waitForFunction(() => window.OP && (OP.ready || OP.bootError)); const e = await p.evaluate(() => OP.bootError); if (e) throw new Error(e);
  const d = await p.evaluate(() => { OP.draw(1); return document.getElementById('cv').toDataURL('image/jpeg', 0.9); });
  const f = out.replace(/\.jpg$/, `-${parts.length}.jpg`); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); parts.push(f);
}
spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', parts[0], '-i', parts[1], '-filter_complex', 'hstack', out]); parts.forEach((f) => fs.unlinkSync(f));
await b.close(); srv.close(); console.log(out);
