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

## 6c — mundo-color · cortes · monumental/sin-héroe en medición

### Decisiones de Pablo (valen desde 6c)
- Piedra y semitono horneados se **aceptan** aunque den 37–40 dB contra el vivo (lado a lado son indistinguibles): cierra el pendiente de 6b.
- **Una sola luz cara por escenario** como regla de autoría.
- Reglas de corte, tal como están en `core/plano.js` y **sin cambiarlas**: separación ≥ 2 frases entre cualquier par de cortes (ancla o color), nunca en frases seguidas ni en la costura del bucle. Hasta 3 planos monumental/sin-héroe, nunca en L01, última frase ni portada. Guarda de luminancia del corte de color ≤ 0,25.
- Presupuesto: +60 % (master ≤ 150 s, liviano ≤ 110 s), memoria ≤ 2,85 GB. Hornear solo lo que paga; cada técnica mide su punto de equilibrio antes.

### Qué se añadió (solo `mundo.v === 6`; v5 no pasa por aquí)
- **Corte `ancla`** (`main.js`): el **hilo** no se mueve en pantalla al cruzar el corte y el mundo nuevo se asienta a su sitio en 0,4 s (`ANCLA_T`). El desplazamiento (`p.anclaOff`) se mide al arrancar con dos dibujos por corte ancla (`hiloBox` en `at−0,001` y `at+0,001`). Antes de esto los cortes ancla de `prueba6` movían el hilo 227 px (L06) y 350 px (L08): el corte no anclaba nada.
- **Corte `color`** (`main.js`): velo del `tono.dom` del mundo nuevo, rampa de 0,08 s a cada lado del corte, opacidad máx. 0,85 (`VELO_T`, `VELO_A`). Es un `fillRect` con alfa: no se hornea.
- **Mundo-color** (`OP.mundoColor`): mide el color dominante real de cada escenario (sin héroe ni dato, a media frase del primer plano que lo usa) contra su `tono.dom`: distancia RGB normalizada de la media ≤ 0,15 **y** ≥ 30 % de los píxeles a ≤ 0,20 del `dom`. No añade ninguna pasada al render: es una puerta.
- **Puertas** en `hoja.mjs` (solo v6): `mundo-color`, y `OP.cortes` (ancla: el hilo salta ≤ 40 px; color: luminancia del pico contra la media de los lados ≤ 0,25). Fallan con `[v6/mundo-color]`, `[v6/ancla]`, `[v6/antidestello]` y salida distinta de 0. `hoja.mjs` acepta `--q=romper=…` para pasar parámetros a la página.
- Interruptores de medida: `?off=velo`, `?off=ancla`. `prueba6?romper=mundocolor` fuerza `[v6/mundo-color]`.
- `render/medir-6c.mjs` → `muestras/medida-6c.json` (costo por corte y por plano a 1080 y 720, contra la versión apagada en las mismas ventanas).

### Costos medidos (este contenedor; ruido ±1,5 ms a 720 y ±3 ms a 1080, así que lo que no pasa de ahí es «no se distingue»)
| Técnica | 1080 | 720 | Decisión |
|---|---|---|---|
| Velo de corte color (L04) | +3,0 ms/fot en una ventana de ~9 fotogramas por corte | −0,5 (ruido) | vivo: es un `fillRect`, hornear no puede ganarle. ≈ 0,03 s de render por corte |
| Asiento del corte ancla (L06, L08) | +0,3 y −2,9 (ruido) | −0,1 y +0,3 | vivo: es un `translate`. Más 2 dibujos por corte ancla al arrancar (~70 ms, una vez) |
| Mundo-color | 0 en el render; la puerta cuesta 148 ms por corrida | 76 ms | no es de render, no se hornea |
| Planos monumental / sin-héroe | 30,8–33,4 ms (L04, L06, L07) contra 34,3–40,8 en `general` | 16,4–17,1 contra 18,2–19,0 | **no cuestan más**: no dibujan héroe. Sin técnica que hornear. La columna «dato cuesta» salió de −2,6 a +6,3 ms a 1080 (ruido): no se saca conclusión del dato por plano |

### Evidencia
| Prueba | Resultado |
|---|---|
| Regresión v5 (`preparar --voz-guia` + `hoja --fit-review`, md5 de `build/<id>/hoja.jpg`), al traer 6b y tras los cambios de 6c | idénticos: `c2ff8f2e`, `2321733a`, `0c711827`, `42a73fc3`. Veto de subtítulos OK en los 4 |
| Errores `[v6/…]` con `prueba6` (hoja con `--q=romper=`) | `monumental4`, `l01`, `costura`, `seguidos`, `sincorte`, `antidestello` siguen lanzando su error; `mundocolor` lanza `[v6/mundo-color]` (media 0,359 del dom, 0 % cerca) |
| `prueba6` sin romper | mundo-color E1 0,115 / 59 %, E2 0,063 / 78 %, E3 0,057 / 93 % (todo OK); L04 color: luminancia 0,625 / 0,498 / 0,534, dif 0,081; L06 y L08 ancla: el hilo salta 0,2 y 0,3 px. Veto OK, fit mín 0,923 |
| Fotogramas mirados (hoja de 10 en L04 y L06) | velo de color visible entre 8,58 y 8,68 s; en L06 el punto del hilo queda en el mismo sitio de 14,15 a 14,20 s y luego se asienta; sin franjas negras al desplazar el mundo |
| Captura master `prueba6`, 2 workers en fila (27,5 s de video) | pared 58,1 / 61,5 s (2,1–2,2 s/s); pico del sistema 1533–1565 MB; suma de RSS 2619 / 2648 MB (techo 2850) |
| Captura liviana `prueba6` | pared 33,9 s (1,23 s/s); sistema 1229 MB; suma de RSS 2362 MB; puerta del horno OK (169) |
| Control: el mismo código de 6b (`ceee6e3`), misma máquina y mismo día | master pared 55,5 s, sistema 1558 MB, RSS 2616 MB, margen del horno 42. 6c queda en +3…+32 MB de RSS y +3…+6 s de pared: dentro del ruido |
| Extrapolado a un video de 52 s (de un módulo de prueba, no de un video) | master ≈ 52 × 2,2 = 115 s (≤ 150); liviano ≈ 52 × 1,23 = 64 s (≤ 110) |

### Puerta de memoria (decidido por Pablo tras 6c)
La suma de RSS **deja de ser puerta** (cuenta páginas compartidas varias veces). La puerta pasa a ser: pico real del sistema ≤ 2,85 GB **y** suma PSS de los procesos ≤ 2,85 GB; si cualquiera se pasa → se para y se reporta. La suma de RSS queda solo como dato informativo. `HORNO_MB` no se toca: **en el código vale 96** (`core/horno.js`, fijado en 6a). El «64» que aparece en las notas de 6b y de 6c era el margen por worker que calculaba la puerta vieja por RSS, no un valor aplicado; la orden «sigue en 64» quedó **pendiente de aclarar con Pablo** (el horno real usa 54,9 MB por worker, bajo ambos). Implementado en `render/banco-v6.mjs` (la PSS es la suma de los picos por grupo: cota alta del pico conjunto).
Con la puerta nueva, las capturas de 6c: master sistema 1533 MB, PSS 1289 MB (margen 1317 MB) → **OK**; liviano sistema 1229 MB, PSS 983 MB → **OK**. RSS informativo: 2648 / 2362 MB. Los JSON `banco-prueba6-6c-*.json` tienen el veredicto recalculado a partir de la misma captura (no es una corrida nueva). Lo que sale en la sección de arriba como «PARADA» era la puerta vieja por RSS.

### Desviaciones y límites
1. **Ancla = hilo.** Mi lectura decía «el héroe o el dato queda fijo»; lo que se ancla y se mide es la caja del hilo (el objeto que cruza el corte). Durante los 0,4 s de asiento el héroe y el dato se desplazan con el mundo (hasta 350 px al inicio). **No se comprobó** que durante esos 0,4 s el dato no toque el subtítulo: el veto de subtítulos mide cajas estáticas.
2. Umbrales de mundo-color (0,15 / 30 %): elegidos mirando los 3 escenarios de `prueba6` (0,057–0,115 / 59–93 %). Sin calibrar en videos reales.
3. Tolerancia del ancla (40 px) y velo (0,08 s, 0,85): mía, mirando 2 cortes ancla y 1 color; no comparada con otras opciones.
4. Todo sobre `prueba6`, nunca con un guion real. Voz 3 y `puerta-entrega.py`: de Muse. Tiempos de pared de este contenedor; Muse los re-mide en su VM.
5. Capturas de memoria: una primera captura liviana y un control de 6b se contaminaron al correr dos capturas a la vez; se descartaron y repitieron una por una (las cifras de arriba son las limpias).

## 6d — héroe · hilo · subtítulos · portada

### Decisiones de Pablo (valen desde 6d)
- `HORNO_MB` se queda en **96**. El uso real es 54,9 MB por worker y la puerta de memoria nueva (pico real del sistema y suma PSS ≤ 2,85 GB) ya protege.
- Firma de portada: bombillo-ojo dorado dibujado en código, contorno `#F6C945` y ojo blanco, **abajo en el centro dentro del 3:4**, igual en todos los videos.
- Título de portada: campo `portada_titulo` del guion, tope 5 palabras y 28 caracteres, sin spoiler, en el tercio superior del 3:4.
- `fit ≥ 0,82` de subtítulo pasa a **FAIL en v6**.

### Qué se añadió (solo `mundo.v === 6`; v5 intacto)
- **Héroe** (`OP.actuacion` en `main.js`, puerta en `hoja.mjs`): por frase mide la energía de la POSE del héroe cada 0,05 s (brazos px/100 y lean °/10; función pura de t, sin dibujar: no depende de escala ni resolución) antes de la clave, en la clave y después. Pasa si: actúa en la clave (≥ 0,15), no se mueve más antes que en la clave, y después se calma (acción ≥ 1,5 × seguimiento). Excluye sin-héroe y la primera y la última frase (el bucle empieza y termina en el estado quieto). Falla con `[v6/actuacion]`. Informa el alto real del héroe en pantalla.
- **Corrección de motor (6a):** `plano.js` ponía `kwPose = at + 0,12` cuando cambiaba el ancla o la escala del héroe, y la acción caía al entrar el plano y no en la palabra clave (L03 dato, L04 monumental y L05 en `prueba6`: energía 0,04 / 0,03 / 0,30 en la clave). Se quitó para v6: la acción cae siempre en la clave. Esto es un cambio de comportamiento de v6 respecto a 6a.
- **Hilo** (`OP.hiloCambio`, `OP.costura`): en cada frase donde el hilo cambia de estado, el objeto-hilo (sin héroe ni dato, cámara fija, umbral alto) cambia ≥ 0,10 entre antes de la clave y 0,55 s después y ≤ 0,10 antes de la clave (`[v6/hilo-cambio]`, `[v6/hilo-clave]`); y el último estado es el del primer fotograma y el hilo vuelve a su sitio en pantalla (≤ 40 px, `[v6/hilo-costura]`). El ancla de 6c no cambió.
- **Subtítulos** (`hoja.mjs`, `plano.js`): `fit ≥ 0,82` FAIL en v6 (`[v6/fit]`); una capa por beat (ningún chunk se solapa, `[v6/capas]`); verbatim contra el `text` del guion por frase (`[v6/verbatim]`); fundido 0,28 s medido con `captionAlphaAt` (alfa ≈ 0 / 0,5 / 1 en 0 / 0,14 / 0,28 s de cada cambio de zona, `[v6/fundido]`); alternancia arriba/abajo con **una sola repetición permitida** (`[v6/alterna]`) y primera y última frase en la misma zona (`[v6/costura-cap]`).
- **Portada** (`core/portada-v6.js`, `portada.mjs`): título (1–2 renglones, blanco con contorno tinta, fuente 900 Inter, hasta 140 px, mín 100 px) y firma (150×150, centro (540, 1560)). FAIL si: falta `portada_titulo`, supera 5 palabras o 28 caracteres, repite una palabra de contenido (≥ 4 letras) de la frase del payoff o de la última frase si no hay payoff, el título sale del tercio superior del 3:4, la firma sale del 3:4 con margen 40, título o firma tapan héroe, hilo o dato, o el plano de `portada_t` es monumental o sin-héroe. `hoja.mjs` acepta `--q=romper=…` desde 6c.

### Por qué una sola repetición de zona de subtítulo
Sullivan v5 alterna arriba/abajo y repite la zona una vez (L14→L15 `top`) para que la última frase quede en la misma zona, y por lo tanto en la misma cámara, que la primera (L16 y L01 `bottom`). Con alternancia estricta y un número par de frases el primer y el último plano tienen cámaras distintas (en `prueba6`: el hilo saltaba 230 px en la costura). Se adoptó esa regla en v6.

### Evidencia
| Prueba | Resultado |
|---|---|
| Regresión v5 (`preparar --voz-guia` + `hoja --fit-review`), antes y después de 6d | idénticos: `c2ff8f2e`, `2321733a`, `0c711827`, `42a73fc3`; los 7 `*-script.json` v5 sin diferencias en git |
| `prueba6`, `hoja.mjs` (salida 0; 2,5 s todo el gate) | actuación (antes · clave · después): L02 0,036·0,375·0,017, L03 dato 0,026·0,609·0,026, L04 monumental 0,025·0,612·0,021 (héroe 165 px de alto), L05 0,029·0,374·0,014, L08 0,030·0,376·0,024, L09 0,026·0,609·0,026; hilo en 6 cambios: cambio 1,43–1,50 y antes de la clave ≤ 0,072; costura del hilo 0,2 px; 21 chunks sin solape; verbatim OK en 10 frases; fundido OK en 8 cambios de zona; fit mín 0,923; veto OK |
| Negativos (guion roto `prueba6x`, descartado) | `reposo` en L07 y L08: L08 actúa 0,026 → FAIL `[v6/actuacion]`; último hilo distinto del primero → FAIL `[v6/hilo-costura]` (98 px); falta «del cuadro» en una frase → FAIL `[v6/verbatim]`; chunk largo → FAIL `[v6/fit]`. Con `?romper=`: `alterna`, `costuracap` y los 7 anteriores de 6a–6c disparan su error |
| Qué NO falla (medido) | cambiar de verbo casi no cambia la energía mínima: con `señala`, `firme` o `reposo` tras otro verbo el valor depende del verbo (0,38 señala, 0,61 manos-arriba, 0,03 `reposo` repetido). La puerta detecta una frase quieta, no distingue un buen gesto de uno mediocre |
| Portada `prueba6` (t = 3,9 s, plano `top`) | PASS: título «Un objeto enorme» 140 px en 2 renglones; firma en (465, 1485) 150×150; contraste del héroe 8,50; mirados el 3:4 y la miniatura de 120×160: el título se lee; la firma se ve como bombilla dorada pero el ojo apenas se distingue a 17 px |
| Bench `OP.bench` (1080 / 720) | master run 34,7 / 19,1 ms, liviano run 32,3 / 18,5 ms con el mismo código: el ruido entre corridas (2,4 ms) cubre la diferencia con 6c (32,3 / 16,8). 6d no añade nada al render |
| Captura master `prueba6` (2 workers, en fila) | pared 55,5 s (2,02 s/s); pico del sistema 1563 MB; suma PSS 1301 MB; puerta **OK** (margen 1287 MB); RSS 2616 MB solo informativo |
| Captura liviana | pared 29,8 s (1,08 s/s); sistema 1239 MB; PSS 992 MB; puerta OK |
| Extrapolado a 52 s (de un módulo de prueba, no de un video) | master ≈ 105 s (≤ 150); liviano ≈ 56 s (≤ 110) |

### Punto de equilibrio (hornear solo lo que paga)
6d no añade ninguna técnica al render: actuación, hilo y subtítulos son puertas que corren una vez en `hoja.mjs` (todo el gate 2,5 s); la portada es un fotograma fuera del render (1,0 s). No hay nada que hornear ni cifra de ms/fotograma que añadir. Una sola luz cara por escenario: sin cambios.

### Desviaciones y límites
1. **No se probó con un guion real** ni con un mp4 renderizado: todo sobre `prueba6`, que 6d modificó para poder medir (verbos de acción, segundo estado de hilo `pt2`, `portada_titulo`, `portada_t` 3,9, y L10 con zona `bottom` por la repetición). Los números de 6c y de 6d no son comparables fila a fila.
2. **Inside Out no se probó en v6** (`prueba6` es Stick). El código de dibujo del héroe y su identidad (cabeza tinta, ojos blancos; piel rayos X) no se tocó; no se corrió `check-identidad` sobre un render v6.
3. Umbrales de actuación (0,15; 1,5×) e hilo (0,10) elegidos mirando `prueba6` (acción 0,37–0,61; quieta 0,026). Sin calibrar con guiones reales. La actuación se mide por la pose, no por los píxeles, y no valida que el gesto diga lo que dice la frase.
4. Fundido y alternancia se miden con `captionAlphaAt` y `chooseCaptionZone`, las funciones que usa el dibujo, no sobre píxeles renderizados. Verbatim compara el subtítulo con el texto del guion; contra la voz real lo hace Muse.
5. El héroe monumental mide 165 px de alto (8,6 % del cuadro); su contraste no se midió (solo el de la portada).
6. La firma en la miniatura (17 px) se lee como bombilla; el ojo no se distingue. Si Pablo quiere que se vea, hay que agrandarla.
7. Voz 3 y `puerta-entrega.py`: de Muse. Tiempos de pared de este contenedor.

## 6e — muestras antes/después (Sullivan · Más alto por la mañana)

### Qué se hizo
- Migradas a v6 con el mismo guion y las mismas cuentas: `render/escenas-sullivan6.js` + `guiones/nuevo/sullivan-siete-rayos-v6.json` (Stick, 2 escenarios tormenta/claro) y `render/escenas-manana6.js` + `guiones/nuevo/alto-por-la-manana-v6.json` (Inside Out, 3 escenarios mañana/tarde/noche). v5 sin tocar.
- Usado: capas con paralaje, una luz `resplandor` por escenario, piedra/agua/vidrio, `pasos` (Sullivan L09) y `pesa` (Inside Out L08), cortes (Sullivan: L12 color, L16 ancla; Inside Out: L04 color, L13 ancla, L15 color), monumental (Sullivan L06 pino; Inside Out L06 fragmento de columna con discos de agua), sin-héroe (Sullivan L12; Inside Out L12), portada con título y firma.
- Firma de portada agrandada: círculo r 110 (caja 220×220, y 1418–1638), ojo visible en miniatura.
- `plano.js`: un plano puede declarar su propio `push` (un monumental/sin-héroe con push de payoff 0,035 medía 924 px y tocaba el subtítulo). El error `[v6/ui]` ahora imprime las cajas.
- `main.js` (medida del hilo): ahora compara descriptores (píxeles y centroide) en vez de máscara contra máscara, y calienta el dibujo con un fotograma previo porque el primer fotograma tras un salto de tiempo sale contaminado (daba falsos «el hilo cambia antes de la clave»). Para cortes de color se salta el velo (0,08 s).
- Bug real encontrado en ambos mundos v6 (no en v5): la capa de fondo (d 0) subía con el paralaje y dejaba un hueco sin pintar sobre el piso; se veía el fotograma anterior (restos de subtítulos y del dato). Arreglado dando 300 px extra a esa capa.

### Cambios de guion (solo `hace`, el texto no cambia)
- Sullivan v6: L05 `mira-arriba`→`manos-arriba`, L14 `firme`→`señala` (la actuación exige acción ≥ 0,15 en la clave).
- Más alto v6: L14 `firme`→`señala`. `portada_t` 2,4→5,0 (a 2,4 el plano es de zona inferior y el título tapaba al héroe) y `portada_titulo` «Más alto por la mañana» (22 caracteres, 5 palabras).

### Evidencia (este contenedor)
- Regresión v5, md5 de `build/<id>/hoja.jpg` (preparar --voz-guia + hoja --fit-review), idénticos: alto-por-la-manana c2ff8f2e · gardner-sin-dormir-v5 2321733a · punto-ciego-v5 0c711827 · sullivan-siete-rayos 42a73fc3.
- `hoja.mjs` v6 sin FAIL en los dos: veto OK, verbatim 16/16, fundido OK en 14 cambios de zona, mundo-color (Sullivan A 0,096 / B 0,077; Inside Out mañana 0,067 / tarde 0,048 / noche 0,073), cortes (luminancia ≤ 0,25; ancla salta ≤ 0,6 px), actuación, hilo, costura del hilo ≤ 0,2 px. `portada.mjs`: PASS los dos.
- Hojas lado a lado: `muestras/6e-sullivan-v5-vs-v6.jpg` y `muestras/6e-alto-por-la-manana-v5-vs-v6.jpg`.
- Banco (4 vCPU, sin GPU, 2 workers, en fila). Puerta: sistema y PSS ≤ 2850 MB: OK en las cuatro.

| video | captura | pared | pico sistema | suma PSS | v5 master (pared) |
|---|---|---|---|---|---|
| Sullivan v6 (49,0 s) | master | 83,6 s | 1445 MB | 1191 MB | 83,7 s |
| Sullivan v6 | liviano | 51,2 s | 1190 MB | 968 MB | — |
| Más alto v6 (51,2 s) | master | 103,6 s (96 s antes de corregir L06/L12) | 1412 MB | 1177 MB | 86,3 s |
| Más alto v6 | liviano | 60,8 s (54,7 s antes) | 1158 MB | 936 MB | — |
- ms/fotograma a 1080: Sullivan 28,2 · Más alto 34,7 (horno 5–7 MB, 2 capas horneadas). Presupuesto +60 %: Sullivan 0 %, Más alto +11 % a +20 % en master (la diferencia entre las dos medidas es ruido de este contenedor, no medido por separado).

### Defectos que se ven en Inside Out v6 (sin esconder)
- Contraste del héroe en portada: 3,27 tras el ajuste de L06 (3,06 antes; mínimo 3). Pasa por poco; el traje azul marino contra el cuarto azul es el límite del diseño. Hubo que aclarar el muro de «mañana».
- El hilo de Inside Out casi no cambiaba en la clave (discos 24/8/34 px; el estado «goteo» sólo añadía gotitas): en v6 los discos son 42/8/58, el goteo suma un charco y gotas mayores. Es un cambio de v6 al hilo (v5 queda como estaba).
- Plano monumental L06 (corregido tras 6e): el fragmento tapaba el brazo del héroe; se movió a la derecha y se estrechó (centro x 735, ancho 170, datoW x 600 ancho 260). La mano ya se ve por delante. Queda: la columna pequeña del hilo se superpone al fragmento de agua (se lee como «muestra delante», no es limpio).
- Plano sin-héroe L12 (corregido tras 6e): se añadió sombra en el piso (lejos = flota) y una regla con la altura aplastada (línea punteada crema) contra la nueva (línea dorada con flecha). Sigue sin héroe ni alfombra en cuadro, pero ya tiene referencias. La sombra es tenue.
- La actuación de Inside Out en L01 y L16 es mínima por regla de bucle (quieta).

### No probado
- Render del mp4 con voz 3 real (la pone Muse) y la puerta `puerta-entrega.py`: no están en este entorno; no se declara PASS de entrega. Los mp4 del banco son con voz guía.
- Memoria en la VM de Muse (7,8 GiB); aquí sólo este contenedor.
- Verbatim contra voz 3: sólo contra la voz guía.
- Video completo mirado fotograma a fotograma: sólo las hojas (mitad de cada frase + costura).

## Siguientes tandas
~~6b~~ · ~~6c~~ · ~~6d~~ · ~~6e~~ (hechas, ver arriba).

## 6b — luz (T3) · materia (T4) · dato físico (T5)

### Qué hay
- `render/core/luz.js`: `luz(S, fuentes, clave)` con `haces` (rayos de sol/ventana/agua), `foco` (cono + charco + oscurecer lo de fuera, opcional) y `resplandor` (sol/atardecer, banda de horizonte opcional). Se declara por escenario: `escenario.luz = [ … ]`; main.js la llama en `drawMundo6` tras capas y vivo, antes de props y héroe. Tipo desconocido → `[v6/luz]`.
- `render/core/materia.js`: `piedra`, `vidrio`, `agua`, `metal`, `semitono` (reciben `trazo()` y caja; contorno tinta). `horno: 'clave'` opcional en piedra y semitono. `?off=materia` los dibuja planos.
- `render/core/dato-fisico.js`: verbos `pesa` (balanza), `sella` (sello que golpea), `cae` (billetes/monedas que se apilan) y `pasos` (peldaños que se llenan). Anclados a `S.kw`, terminan quietos; **sin texto** (peldaño j = j+1 puntos, glifo del sello dibujado): el único texto del cuadro sigue siendo el subtítulo.
- `render/core/horno.js`: `horneada(clave, caja, dibujar, {k, blur})` para piezas sueltas (se hornea a la escala de pantalla del momento, redondeada a 0,25). `?off=luz`, `?off=materia`, `?off=horno` apagan cada técnica para medirla.
- `render/micro-6b.mjs`: micro-benchmark vivo contra horneado (cámara con subpíxel y escala 1,012, como la real) → `muestras/micro-6b.json`.
- `render/escenas-prueba6.js`: **muestrario** (luz en los 3 escenarios; vidrio+agua, metal, piedra monumental con foco, semitono, agua cenital; verbos pesa/cae/sella/pasos/cae-monedas).

### Tabla de rentabilidad (ms/fotograma, contenedor 4 vCPU sin GPU, 1080 · 720; vivo / horneado)
| Técnica | 1080 | 720 | Decisión |
|---|---|---|---|
| haces ×5 | 10,7 / **7,5** | 5,8 / 3,4 | **hornear** (−3,2 ms): se hornean quietos a media resolución en su caja justa; queda la respiración de alfa ±6 % (≥ 7 s, ciclo exacto) |
| foco · foco+oscuro | 2,6 · 5,9 | 1,3 · 2,8 | vivo; `oscuro` cuesta +3,3 ms: solo donde haga falta teatro (monumental) |
| resplandor (r 900) · +banda | 7,2 · 8,3 | 3,2 · 3,7 | vivo; coste ∝ r² (r 560 ≈ 2,8 ms). Hornear no gana (el piso es el remuestreo) |
| piedra 500×1050 | 3,3 / **1,8** | 1,7 / 0,9 | opción `horno` (−1,5 ms) |
| semitono 520×900 | 4,2 / **1,6** | 3,2 / 0,7 | opción `horno` (−2,6 ms); un semitono de pantalla completa sin hornear costaría ~12 ms |
| piedra 150×150 · metal 290×280 | 0,4 · 0,5 | 0,3 · 0,2 | vivo (≤ 0,5 ms) |
| vidrio · agua | 0,6 · 1,5 | 0,3 · 0,9 | vivo (animados: no se pueden hornear) |
| moneda (×16) | 2,0 → **1,3** | — | sprite horneado (`horneada`) |
| pesa · sella · cae billetes · pasos | 1,4 · 0,6 · 0,7 · 0,5 | 1,0 · 0,4 · 0,5 · 0,3 | vivo |

**Descartado por medida:** (1) modo de mezcla `screen`/`lighter`/`source-over`: ±3 %, no importa. (2) rellenar solo lo visible en el resplandor: 7,18 → 7,08 ms, nada. (3) deriva de rotación del haz horneado: +2,5 ms y no se nota (la cámara ya mueve la luz). (4) horneado a media resolución: no baja el costo (el piso es el píxel de destino), solo la memoria.

### Evidencia
| Prueba | Resultado |
|---|---|
| Regresión v5: md5 de `hoja.jpg` de los 4 videos, tras todos los cambios | idénticos a la línea base: `c2ff8f2e…`, `2321733a…`, `0c711827…`, `42a73fc3…`; `git status` sin cambios en los `*-script.json` v5 |
| Errores `[v6/…]` de 6a con `prueba6?romper=` (6 casos) | los 6 siguen lanzando su error |
| `prueba6` con muestrario | arranca, veto de subtítulos OK, fit mín 0,923; hoja de 11 fotogramas + hoja de 15 de los verbos en movimiento miradas: balanza se inclina, sello baja-golpea-marca, billetes caen y se apilan, pasos se llenan en orden |
| `OP.bench` de la escena (1080 / 720) | todo 32,6 / 16,9 ms · sin luz 22,0 / 13,4 · sin materia 32,1 / 18,6 (ruido ±1,5: la materia no se distingue) · sin luz ni materia 25,2 / 14,2 · sin horno 35,9 / 21,3. **La luz cuesta ≈ +10,6 ms en esta escena deliberadamente cargada** (E1: haces+r560; E2: r900+foco oscuro; E3: haces); lo horneado ahorra 3,3 ms |
| Horneado contra vivo (`?off=horno`, 5 instantes) | haces 46,9–50,3 dB; lingote/sello+haces 46,8–48,2 dB; **piedra 37,6 dB y semitono 40,1 dB (< 45 de 6a)**: son bordes de contraste alto remuestreados con subpíxel (el paso de escala 0,25/0,1/0,05 no cambia la cifra). Mirados lado a lado, vivo y horneado son indistinguibles a simple vista (semitono, roca, haces) |
| Memoria, captura master real de `prueba6` (2 workers, en fila) | pico del sistema 1553 MB; suma de RSS 2571 MB (techo 2850; Gardner master 6a: 2483); horno 54,9 MB/worker de 96. Puerta del horno por RSS: `HORNO_MB` 64 (≥ 60 → OK, no PARADA). Si el horno se llenara a 96 MB/worker: ≈ 2653 MB, dentro |
| Tiempo (solo `prueba6`, 27,5 s) | master 54,7 s de pared (1,99 s/s); liviano 33,6 s (1,22 s/s). Sullivan liviano base: 1,30 s/s. Extrapolado a 52 s: master ≈ 104 s (≤ 150), liviano ≈ 63 s (≤ 110) **— extrapolación de un módulo de prueba, no de un video** |

### Reglas de autoría que salen de aquí
1. Por escenario, **una sola luz cara**: haces (7,5) o resplandor grande; foco con `oscuro` solo en monumental. Dos caras juntas ≈ +15 ms.
2. Resplandor: r ≤ 600 salvo atardecer protagonista (r 900 ≈ 7 ms).
3. Todo material estático grande (> 300×300) lleva `horno: 'clave-única'`; semitono de capa de fondo: capa con `horno: true`.
4. Verbos del dato físico: no en L01 ni en la última frase (el bucle cierra con el estado quieto del primer plano). `sella` y `pesa` caben en un `datoW` de plano `dato` (≥ 380×600); `cae` lanza las piezas desde ~160 px sobre la caja (fuera del `datoW`; no está verificado contra el subtítulo superior: revisar al usarlo en `cap:'top'`).

### Pendiente / no probado
- Nada se probó con un guion real: son 3 módulos + muestrario sobre `prueba6`. Aplicarlos a Sullivan y Mañana es 6e (muestras A/B).
- Voz 3 y puerta final `puerta-entrega.py`: de Muse (no están aquí). Los tiempos usan voz guía.
- Tiempos de pared: de este contenedor; Muse los re-mide en su VM.
- Sin paridad de píxel horneado/vivo ≥ 45 dB en piedra y semitono (ver evidencia): decisión de Pablo si se acepta o se deja vivo.
