# Nota de traspaso — plan v7 «plano-historia» (rama `claude/gallant-feynman-cu5lrz`)

Plan: `PLAN-V7.md`. Una tanda por sesión. Sin PR ni merge a main.

## Estado
| Tanda | Estado |
|---|---|
| 7a Contrato «se ve» y reparto (sin render) | **hecha** |
| 7b motor v7 2D | **hecha** (ver abajo) |
| 7c biblioteca de piezas y generador | **hecha** (ver abajo) |
| 7d Sullivan v7 contra v6 (todo 2D) | **hecha** (ver abajo; falta la puerta final de Muse) |
| 7e puertas que miden lo que se ve | **hecha**; los 4 `ve` y los 7 gestos en FAIL se corrigieron después (ver «Cierre de 7e») |
| 7f tomas 3D (three) | **hecha** (ver «Qué quedó en 7f») |
| 7g sonido | **hecha** (ver «Qué quedó en 7g»; la puerta pasa, pero con margen mínimo) |
| 7h historias de 90–110 s | **parcial** (regla y guion listos; escenas solo generadas, puertas de píxeles en FAIL; ver «Qué quedó en 7h») |
| 7i producción | pendiente |

## Qué quedó en 7h
- **Regla** (`cuentas.mjs`): con `formato: "historia"`, duración 90–110 s (`CFG.historia`) y error `[historia/giro]` si pasan > 20 s sin un giro (reapertura con premio ≥ 2), contando del fin del gancho al primero, entre giros y del último al payoff. El resto de reglas igual. Prueba: Sullivan v7 marcado como historia da FAIL de duración y de giro (31,8 s); `check` de los 14 guiones existentes idéntico byte a byte al anterior.
- **Guion** `guiones/nuevo/apolo13-aire-v7.json` («Una nave para dos», Apolo 13, protagonista Jack Swigert): 31 frases, 94,6 s (modelo), `check` **REVIEW sin FAIL** (ritmo plano 0,14 < 0,15, metrónomo y 4 frases lentas; mismo tipo de aviso que Sullivan), completitud en papel 17/17, giros en L07, L11, L15, L20, payoff L23 al 73 %, huella sin choques con el historial.
- **Fuente primaria leída** (NASA SP-2000-4029 «Apollo by the Numbers», history.nasa.gov, descargado aquí): ahí están el reemplazo por rubéola, el golpe a las 055:54, la pérdida de todo el oxígeno, el módulo lunar «bote salvavidas» para dos y poco tiempo que duró el doble, 24 min 35 s sin contacto, los filtros de LiOH «marginales», el método de Houston con materiales de a bordo, el panel faltante, el 17-abr y que al amerizar sobraban horas de cada consumible. Lista completa en `sources` del guion.
- **Reparto**: todo 2D (ningún beat llega a 4 puntos; el pasaje de la Luna suma 2). No hay toma 3D, así que las puertas de 7f no aplican.
- **Lugares nuevos** (`core/v7/lugares.js`): `espacio` (fondo tierra/luna), `cabina` (luz normal/roja/apagada), `modulo`, `control`, `mar`, `luna`. El plan exige ≥ 6 lugares por minuto y la biblioteca solo tenía 6 terrestres. `nacer7` ahora lee `lugares` y `lugar` por frase del guion (sin ellos, igual que antes).
- Escenas: `render/escenas-apolo13.js` **solo salida de `nacer7`** (40 beats, 10 lugares); hoja en `muestras/7h-apolo13-hoja-nacer7.jpg`. `preparar --voz-guia`: puerta de audio PASS (−10,0 LUFS, −1,7 dBTP, 16,4 LU).

### Lo que NO está bien (no es entregable como video)
1. `hoja.mjs --fit-review`: arranca sin `[v7/…]`, pero **34 FAIL**: 30 de 70 `ve` sin cambio medido (`ve-cambio`: la pieza ya cambia antes de su palabra o no llega al 15 %) y 4 gestos (`actuacion-pix`: L03.1, L10.1, L11.1, L14.1). `mundo-color` de `cabina` 0,246 (REVIEW).
2. Mirada la hoja: casi todo es un **cartel de madera con la palabra** (NAVE, TANQUE, MÓDULO LUNAR…). No se dibuja el tanque que revienta, la nave ni el aparato: el contrato «se ve» se cumple en papel, no en imagen. Hay datos mal mostrados por el generador: «una hora» sale como odómetro a 47, «seis días» como 5, «once de abril» como calendario «11».
3. Sullivan v7 necesitó 7d y 7e a mano (dibujos propios y ajustes de piezas) para pasar; aquí no se hizo. Por eso **no corrí** liviano/master, `densidad.mjs`, `medir.mjs` ni el volumen sobre MP4: no tiene sentido medir un guion gráfico sin dibujar.

### No probado (7h)
- Cualquier MP4; densidad, `medir`, costo y memoria con este guion; voz real (VOZ-3) y `words.json` (L09.2, L22.2 y L27.2 rondan 0,9–1,0 s, cerca del mínimo 0,8); puerta final de Muse.
- Margen de duración: 94,6 s contra mínimo 90; con voz real puede cambiar ±.
- Cómo suena. `mencionables` con textos nuevos: sin falsos positivos vistos (17/17).
- Hechos con contradicción en la fuente: el libro dice que Swigert entró «el día anterior» y «tres días» antes; el guion no fija el día.

### Siguiente
Dibujar a mano `escenas-apolo13.js` (tanque, cabina, módulo, filtro y aparato, caída al mar) como 7d/7e y recién entonces correr 7d–7e puertas.

### Entorno
Para leer NASA pedí y se creó el entorno personal «motor-pachopower» con `www.nasa.gov` y `history.nasa.gov`; instalé `espeak-ng`, `mbrola`, `mbrola-es2` con apt.

## Qué quedó en 7g
- **7g.1** `render/sonido7.mjs` (nuevo, sin dependencias): `pop`, `tic`, `ding`, `barrido`, `golpe`, `trueno`, `latido`, `viento` y `cama()` (acorde La menor, 220–523 Hz, pulso de 1,1 Hz), Float32 a 48 kHz, ruido con semilla fija.
- **7g.2** `preparar.mjs`, solo con `contrato: "ve"` (los demás siguen por la rama de antes): tres buses escritos en `build/<id>/data/` (`bus-voz.wav`, `bus-efectos.wav`, `bus-cama.wav`). Efectos: uno por cada `ve` en su palabra (`numero→tic`, `accion→golpe`, `sujeto/objeto/etiqueta→pop`, `lugar→barrido`, `fecha→ding`; dos en la misma palabra se separan 60 ms), `barrido` suave en cada cambio de frase, `latido` antes de una reapertura, `ding` en el payoff, y en las frases del reparto 3D `trueno` de entrada + `viento` mientras dura. Cama bajo la voz con `sidechaincompress` (voz entra al sidechain; la cama baja de −38 a −48 LUFS). La mezcla pasa por compresor + limitador de pico + saturador `atan` y se normaliza en dos pasadas (pasada 1 mide, pasada 2 aplica y re-mide **sobre el mismo AAC 192k de `capture-v2.mjs`**; barrido de ganancia 0–30 dB y afinado a 0,25 dB).
- **7g.3** puerta de audio en `preparar.mjs`: imprime y guarda `data/puerta-audio.json`; sale con código 1 si falla (solo v7). Modo suelto: `preparar.mjs guion.json --puerta-mp4 video.mp4` (mide el MP4 y lee del JSON la diferencia voz/resto).

### Evidencia 7g (Sullivan v7, voz guía, 49,0 s)
| Verificación | Resultado |
|---|---|
| Puerta sobre `mix.wav` pasado por AAC 192k (`muestras/7g-puerta-audio-sullivan-v7.json`) | PASS: **−10,2 LUFS** (−10,5…−9,5), pico real **−1,2 dBTP** (≤ −1), voz **15,6 LU** sobre efectos+cama (≥ 12), **0** silencios > 0,25 s |
| Puerta sobre el **MP4 liviano real** 720×1280 (`banco-v6.mjs --captura liviano`; `muestras/7g-puerta-audio-mp4-sullivan-v7.json`) | PASS: −10,2 LUFS, −1,2 dBTP, 15,6 LU, 0 silencios; ffprobe: h264 720×1280 + aac 48 kHz 2 canales, 48,998 s |
| Buses (LUFS integrado, antes de normalizar) | voz −19,8; efectos −34,5; cama con duck −47,8; efectos+cama −35,4 |
| Efectos colocados | 38 por los `ve` + 15 `barrido` de cambio de frase + 1 `latido` + 1 `ding` de payoff + `trueno` y `viento` en L09–L10 |
| Mezcla de guiones sin contrato | md5 de `data/mix.wav` idéntico a antes en los 5: prueba6 `cdc6b93c`, sullivan v6 `21b9bad0`, alto-por-la-mañana v6 `446c6acd`, gardner v5 `36b33f07`, punto-ciego v5 `e8d20c03` (5/5) |
| Determinismo v7 | dos corridas → mismo md5 `9e926ab3…` |
| `prueba7` | PASS de audio (−9,9 LUFS, −1,3 dBTP, 16,4 LU) |

### Discrepancias 7g
1. **El plan pedía «normalización en dos pasadas» y no dice cómo.** `loudnorm` (dos pasadas, lineal) **no sirve** aquí: la voz guía tiene ~17 dB entre pico y sonoridad y cae a modo dinámico (−15 LUFS); `alimiter` solo tampoco (queda en −12,4 a pico −1,3). Con limitador + saturador `atan` el mejor que medí es **~10 dB** entre sonoridad y pico real en el AAC (−10 LUFS con ≤ −1 dBTP pide ≤ 9). Por eso se cumple, pero **con 0,2 dB de margen en cada lado** (−10,2 y −1,2) y con la voz **saturada a propósito**; cualquier cambio de voz puede sacarla del rango.
2. **El pico se mide en el AAC, no en el WAV:** el mismo `mix.wav` da −1,4 dBTP en WAV y **0 dBTP** en el MP4 (AAC suma ~1,3 dB). Una puerta sobre el WAV habría dado PASS con el MP4 fallando; la hice sobre el AAC.
3. La cama queda a −47,8 LUFS tras el duck (muy baja: casi inaudible bajo la voz; se oye en los huecos). El plan fija −12 dB «bajo la voz» y la puerta pide 12 LU de voz sobre efectos+cama, no un nivel mínimo de cama.
4. `trueno`+`viento` en L09–L10 y `latido` en reaperturas son elección mía (el plan solo dice «viento para tomas 3D»); `trueno` de entrada fue añadido por el tema (rayos).
5. `preparar.mjs` de v7 tarda ~2,5 min (barrido de ~30 codificaciones AAC); los demás guiones, igual que antes.

### No probado (7g)
- **Cómo suena** (plan: lo oye Pablo): ni la saturación de la voz, ni la mezcla de efectos, ni la cama, ni si los efectos caen en el sitio correcto del video. Solo medí niveles, silencios y tiempos.
- **Voz VOZ-3 real y `words.json`**: con voz real cambian la sonoridad, el pico y la posición de cada efecto; hay que re-correr `preparar.mjs` y la puerta. Sin `words.json` los efectos van en la palabra por reparto de sílabas.
- **Puerta final de Muse** (`puerta-entrega.py`, `sonido/mezcla.py`): no está en el repo; no sé si mide igual.
- Master 1080×1920 y los otros guiones v7 (solo `sullivan-siete-rayos-v7` y `prueba7`); `hoja.mjs` no se re-corrió (7g no toca el video; md5 de `hoja.jpg` sin re-medir).
- `ebur128` de ffmpeg 6.1; otras versiones pueden dar décimas distintas.
- Instalé `espeak-ng`, `mbrola`, `mbrola-es2` con apt (contenedor nuevo, no son del proyecto).

## Cierre de 7e (sin bajar topes)
Topes intactos (≥ 15 % / ≥ 8 % / antes ≤ 3 % / costura ≤ 3,0 / cambio cada ≤ 3,0 s). Todo se arregló en el contenido de `escenas-sullivan7.js`, no en las puertas.
- **Causa de los gestos en FAIL:** la figura ya venía actuando en la transición de entrada y la ventana medida (tras la transición, ±0,3/0,5 s de la palabra) no veía el cambio; en L03.1/L14.2 el gesto caía en la transición. Arreglo: emoción de más cuerpo (`curiosidad`/`asombro`/`susto` en vez de `alivio`), `manos:muestra/180|arriba|encoge`, `postura:inclinado|atras` y `timing:retrasada` donde la palabra cae dentro de la transición. L01.1 13,7 %, L02.1 12,1, L03.1 8,5, L03.2 13,2, L10.2 13,4, L14.1 12,2, L14.2 14,6 (los 17 gestos ≥ 8 %).
- **`ve`:** L01 golpearon, L03 Roy Sullivan y L14 sobrevivir eran el mismo gesto (arreglados). L12 `nueve de cada diez`: `nDeCada` temblaba antes de la palabra (13 % antes); nueva opción `tiembla:false` (por defecto sigue `true`, la usa solo Sullivan): quietos e inclinados antes del golpe, golpe en 0,8 s → 20,6 % de cambio y 0,1 % antes. **38 de 38 `ve` con cambio medido.**
- **Trébol (L02.1):** de 12–14 % a **26 % del recorte** y `principal: true` otra vez (puerta de tamaño ≥ 25 %); aparece a 0,2–0,5 s (antes 0,45–0,85: el beat medía con el trébol a medio crecer), inclinado 1 rad hacia afuera y 60 px más bajo para no tocar la etiqueta. `cara-tapada` OK, visto en 4 fotogramas (3,5 / 3,9 / 4,3 / 4,65 s): la cara queda libre.
- **«Quietos ≤ 3 %»: RETIRADA como puerta, con medición** (`muestras/7f-quietos-medicion.json`). Sobre los MP4 livianos de v6 y v7 (97 pares de medios segundos): a eps 0,35 y 1 ambos 0 %; a eps 2 v6 1,0 % y v7 9,3 %; eps 3 7,2 % y 20,6 %; eps 5 20,6 % y 33,0 %; rachas ≥ 1,5 s igual o peor en v7. Ninguna definición por píxeles hace fallar a v6 y pasar a v7 (v7 tiene planos cortos con figuras pequeñas que cambian pocos píxeles). `densidad.mjs` sigue informando `quietos` pero ya no bloquea; la puerta de densidad es «cambio de plano cada ≤ 3,0 s»: v6 3,27 s FAIL, v7 (2D) 1,88 s OK, v7 con toma 3D 2,04 s OK (24 cambios; el hueco máximo de 6 s es la toma 3D: una cámara continua no es corte de escena para ffmpeg).
- Regresión tras todo esto: md5 de `hoja.jpg` igual que antes en prueba6 `94233e37`, sullivan v6 `284dad72`, alto-por-la-mañana v6 `51d6a74c`, gardner v5 `2321733a`, punto-ciego v5 `0c711827`, prueba7 `68a19171` (6/6).

## Qué quedó en 7f
- **7f.1** `render/vendor/three/`: three **0.187.0** (npm pack, MIT) con `LICENSE` y `VERSION.txt` (sha256). **Discrepancia:** el paquete 0.187 ya no trae `three.module.min.js`; se copian `three.module.js` + `three.core.js` (sin min, ~2,1 MB). Sin npm ni CDN en la VM; no hay `package.json` ni dependencia nueva en el repo.
- **7f.2** `TRES=1` cambia `--disable-gpu` por `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist` en `capture-v2.mjs`, `hoja.mjs`, `medir.mjs`, `banco-v6.mjs`, `micro-6b.mjs`; sin `TRES` la línea es la de antes. **Hallazgo:** en este Chromium el WebGL de swiftshader funciona también con `--disable-gpu` (`ANGLE … SwiftShader`), así que la bandera no era imprescindible aquí. No lo sé para la VM de Muse. La escena de prueba, versión y flags de Muse no llegaron: usé la última estable (0.187.0) y swiftshader.
- **7f.3–7f.6** `core/v7/tres/`: `mundo3d.js` (un `WebGLRenderer` por tamaño; `sombras: horneadas|vivas|no`, `shadowMap.autoUpdate=false` + `needsUpdate` una vez por escena; color sin gestión de color para que un hex salga igual que en 2D; `OP.gl()`; error `[v7/3d-sin-webgl]`), `lugares3d.js` (`lugar3d('terreno'|'monumento'|'volumen')`; `tipo:'3d'`, `tono`, `clave`, `render(S)`), `camara3d.js` (`travelling|bajada|subida|orbita` encadenables), `ancla3d.js` (`proyecta`, `clavar`). Cambios mínimos: `motor7.js` (si `lug.tipo==='3d'` pega el fondo a pantalla completa; `?off=3d` lo cambia por degradado del tono), `plano7.js` (lugar 3D sin capas; errores `[v7/3d-…]`), `lugares.js` (exporta `HORA` y `mezcla`), `preparar.mjs` (escribe `reparto3d` {líneas, maxS} en el `guion.json` de build, solo si el guion tiene contrato `ve`).
- **7f.7** errores probados con `render/prueba-3d.mjs` (8/8): `3d-duracion`, `3d-extremo`, `3d-corte` (entrada y salida), `3d-actor`, `3d-sin-reparto`, `3d-presupuesto`, más el caso sin romper (sin errores). `3d-sin-webgl` probado a mano lanzando Chromium con `--disable-3d-apis --disable-webgl`: lanza el error con su mensaje. `3d-tomas` (≥ 15 s entre tomas, máx. 2) está escrito pero **no probado** (no hay video con dos tomas).
- **7f.9** `micro-7f.mjs` → `muestras/micro-7f.json` (ms/fotograma de la capa 3D sola, 4 vCPU sin GPU): terreno a 720 / 1080: sombras vivas 16,7 / 38,0; horneadas 16,5 / 36,1; sin sombras 11,1 / 23,5; con antialias suma ~7 / ~17 ms; volumen de 5000 unidades 39,5 / 76,6; monumento 21,9 / 49,2. **Hallazgo:** hornear casi no ahorra (0,2 / 1,9 ms) porque lo caro es *recibir* sombra (PCF en el sombreador), no el pase de profundidad; quitar la sombra ahorra ~5 / ~13 ms. Dejé `horneadas` (la sombra ancla las rayas al piso) y sin antialias.
- **Costo medido** (Sullivan v7 con toma 3D, 49 s, 2 workers, `banco-v6.mjs`; la toma sola con `--ventana=25.428,31.544`, opción nueva): video completo liviano 52,9 s (1,08 s/s), master 94,3 s (1,92 s/s); PSS 1302 / 1739 MB, pico sistema 1603 / 2040 MB (tope 2850: OK). Toma sola (6,116 s): 3D liviano 10,8 s (1,77 s/s) y master 16,9 s (2,76 s/s); 2D liviano 6,7 s (1,10) y master 11,5 s (1,88). O sea +0,67 s/s liviano y +0,88 s/s master por segundo de 3D sobre el 2D. `CFG.tres` pasó de 51 / 115 a **1,8 / 2,8** s por s (con arranque incluido, es un techo); el presupuesto de 25 min deja de limitar (326 s de 3D); mandan ahora las reglas de 6–10 s por toma y ≤ 2 tomas. Los 51/115 eran del v6 viejo, como ya decía 7d.
- **7f.10** `escenas-sullivan7.js`: L09–L10 usa `lugar3d('terreno')` (travelling 50 % + bajada 50 %, 6,12 s), 7 rayas amarillas en abanico y en profundidad, pinos lejanos, luz clave por la derecha (la de la tarde 2D). Dentro de la toma los beats entran en `corte` (el mundo 3D es continuo; un `empuje` movería el fondo ya idéntico), la entrada es `objeto` y la salida `color`. 2D conservado: `escenas-sullivan7-2d.js` + `guiones/nuevo/sullivan-siete-rayos-v7-2d.json`. Piezas 2D encima: `×7` clavado (`clavar`) a un punto 3D sobre el abanico en L09.1, `35 AÑOS` en L09.2, etiqueta `CAMPO ABIERTO` y Roy (`person()`, 300 y 480 px = 15,6 y 25,0 % del alto) en L10. Se quitaron los `hitos` 2D de esos beats (los hace el 3D).
- **7f.11** `CLAUDE.md`: una línea en «Canal».

### Evidencia 7f (Sullivan v7 con toma 3D, MP4 liviano 720×1280, voz guía)
| Verificación del plan | Resultado |
|---|---|
| Hoja de la toma | `muestras/7f-toma-hoja.jpg`: un fotograma cada 0,5 s + 2 de cada lado de cada costura. Mirada: la entrada (`objeto`) y la salida (`color`) se ven limpias; el abanico de 7 rayas se cuenta en L09.1; Roy chico en campo abierto en L10 |
| Identidad | `check-identidad.py --mp4` con `decl` a mano (modo `stick`, cajas de Roy en L10.1/L10.2): ALERTA solo por lo no verificable sin registro; relleno ajeno ≤ 0,7 %, piel ≤ 0,8 %, blanco ≤ 2,4 %, tinta separada ≥ 380 |
| Color del mundo | `mundo-color toma3d`: distancia 0,065 (≤ 0,15), 93 % cerca |
| Costura con el 2D | salto de luminancia fotograma a fotograma ±0,5 s: entrada 0,093, salida 0,072 (≤ 0,25); luz clave por la derecha igual que las vecinas (`7f-medida-3d.json`); paso máximo del `×7` clavado 2,9 px por fotograma (≤ 40) |
| Sin micropausa | `medir.mjs` sobre el MP4 (`--sin-motor --sin-identidad`): 0 micropausas, 0 fallos, 0 alertas; md5 por fotograma de 24,4 a 32,5 s (486 fotogramas): 0 repetidos |
| Voz y subtítulo | `hoja.mjs`: veto OK, verbatim OK, cajas OK; `ve` 38/38; costura del bucle Δ0,53 |
| Costo | arriba; PSS ≤ 2850 MB |
| Determinismo | mismo `t` → mismos bytes aunque se dibuje otro `t` en medio |
| Velocidad en los extremos de cada recorrido | travelling 15,0 / 15,0; bajada 11,3 / 15,6; subida 28,6 / 21,2; órbita 24,1 / 24,1 u/s (≠ 0) |
| `?off=3d` | 24,0 → 8,9 ms/fotograma a 720 (−15,1) |
| Comparación 2D contra 3D | `muestras/7f-toma-2d-vs-3d.jpg` (2D arriba, 3D abajo, mismos instantes). Mirada: **sí se nota** (el 3D da profundidad y cámara viva; el 2D las rayas en fila plana). Veredicto honesto: mejora la sensación de lugar y de escala; **no medí si retiene más** y el 3D cuesta +0,7–0,9 s por s. La toma se queda en 3D, pero la decisión de si vale el costo es de Pablo |

### Discrepancias 7f
1. three sin `.min` y sin `package.json` (ver 7f.1).
2. Mensaje del plan «cada toma se revisa suelta (`capture-v2 … inicio fin`)»: se hizo con `banco-v6.mjs --ventana` (envoltorio de lo mismo, con memoria).
3. `OP.cajas`/`veCambio` (7e) miden el 3D como parte del fondo (se cancela entre «con pieza» y «sin piezas»); ninguna puerta 7e mira el fondo 3D.
4. Dentro de la toma los beats entran por `corte`: la regla «nunca corte seco» del plan se aplicó a la entrada y salida de la toma, no entre beats de la misma toma (justificado arriba).
5. L10.1/L10.2 y L09 perdieron las hileras de `hitos` 2D (antes `principal`); ya no hay pieza principal en L09.1 (el número `×7` es ≥ 12 % del recorte, 15 %).
6. `CFG.tres` cambió de 51/115 a 1,8/2,8: afecta a `cuentas.mjs reparto` de todos los guiones v7 (maxS 326 s); los guiones v5/v6 no usan `reparto`.
7. Fuentes: la hilera de 7 rayas 3D está en las fuentes (7 golpes); su posición en abanico es composición, no dato.

### No probado (7f)
- **Master 1080×1920 con voz real y `puerta-entrega.py`: de Muse.** El costo y el ahorro de sombras son de este contenedor (swiftshader); con GPU o en la VM serán otros. El master completo sí se capturó aquí (94,3 s), pero no se miró fotograma a fotograma.
- **Retención/lectura:** no sé si el 3D mejora la retención; solo se miró.
- Dos tomas en un video, `3d-tomas`; `monumento` y `volumen` solo medidos en banco de la capa, **no** dentro de un video; `lugar3d` con `hora` distinta de `tarde`.
- `medir.mjs` con motor (`OP.heroBox` no existe en v7) e identidad con registro (`instrumentarOP`): no corrió; la identidad es el modo MP4 heurístico.
- El MP4 liviano final se midió con la escena final; el costo del master y de la toma (costos de arriba) se midieron una versión antes (solo cambió el desplazamiento de un rótulo 2D, sin efecto de costo esperable, pero no lo re-medí).
- Con voz real cambian tiempos: la toma puede salir de 6–10 s (hoy 6,12 s, margen de 0,12 s sobre el mínimo): hay que re-verificar con `words.json`.
- `apt install espeak-ng` hecho de nuevo en este contenedor (mbrola/mbrola-es2 no se hallaron: la voz guía salió igual).

## Qué quedó en 7e
- `hoja.mjs` (v7): un fotograma por beat (en su instante medido) y tabla frase / `ve` / pieza / cambio / antes / estado (7e.1); `OP.veCambio()` (7e.2), `OP.actuacionPix()` (7e.3), `OP.costuraPix()` (7e.5) en `motor7.js`; `render/densidad.mjs` (7e.4). Evidencia guardada: `muestras/7e-sullivan-v7-hoja.jpg`, `7e-sullivan-v7-tabla.json`, `7e-densidad-sullivan-v6.json`, `7e-densidad-sullivan-v7.json`.
- Medición: con `soloPieza`, capa de la pieza = fotograma con ella − fotograma sin piezas; se compara entre −0,3 y +0,5 s de su palabra con **la cámara congelada** (sin eso, el vaivén de cámara movía las siluetas delgadas y un Roy sin actuar daba 9 % de «cambio»). Sin grano, tinte ni subtítulo.

### Evidencia 7e
- **7e.4 calibración (MP4 liviano 720×1280, voz guía, 49 s; ffmpeg 2 fps, escena > 0,12):** v6 → cambio de plano cada **3,27 s, FAIL** (15 cambios, hueco máx. 6 s); v7 → cada **1,88 s, OK** (26 cambios, hueco máx. 3,5 s). Calibración cumplida: v6 falla, v7 pasa.
- **7e.5 costura por píxeles:** Δ0,53 (tope 3,0). Probada rota (Roy movido en L16): Δ4,44 → `FAIL [v7/costura-pix]`.
- **7e.2 `ve`:** 34 de 38 con cambio medido. Probado: un Roy sin actuación en L16 da 0,0 % → FAIL.
- **7e.3 gestos `@w`:** 10 de 17 pasan (≥ 8 %).
- Regresión: md5 de `hoja.jpg` igual que en 7d en prueba6 `94233e37`, sullivan v6 `284dad72`, alto-por-la-mañana v6 `51d6a74c`, gardner v5 `2321733a`, punto-ciego v5 `0c711827` (5/5). prueba7 cambia (`a412c6f4` → `68a19171`) solo porque la hoja v7 ahora elige un fotograma por beat; con el `hoja.mjs` viejo y el motor nuevo da `a412c6f4`.

### Hallazgos 7e (resueltos después: ver «Cierre de 7e»)
- `ve` en FAIL: L01 «golpearon» 7,8 % (<8); L03 «Roy Sullivan» 1,7 %; L14 «sobrevivir» 7,3 %; L12 «nueve de cada diez»: la pieza `nDeCada` tiembla antes del golpe (13 % antes de la palabra, tope 3 %) y cambia 14,5 % (<15).
- Gestos en FAIL (silueta < 8 %): L01.1 golpearon 7,8; L02.1 suerte 5,8; L03.1 roy 1,7; L03.2 guardián 2,3; L10.2 caen 7,5; L14.1 sobrevivir 7,3; L14.2 recibir 0,9. Varios caen dentro de la transición de entrada del beat, donde la figura ya viene actuando y la medida (tras la transición) no ve el cambio.
- **«Quietos ≤ 3 %» no discrimina:** con eps 0,35 ambos dan 0 %; con eps 2 v6 1 % y v7 9,3 %. Dejé eps 0,35 y solo «cambio cada» calibra. Decide Pablo si hay otra definición de «quieto».

## Ajustes aprobados a 7d (dueño, 20-dic)
- Regla: el protagonista puede tocar o recibir objetos cuando la historia lo pide; lo prohibido es tapar su cara o el dato clave.
- Sombrero **sobre la cabeza** de Roy (L03.1 y L03.2) y el rayo se lo tumba: vuela, gira y rebota (`dibujarSombrero`, `sombreroVuela`). Va dibujado por la pieza, no como `accesorio` del Stick (no toqué `accesorios.js`/identidad). Roy lleva sombrero desde L03.1.
- Rayos **sobre Roy** (L01.1 ×7, L01.2, L03.2, L08.1, L16): caen a ambos lados de la cabeza y llegan al pecho, en capa de frente. Piezas con `sobre: 'protagonista'` se excluyen del solape de 15 % contra él, pero la puerta nueva **`[v7/cara-tapada]`** mide en píxeles (con/sin la pieza, círculo de cara, cambio fuerte > 150) que no cubran > 3 % de la cara. Probada: rayos en la cabeza → FAIL 84,7 %.
- Trébol **en la mano** (L02.1): el actor expone la mano real (`pieza.mano`); aparece 0,45 s después de la palabra, cuando el brazo ya subió (antes tapaba la cara: lo cazó la puerta).
- Cambios de apoyo: `person()` y `heroeStick` aceptan `sobre` y `hold` (solo v7 los usa; md5 v5/v6 intactos).

## Discrepancias 7e / ajustes
1. Marcas movidas al **piso a la derecha de Roy** (x 330–790): los rayos pasan por donde estaba la fila. Roy pasó a x 190 en L01.1, L08.1, L15.1 y L16. L14.2 conserva la fila arriba (las marcas caen).
2. Trébol y rayos ya no son `principal`: el trébol en mano mide 12–14 % del recorte (<25 %).
3. Roy en L08.1/L04.2/L08.2: solo L08.1 recibe rayo; en L04.2 y L08.2 el rayo cae sin Roy en cuadro.
4. Cambios de contenido para que las puertas midan algo real: L06 rayos con `en: 'mismo sitio'`; L14.2 marcas y contador en «siete»; L12 `golpe` 0,9; L15.2 `euforia` con corte y manos arriba; L16 Roy con `curiosidad .5 @w:sabes`; contador L14.2 más angosto.
5. Atribución de `ve` a pieza «por beat»: actor (sujeto/acción o gesto en esa palabra) → pieza de ese `que` → pieza con esa palabra → rótulo → primera no-actor. Una pieza que el beat anterior no tenía se mide también durante la transición; el actor, solo después.
6. Regla «antes de la palabra ≤ 3 %» no se exige al actor (se mueve siempre) y queda «sin tramo previo» cuando el beat empieza menos de 0,3 s antes de la palabra (vacua; marcado en la tabla).
7. Las muestras `7d-sullivan-v6-vs-v7-*.jpg` y los costos de 7d son de antes de los ajustes; no los rehíce (el MP4 liviano v7 de 7e sí es posterior: 49 s, 2 workers, ~88 s de pared con el muestreo).

## No probado (7e)
- Puerta final de Muse, VOZ-3 real y `words.json`: con voz real cambian tiempos y todas las ventanas.
- Densidad solo en MP4 liviano con voz guía; no en master ni con otro guion v7. Solo hay un par v6/v7.
- Fotogramas mirados: la hoja de 27 (uno por beat) y los de cara/trébol/sombrero a mano; el vuelo del sombrero y los rayos no se vieron en movimiento continuo ni en el MP4.
- Cara tapada: el sombrero puesto no se mide (solo piezas `sobre`); la inclinación (`lean`) de la cabeza no entra en el círculo de cara.
- Costo de render tras los ajustes: no re-medí memoria; solo el tiempo del MP4 de calibración.
- `espeak-ng`, `mbrola`, `mbrola-es2` reinstalados con apt (contenedor nuevo, no son del proyecto).

## Qué quedó en 7d
- `render/escenas-sullivan7.js`: reescrito **a mano** (ya no es salida de `nacer7`, que se niega a pisarlo). 27 beats, 6 lugares, 16 frases, mismos texto y wav (voz guía estirada al modelo VOZ-3) que v6. Piezas propias en el archivo: `marcas`, `lluvia`, `trebol`, `humo`, `placa`, `sombrero`, `nube`, `arbol`, `hitos`, `rayoQuieto`, `saludan`; el resto sale de `core/v7/piezas.js`.
- Muestras: `muestras/7d-sullivan-v6-vs-v7-master.jpg` y `-liviano.jpg` (12 fotogramas de cada MP4, v6 arriba y v7 abajo), `banco-sullivan-siete-rayos-v{6,7}-{liviano,master}.json`.

### Evidencia 7d
- `hoja.mjs sullivan-siete-rayos-v7 --fit-review`: sin FAIL ni `[v7/…]`; veto de subtítulos OK. 27 beats, mediana 1,65 s, corte 8/26, objeto 6. Saltos de luminancia ≤ 0,08 (tope 0,25); mundo-color ≤ 0,108 (tope 0,15).
- Primera pasada: 38 FAIL (solape, tamaño, riel de UI). Todos resueltos moviendo composición, salvo las decisiones de abajo.
- `cuentas.mjs check` v7: REVIEW (mismos 2 avisos de v6: L13 3,71 síl/s; variación 0,14), completitud 11/11. `reparto`: L09–L10 3D, 16,9 min de 25.
- Regresión: md5 de `hoja.jpg` igual en el commit base (worktree) y ahora, 6/6: prueba6 `94233e37…`, sullivan v6 `284dad72…`, alto-por-la-mañana v6 `51d6a74c…`, gardner v5 `2321733a…`, punto-ciego v5 `0c711827…`, prueba7 `a412c6f4…`.
- MP4 (`banco-v6.mjs --captura`, 2 workers, 4 vCPU sin GPU, 49,0 s de video, 2939 fotogramas, 60 fps, aac 48 kHz; master 1080×1920, liviano 720×1280 verificados con ffprobe):
| | ms/fot 1080 | ms/fot 720 | pared liviano | pared master | pico sistema (liv/mast) | PSS (liv/mast) |
|---|---|---|---|---|---|---|
| v6 | 27,7–29,4 | 13,7–14,2 | 46,4 s (0,95 s/s) | 84,7 s (1,73 s/s) | 1227 / 1458 MB | 962 / 1191 MB |
| v7 | 32,9–35,2 | 16,4–16,9 | 44,9 s (0,92 s/s) | 85,7 s (1,75 s/s) | 1436 / 1819 MB | 1155 / 1562 MB |
  Puerta de memoria (≤ 2850 MB): OK en los cuatro. Los costos del plan (51 y 115 s/s) son de v6 viejo; hoy v6 y v7 rinden parecido.
- Costura del bucle: fotogramas 0 y último del master miran igual (7 marcas apagadas, chispa, Roy quieto); cambia solo el subtítulo.

## Discrepancias 7d
1. **Beats 27, pero en 49,0 s, no 58 s** (la voz guía/modelo dura 49 s; el plan decía 58).
2. **Solape ≤ 15 % entre cajas reales** obliga a que los rayos caigan **junto** a Roy (columna derecha), no sobre él; el destello (`destello`) hace el golpe. Lo mismo: el trébol está al lado de Roy, no «sostenido»; el grupo de L14 son 4+Roy+4 (dos piezas) en vez de Roy dentro de un grupo.
3. **Sombrero (L03):** cae al **suelo** junto a Roy, no sobre su cabeza. `acciones.js` dice que gorro/casco/corona esperan muestra aprobada por Pablo; no lo puse en el cuerpo del Stick. **Decide Pablo.**
4. **`marcas` y `hitos` tipadas `objeto`** (cumplen `numero`): son figuras contables, no texto; la regla del 12 % del recorte para números no se les aplica. Si Pablo quiere el 12 %, hay que agrandarlas (la fila ya ocupa 650 px de ancho). Los números reales (`contador`, odómetro) sí cumplen ≥ 12 %.
5. **Hitos de 1942 a 1977 sin años intermedios:** las fuentes solo dan 1942 y 1977.
6. **L07:** «NUNCA REPITE» es el texto del cartel de madera (satisface `etiqueta` por `cumple` de beat) para no duplicar texto; sin etiqueta del motor en ese beat.
7. **Etiquetas renombradas de 7a** (¿A PROPÓSITO?, ¿SIEMPRE MATA?, CAMPO ABIERTO) usadas tal cual; el guion gráfico del plan sigue con los nombres viejos.
8. **L10.2:** quité el rayo que había añadido; «dónde caen los rayos» lo cuentan los hitos lejanos. La cámara «baja hasta Roy» es aéreo → general → medio, sin movimiento propio.
9. **L05:** Roy corre en el sitio (acción `correr`) y la nube lo sigue; no hay fondo que se desplace.
10. **L16 / costura:** la lluvia de L16 es un solo rayo en «ya»; ids idénticos a L01.1 (`marcas`, `lluvia`, `protagonista`).
11. Corrección durante la prueba: en L04.2 se encendían 4 marcas; añadí `hasta` y ahora solo 1 de 7 (visto en el MP4).
12. `banco-v6.mjs` v6 master dio 137,6 s la primera vez por procesos sobrantes de la corrida anterior; la cifra de arriba es de una corrida limpia.

## No probado (7d)
- **Puerta final** (`puerta-entrega.py`), VOZ-3 real y `words.json`: de Muse. Con voz real hay que rehacer beats y tiempos (`[v7/sin-words]` sigue REVIEW); la mediana 1,65 s deja margen, pero beats de 0,97 s (L03.3) y 1,03 s (L07.2, L09.1) están cerca del mínimo 0,8.
- Costo 3D, medidas de `densidad.mjs`/`medir.mjs` y volumen `ebur128`: son 7e/7f. El MP4 lleva la mezcla de voz guía, no se midió sonido.
- Fotogramas del MP4 mirados: 12 por video y 3 de costura; no los 2939. Beats con transiciones (barrido, empuje, objeto, color) vistos solo en hoja y en esos fotogramas, no en movimiento.
- Los dibujos propios (trébol, nube, árbol, hitos) no se midieron en banco por separado; el costo es el de la captura completa.
- `grupo()` y actor `insideOut` siguen sin ejercitarse (7d usa `saludan`, propio).
- Instalé `espeak-ng`, `mbrola`, `mbrola-es2` con apt en el contenedor (no son del proyecto).

## Qué quedó en 7c
- `core/v7/piezas.js` (7c.1): 13 piezas con contrato (`contador`+odómetro, `marquesina`, `calendario`, `lineaTiempo`, `termometro`, `barra`, `nDeCada`, `sello`, `cartel`, `libro`, `burbuja`, `onomatopeya`, `rayo`) y `etiqueta()` (valida 7a). Objetos con `materia`.
- `core/v7/catalogo7.js` (7c.2): `pieza7(idCatálogo, …)`, `fondo7`, `lugarConFondo`. `core/v7/composicion.js`: `marco(encuadre)` (pantalla → mundo).
- `render/nacer7.mjs` (7c.3) → `render/escenas-sullivan7.js` (generado, 20 beats, 6 lugares). `render/escenas-piezas7.js` + `guiones/prueba/piezas7.json` + `muestras/piezas7-hoja.jpg` (7c.4, 48 fotogramas: 3 por beat).
- Cambios a 7b (solo v7): `fin` en la pieza = relevo en el mismo hueco (`plano7.js` guarda `tf`, `motor7.js` la saca en 0,15 s); `reparto.js` y las piezas propagan `fin`. `hoja.mjs --momentos` (3 fotogramas por beat).

### Evidencia 7c
- Hoja de piezas (`hoja.mjs piezas7 --momentos`): 16 beats, 6 lugares, sin FAIL ni `[v7/…]`; cajas reales entre 22 y 33 % del recorte (números ≥ 12 %). Vista: las de objeto (sello, cartel, libro, calendario, termómetro, nDeCada, huevo del catálogo) llevan sombra y borde; **contador, marquesina, línea de tiempo, barras, burbuja, onomatopeya y rayo no** (capa media/frente: son rótulos, el motor no les pone luz). El criterio «todas tienen sombra y borde» no se cumple para esas.
- Sullivan v7: `preparar --voz-guia` + `nacer7.mjs` + `hoja.mjs sullivan-siete-rayos-v7 --fit-review`: arranca sin `[v7/…]` y sin FAIL; 20 beats, mediana 2,69 s, corte 7/19, objeto 5; **38/38 `ve` con pieza** (`ve-sin-pieza` no salta; es el mismo conteo de `ve` del guion). Saltos de color 0,087 y 0,059 (tope 0,25). `cuentas.mjs check` del v7: 11/11 «en papel», REVIEW como antes.
- Regresión: md5 de `hoja.jpg` igual antes (worktree del commit base) y después en prueba6, sullivan-siete-rayos-v6, alto-por-la-manana-v6, gardner-sin-dormir-v5, punto-ciego-v5 **y prueba7** (6/6).
- Guarda de `nacer7`: sobre `prueba7.json` (módulo escrito a mano) se niega a pisar.
- Entorno: `espeak-ng`, `mbrola` y `mbrola-es2` no estaban; los instalé con apt para poder correr `--voz-guia` (herramienta del contenedor, no del proyecto).

## Discrepancias 7c
1. El contrato de pieza usa `dibuja(S)` (el que ya lee el motor 7b); `dibujar` es alias. `etiqueta` no es una pieza: es el descriptor que el beat ya dibuja el motor.
2. `nacer7` escribe `escenas-<G.escenas>.js` (`escenas-sullivan7.js`), no `escenas-<id>7.js`, para coincidir con lo que carga `main.js`.
3. **Un beat por `ve` no cabe:** las frases duran 2–3,6 s y el mínimo es 0,85 s. `nacer7` agrupa los `ve` de una frase en el mismo beat y las piezas entran en relevo (`fin`); parte la frase solo si hay 2 piezas con texto o 2 etiquetas y caben ≥ 0,85 s a cada lado. El relevo es un añadido a 7b (no estaba en el plan).
4. Las piezas de `objeto` sin pista en `nota` salen como `cartel` con la palabra del `en` (SUERTE, SÉPTIMO, MISMO SITIO…), no como trébol/árbol/marca. Pistas que lee de `nota`: odómetro, ×N, a→b, libro, «sello X», cartel, rayo. Los dibujos propios (trébol, árbol, nube) son de 7d.
5. Costura: el último beat repite los ids del primero; sus ítems se reparten sobre las palabras de la última frase en la misma proporción. El primer fotograma muestra el contador en 0 (cuenta 0→7); revisar en 7d.
6. La toma 3D L09–L10 nace en 2D con `// toma3d pendiente` (el reparto la marca así).
7. `mundo-color` de fogata en Sullivan v7: 0,189 (REVIEW; tope 0,15). No se tocó el lugar.

## No probado (7c)
- Nada se renderizó a MP4; todo es hoja de fotogramas y medidas con voz guía. `nacer7` y los beats se rehacen con la voz 3 real (los cortes salen de los tiempos por palabra; `[v7/sin-words]` sigue en REVIEW).
- `catalogo7.js`: solo `pieza7('objeto.huevo')` se dibujó (hoja de piezas). `fondo7` y `lugarConFondo` no se ejercitaron; `grupo()` y actor `insideOut` tampoco.
- `termometro`, `barra`, `burbuja`, `calendario` y `lineaTiempo` se vieron en la hoja de piezas pero no entran en el Sullivan generado; `nacer7` no sabe elegirlas por `nota` (solo `comparacion` → `barra`, `fecha` sin año → `calendario`).
- Mediana 2,69 s con tope 3,0: poco margen si la voz 3 alarga frases. Costo de render de las piezas nuevas no medido (`banco-v6.mjs` solo con prueba7).
- Voz 3 real y `puerta-entrega.py`: de Muse.

## Qué quedó en 7b
- `core/caption-zone.js` (zona `top7`), `core/captions.js` (`opts.size`; con tamaño por defecto el trazo es idéntico), `preparar.mjs` (`words_reales` en timing.json, aditivo), `main.js` (hook `E.mundo.v===7`), `hoja.mjs` (bloque v7: beats, cajas reales, saltos, mundo-color).
- `core/v7/`: `plano7.js` (planificar7 + errores `[v7/…]`), `lugares.js`, `luz7.js`, `reparto.js` (actor/grupo), `motor7.js` (arrancar7, `OP.cajas/soloPieza/saltos/mundoColor/…`).
- Copias (sin usar aún) en `core/`: `skills-motion.js`, `enfoque.js`, `fx-capas.js`.
- Prueba: `guiones/prueba/prueba7.json` + `render/escenas-prueba7.js` (4 frases, 8 beats, 3 lugares, 2 actores, 1 etiqueta, las 5 transiciones; 12,90 s con voz guía).

### Evidencia 7b
- Regresión: `preparar --voz-guia` + `hoja --fit-review` de prueba6, sullivan-siete-rayos-v6, alto-por-la-manana-v6, gardner-sin-dormir-v5, punto-ciego-v5: md5 de `hoja.jpg` igual antes/después (5/5).
- `hoja.mjs prueba7`: sin `[v7/…]` ni FAIL. 8 beats, 3 lugares, mediana 1,27 s, corte 2/7, objeto 2. Saltos de luminancia ≤0,027 (tope 0,25). mundo-color 0,023–0,042 (tope 0,15). Cajas reales: caja 37 %, número 18 % (≥12), etiqueta 76 px (≥54). Veto de subtítulos OK.
- 12 copias rotas (`--q=romper=X`) disparan su error: beat-corto, beat-largo, ritmo, lugares, encuadre, trans, profundidad, ve-sin-pieza, texto, costura, tamano, solape.
- Determinismo: 7 dibujos seguidos de t=7,0 → 0 píxeles distintos.
- Bench (`banco-v6.mjs prueba7 --solo-bench --n=120`, 4 vCPU sin GPU, ms/fotograma 1080 / 720): todo 41,2 / 21,1; sin borde 33,6 / 18,0; sin sombra 37,6 / 22,2; sin frente 38,2 / 18,9; sin partículas 35,6 / 18,9; sin las 4: 31,9 / 16,9. Horno 57 MB (1080), 0 evicciones. Ruido de medición alto. Decisión: las 4 técnicas se quedan (el costo total sobra frente al tope).
- Captura liviana (`banco-v6.mjs prueba7 --captura liviano`, 2 workers): 14,1 s de pared para 12,9 s de video = **1,09 s/s** (tope 6,5). Pico sistema 1223 MB, suma PSS 996 MB (tope 2850): OK.

## Qué quedó en 7a
- `cuentas/cuentas.mjs`: `mencionables()`, `seVe()` (bloque 7 de `check` con `contrato: "ve"`), hilo ≥ 4 frases con contrato, `puntos3d()` + `reparto()` + subcomando `reparto`, `CFG.tres`.
- `cuentas/guiones/nuevo/sullivan-siete-rayos-v7.json`: texto, caps, hilo y premios idénticos al v6; `id`, `escenas: "sullivan7"`, `contrato: "ve"` y `ve` por línea según el guion gráfico de 7d.
- `cuentas/README.md`: sección del contrato y del reparto.

## Discrepancias con el plan
1. **Duración de la toma (decidido por Pablo):** L09–L10 mide 5,9 s (modelo) y 5,94 s (voz guía real), bajo el mínimo de 6 s. La toma se cuenta desde el corte de entrada (incluye la pausa previa, 0,18 s): 6,1 s. La regla dura 6–10 s no se tocó.
2. **«`check` da PASS»:** da **REVIEW**, no PASS, y no por `ve`: son los dos avisos que ya tiene el v6 con el mismo texto (L13 a 3,71 sílabas/s; variación de duraciones 0,14 < 0,15). Sin FAIL, código 0. Quitarlos pide cambiar el texto y 7a exige texto idéntico. Decide Pablo.
3. **Etiquetas de 7d que igualaban un bloque de subtítulo** (`[ve/etiqueta]`): «¿LO BUSCABAN?» → «¿A PROPÓSITO?»; «¿NO MATA SIEMPRE?» → «¿SIEMPRE MATA?»; «AL AIRE LIBRE» → «CAMPO ABIERTO». Falta actualizar el guion gráfico de 7d.
4. **Añadí `[ve/que]`** (tipo de `ve` fuera de la lista); no está en el plan.
5. **Reparto:** cada señal suma una vez por frase; el «beat» de 7a es la frase.
6. **Nombres propios:** una capitalizada al inicio de frase cuenta solo si la sigue otra capitalizada y no es palabra funcional («Roy Sullivan» sí; «Según Guinness» → «Guinness»).

## Discrepancias 7b
1. Atmósfera de pantalla se aplica antes de los sujetos (como v6), no tras la transición.
2. Caja de la etiqueta geométrica (no por píxeles); bbox de `OP.cajas` por celdas de 16 px (≥20 % distintos).
3. Red de seguridad: `fillRect` del `tono.dom` al inicio de cada escena; capas d0 y colinas extendidas hacia abajo (con cámara alta quedaban píxeles viejos y las medidas no eran deterministas).
4. Los actores no son `principal` (su caja real choca con la UI inferior); los principales son objetos.
5. `ve` se satisface con piezas `cumple`/`en`, etiqueta o `beat.cumple[]`.
6. `mundo-color` es REVIEW, no FAIL. `dom` por defecto = mezcla 50/50 cielo/piso.
7. `top7` es fijo, sin fundido de zona. `lugares` se evalúa antes del `ritmo` por tramo.
8. `sujeto()` pinta en lienzo aparte (`setCtx`) para la luz de borde.
9. `words_reales` añadido a `preparar.mjs` (el plan no lo pedía).
10. Las rotas beat-largo/beat-corto se re-probaron con L02 final; el resto se probó con el video de 11,9 s (antes de alargar L02).

## No probado
- 7b: captura **master** 1080×1920 (solo liviano); segundos por s del master. Medidas en la VM de Muse. Hojas v5/v6 solo por md5 de hoja, no de MP4.
- 7b: `grupo()`, actor `insideOut` y la ruta `hace` no se ejercitaron. `skills-motion/enfoque/fx-capas` copiados, sin usar. Costura de pose del bucle (7e): la cara del último fotograma difiere del 0.
- 7b: `cuentas.mjs check` sobre prueba7 da FAIL de duración/promesa (esperado: es prueba técnica). Tiempos por palabra no reales (REVIEW `[v7/sin-words]`).
- Banda de bruma clara tras los árboles del bosque (visual, revisar en 7c).
- Nada se renderizó (7a es papel). Costos 51 y 115 s por s son los del plan; el master es estimado.
- `mencionables` solo se probó con Sullivan v6 (lista exacta) y por regresión en los 10 guiones; no con textos nuevos. Revisar falsos positivos al escribir el primer guion de 7h.
- Voz 3 real y `puerta-entrega.py`: de Muse.
