# Faceless Shorts - Narrated Vertical Shorts in Code

## Pablo's channel standard (overrides upstream defaults, examples and CLAUDE_CODE_SKILL.md)

- Channel «Ahora ya lo sabes»: ONLY Faceless **Inside Out, Paper Atlas, Stick Story** + **Map Shorts** for places (a named place gets an animated drone-drop map to the exact point). One main style per video. Default styles (Pablo's choice 2026-12-16): **Inside Out and Stick Story**. Paper Atlas and Map Shorts remain approved but are NOT defaults: use them only when the topic demands it or Pablo says so.
- Discarded and forbidden — do not use or offer: Deep Dive, Night File, Tall Tale 3D, Stickman, KazChart, lemo-opuscar. They change only on Pablo's explicit new verdict.
- Voice: voz 3 phrase by phrase, exact ID `VOZ-3`. Never the default voice, Kokoro, ElevenLabs or Pablo's own recording as channel narration.
- Script: apply `dialogo-atrapador` first (anomaly in first 4 words, 4-10 words/phrase, one phrase = one scene/visible change, payoff late). Single close, which is the loop: payoff/callback, then the incomplete line «ahora ya sabes que...» that the first line completes on restart; no complete «ahora ya lo sabes» plus a repeated hook, no double close, no rotating end lines.
- Captions: verbatim `display_text`, ONE layer only, anti-spoiler (the reveal after a colon never appears before it is spoken); rotate karaoke/pop/versus/marcador by video. No label repeating the caption.

## Source and location

- Use this skill when Pablo wants an «Ahora ya lo sabes» faceless short in Inside Out, Paper Atlas or Stick Story, or a Map Shorts place video, even from just a topic. Mystery/true-crime, 3D storytime and other upstream genres map to discarded styles: do not route them here as channel videos.
- Work from this skill folder at `~/workspace/custom-skills/faceless-shorts/` and call it SKILL in commands below.
- Read `CLAUDE_CODE_SKILL.md` in this folder for the full upstream workflow, but the channel standard above overrides every conflict in it (styles, Kokoro/`am_michael` voice, script length/shape, captions, end line). Keep the upstream files in this folder unchanged except for this SKILL.md and skill.yaml, so scripts and tools that resolve paths relative to the skill folder keep working.
- Projects live in `~/faceless-shorts/<short-name>/`.

## Styles

- Inside Out (`inside-out`): flat 2D x-ray explainers, 25-40s
- Stick Story (`stick-story`): stick-figure stories, 30-45s; never cartographic-scale or underground-cut topics
- Paper Atlas (`paper-atlas`): history in cut paper with maps, 30-45s
- Map Shorts (external map engine, not in `styles/`): places only, animated drone-drop map to the exact point
- Forbidden upstream styles still present on disk (`deep-dive`, `night-file`, `tall-tale`): do not read, offer or render them for the channel.
- Read the chosen approved style's `styles/<style>/STYLE.md` in full before planning. Each style has a `style-sheet.png` and a complete `example/` project that renders as-is; examples never override the channel standard above (voice, script, captions, close).

## Check the environment first

- Check Node 22+, ffmpeg, Python 3.10+, and Chrome/Chromium before starting.
- On this machine at install time: Node v24, ffmpeg 8.1, and Python 3.12 are present. No system Chrome is on PATH. Do NOT use `/opt/meta-chromium/chrome` for capture — it is Muse's internal browser and fails outside its harness with "Hatch WebGL domain policy is required". Use the Sparticuz Chromium 153 saved for Animate instead: set `CHROME=$HOME/workspace/custom-skills/animate/.runtime/chromium-bin/chromium` for `selftest.sh` and all `tools/capture.mjs` runs (verified: `capture.mjs check` prints CHECK OK).
- First use: run `bash SKILL/scripts/setup.sh` until it prints "All set" (builds `~/.faceless-shorts/venv`, downloads the Kokoro voice ~340 MB and Whisper small.en ~0.5 GB; setup's Chrome check only tests existence, any Chrome path passes it). Kokoro is an upstream dependency only — never use it (or `voice.py` with `am_michael`) for channel narration; voz 3 phrase-by-phrase audio comes from outside this skill and is aligned with `words.py --audio`. Then `CHROME=$HOME/workspace/custom-skills/animate/.runtime/chromium-bin/chromium bash SKILL/scripts/selftest.sh` must print "SELFTEST PASSED".
- Do not claim a render works until you have run it and looked at the frames.

## Follow the gated workflow in CLAUDE_CODE_SKILL.md

- Intake in ONE message with defaults filled in: topic, optional reference link, length (~30s), approved style (Inside Out / Paper Atlas / Stick Story / Map Shorts for places), voice fixed to voz 3 `VOZ-3` phrase by phrase, music, close fixed to the loop line «ahora ya sabes que...» completed by the first line. Do not offer other voices, voiceover modes or end lines.
- Plan in ONE screen, then wait for "Build it?": title, full narration one phrase per scene/visible change with caption chunks, shot list, new kit components if any, facts and their sources.
- Script rules (`dialogo-atrapador` governs, not upstream): anomaly in the first 4 words, no «¿Sabías que?», phrases of 4-10 words, 30s = 70-78 words / 9-11 phrases, 60s = 145-160 / 18-20 with re-hook at 40-52%, payoff late, dual `display_text`/`tts_text` (numbers as spoken in `tts_text`), original writing only, facts checked against reliable sources listed in `script.json`.
- Build: `bash SKILL/scripts/new_video.sh <approved-style> <short-name>`, write `script.json`, record voz 3 phrase by phrase outside this skill, align with `words.py --audio` (never `voice.py`/Kokoro/`am_michael`, never `estimate.py` captions-only for the channel), rewrite `src/shots.js`, then `node tools/capture.mjs check`, `cues`, `SKILL/scripts/py tools/mix.py .`, QA, then `node tools/capture.mjs video`.

## QA - never ship a frame you have not looked at

- Run `node tools/capture.mjs sheet review/all.jpg 0.5 10` and read the whole contact sheet, then key frames full size.
- Check: approved style only, one phrase = one scene/visible change, picture matches the narration at that moment, nothing collides with labels/captions (caption zone top/bottom per caption-zone.js, veto check-captions) or other props, captions verbatim `display_text` in ONE layer, anti-spoiler, correct spelling/timing, at most one key word per phrase, voz 3 phrase by phrase clear over music on the final mix, loop seam last line into first line with no repeated hook, palette matches the style sheet, effects are soft.
- The discarded 3D styles stay forbidden on this no-GPU machine; do not revive them with `SOFTWARE_GL` render flags for the channel.
- Fix, re-render the sheet, and re-check. Tell the user what you caught and fixed.

## Deliver

- Open/deliver the MP4 (light ~720p proof; 1080x1920@30 master for upload), the best cover frame, a title, a caption, and 5-8 hashtags. Nothing publishes without Pablo's exact word.
- Never: use a discarded style or a non-voz-3 voice, summarize captions or add a second text layer, change/duplicate the «ahora ya sabes que...» loop close, generate images/video with AI, spend the user's money or credits, copy another creator's script/shots/frames, overwrite a user's project without asking, or ship a frame you have not looked at.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

## Loop, series, calendar, ideas (2026-12-16 research, Pablo: apply all)
- Loop required (pablo correction 2026-12-17): the LAST sentence stays INCOMPLETE and the FIRST line completes it grammatically on restart, without repeating content. Channel form: ending «ahora ya sabes que...» -> opening «<full first line>». FORBIDDEN: a micro-hook after the close that repeats the hook idea. Last frame = first frame composition. Order: payoff/callback -> «ahora ya sabes que...» (one incomplete line). No goodbye, no dead end screen.
- Series 70/30: 70% standalone complete, 30% series-format complete, 0% withheld answer (part 1/2 cliffhanger without payoff is forbidden). Part 2 only if part 1 already answered and part 2 stands alone.
- Calendar: 3/day at 12:30, 16:30 and 19:00 Bogotá across the 4 networks, one morning OK schedules all and no OK means nothing publishes (never promise frequency publicly); Instagram 16:30 is a Trial Reel from 2026-12-18, falling back to a normal reel in the same slot if ineligible; no cascade, jitter or 2-a-day days, and schedules are recalibrated on day 21 (2027-01-06) with real analytics, nothing changing before that without Pablo's word. Rotate Inside Out/Stick Story; verified hot news displaces evergreen.
- Topics from `~/workspace/ahora-ya-lo-sabes/banco-ideas-60s-2026-12-16.md`; verify every figure in primary source before production. Daily news-hunter: primary sources only, max 5 cards, 24-72h window.
- QA adds: loop seam checked (last line into first line, last vs first frame), no withheld payoff, loop line audible and left incomplete for the restart to complete.

## Nueva calidad visual bajo regla (aprobada por pablo 2026-12-17 10:34)
El piloto v2 (Inside Out corazón) quedó APROBADO y es la calidad POR DEFECTO de toda producción futura del canal, no opt-in: **pachopower** 😎 (nombre de pablo 2026-12-17; capa visual propia de pacho/pablo sobre Faceless, estándar obligatorio desde 2026-12-18; videos del 2026-12-17 exentos por aprobación previa) = las 7 mejoras + parpadeo se aplican siempre que la escena las admita — 1 luz/atmósfera, 2 sombra de contacto + suelo con profundidad, 3 parallax multicapa + fondo pre-desenfocado, 4 actuación squash/anticipación/seguimiento + parpadeo determinista `blink(t,seed)`, 5 boca visema por amplitud de voz 3 (amp.json, cierra en pausas), 6 transiciones con forma + morph (costura del bucle sin transición), 7 grano fijo 0,09 + tinte/viñeta + grade ffmpeg eq. Kit: `~/workspace/ahora-ya-lo-sabes/kit-visual/` (fx.js + README + plantilla main + build_audio). REGLA ANTI-PULSO (ojo de pablo): nunca aplicar el pulso de un elemento (latido, vibración) al cuerpo entero del personaje; el pulso va solo en el elemento y su glow, la actuación del héroe es independiente (respiración lenta y sutil). Verificación por fotogramas obligatoria: hoja completa + ráfaga en picos de pulso/transición mirados con ojo propio antes de entregar. Solo se apaga una pieza en una escena si se ve mal ahí, y se anota el motivo. Respaldo en Drive: ZIP único «respaldo-motor-visual-2026-12-17.zip» (enlace en NOTA del piloto / registro del equipo).

## Subtítulos que nunca tapan la acción (orden de pablo 2026-12-17, desde 2026-12-18)
Ningún subtítulo tapa personaje, cara, objeto protagonista ni dato visual. Cada escena declara
`hero:{x,y,w,h}` (o `heroes`/`dataBox`) y opcional `capZone:'top'|'bottom'|'auto'`; la pieza
`kit-visual/caption-zone.js` elige: acción abajo → subtítulo arriba, acción arriba → abajo,
ambas libres → alterna en el mismo video, viaje suave 0,28 s, centro x=470 ancho máx 800
(nunca el rail de botones ni la descripción). Veto antes de renderizar:
`node tools/check-captions.mjs script.json` — solape con protagonista/dato/UI = FAIL, se
recompone la escena. Detalle y prueba en `~/workspace/ahora-ya-lo-sabes/kit-visual/README.md`.

## Anti-plantilla ejecutable (Neón 2026-12-17, orden pablo; no pisa diálogo-atrapador ni bucle)
Generar más, publicar los mejores: la capacidad extra va a borradores/ganchos variantes/reserva; salen 3/día 12:30/16:30/19:00 Bogotá en 4 redes con un solo OK de mañana (Metricool automático, sin tarjetas; sin OK no publica). Antes del paquete de la mañana, cada video pasa el validador `~/workspace/ahora-ya-lo-sabes/validador/` (capas guion/visual/audio/metadatos/publicación): PASS entra, REVIEW (1 alerta) lo revisa el verificador ciego con motivo anotado, BLOCK (veto o 3 alertas) se rehace/reemplaza y no llega a pablo, PAUSE congela esa red (circuit breaker, ver MANUAL-EQUIPO-UNICO). Human signoff = OK de pablo; el validador nunca aprueba ni publica solo.
- **Rotación de arcos:** declarar el arco de cada guion (paradoja, versus, escala, error→arreglo, POV dilema, ranking, qué pasaría si…); mismo arco máximo 1 seguido y ≤40% de los últimos 10. Firma que repite: voz 3, pachopower, subtítulo verbatim 1 capa con veto arriba/abajo, cierre/bucle. Lo que rota: arco, tipo de gancho, escala Frame 0, hold visual, mundo/escenografía. Inside Out/Stick Story predeterminados; Paper Atlas/Map Shorts solo si el tema lo pide.
- **Hook no repetido:** las primeras 4 palabras (la anomalía de diálogo-atrapador) no se repiten en 14 días; si el hook nuevo comparte arranque con uno reciente, se reescribe la anomalía, no se maquilla con sinónimos.
- **Similitud de guion:** contra los últimos ~40 guiones, similitud semántica/estructural ≥0,78 = veto (BLOCK), ≥0,72 = alerta (REVIEW). Mismo tema rehecho (hit) solo con gancho y arco nuevos, nunca el mismo guion con otras palabras.
- **Claims verificables:** cada video lleva ≥1 claim verificable con fuente primaria citada en la ficha/script.json; relleno (frases sin dato ni giro) ≤15% del guion. Sin fuente no hay producción; «sugiere» nunca se narra como «demuestra».
- **Visual/audio sin plantilla:** cambio visual ≤3,5 s, nada estático >4,5 s, sin slideshow de imágenes fijas, assets propios/licenciados con origen anotado (terceros sin transformar = 0), no reutilizar el mismo asset visual en la ventana reciente; BGM rotado con licencia (máx. 1 seguido, ≤3 de 20), master 1080x1920@30 limpio sin watermark de otra red, divulgación IA donde aplique.
- **Títulos/metadatos con variación:** título único por red, similitud con títulos recientes ≤0,70 y mismo prefijo máximo 2 veces; descripción similitud ≤0,75, hashtags 3-5 adaptados por red; la promesa del título la cumple el video sin spoilear el payoff. Nada de copiar-pegar el mismo metadato en las 4 redes.
- Umbrales Neón = punto de partida sin calibrar con datos reales del canal nuevo; se ajustan con bóveda/analista y nunca se aflojan para que pase un video flojo. Cascada/jitter/mié-dom 2 = NO vigente. Trial Reel IG 16:30 = LEY desde 2026-12-18 (fallback feed si inelegible).

## Archivos de referencia

- `CLAUDE_CODE_SKILL.md` guarda el flujo upstream completo. Ábrelo con `muse.read` al producir; donde contradice el estándar del canal de arriba, manda el estándar.
- `README.md` describe el kit upstream y su instalación. Ábrelo solo para instalar o diagnosticar el entorno.
- `styles/inside-out/STYLE.md`, `styles/stick-story/STYLE.md` y `styles/paper-atlas/STYLE.md` guardan la receta de cada estilo aprobado, con su `style-sheet.png` y un `example/` que renderiza tal cual. Abre el del estilo elegido antes de planear. Los `styles/deep-dive/`, `styles/night-file/` y `styles/tall-tale/` están descartados para el canal: no abrirlos ni renderizarlos.
- `scripts/` guarda las herramientas del flujo (`setup.sh`, `selftest.sh`, `new_video.sh`, `words.py`, `voice.py`, `estimate.py` y el lanzador `py`). Se ejecutan, no se leen de rutina; `voice.py` y `estimate.py` son upstream y no se usan para la narración del canal.

## Autonomous tuning (2026-12-18)
Every video ships with its tuning record fields (content/dialogue/motor/process features in `~/workspace/ahora-ya-lo-sabes/afinamiento/README.md`): frame0 type, caption style/zone mix, pachopower pieces used/off with reason, transitions, visual changes, max static s, render s, QA defects. Motor pieces are hypotheses until promoted by evidence; Pablo's rules (pachopower, caption veto, loop, voz 3) are law and never auto-degraded. Canonical thresholds live in afinamiento/README only.
