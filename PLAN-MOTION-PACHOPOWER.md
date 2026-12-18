# Plan de motion pachopower · tanda 2 (2026-12-18)

Para pablo y pacho. Rama: `claude/gracious-lovelace-mcaoaf`. Nada de esto se publica ni se sube a redes: son piezas del motor y un banco de pruebas. Tu OK exacto decide qué entra a producción.

**Muestras para ver primero (en `muestras/`):**
- `ab-piloto-vs-motion.mp4` (1,8 MB): A es el piloto de hoy, B es motion v2, las mismas 4 frases lado a lado.
- `motion-1080.mp4` (5,1 MB): B a tamaño completo.
- `figuras-6s.mp4`: prueba de transferencia (mismo esqueleto, dos estilos).
- Tiras densas `corte-*.jpg`: cada corte fotograma a fotograma, A contra B.
- `motion-sheet.jpg` / `piloto-sheet.jpg`: la pieza completa cada 0,25 s.

> Honestidad del banco: no tengo tu voz ni tu `amp.json`. Las 4 frases tienen tiempos por palabra sintéticos (`banco-motion/timing-stub.js`) y amplitud sintética, y `kit-piloto.js` es una réplica aproximada de tu kit. La sincronía con la palabra se ve en los subtítulos (que salen de esos mismos tiempos). Con tu `timing.js` real se conecta sin cambiar las piezas.

---

## 1 · Veredicto (5 líneas)

1. Lo que no se notó en la tanda 1 era luz; lo que se nota en el celular es **movimiento con intención y cortes que no se ven**. Este paquete ataca eso: el corte 1 del banco ya es invisible (el héroe no salta) y el corte 3 entra al corazón por color.
2. La mejora del mes es **continuidad por cámara (entrega/recibe)**: cuesta ~0 ms y es la que convierte 19 diapositivas en una pieza.
3. Segunda, el **foco sincronizado con la palabra** (mirada → mano → luz → escala). Cuesta +3,6 ms/fotograma después de hornearlo (antes eran +8,6 ms).
4. El render se puede **bajar ~30 % sin tocar un píxel**: el fotograma viaja como binario en vez de base64 por CDP, con el mismo md5. Con 2 Chrome baja ~50 % si hay 1,8 GB libres.
5. No toques las reglas, el subtítulo, el bucle ni x264 veryfast/CRF 18. No renderices el master a 720p: la nitidez del texto cae de forma medible (−5 dB).

---

## 2 · Sistema de motion (`kit-visual/motion.js`)

Cada acción tiene un **token**: duración, curva, rebote (overshoot) y anticipación. pacho declara el *tipo* de acción y la palabra que la dispara; nunca inventa segundos.

| tipo | dur (s) | fotogramas @30 | curva | rebote | anticipación | cuándo |
|---|---|---|---|---|---|---|
| entrar | 0,42 | 13 | outBack | 1,55 | — | objeto/prop entra a cuadro |
| salir | 0,26 | 8 | inBack | 1,2 | — | sale: ≈0,6× la entrada |
| revelar | 0,50 | 15 | outExpo | — | — | dato, máscara, cifra: rápido y se clava |
| enfatizar | 0,40 | 12 | spring | 0,10 | 0,12 | pop en la palabra clave (solo el elemento) |
| viajar | 0,62 | 19 | inOutCubic | — | 0,08 | cruza la pantalla en arco; escala con √distancia |
| camara | 0,85 | 26 | inOutQuart | — | — | push/pull/pan, sin rebote |
| seguir | 0,55 | 17 | outCubic | — | — | la cámara alcanza al protagonista tras el corte |
| caer | 0,50 | 15 | inQuad | — | — | gravedad; el aterrizaje lo hace `asentar` |
| asentar | 0,45 | 14 | spring | 0,22 | — | squash amortiguado al tocar suelo o plato |
| impacto | 0,18 | 5 | outExpo | — | 0,10 | golpe en la palabra |
| gesto | 0,48 | 14 | outBack | 1,3 | 0,18 | brazo/cabeza: anticipa, dispara, asienta |
| mirar | 0,22 | 7 | outCubic | — | — | ojos; la cabeza va +90 ms y el torso +200 ms |
| contar | 1,00 | 30 | outQuart | — | — | número que sube: rápido y frena |
| trazar | 0,80 | 24 | inOutSine | — | — | línea, ruta, mapa |
| morph | 0,60 | 18 | inOutCubic | — | — | forma A → forma B |
| ambiente | 3,20 | 96 | inOutSine | — | — | bucles de fondo, nunca al compás del pulso |

**Energía por escena:**
- `calma`: dur ×1,25, rebote ×0,55, anticipación ×0,7.
- `normal`: ×1 en todo.
- `golpe`: dur ×0,78, rebote ×1,35, anticipación ×1,3. Para el gancho y los payoffs.

**Reglas incluidas en el código** (pacho no las tiene que recordar):
- **La anticipación se come el inicio, no retrasa la llegada.** El objeto llega en el mismo fotograma con o sin anticipación, así que el payoff no se corre (regla del segundo 15).
- **Variación con semilla.** Cada aparición varía ±9 % la duración y ±18 % el rebote, según el id de escena y elemento. Es determinista y evita que dos entradas sean idénticas.
- **Escalonado automático de 55 ms** entre hermanos que comparten `at` (overlapping action).
- **Arcos**: `viajar` va en curva (`bend`), nunca en línea recta. **Estiramiento según la velocidad**, en la dirección del movimiento, y solo en el objeto (anti-pulso).
- **Distancia**: `viajar`, `camara` y `caer` escalan la duración por √(dist/520), con límites 0,75–1,55.

**Declaración por escena** (`timeline`): pistas con `at` en segundos locales o `'w:palabra'`, resuelto con el tiempo de palabra (−60 ms de adelanto).
```js
const tl = timeline('B2', [
  { el: 'fist',  tipo: 'entrar',    at: 'w:tamaño', from: [1000, 1500], to: [FI.x, FI.y], energia: 'golpe', bend: -0.22 },
  { el: 'fist',  tipo: 'enfatizar', at: 'w:puño' },
  { el: 'heart', tipo: 'viajar',    at: 'w:puño', from: [H0.x, H0.y], to: [FI.x, FI.y - 40], bend: 0.3 },
  { el: 'heart', tipo: 'escalar',   at: 'w:puño', de: 1, a: FI.s * 0.96 },
]);
const st = tl.st('heart', lt, base);   // {x, y, s, rot, a, st}: la escena solo dibuja con ese estado
```
**Validador anti-plantilla**: `firma()` resume cada escena (tipos de acción, energía, dirección de entrada) y `checkFirmas()` avisa si dos escenas seguidas tienen la misma firma (ALERTA) o tres seguidas (FAIL). Ver pregunta 2.

---

## 3 · Biblioteca de skills (`kit-visual/skills-motion.js`), ordenada por cuánto se nota

Los costos están medidos en el banco: ms/fotograma de la pieza sola, Chromium sin GPU, 1080×1920 (`banco-motion/costo-skills.html`). Tu VM es ~2,4× más lenta, así que multiplica.

| # | skill | cuándo usarla | parámetros | costo medido | se apaga cuando | prueba A/B |
|---|---|---|---|---|---|---|
| 1 | **continuidad entrega/recibe** (`continuidad.js`) | siempre que el protagonista u objeto sigue en la frase siguiente | `entrega{x,y,s}`, `recibe{x,y,s}`, `puente:'sigue'\|'atraviesa'\|'corte'` | ≈0 (solo matrices); medido +0,2 ms | primera escena; el bucle (la costura nunca lleva transición); falta entrega o recibe (FAIL del validador) | tira del corte: criterio ≤8 px de salto del protagonista entre el último fotograma de A y el primero de B (el encaje se calcula exacto). En el piloto salta ≈200 px y cambia de tamaño |
| 2 | **foco por palabra** (`enfoque.js`) | cada palabra que nombra algo dibujado | `foco:[{w, el, canales:['mirada','mano','luz','escala']}]` | luz 4,5 ms (antes 9,0); escena completa +3,6 ms | el elemento no está en cuadro; palabra sin elemento; nunca sobre el héroe entero (anti-pulso) | contar en la tira cuántos fotogramas tarda el foco en llegar después de la palabra: objetivo ≤4 (120 ms). En el piloto no llega nunca |
| 3 | **impacto + temblor anclado** | número o golpe en la palabra (100.000, «golpe») | `impacto(lt, at, {x,y,r,color,rayas})`, `impactos:['w:100.000']` en la escena | ≤1 ms (0,42 de media) | regla de uso: máximo 1 cada 4 s (todavía no la revisa un validador); el temblor nunca mueve el subtítulo | ¿el temblor cae en la palabra? sí/no fotograma a fotograma |
| 4 | **conteo / odómetro / aguja** | cifras: «100.000», «200 y 425 gramos» | `conteo(lt, at, de, a)`, `odometro(x,y,v)`, `aguja(lt,at,v0,v1)` (con rebote) | 0,18 / 0 / estado | cifra sin unidad visual; más de 2 cifras en la misma frase | la cifra final debe quedar exacta y fija ≥0,6 s antes del cambio de frase |
| 5 | **viajar en arco + estela** | un objeto pasa de un lugar a otro (corazón al puño) | pista `viajar` con `bend`; `estela(t, posFn)` | estela 0,24 | velocidad < 500 px/s (sin estela) | ¿el ojo sigue el objeto? En la tira, el arco debe leerse en 3 fotogramas |
| 6 | **morph forma→forma** | A se convierte en B (corazón → puño, gota → mapa) | `morphPair(key, FORMAS.a, FORMAS.b)`, `morphPath(m, p)` | 0,03 | formas con agujeros (morph de contorno único); duración < 0,4 s | contra un fundido cruzado: ¿se entiende que A *es* B? |
| 7 | **revelado con máscara** | dato, mapa, tarjeta | `revelado(lt, at, box, drawFn, {forma:'barrido'\|'subida'\|'circulo'\|'persiana'})` | 0,2 | más de 1 revelado por frase | ¿el borde de luz guía la lectura? |
| 8 | **trazo de línea/ruta** | sangre que sale, rutas, mapas | `trazo(lt, at, pts, {cola, glow})` | 0,15 | ruta de menos de 2 tramos (usar flecha) | ¿la punta luminosa llega en la palabra? |
| — | versus | comparaciones lado a lado | `versus(lt,at,{izq,der,ganador,tGanador})` | 0,17 (estados) | más de 2 lados | ¿el ganador se distingue en ≤0,3 s? |
| — | salida que entrega | cierre de escena | token `salir` o puente | ≈0 | si hay puente, no hay salida: el objeto pasa a B | — |

Medido en la escena completa (bench, mediana de 3, 120 fotogramas):

| variante | ms/fotograma |
|---|---|
| piloto (A) | **23,1** |
| motion v2 completo (B) | **32,7** (+9,6 = +42 %) |
| B sin foco | 29,1 |
| B sin continuidad | 32,9 |
| B sin figura v2 | 32,9 |
| B sin materiales | 30,9 |
| B sin capas horneadas | 38,7 |
| B sin nada nuevo | 29,2 |

Las piezas nuevas cuestan ~3,5 ms. El resto de la diferencia es contenido: más elementos y escenas más ricas que el piloto. Determinismo: mismo `t` → mismos bytes, aunque se dibuje otro `t` antes.

**Cómo se apaga todo:** cada pieza es un archivo aparte. Si un import falla o pacho no lo usa, la escena dibuja como hoy. El banco lo demuestra con `BENCH.flags` (`foco`, `cont`, `figura`, `mat`, `rapido`).

---

## 4 · Continuidad entre escenas (`kit-visual/continuidad.js`)

**Qué declara cada escena:**
```js
{ id: 'B1', entrega: { x: 790, y: 770, s: 1.02 },                   // dónde queda el protagonista al final (coords de B1)
  fondo: { a: '#F4EBDA', b: '#E6D8BF' }, foco: [...] }
{ id: 'B2', puente: 'sigue', recibe: { x: 470, y: 800, s: 1.02 },   // dónde está ese mismo protagonista al inicio (coords de B2)
  focoHereda: 'heart', fondo: { a: '#F3E4CC', b: '#E2CDAA' }, entrega: {...} }
{ id: 'B3', puente: 'sigue', recibe: {...}, focoHereda: 'heart', entrega: { x, y, s, color: '#B8263E' } }
{ id: 'B4', puente: 'atraviesa', recibe: {...} }                     // entra DENTRO del objeto por su color
```
**Qué hace el sistema** (son matrices `{k,tx,ty}`, no efectos):
1. En los últimos 0,38 s de A, la cámara se acerca un 14 % al punto de entrega (la cámara "sigue").
2. En el corte, B arranca con una vista que coloca su `recibe` **exactamente** en la posición y el tamaño de pantalla donde quedó la entrega de A. El encaje es exacto al píxel porque se compone con la matriz final de A, deriva incluida.
3. En 0,55 s esa vista se relaja a la cámara propia de B (`seguir`). El fondo del mundo se interpola en 0,6 s y el foco de luz pasa al mismo elemento (`focoHereda`), así no hay salto de brillo.
4. `atraviesa`: A acelera el zoom hasta ×3,6 dentro del objeto, un velo de su `color` llena la pantalla durante 0,14 s, y B nace de ese color con zoom 1,45 → 1.

**Ejemplo de 3 escenas en el banco** (`banco-motion/escenas-motion.js`, ver `muestras/corte-*.jpg`):
- **B1 → B2 (sigue):** el héroe señala al corazón. En el corte, B2 es el *mismo mundo* desplazado: el héroe y el corazón quedan donde estaban, la habitación se desenfoca y entra el puño. **El corte no se ve.** En A el héroe salta ≈200 px, cambia de tamaño y hay un destello blanco.
- **B2 → B3 (sigue, match cut por objeto):** el corazón está sobre el puño. En el corte, el mismo corazón y en el mismo tamaño ya está en el plato de la balanza, y la cámara retrocede revelándola.
- **B3 → B4 (atraviesa, match por color):** la cámara entra en el corazón, la pantalla se pone rojo `#B8263E`, y B4 nace dentro del corazón con células en estela.

**Validadores** (correr junto a `check-captions.mjs` antes de renderizar):
- `checkContinuidad(S)`:
  - FAIL: puente en la escena 0; `sigue` sin entrega o recibe; `atraviesa` sin color.
  - ALERTA: cambio de tamaño aparente fuera de 0,62–2,4×; corte en seco con salto > 420 px; fondo que cambia de golpe; más del 80 % de cortes con puente en videos de más de 6 escenas (se vuelve tic).
- `checkViajeSubtitulo(S)`: alerta si el subtítulo cambia de zona en un corte y su viaje de 0,28 s cruza el protagonista de B. Lo encontró en el piloto (A4); en B se corrigió dejando B3 y B4 con `capZone:'top'`.
- `checkFocoCortes(S)`: alerta si A termina con foco y B entra con puente sin `focoHereda`.

---

## 5 · Foco sincronizado con la palabra (`kit-visual/enfoque.js`)

```js
foco: [
  { w: 'late',    el: 'heart', canales: ['mirada', 'luz', 'escala', 'mano'] },   // primera mención: todo
  { w: '100.000', el: 'heart', canales: ['mirada', 'luz'] },                     // repetición: sin mano ni escala
]
```
- **Tiempo**: el foco arranca 120 ms *antes* de la palabra (el ojo llega cuando suena), viaja en 0,32 s entre objetivos, y tras 1,4 s quieto se relaja al 65 % para que la escena respire.
- **Mirada**: primero los ojos, la cabeza +90 ms y el torso +200 ms (`cadenaMirada`). Es lo que hace que el héroe parezca pensar.
- **Mano**: solo en la primera mención del elemento (`gesto` con anticipación, y el brazo se detiene a `stop` px para no tapar el objeto).
- **Luz**: hueco que oscurece el resto (fuerza 0,42) más un levantamiento cálido `soft-light` sobre el objetivo. Va pre-horneado: 4,5 ms en vez de 9.
- **Escala**: rebote spring de ≤8 % **solo en el elemento, nunca en el héroe**. `escalaFoco()` devuelve 1 si el elemento es el héroe (anti-pulso blindado en código).
- **Todo lo demás baja**: `atenuar(el, st)` da el factor para los elementos que no tienen el foco.
- **Nunca tapa el subtítulo**: el foco se dibuja dentro de la cámara y *antes* del subtítulo. El subtítulo va encima y no se oscurece.
- **Validador** `checkFoco`: elemento que la escena no expone (FAIL), `escala` sobre el héroe (FAIL), cambios de foco a menos de 0,45 s (ALERTA), más de 1 palabra con `escala` por frase (ALERTA).

---

## 6 · Figuras, objetos y personas (`kit-visual/figura.js`)

**Un esqueleto, dos pieles** (prueba de transferencia en `muestras/figuras-6s.mp4`): la misma `poseFigura()` mueve `heroeInsideOut` y `heroeStick` sin una línea de parche por escena (hablar, señalar una estrella, saltar con agachada/vuelo/aterrizaje, seguir con la mirada).

| mejora | cómo (por código, sin assets) | costo |
|---|---|---|
| proporciones | tabla `PROP` (cabeza 104, torso 292, piernas 172+160…). Héroe de ~6,5 cabezas: silueta legible a 1/3 de pantalla | — |
| pies que pisan con peso | piernas con IK de 2 huesos y pies **plantados**; el peso es `hipDrop` y `lift`, nunca squash global | incluido |
| manos | 4 poses (`abierta`, `señala`, `puño`, `agarra`); el brazo IK apunta a un objetivo y se detiene a `stop` px | incluido |
| movimiento secundario | pelo y corbata leen la pose de t−0,11 s (follow-through determinista, sin física) | incluido |
| expresión sin carita flotante | párpado continuo con parpadeo irregular y parpadeo en sacada, cejas, boca por amplitud de voz; la cara vive en la cabeza, no flota | incluido |
| giro 3/4 falso | la cara se desplaza sobre el óvalo y las orejas compensan | incluido |
| volumen | sombreado cel de 2 tonos más borde de luz (rim); sombra de contacto que se achica al saltar | incluido |
| materiales | `materialTile('metal'\|'piedra'\|'agua'\|'piel')`: ruido de valor horneado 256², pegado al objeto con `pattern.setTransform`, más una banda especular para metal (`brilloMetal`) | horneado una vez |
| props horneados | `corazon()` y `puno()` como sprites, con luz del lado elegido | 0,62 / 0,18 ms |

Costo por fotograma: héroe Inside Out v2 **2,9 ms**, Stick Story v2 **0,6 ms**. En la escena, «sin figura v2» no cambió la mediana (32,9 contra 32,7): el héroe nuevo cuesta lo mismo que el anterior.

---

## 7 · Auditoría del pipeline (medida)

Máquina del banco: Xeon 2,3 GHz, 4 CPU, Chromium 1243 headless `--disable-gpu`, ffmpeg 6.1, Node 22. Clip: 303 fotogramas del banco motion, 1080×1920. Script: `pipeline/bench-pipeline.mjs` (mismo arranque CDP que tu `capture.mjs`). Resultados en `pipeline/resultados-*.json`.

**Dónde se va el tiempo (ms/fotograma):**

| etapa | ms | nota |
|---|---|---|
| dibujo (`draw` + rasterizado) | 35 | tu escena |
| JPEG 0,93 en Chrome (`toDataURL`) | **25** | casi tanto como dibujar |
| PNG en Chrome | 95 | descartado |
| RGBA crudo (`getImageData`) | 5 | |
| **transporte base64 por CDP** (JSON por websocket + decodificar) | **~48** | 112 con todo contra 64 por POST binario |
| ffmpeg: decodificar JPEG | 9 CPU | |
| x264 veryfast CRF 18 | 18 reloj / 49 CPU | va en paralelo con Chrome por la tubería |

Hoy, en esta máquina: **124 ms/fotograma → 226 s para 1821 fotogramas**. Tu piloto midió 247 s, así que el perfil coincide. **El cuello no es x264: es el base64 por CDP más el JPEG.**

**Pipeline completo** (`pipeline/capture-v2.mjs`, un solo ffmpeg, 303 fotogramas):

| configuración | s | ms/fot | pico RAM (PSS) | fotogramas idénticos |
|---|---|---|---|---|
| hoy: CDP base64 JPEG, 1 Chrome | 37,7 | 124 | 963 MB | referencia |
| **JPEG por POST binario, 1 Chrome** | **26,5** | **87 (−30 %)** | 995 MB | **sí (md5 igual)** |
| **JPEG POST, 2 Chrome** | **18,8** | **62 (−50 %)** | 1404 MB | **sí** |
| JPEG POST, 3 Chrome | 18,1 | 60 | 1794 MB | sí |
| JPEG POST, 2 Chrome, x264 2 hilos | 21,3 | 70 | 1316 MB | sí |
| RGBA crudo POST, 2 Chrome | 25,6 | 84 | 1997 MB | sí (entre sí) |

**Respuestas directas:**
- **JPEG vs PNG vs rawvideo:**
  - PNG: no. Cuesta 4× más codificarlo.
  - Rawvideo: ahorra el JPEG (25 ms) y da MP4s 23 % más chicos (no hay ruido JPEG que codificar), pero mueve 8,3 MB por fotograma. Con ffmpeg 6.1 se atasca en la tubería y usa +600 MB, así que **hoy pierde**. Con tu ffmpeg 8.1 (entrada con hilos) puede ganar: está en `--transport=rgba` para medirlo en tu VM.
  - JPEG 0,93 por POST: es el mejor equilibrio.
- **toDataURL base64 vs captureStream/WebCodecs/convertToBlob:**
  - `toBlob` + POST binario: **sí**, es la ganancia grande.
  - `captureStream` + MediaRecorder: **no**. Graba en tiempo de reloj y no garantiza cada fotograma, así que rompe el determinismo.
  - WebCodecs: hay H.264 por software en este Chromium. Codificó 60 fotogramas a +5 ms/fotograma sobre el dibujo, pero solo con bitrate fijo (no CRF), con OpenH264 de menor calidad que x264, y exige muxear el MP4 a mano. **Experimento futuro, riesgo alto: no ahora.**
  - `convertToBlob` es la versión OffscreenCanvas de `toBlob`: igual costo, sin ventaja aquí.
- **Paralelizar Chrome:** sí, **2 procesos** (−50 %). El 3.º no gana nada con 4 CPU (CPU saturada). El determinismo se mantiene: cada fotograma depende solo de `t`, y lo verifiqué con md5 por fotograma. Cada Chrome extra pesa ~410 MB. Con <1 GiB libre, usa 1 (`--workers=auto` lo decide leyendo `MemAvailable`; pone 2 si hay > 1,8 GB).
- **720p + escalado vs 1080 nativo:** dibujar a 720 cuesta 25 contra 35 ms, y el pipeline baja 127 → 74 ms (−42 %). Pero contra el PNG nativo sin pérdida, la nitidez baja de **SSIM 0,925 → 0,858 y PSNR 37,2 → 32,1 dB**: bordes de texto y líneas finas más blandos, y el subtítulo es lo que más se lee. **Master a 1080. 720 solo para borradores** (`QS='&rs=0.6667'`).
- **Capas horneadas** (`kit-visual/fx-rapido.js` y el foco en `enfoque.js`): tu `vignette()` repinta un gradiente fijo de 1720×2560 en cada fotograma. `vinetaRapida()` es la misma capa copiada: −1 a −3 ms, PSNR 55 dB contra la viva. El foco horneado ahorra ~5 ms.

**Orden de implementación (ganancia/riesgo):**
1. `capture-v2.mjs --workers=1`: **−30 %**, riesgo casi nulo (mismos bytes JPEG, mismo ffmpeg). Correr una vez el mismo video con los dos scripts y comparar `--check-md5`.
2. `--workers=auto`: **−50 %** cuando hay RAM. Riesgo: memoria; auto lo cubre.
3. `vinetaRapida()` en lugar de `vignette()`: −1 a −3 ms/fot. Riesgo bajo (diferencia invisible).
4. Probar `--transport=rgba` en tu VM con ffmpeg 8.1. Si gana, también mejora la calidad (una pérdida menos).
5. No hacer: PNG, captureStream, master a 720, WebCodecs (por ahora), más de 2 workers.

**Proyección para tu VM** (247 s hoy, si las proporciones se mantienen): ~173 s con 1 Chrome por POST y ~125 s con 2. Motion v2 suma ~+9,6 ms de dibujo en mi banco (×2,4 en tu VM ≈ +23 ms/fot ≈ +40 s por video). **Neto: aun con motion v2, el render queda por debajo de hoy.**

---

## 8 · Plan por semanas (con A/B y criterio)

| semana | qué entra | A/B | criterio para quedarse |
|---|---|---|---|
| 1 | `capture-v2.mjs` (workers=auto) + `vinetaRapida` | mismo video con capture.mjs y capture-v2: md5 por fotograma y tiempo | md5 igual y ≥25 % menos tiempo. Si falla algo, se vuelve a capture.mjs (archivo aparte) |
| 1 | `motion.js` (tokens) en 2 de los 3 videos del día | video con tokens contra la plantilla actual, tiras de 0,1 s | ninguna entrada > 0,5 s antes del primer payoff; `checkFirmas` sin alertas |
| 2 | **continuidad** (entrega/recibe, `sigue`) en todos los cortes donde el protagonista sigue | tiras de corte A/B; retención 0–21 s contra la semana anterior | protagonista ≤8 px de salto en cada corte con puente; sin FAIL en `checkContinuidad`; % visto ≥ la semana base (sin bajar en la zona 16–21 s) |
| 2 | `atraviesa` 1 vez por video (entrar al objeto) | con/sin en el mismo guion | el subtítulo no viaja sobre el protagonista (`checkViajeSubtitulo` limpio) |
| 3 | **foco por palabra** (mirada + luz; mano solo en la 1.ª mención) | con/sin foco en 2 videos del mismo día | foco llega ≤4 fotogramas tras la palabra; `checkFoco` limpio; render ≤ +10 % |
| 3 | impacto + temblor anclado en el payoff numérico | con/sin | máximo 1 cada 4 s (revisar en la tira); el subtítulo no tiembla |
| 4 | figura v2 (rig + manos + parpadeo) y materiales en props | prueba de transferencia en 3 temas distintos sin parches | cero código por escena para el personaje; identidad constante en todas las escenas |
| 4 | conteo/aguja/revelado/trazo/morph según el tema | — | cada skill usada ≤2 veces por video (anti-plantilla) |

Cada semana: tira densa de los cortes (`render.mjs sheet ... 0.0333`), veto de subtítulos y validadores de continuidad y foco **antes** de renderizar. Tu OK antes de publicar nada.

---

## Las 9 preguntas

1. **¿Qué hace que se sienta de estudio y no «dibujo por código»?** Que nada se mueva en línea recta ni con la misma curva, y que todo lo que se mueve tenga peso:
   - anticipación antes del gesto, rebote al llegar, cosas que siguen moviéndose cuando el cuerpo para (pelo, corbata);
   - arcos;
   - la mirada que llega antes que la mano;
   - cortes que la cámara esconde.

   El «código» se nota en la uniformidad (todo entra igual, todo dura 0,5 s, cortes con destello). Los tokens y la variación con semilla lo atacan de raíz.
2. **¿Cómo evitar que todas las escenas se muevan igual?**
   - Tres capas: el *tipo* de acción decide la curva; la *energía* de la escena escala duración, rebote y anticipación; la *semilla* (id de escena + elemento) varía ±9 % y ±18 %.
   - El escalonado de 55 ms rompe la simultaneidad.
   - `checkFirmas()` compara la firma de escenas seguidas (tipos, energía, dirección de entrada) y alerta si dos son gemelas.
   - El validador de continuidad alerta si más del 80 % de los cortes usan puente (también se vuelve tic).
3. **¿Match cut, morph o cámara que sigue?**
   - **Cámara que sigue** cuando el protagonista sigue siendo el mismo en la frase siguiente: la mayoría de los cortes, y la más barata.
   - **Match cut por objeto** cuando el mismo objeto cambia de contexto (corazón en el puño → corazón en la balanza).
   - **Morph** cuando el objeto *se convierte* en otro (gota → mapa).
   - **Atraviesa** para entrar a un objeto (1 vez por video, en un payoff).
   - **Corte seco** cuando cambia el tema: bien usado, también es ritmo.
4. **¿Qué combinación de foco?** En la primera mención: mirada + mano + luz + escala. En la repetición: mirada + luz. Con la cámara moviéndose: solo luz. La escala nunca va sobre el héroe. Cambios de foco a menos de 0,45 s marean (alerta), y la escala va en 1 palabra por frase.
5. **¿Qué le falta al héroe, en orden?**
   1. Pies plantados con peso.
   2. Mirada encadenada (ojos → cabeza → torso).
   3. Manos con pose (señalar y agarrar).
   4. Parpadeo irregular.
   5. Movimiento secundario de pelo y ropa.
   6. Materiales.

   Los 5 primeros ya están en `figura.js`, con el mismo costo que el héroe actual.
6. **¿Materiales sin assets?** Ruido de valor horneado una vez (256²), aplicado con `createPattern` y `setTransform` para que **se pegue al objeto** cuando se mueve (si no, parece un vidrio por delante). Arriba, una banda especular que se desliza (metal), o un brillo húmedo (agua, piel). Horneado = costo ~0 por fotograma.
7. **¿Dónde se va el tiempo y cuál es la mejor optimización?**
   - Dónde: 35 ms de dibujo, 25 ms de JPEG y **~48 ms de base64 por CDP**. x264 corre en paralelo.
   - La mejor: el fotograma por POST binario (−30 %, los mismos bytes). Le siguen 2 Chrome si hay RAM (−50 %).
8. **¿Qué NO tocar?**
   - Las reglas: estilos, voz frase por frase, subtítulo 1:1 y su veto, bucle sin transición, anti-pulso, tercio inferior vivo.
   - x264 veryfast CRF 18 (no es el cuello).
   - El master a 1080.
   - El grano fijo y el tinte.
   - `capture.mjs`: queda como respaldo.
   - La luz de la tanda 1: se queda como base.
9. **¿La UNA mejora de motion del mes?** **Continuidad por cámara (entrega/recibe con `sigue`).** Es lo que convierte 19 escenas en una pieza de 60 s, cuesta ~0 ms de render, y se valida sola (FAIL si falta la declaración). El foco por palabra va después, porque cuesta render y se aprecia mejor cuando los cortes ya no distraen.

---

## Archivos

- `kit-visual/motion.js`: tokens, curvas, energía, `timeline`, firmas anti-plantilla.
- `kit-visual/skills-motion.js`: impacto, temblor, conteo, odómetro, aguja, revelado, trazo, morph, versus, estela.
- `kit-visual/continuidad.js`: entrega/recibe, `sigue`/`atraviesa`, fondo del mundo, validadores.
- `kit-visual/enfoque.js`: foco por palabra, luz horneada, mirada, validadores.
- `kit-visual/figura.js`: rig, pieles Inside Out y Stick, manos, materiales, props.
- `kit-visual/fx-rapido.js`: viñeta horneada.
- `kit-visual/fx.js`, `fx-capas.js`, `caption-zone.js`: los tuyos, sin cambios (dependencias).
- `pipeline/capture-v2.mjs`: reemplazo del modo video de capture.mjs.
- `pipeline/bench-pipeline.mjs`: la auditoría.
- `banco-motion/`: el banco A/B (`render.mjs checks|frames|sheet|video|bench|diff`).
- `muestras/`: videos y tiras.
