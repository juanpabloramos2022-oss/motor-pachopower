# motor-pachopower

Mejoras del motor de «Ahora ya lo sabes» (Canvas 2D puro, determinista, sin GPU, $0). Nada de este repo publica ni sube nada.

## Catálogo · CERRADO y aprobado completo; todas las capas con OK de adopción; integración en Muse probada por capas (2026-12-18), leer `PLAN-CATALOGO.md` y `catalogo/LEEME.md`

Registro de piezas con contrato ejecutable, cobertura anti-hueco por guion y rig único de acciones (misma pose en Stick e Inside Out).
```bash
node catalogo/catalogo.mjs contrato                                   # contrato de cada pieza
python3 -I catalogo/cobertura.py tests/datos/cobertura/oceanos.escenas.json   # cubierto / parcial / bloqueado / hueco
node banco-cine/catalogo.mjs video "escena=patada&piel=insideOut" out.mp4     # prueba reina 720×1280 a 60 fps
node banco-cine/catalogo.mjs video "escena=rover&piel=stick" out.mp4          # fase 2: rover en Marte (también escena=cohete)
node catalogo/catalogo.mjs contrato --cpu                             # contrato (f): costo por cuadro sin GPU
node banco-cine/catalogo.mjs video "escena=digestion&piel=insideOut" out.mp4    # fase 3: cuerpo (también escena=susto)
node banco-cine/catalogo.mjs video "escena=pulpo&piel=insideOut" out.mp4        # fase 4: animales (también escena=ratatopo)
node banco-cine/catalogo.mjs video "escena=dromon&piel=stick" out.mp4        # fase 5 (también escena=pompeya)
python3 -I catalogo/cobertura.py --plan tests/datos/cobertura/plan --hoy=2026-12-18   # pedidos de los próximos videos
node catalogo/adoptar.mjs plan                                        # adopción por capas
node catalogo/adoptar.mjs integrar <motor> --aplicar                  # en Muse: prueba cada capa y la copia (0→1→2→3→4→5→7→6)
node catalogo/catalogo.mjs verificar                                  # lo aprobado no cambió
sh armar-entrega.sh catalogo-final
```

## Tanda 4 · identidad visual (2026-12-18), leer `PLAN-TANDA4-IDENTIDAD.md`

Contrato de identidad por formato y protagonista (`kit-visual/identidad.js`), veto en la puerta (`kit-visual/check-identidad.mjs` modo registro,
`kit-visual/check-identidad.py` modo MP4), Stick del canal = `person()` de `kit-visual/kit-stick.js` (producción, byte a byte).
```bash
SERVE_MODULE=banco-cine/serve.mjs node kit-visual/check-identidad.mjs --page="casos.html?caso=v2b"   # modo registro
python3 -I kit-visual/check-identidad.py --mp4 video.mp4 --decl tests/datos/video3-real.decl.json      # modo MP4
IDENTIDAD_REALES=<carpeta con video-01/02-liviano.mp4> IDENTIDAD_VIDEO3=<video-03-liviano.mp4> node --test tests/*.test.mjs
sh armar-entrega.sh tanda4
```

## Tanda 3 · seis frentes (2026-12-18), leer primero `PLAN-TANDA3-MEJORAS.md`

| carpeta | qué hay |
|---|---|
| `kit-visual/` | nuevas: `actuacion.js` (director de actuación), `portada.js` (frame 0), `mapa.js` (motor de mapas); cambiadas: `figura.js` (gestos y canales), `puerta-entrega.py` (loudness/TP + `--stems`) |
| `sonido/` | `mezcla.py` (sonido de cine por código) y `verificar_audio.py` (puerta de sonido) |
| `guionista/` | rasgos, curva, aprendizaje honesto, experimentos y linter de guion |
| `portadas/` | `titulos.py` (títulos por red, vetos, rotación, plan de medición) |
| `mapas/` | `preparar.py` y `datos/` (Natural Earth, dominio público) |
| `series/` | fábrica de series (arco, nacimiento/muerte, calendario, anti-secuestro) |
| `banco-cine/` | bancos A/B: actuación + sonido (`render.mjs`), frame 0 (`portadas.mjs`), mapas (`mapas.mjs`) |
| `tests/` | tests node (`node --test tests/*.test.mjs`) y Python (`python3 -I -m unittest discover -s tests -p 'test_*.py'`) |
| `muestras/tanda3/` | muestras < 9 MB: actuación A/B, máster con sonido, sonido A/B, stems, frame 0, mapas A/B |

```bash
node banco-cine/render.mjs checks | bench | video B out.mp4      # actuación (A hoy vs B director)
python3 -I sonido/mezcla.py --datos banco-cine/data --guion banco-cine/guion.json --cues banco-cine/data/cues.json --out /tmp/B.wav --stems /tmp/stems
python3 -I sonido/verificar_audio.py /tmp/B.wav --stems /tmp/stems
node banco-cine/portadas.mjs [--stick]                           # frame 0 hoy vs 3 composiciones, medido por píxeles
python3 -I portadas/titulos.py banco-cine/guion.json --historial <carpeta boveda>
node banco-cine/mapas.mjs checks | sheet B | video B | bench      # mapas (A zoom ingenuo vs B cámara con intención)
sh armar-entrega.sh                                             # ZIP de solo código + ZIP de documentos, aparte
```

## Tanda 2 · motion (2026-12-18), leer primero `PLAN-MOTION-PACHOPOWER.md`

| carpeta | qué hay |
|---|---|
| `kit-visual/` | piezas para copiar a `proyecto/src/core/`: `motion.js`, `skills-motion.js`, `continuidad.js`, `enfoque.js`, `figura.js`, `fx-rapido.js` (nuevas) + `fx.js`, `fx-capas.js`, `caption-zone.js` (las actuales, sin cambios) |
| `pipeline/` | `capture-v2.mjs` (reemplazo más rápido del modo video de capture.mjs) y `bench-pipeline.mjs` (auditoría medida) con sus `resultados-*.json` |
| `banco-motion/` | banco A/B: piloto (A) contra motion v2 (B) con las mismas 4 frases; `render.mjs checks · frames · sheet · video · bench · diff` |
| `muestras/` | videos A/B y tiras densas de los cortes |

### Correr el banco
```bash
node banco-motion/render.mjs checks            # validadores de continuidad, subtítulo y foco + errores de dibujo
node banco-motion/render.mjs bench 120         # ms/fotograma por variante y por pieza (y determinismo)
node banco-motion/render.mjs sheet motion corte.jpg 0.0333 2.74 3.14 12   # tira fotograma a fotograma
node pipeline/bench-pipeline.mjs todo          # auditoría del pipeline (etapas, transporte, x264, paralelo, 720p)
SERVE_MODULE=banco-motion/serve.mjs QS='&v=motion' node pipeline/capture-v2.mjs video /tmp/b.mp4 --workers=auto --check-md5
```
En el proyecto real: `node tools/capture-v2.mjs video renders/out.mp4` (mismos argumentos que capture.mjs, más `--workers` y `--transport`).

Requisitos: Node 22+, ffmpeg, Chrome/Chromium (`CHROME=/ruta`). `render.mjs` usa playwright; `capture-v2.mjs` y `bench-pipeline.mjs` no usan npm.
