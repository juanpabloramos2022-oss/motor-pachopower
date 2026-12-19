# Tanda 6 — motor visual v6 · nota de decisiones

Rama sombra `claude/tender-meitner-npgga3` (base 3852099, v5). v6 se activa por módulo con `mundo.v === 6`; v5 y lo viejo no cambian. Las referencias del ZIP no van al repo, solo su desglose (`referencias/DESGLOSE.md`). Plan completo: el aprobado por Pablo (auditoría, contrato, tareas T0–T14).

## 6a — infraestructura (T0 banco · T13 ahorros · T1 camino v6 · T2 horno)

### Qué hay
- `render/banco-v6.mjs`: bench de dibujo (`OP.bench`) a 1080 y 720, captura real con muestreo de memoria (`--captura liviano|master`, `--off=`, `--solo-bench`, `--sin-muestreo`, `--salida=`), JSON en `muestras/banco-<id>[-modo].json`.
- `render/core/fx.js`: `vinetaRapida`, `atmosphereRapida`, `channelTintRapido` (misma imagen, pasada cacheada).
- `render/core/horno.js` (`HORNO_MB = 96`), `paralajeHorno` en `render/paralaje.js`.
- `render/core/plano.js`: tipos de plano (`general | dato | monumental | sin-heroe`), cámara por tipo, héroe por plano (`h6`), cortes y todas las reglas como errores `[v6/<regla>]`.
- `render/main.js`: `drawMundo6` (solo `mundo.v === 6`), `?off=ahorros,horno`, `OP.bench`, `OP.hiloBox`, `OP.sinDato`, `OP.horno`, y `OP.planos()` con `tipo, escenario, vista, tono, corte, entra`.
- `render/escenas-prueba6.js` + `guiones/prueba/prueba6.json`: módulo de prueba de 10 líneas (no es un video) con un plano de cada tipo, 3 escenarios, cortes `ancla` y `color`, y `?romper=` para forzar cada error.

### Evidencia
| Prueba | Resultado |
|---|---|
| Regresión v5: md5 de `build/<id>/hoja.jpg` (4 videos), repetida tras los cambios de motor | idénticos: alto-por-la-manana `c2ff8f2e…`, gardner-sin-dormir-v5 `2321733a…`, punto-ciego-v5 `0c711827…`, sullivan-siete-rayos `42a73fc3…`. `git status` sin cambios en los `*-script.json` v5 |
| Camino v6 «vacío» (Sullivan v5 envuelto como v6, un escenario) contra v5, 5 fotogramas 1080 | PSNR 49,3–49,5 dB (≥ 45). Con `?off=ahorros`: ∞ (píxel idéntico) |
| `OP.bench` v6 vacío contra v5 | 30,0–30,5 ms contra 32,2–32,7 ms: **−2 ms**, no los −6,4 ms estimados (el ahorro medido en micro-bench era por pasada; el resto ya costaba menos) |
| Errores `[v6/…]` con `prueba6?romper=` | `monumental4`, `l01`, `costura`, `seguidos`, `sincorte`, `antidestello`: cada una lanza su error con el plano culpable |
| `prueba6` sin romper | arranca; hoja de 11 fotogramas mirada (héroe diminuto en monumental, sin héroe en cenital, tipos y cortes se ven); veto de subtítulos OK, fit mín 0,923 |
| Horno en `prueba6` | `OP.horno().mb` 5,5 (techo 96), 2 capas, 4642 aciertos / 2 fallos / 0 evicciones; PSNR horneado vs vivo 50–54 dB (≥ 45); bench +2,5 ms (≤ +3) |

### Banco T0 (contenedor 4 vCPU, sin GPU; Muse re-mide en su VM)
- Sullivan liviano: pared 63,4–64,5 s (63,9 sin muestreo); documentado en la VM 72 s → el contenedor es ~11 % más rápido.
- Gardner master: pared 112–124 s (117,5 sin muestreo); documentado 93 s → **+26 %, no cumple «±10 %»**. Se usa la línea base relativa (misma máquina, antes y después), no el valor absoluto.
- Bench de dibujo: 1080 ≈ 30,5–34,3 ms/fot; 720 ≈ 18,0–19,4 ms.
- Memoria: pico del sistema 1158 MB (liviano) / 1397 MB (master); suma de RSS 2249 / 2483 MB (la cifra «2,85 GB» de v5 solo se reproduce como suma de RSS, no como memoria real del sistema). Puerta de memoria: `HORNO_MB` por RSS = 108 → OK, no PARADA; se fija **96**.

## Hallazgos que cambian el plan (medidos, no supuestos)
1. **Horneado: la suposición «capas horneadas = +1,5–3 ms y ahorran» resultó falsa para capas estáticas.** El piso es el remuestreo de `drawImage` (≈ 3,5 ns por píxel visible; 1:1 entero cuesta 0,64 ms, a escala ≠ 1 o con subpíxel ≈ 7 ms a pantalla completa). Micro-bench 1080×1920:
   - cielo en degradado: vivo 2,5 ms · horneado 7,0 ms
   - capa pesada (25 pinos + 20 resplandores + 150 trazos): vivo 3,5 ms · horneado 3,3 ms (empate)
   - **blur: vivo 82 ms · horneado 1,7 ms** (única ganancia grande)
   - Con las capas de Sullivan horneadas todas: +6–7 ms contra vivo.
   **Ajuste hecho (no era una decisión de diseño visual, es costo):** `paralajeHorno` hornea solo capas con `blur > 0` o `horno: true` declarado; el resto se dibuja en vivo. T3 (haces/foco) y T4 (materia) deberán medir su propio punto de equilibrio antes de hornear; la tabla de rentabilidad de T14 lo decide con números. `?off=horno` dibuja todo en vivo y omite el blur.
2. **Autoría de capas:** deben cubrir el mundo hasta `SUELO + 950` (con `cap: 'bottom'` la cámara muestra hasta y = SUELO + 750); si no, aparece una franja negra abajo (se vio en la prueba).
3. **Autoría de planos `dato`:** el héroe queda a la altura del suelo del mundo, así que con `cap: 'bottom'` el borde inferior del `datoW` debe estar a ≲ `SUELO − 20` o el héroe pisa el subtítulo (error `[v6/subtitulo-heroe]`). El hilo (`hilo.pos`) debe caer dentro del `datoW` o la caja del dato se ensancha hacia el héroe (`[v6/dato-heroe]`).

## Desviaciones del plan (todas con su razón)
1. `Y_DATO` bottom 820 → **700**: con 820 el dato solapa 67 px el subtítulo inferior (y desde 1199).
2. `monumental`: zoom 0,66 → **0,62·1440/alto** (como `dato`/`sin-heroe`): a 0,66 el dato mide 950 px y solapa 20 px el subtítulo superior (y 245–565); a 0,62 mide 893 (≥ 864) y cabe entre subtítulo y UI.
3. Vista `detalle` admitida como cuarta vista (solo con `sin-heroe`): el §2.2 y la muestra de Mañana L07 la usan.
4. «Seguidos» = dos cortes a distancia < 2 frases (índices); el §2.3 decía «al menos 2 frases entre cortes» pero la propia muestra de Sullivan (L09 y L11) deja solo 1 frase de por medio. Se aplicó lo que Pablo aprobó: «nunca en frases seguidas».
5. Regla `general` ≥ 8 % del cuadro: obliga a declarar `datoW` generosos en T14; el módulo de prueba base usó `mundo.compat5` para relajarla (ya borrado).
6. Ahorros T13 reales ≈ −2 ms/fot (estimado −5 a −10) y horneado por defecto solo con blur (ver hallazgo 1). Presupuesto +60 % (master ≤ ~150 s) sigue holgado: el costo de v6 queda para luz, materia y dato.

## Pendiente de Muse
Puerta final `puerta-entrega.py`, voz 3 y tiempos de pared en la VM (el contenedor es distinto: ver T0). Nada se declara PASS final desde aquí.

## Siguientes tandas
6b luz/materia/dato físico → 6c mundo-color/cortes/monumental en medición → 6d héroe/hilo/subtítulos/portada → 6e muestras A/B Sullivan y Mañana + tabla de rentabilidad.
