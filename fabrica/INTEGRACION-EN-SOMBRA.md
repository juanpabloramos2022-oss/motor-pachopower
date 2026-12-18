# Integración en sombra — auditoría 2026-12-18 (para pacho)

**Regla de oro:** nada de este paquete reemplaza producción hasta que pablo dé un OK exacto. En sombra, cada pieza nueva corre AL LADO de la actual, escribe su salida en otra carpeta y se compara. Producción sigue mandando. Nada de esto publica, programa ni borra.

Hay dos instalaciones posibles; los comandos de abajo usan la segunda, en sombra:
- **Producción (no tocar):** `~/workspace/ahora-ya-lo-sabes/`
- **Sombra (nueva):** `~/workspace/ahora-ya-lo-sabes/sombra-auditoria-2026-12-18/`, con este ZIP descomprimido.

## 0. Antes de nada: correr las pruebas (verde obligatorio)

```bash
cd ~/workspace/ahora-ya-lo-sabes/sombra-auditoria-2026-12-18
bash auditoria/correr_todo.sh                 # sin render
CHROME=/ruta/a/chrome bash auditoria/correr_todo.sh   # con render (Chrome headless)
```

Esperado:

| Suite | Resultado |
|---|---|
| Afinamiento original | 19/19 |
| Afinamiento auditoría | 19/19 |
| Validador (24 + 16) | `OK` |
| Bóveda | 4/4 |
| Subtítulos | 5/5 |
| Render (solo con `CHROME`) | 4 × PASS |
| Simulación | `regla nula vigente v1/v2: 1.0 0.03` · `retención roja v1/v2 %: 100.0 9.5` |

Si algo sale distinto, **no se integra**. Se reporta a pablo con la salida completa.

## 1. Bóveda con Metricool (lo primero: sin esto no hay medición)

**Qué cambia:** `boveda.py --entrada export.json` guarda lo que el analista lee de Metricool. Buffer no ve lo que publica Metricool; por eso la bóveda daba `total_videos = 0`.

**Formato del export** (uno por corrida; el analista lo escribe con su conector Metricool):

```json
{"fuente": "metricool",
 "posts": [{"platform": "instagram", "post_id": "ID-de-la-red",
            "published_at": "2026-12-17T16:30:12-05:00",
            "text": "título o primeras palabras",
            "metrics": [{"type": "views", "value": 1128},
                        {"type": "averageTimeWatched", "value": 21, "unit": "seconds"},
                        {"type": "videoDuration", "value": 61, "unit": "seconds"},
                        {"type": "shares", "value": 4}]}]}
```

Reglas del export:
- `published_at` es la hora **real** de publicación, no la programada.
- Toda métrica en porcentaje lleva `unit` (`percent` o `ratio`). Sin unidad, la bóveda guarda `null` a propósito.
- Impresiones y alcance van como `impressions` o `reach`, **nunca** como `views`.
- Lo que Metricool no entregue no se pone. Faltante = ausente, jamás 0.

**Sombra:**

```bash
python3 boveda/boveda.py --root ~/workspace/ahora-ya-lo-sabes/sombra-boveda --entrada /ruta/export-metricool.json
```

La bóveda de producción (Buffer) sigue corriendo igual; esta escribe en `sombra-boveda/`.

**Criterio para pasar a producción:**
- 2 noches seguidas con `total_videos` igual a los publicados en Metricool;
- `day-1.json` en tiempo (no `-tardio`) para los videos de hace 1 día.

## 2. Lectura exacta por slot (24 h y 72 h de verdad)

**Qué cambia:** los verificadores de salida que ya corren a las 12:30, 16:30 y 19:00 leen además, del mismo slot:
- **ayer (T+24 h)**;
- **hace 3 días (T+72 h)**.

Cada lectura se guarda con `edad_h` (horas reales desde `published_at`). El analista de las 21:30 ya no mide; solo agrega lo leído.

**Formato del registro** que consume el motor v2 (por video × red):

```json
"metricas": {"24h": {"edad_h": 24.1, "views": 1128, "visto_deslizado_pct": 75, "pct_visto": 34.4},
             "72h": {"edad_h": 72.0, "views": 2950, "pct_visto": 31.0}}
```

Tolerancias:
- `24h` válida entre 22 y 27 h; `72h` entre 68 y 78 h.
- Fuera de rango, el motor v2 la ignora y lo declara.

Campos ahora obligatorios por registro:
- `motor_version` (`"pre-pachopower"` para el día 17, `"pachopower"` desde el 18);
- `tipo_publicacion` (`feed` | `trial`);
- `duracion_s` real.

**Sombra:** durante S0 (18–20 dic) solo se registra; ninguna decisión sale de estas lecturas.

## 3. Motor de afinamiento v2 (en sombra 1 semana)

```bash
python3 afinamiento/engine.py registros.json > sombra/afinamiento-v2-$(date +%F).json
python3 /ruta/produccion/afinamiento/engine.py registros.json > sombra/afinamiento-v1-$(date +%F).json
```

Durante la semana en sombra:
- Corren los dos cada noche y el verificador de las 22:30 anota las diferencias de veredicto en `ledger.jsonl` con tipo `sombra`.
- **Ninguna regla cambia de estado** por el v2.
- Experimento de la semana S1: **una** variable (micro-payoff antes de 15 s) en videos alternos. Cada registro con la variable lleva `"reglas_aplicadas": ["micro-payoff-antes-15s"]`; los otros, `[]`. Eso es el control concurrente.

**Criterio para pasar a producción (con OK de pablo):**
- 7 noches sin errores de registro;
- el v2 declara `nivel_base` en todos los videos;
- el reporte muestra lado a lado los veredictos v1 y v2 y los cambios están explicados.

`estado-afinamiento.json` trae los umbrales v2. Hay un test que falla si el código y el estado divergen.

## 4. Validador 1.1 (en sombra, solo informe)

Corre **después** del validador actual, sobre el mismo candidate e historial:

```bash
python3 validador/pre_publish_validator.py --candidate c.json --history h.json > sombra/validador-1.1-<video>-<red>.json
```

- El veredicto que manda sigue siendo el del validador actual. El 1.1 solo deja su informe para comparar.
- Si el actual veta el 12:30 por PUB-01 y el 1.1 da PASS, el verificador ciego lo revisa a mano. Es el caso que la auditoría predice: rezago de segundos de ayer.
- Campos nuevos opcionales en el candidate:
  - `expected_duration_s` (duración del timing);
  - `duration_seconds` (lo rellena `media_analyzer`);
  - `metadatos_hermanos` (`{red: título}` de las otras 3 redes del mismo video).
- El historial debe traer `video_id` en cada entrada (una por red). El 1.1 agrupa por video.

**Criterio:** 3 días de comparación; toda diferencia de veredicto explicada por una regla de `validador/README.md` (tabla «Corrección auditoría»).

## 5. Pipeline seguro de render (primero en gimnasio)

`pipeline/capture.mjs` nuevo:
- escribe `.partial.mp4` y renombra solo si ffprobe cuenta todos los fotogramas;
- falla sin `data/mix.wav` (salvo `--mudo` para pruebas);
- falla si el mix dura distinto que el film;
- si el proyecto expone `OP.captionAudit`, exige que pase antes del primer fotograma.

**Sombra:** usarlo solo en el gimnasio durante 3 renders, con `render_s` anotado contra el `capture.mjs` actual. La sobrecarga esperada es mínima: un ffprobe al final.

**Criterio:** 3 masters idénticos en duración y fotogramas al render actual, y ningún archivo final en una caída provocada (`pipeline/test_capture.sh`).

## 6. Subtítulos (kit-visual)

- `caption-zone.js` agrega `transitSweeps`.
- `check-captions.mjs` acepta `--estricto`.
- `main-fx-template.js` expone `OP.captionAudit`.
- **No usar `ejemplo-piloto/main.js` como plantilla:** dibuja el subtítulo fijo abajo, sin `captionYAt`.
- El modo `--estricto` (el viaje que cruza al protagonista = FAIL) **queda apagado** hasta que pablo elija viaje o fundido. Muestra: `auditoria/muestras/subtitulo-viaje-vs-fundido-camara-lenta.mp4`.

## 7. Rollback

Todo vive en `sombra-auditoria-2026-12-18/` y `sombra-boveda/`. Rollback = borrar esas dos carpetas. Producción no se tocó. Si alguna pieza ya pasó a producción con OK:
- vuelve la copia anterior de esa pieza;
- se anota en `ledger.jsonl` con fecha, motivo y dueño;
- la lección se convierte en prueba antes de reintentar.

## 8. Decisiones que esperan a pablo (no integrar sin su palabra)

1. Subtítulo al cambiar de zona: viaje (hoy) o fundido en su sitio.
2. Serie fuera de 16:30 Trial, al feed.
3. Suspender el Probador Meta hasta que IG sea elegible para Trial.
4. Confirmar el plan de Metricool: 360 programaciones al mes contra «20/mes» del plan gratis.
5. Tema D3 (vacuna COVID).
6. Pasar a producción cada pieza de las secciones 1–5 al cumplir su criterio.

## Contenido del ZIP

| Ruta | Qué es |
|---|---|
| `AUDITORIA-2026-12-18.pdf` / `.md` | Informe completo (veredicto, fallas, plan, agentes, qué no tocar, mejora única) |
| `INTEGRACION-EN-SOMBRA.md` | Este archivo |
| `afinamiento/` | `engine.py` v2, `README.md` (umbrales canónicos v2), `estado-afinamiento.json`, ledger, semilla, `tests/` (19 originales + 19 de auditoría) |
| `validador/` | Validador 1.1, spec 1.1.0, analyzer, orquestador (archivado, no vigente), schedule Neón (propuesta, no vigente), 24 + 16 pruebas |
| `boveda/` | `boveda.py` con `--entrada` Metricool, `README.md`, `test_boveda.py` |
| `pipeline/` | `capture.mjs` seguro + `test_capture.sh` |
| `kit-visual/` | `caption-zone.js`, `check-captions.mjs`, `main-fx-template.js`, `README.md` corregidos + `test-caption-zone.mjs` (resto del kit sin cambios) |
| `auditoria/` | `correr_todo.sh`, simulación v1 vs v2 + evidencia JSON, `v1/` (originales congelados para comparar), muestra MP4 |
| `SISTEMA-COMPLETO.md` | Documento maestro con el encabezado de corrección fechada |
| `INDICE.md`, `documentos/`, `motor/`, `skills/`, `ejemplo-piloto/`, `REVISIONES-3-PASADAS.md`, `MENSAJE-PARA-CLAUDE-SISTEMA.md` | Resto del paquete original, sin cambios (salvo una sección añadida al final de `INDICE.md`), para que `correr_todo.sh` funcione desde la carpeta del ZIP |
