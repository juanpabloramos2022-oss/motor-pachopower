# motor-pachopower

Mejoras del motor de «Ahora ya lo sabes» (Canvas 2D puro, determinista, sin GPU, $0). Nada de este repo publica ni sube nada.

## Tanda 3 · retención por cuentas (2026-12-19), leer `cuentas/NOTA-DECISIONES.md`

Las 8 piezas del reel convertidas en un libro de cuentas del guion (promesa pagada, siempre una pregunta viva, premios sin huecos y uno antes de la zona de fuga, hilo visual con estados, bucle final→principio). Incluye checker, anti-plantilla, experimento preregistrado y dos muestras completas 720p60 (Stick Perseverance, Inside Out pulpo) comparadas con las de hoy. Sombra: nada a producción sin OK de Pablo.

```bash
node cuentas/cuentas.mjs check cuentas/guiones/nuevo/*.json cuentas/guiones/hoy/*.json --historial cuentas/historial.json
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
