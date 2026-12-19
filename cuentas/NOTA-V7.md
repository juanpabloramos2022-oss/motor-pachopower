# Nota de traspaso — plan v7 «plano-historia» (rama `claude/gallant-feynman-cu5lrz`)

Plan: `PLAN-V7.md`. Una tanda por sesión. Sin PR ni merge a main.

## Estado
| Tanda | Estado |
|---|---|
| 7a Contrato «se ve» y reparto (sin render) | **hecha** |
| 7b motor v7 2D | **hecha** (ver abajo) |
| 7c biblioteca de piezas y generador | **hecha** (ver abajo) |
| 7d Sullivan v7 · 7e puertas · 7f 3D · 7g sonido · 7h historias · 7i producción | pendientes; siguiente: **7d** |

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
