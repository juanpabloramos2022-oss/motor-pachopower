# pachopower — plan de capas, tanda 1 (2026-12-18)

Respuesta al ZIP `pachopower-para-claude-code` (MENSAJE + kit-visual + investigación + nota del piloto + reglas, leído completo).
Código listo para adaptar: `kit-visual/fx-capas.js` (pieza aparte de `fx.js`: si algo falla, se deja de importar y el video sale igual que el piloto).
Banco de pruebas reproducible: `prueba-capas/` (`node prueba-capas/bench.mjs`), con la tira A/B `prueba-capas/ab-piloto-luz-particulas-foco-todo.jpg`.

> **Nota de honestidad sobre las mediciones.** Las medí en una VM en la nube de 4 CPU sin GPU (Chromium headless `--disable-gpu`, 1080×1920, salida JPEG q0.92 como `capture.mjs`), no en tu VM. La escena de prueba es más simple que una escena real del piloto (34 ms/fotograma contra unos 136 ms/fotograma que salen de 247 s ÷ 1821 fotogramas), así que **el valor útil es el costo que suma cada capa en ms**, no el porcentaje. El ruido entre corridas es de ±3 ms. pacho debe repetir `bench.mjs` en tu VM antes de dar nada por hecho.

---

## Veredicto (5 líneas)

1. Canvas 2D por CPU puede llegar a **motion design 2D de estudio**: formas planas iluminadas, aire con profundidad, partículas, cámara con intención y personaje que actúa. Ese es el nivel «explainer premium», no Pixar.
2. Hoy el techo no es el motor: la luz no es coherente, el aire está vacío, todas las escenas usan la misma cámara y al personaje le falta mirada. Todo eso se arregla en 2D.
3. El techo real: no hay luz por píxel ni 3D real, y no se puede desenfocar, distorsionar o refractar a pantalla completa en cada fotograma, ni simular fluidos densos. Sin GPU eso cuesta 10-20 veces más.
4. Las 5 capas de abajo suman, según lo medido, unos +30-40 s a los 247 s del master (+12-16 %, estimado), siempre que el foco falso se use solo donde se declara.
5. A partir de ahí, lo que limita la calidad es el tiempo de autoría por video y la biblioteca de piezas, no el render.

---

## Q1 · ¿Qué le falta para que se lea «premium» y no «dibujo por código»? (con nuestro kit)

| Lo que delata «código» | Dónde está en el kit | Capa que lo arregla |
|---|---|---|
| **La luz no es coherente.** `shadeVolume` siempre pone el brillo arriba a la izquierda aunque la luz esté a la derecha (la luna de 0:49) o dentro del cuerpo (el corazón). `contactShadow` no sabe dónde está la luz. Los `glow` son manchas sueltas que no tocan nada. | `fx.js` `shadeVolume` (offset fijo −0.38/−0.42), `contactShadow`, `glow` | **1 · Luz única que reacciona** |
| **No hay borde de luz (rim).** Es la señal número uno del 2D premium: una línea clara del lado de la luz separa al personaje del fondo. | no existe | **1** |
| **El aire está vacío.** Hay parallax de 3 capas, pero entre ellas no hay nada: ni motas, ni neblina, ni bokeh. | `layer()` solo mueve | **2 · Partículas** + **3 · Foco y aire** |
| **Todas las escenas usan la misma cámara.** `main.js`: punch 8 % + drift 6 % en todas. Se siente plantilla, y el foco nunca cambia. | `main-fx-template.js` l.21-31 | **4 · Cámara con intención** |
| **Muñeco que no mira.** Los ojos no siguen al dato. Además `blink()` es periódico exacto: 17 parpadeos al compás en 60 s, y eso se nota sin saber por qué. | `fx.js` `blink` | **5 · Actuación viva** |
| **Los movimientos rápidos se ven a saltos.** A 30 fps, un objeto veloz aparece en posiciones sueltas, como estroboscopio. | no existe | **5** (estela/smear) |
| Superficies lisas: el grano es global, no del material. | `grain` | tanda 2 (Q6) |

---

## Las 5 capas, ordenadas por impacto visual / costo

Costo medido en el banco (ms por fotograma sobre la base de 34 ms):

| Capa | ms extra | Pre-render | Riesgo |
|---|---|---|---|
| 1 · Luz única + rim + rebote | **+8 a +11** | sprite de glow una vez, rim vectorial por fotograma | bajo |
| 2 · Partículas (90 motas + 14 bokeh + estallido) | **+2 a +7** | sprites una vez, dibujo por fotograma | bajo |
| 3 · Foco falso que viaja (2 capas) | **+24 a +27** | 2 versiones por capa, una vez | medio (memoria/tiempo) |
| 4 · Cámara con intención | **~0 a +2** | nada (solo transformaciones) | bajo-medio (mareo) |
| 5 · Actuación (mirada, IK, peso, estela) | **~0 a +2** (la estela solo cuesta en fotogramas rápidos) | nada | bajo |
| Todas juntas | +31 | — | — |

Determinismo verificado: el mismo `t` con todas las capas da **bytes idénticos** del JPEG, aunque antes se renderice otro `t` (`bench.mjs`, línea final).

---

### CAPA 1 · Luz única de escena que reacciona  ⭐ la que recomiendo este mes

**1. Qué ve el espectador.** El corazón ilumina el pecho por dentro cuando late. La ventana o la luna dibuja una línea clara en el borde del personaje, del lado correcto. El brillo de los órganos mira hacia la luz y la sombra en el suelo cae al lado contrario. No sabrá explicar por qué, pero el personaje deja de verse «pegado» sobre el fondo y pasa a estar dentro de un lugar con luz.

**2. Cómo se implementa.** Cada escena declara 1 o 2 luces (`makeLight`) y todas las piezas consultan la misma fuente:

```js
import { makeLight, lightGlow, rimLight, bounceLight, shadeVolumeL, shadowOffset } from './core/fx-capas.js';
// shots.js, por escena
const key   = makeLight({ x: 980, y: 120, color: '#BFE3FF', radius: 1900, base: 0.85 });        // ventana/luna
const heart = makeLight({ x: 560, y: 980, color: '#FF8A6B', radius: 720, base: 0.75,
                          pulse: t => 0.45 + 0.55 * beat(t) });                                    // el latido SOLO modula la luz
// dentro de draw(lt):
bodyFill();
bounceLight(bodyPath, heart, t, 0.5);                          // el pecho recibe la luz del corazón (pulso completo: es superficie)
rimLight(bodyPath, 540, 1080, 420, key, t, { hero: true });    // borde del héroe con luz SUAVIZADA (anti-pulso)
headFill(); rimLight(headPath, 540, 560, 150, key, t, { hero: true });
heartFill(); shadeVolumeL(heartPath, 560, 980, 150, heart, t); // volumen que mira a la luz real
contactShadow(x + shadowOffset(key, x, y, w), y, w);           // la sombra huye de la luz
lightGlow(heart, t, 0.9, 0.7);                                 // resplandor con sprite pre-renderizado
```

- **Regla anti-pulso integrada:** `L.smooth(t)` promedia la luz en 0,6 s. Sobre el contorno del héroe se usa esa versión (`hero:true`): el borde «respira» con la luz y no vibra al ritmo del latido. El pulso completo solo toca superficies y el propio corazón. El transform del héroe no se toca nunca.
- **Guardia contra errores:** si la fuente está DENTRO de la forma (el corazón dentro del pecho), `rimLight` no dibuja nada. En el banco vi que eso dejaba un aro falso en el cuello. Ahí va `bounceLight`.
- **Regla de uso (vista en el banco):** el rim de cada parte va **justo después de su relleno y antes de la parte que la tapa**. Si el rim del cuerpo se dibuja después de la cabeza, aparece una línea sobre la base de la cabeza.

**3. Costo y riesgo.** +8 a +11 ms/fotograma (gradiente lineal + clip + stroke por forma, y un `drawImage` en modo screen del sprite de glow). En tu master, si va en todo el video: unos +15-20 s (estimado). Riesgo bajo: es una pieza aparte y no cambia `fx.js`.

**4. Cuándo se apaga sola.** Cuando la intensidad en la forma es < 0,02 (lejos de la luz), cuando la fuente está dentro de la forma, y en escenas de dato plano (cifra, mapa, `dataBox`), donde no se declara luz porque un borde de luz en un número se lee como error.

**5. Prueba A/B contra el piloto.** Fotogramas **0:11** (dentro del pecho), **0:33** (contracción) y **0:49** (noche con luna). Hay que mirar 3 cosas: ¿el borde claro está del lado de la luna? ¿El pecho se aclara en el pico del latido y se oscurece entre latidos? ¿El contorno del héroe se queda quieto en una ráfaga de 0,70/0,86/1,10 s (la misma prueba de la v2)? Si las tres dicen sí, sube la calidad.

---

### CAPA 2 · Partículas deterministas (polvo, chispas, burbujas, estrellas, bokeh)

**1. Qué ve el espectador.** Motas de polvo que solo brillan dentro del haz de luz, chispas que saltan del corazón en el latido fuerte, burbujas de oxígeno que suben en la autopista de 0:45, y discos de bokeh grandes y borrosos delante de la cámara. El aire entre las capas deja de estar vacío y la escena gana profundidad «de lente».

**2. Cómo se implementa (respuesta a Q2).** Sin estado y sin simular: la posición de cada partícula es una **función cerrada de (i, t)**. Cuando muere, renace en otro sitio porque su semilla incluye el número de ciclo (`cyc`). Los sprites (mota, bokeh, chispa, burbuja) se dibujan una sola vez por color en un canvas de 64-128 px. Por fotograma solo hay un `drawImage` por partícula.

```js
import { particles, burst } from './core/fx-capas.js';
// polvo que solo se ve dentro de la luz (light: heart)
particles(t, { n: 90, seed: 4, shape: 'dot', color: '#FFD9C8', size: [9, 22], alpha: 0.8, light: heart, vy: -22 });
// bokeh cercano: pocos, grandes, tenues (dentro de layer(1.1, cam, ...) para que corra con parallax)
particles(t, { n: 14, seed: 9, shape: 'bokeh', color: '#FFB49A', size: [90, 180], alpha: 0.22, vy: -40, wobble: 30 });
// estallido anclado a la palabra (Wd('late')) o al pico del latido: con arrastre de forma cerrada
burst(t, tImpacto, { x: 560, y: 980, n: 22, shape: 'spark', color: '#FFE45C' });
// estrellas: shape 'dot', vy 0, twinkle 0.6 · burbujas: shape 'bubble', vy -120, wobble 18
```

- La semilla fija (`seed`) va por escena: el mismo video siempre da las mismas partículas, así que la hoja de fotogramas sigue siendo exactamente el video.
- El estallido usa `x = x0 + v·(1−e^(−k·edad))/k`, que es el arrastre resuelto sin integrar paso a paso. Antes de `t0` no dibuja nada.

**3. Costo y riesgo.** +2 a +7 ms con ~104 sprites + estallido. Escala lineal: a partir de ~300 partículas en pantalla empieza a notarse. Tope recomendado: **≤150 por escena**. Riesgo bajo. Ojo con el bitrate: muchas motas pequeñas y cambiantes cuestan bits igual que el grano animado, así que hay que medir el tamaño del master igual que se midió el grano (157 MB).

**4. Cuándo se apaga sola.** Las motas con `light` se apagan solas fuera de la luz. Además: **0 partículas dentro de la caja del subtítulo y del `hero`** (añadir esas cajas como exclusión es una línea si hace falta). Fuera también en escenas de cifra o mapa, donde distraen del dato, y en la costura del bucle (el último y el primer fotograma deben coincidir: hay que usar la misma semilla y el mismo `t` relativo, o ninguna partícula en el fotograma 0).

**5. Prueba A/B.** **0:11** (polvo en el pecho), **0:33** (estallido del latido) y **0:45** (burbujas). Hay que verlo en el celular, en el liviano 720p **recomprimido** como en la plataforma. Sube la calidad si las motas se distinguen sin parecer suciedad de la pantalla y el bokeh se lee como «más cerca que el héroe». Si en el celular se ven como píxeles sucios, se suben a 12-26 px o se quitan.

---

### CAPA 3 · Foco falso y aire con profundidad (neblina + rack focus)

**1. Qué ve el espectador.** El fondo lejano se ve más claro y del color del aire, como un paisaje con distancia real. En escenas clave, el foco «viaja»: primero está nítido el fondo (el contexto) y luego el foco pasa al héroe, que se vuelve nítido mientras el fondo se desenfoca, como en el cine.

**2. Cómo se implementa.** Cada capa estática se pre-renderiza **dos veces**, una nítida y otra desenfocada (con `ctx.filter` blur **una sola vez**), con la neblina ya horneada (`haze`). Por fotograma se mezclan las dos con alfa. Para una capa animada (el héroe) se dibuja a baja resolución y se reescala (`softDraw`), sin `filter` por fotograma.

```js
import { depthLayer, drawDepthLayer, defocus, focusAt, softDraw, useSetCtx } from './core/fx-capas.js';
useSetCtx(setCtx);                                              // una vez en main.js (softDraw redirige el ctx compartido)
const bg  = depthLayer('pecho-fondo', drawFondo, { blur: 18, haze: ['#3A1440', 0.25] });
const mid = depthLayer('pecho-medio', drawMedio, { blur: 14 });
const fd  = focusAt(lt, [[0, 0.25], [1.4, 0.25], [2.2, 1]]);    // foco: fondo → héroe (depth 0.25 → 1)
layer(0.25, cam, () => drawDepthLayer(bg, defocus(0.25, fd)));
layer(0.65, cam, () => drawDepthLayer(mid, defocus(0.65, fd)));
layer(1.0,  cam, () => softDraw(defocus(1, fd) * 0.8, () => hero(lt)));
```

**3. Costo y riesgo (el más caro, medido).** Foco que viaja con 2 capas: **+24 a +27 ms** (+75 % en el banco). Foco fijo pero con capas separadas: +18 ms. Por eso la regla es: **capas separadas solo en las escenas que declaran `focus:`**. En el resto se hornea todo en un solo `prerender` (blur fijo + neblina), como hoy, y el costo es cero. Memoria: cada capa ocupa 2 × 1720×2560×4 B ≈ 35 MB. Con 2-3 escenas de foco por video son ~200 MB, que caben de sobra en 7,8 GiB. Riesgo medio: es la única capa que puede subir el tiempo de render de forma visible si se abusa.

**4. Cuándo se apaga sola.** `drawDepthLayer` no dibuja la versión borrosa si `f<0.02`, ni la nítida si `f>0.98`. `softDraw` no hace nada con `amount<0.05`. Regla de autoría: **nunca desenfocar al héroe mientras habla en primer plano** (la boca es parte del mensaje), ni el `dataBox` mientras se dice el dato.

**5. Prueba A/B.** **0:11** y **0:21** (tinas). Hay que comparar el piloto (blur fijo) con el foco que viaja en una ráfaga de 0,2 s durante el cambio. Sube la calidad si el cambio de foco guía el ojo al dato justo cuando se nombra. Si nadie lo nota en el celular, no vale sus +25 ms: se queda solo la neblina horneada, que es gratis.

---

### CAPA 4 · Cámara con intención declarada por escena (respuesta a Q4)

**1. Qué ve el espectador.** Cada escena se mueve por un motivo. Se acerca al detalle (*push*), se aleja para revelar la escala en el payoff (*pull*), viaja de un dato a otro (*pan/tilt*), acompaña al héroe que corre (*track*), se queda quieta un instante antes del remate (*hold*) y da un golpe corto cuando algo choca (*shake* anclado a la palabra). Se deja de sentir que todas las escenas «respiran igual».

**2. Cómo se implementa.** Campo opcional `camMove` por escena. Sin `camMove`, `main.js` sigue con punch + drift como hoy (compatibilidad total).

```js
// shots.js
{ at: Wd('cien mil'), camMove: { type: 'pull', amt: 0.09, hold: 0.4,
    shakes: [{ at: 1.05, amp: 9, dur: 0.28 }] },  draw: (lt, d, t, cam) => ... }
// main.js → drawShot(): reemplaza punch/drift SOLO si la escena trae camMove
import { camAt, applyCam } from './core/fx-capas.js';
if (s2.camMove) {
  const cam = camAt(lt2, d2, s2.camMove);
  ctx.save(); applyCam(cam, ...(s2.cam || [540, 900])); s2.draw(lt2, d2, t2, cam); ctx.restore();
} else { /* punch + drift de siempre */ }
```

- **Dolly de verdad:** `type:'dolly'` no hace zoom global; la escena pasa `cam` a `layer()` de `fx.js` y cada capa crece según su profundidad. Eso es el parallax de cámara que mueve el fondo menos que el frente, y vende profundidad mejor que un zoom.
- **Shake determinista:** `shakeAt()` suma 3 senos de frecuencias que no son múltiplos entre sí, con fase sembrada y envolvente de ataque rápido y caída cuadrática. Siempre sale igual y no parece «vibración de máquina».
- **El subtítulo nunca tiembla:** ya se dibuja fuera del transform de cámara (`drawCaption` va después del `restore`). Hay que mantenerlo así.

**Reglas anti-mareo y anti-plantilla (para el validador):**
- Shake: ≤12 px, ≤0,5°, ≤0,3 s, **solo en palabras de impacto**, mínimo 3 s entre dos shakes, nunca dentro de una transición ni en el fotograma 0.
- Zoom total por escena ≤10 %. Rotación solo en shake.
- **Nunca el mismo `type` 3 escenas seguidas** y ≤40 % de escenas con el mismo tipo: es la misma lógica anti-plantilla que ya usan para los arcos de guion.
- Asignación por intención: detalle → push, revelación/payoff → pull, recorrido → pan/track, tensión antes del remate → hold, choque → shake.

**3. Costo y riesgo.** ~0 a +2 ms (solo transformaciones). Riesgo bajo-medio: no rompe nada, pero un shake mal puesto marea. Por eso va con límites duros.

**4. Cuándo se apaga sola.** El shake está fuera de su ventana y devuelve 0. Sin `camMove` todo queda como hoy. En la costura del bucle, la última escena termina con la cámara en reposo (`hold`) para que el último fotograma coincida con el primero.

**5. Prueba A/B.** La hoja completa del piloto contra la misma hoja con `camMove` en 6 escenas. Hay que buscar que ninguna pareja de escenas seguidas se mueva igual y mirar la ráfaga del shake (3 fotogramas alrededor de la palabra). Sube la calidad si el payoff con *pull* se siente más grande que en el piloto. Si en el celular alguien siente mareo, se baja la amplitud antes de quitar la capa.

---

### CAPA 5 · Actuación viva: mirada en cadena, manos que señalan, peso, estela (respuesta a Q5)

**1. Qué ve el espectador.** El personaje **mira el dato** cuando aparece: primero los ojos, un instante después la cabeza y al final el cuerpo. Parpadea cuando cambia de mirada, como hacemos las personas. Señala con la mano echándola un poco atrás antes de disparar el gesto, que pasa de largo y se asienta. Al caer de un salto se hunde y rebota amortiguado. Lo que se mueve muy rápido deja una estela corta en vez de verse a saltos.

**2. Cómo se implementa.**

```js
import { gaze, blinkNatural, ik2, pointPath, settle, smear } from './core/fx-capas.js';
// mirada en cadena hacia el dato (target puede cambiar con las palabras: Wd('corazón') → otro punto)
const g = gaze(t, tt => tt < Wd('reloj') ? [560, 980] : [820, 420], [540, 540]);
man({ pupil: [g.px * 13, g.py * 13], headRot: g.headRot, lean: g.lean,
      eyes: blinkNatural(t, 2, [Wd('reloj')]) ? 'closed' : 'open' });   // parpadeo irregular + al cambiar mirada
// mano que señala con anticipación y llega EXACTA al objeto (IK 2 huesos)
const [hx, hy] = pointPath(seg(lt, 0.3, 0.9), [470, 1150], [820, 420]);
const arm = ik2(470, 860, hx, hy, 170, 160, -1);                      // → arm.a1/a2 o arm.ex/ey/hx/hy para limb()
// peso al aterrizar: squash amortiguado desde tLand (con act() de fx.js)
act(x, piesY, jumpPose(p).squash + settle(t, tLand), drawHero);
// estela solo cuando la velocidad supera 1400 px/s
smear(t, tt => trayectoria(tt), (x, y) => drawPelota(x, y));
```

- **Regla anti-pulso:** todo sale de la línea de tiempo del héroe (palabras, objetivos, su propio salto). Ninguna de estas funciones recibe `beat(t)`.
- `blinkNatural` reemplaza al `blink` periódico: intervalos sembrados de 2,2-5,2 s más un parpadeo en cada cambio de mirada. Sigue siendo determinista (lista precalculada por semilla).

**3. Costo y riesgo.** ~0 a +2 ms. La estela cuesta hasta 3 dibujos extra del objeto, **solo** en los fotogramas rápidos. Riesgo bajo, pero hace falta exponer `pupil/headRot/lean` en `man()` y `person()` de cada kit (un cambio de API pequeño en `kit.js`).

**4. Cuándo se apaga sola.** La estela no dibuja nada bajo 1400 px/s. Si no hay `target`, la mirada vuelve al frente. **El IK se apaga si la mano tendría que cruzar la cara o el `dataBox`**: en ese caso se cambia de mano (`bend`) o el gesto se hace con la mirada sola.

**5. Prueba A/B.** **0:00-0:04** (héroe hablando) y **0:24** (foco teatral), a velocidad real y en ráfaga cuando aparece el dato. Sube la calidad si los ojos llegan al dato antes que la cabeza, la mano toca el objeto sin quedarse corta ni atravesarlo, y en 60 s no se adivina el ritmo del parpadeo.

---

## Respuestas cortas a las demás preguntas

**Q3 · Luz que reacciona sin costo prohibitivo.** Es la Capa 1: una fuente por escena, con el glow como sprite pre-renderizado escalado. La intensidad es `pulse(t)`, una función pura, y la caída por distancia es un cálculo, no un píxel. El rebote es el mismo sprite recortado a la superficie. No hay luz por píxel: son 1-3 operaciones vectoriales por forma. Medido: +8 a +11 ms.

**Q6 · Texturas y materiales sin assets (tanda 2, no primera).** Ruido procedural (value noise/fBm) generado **una vez** por material en un tile de 256-512 px y aplicado con `createPattern` + `clip` a la forma, en modo multiply u overlay. El truco que lo hace creíble es `pattern.setTransform(DOMMatrix)` con el transform del objeto: así la textura **viaja pegada a él** en vez de «nadar» debajo.
- **Piel:** manchas suaves de baja frecuencia, un borde rojizo interior (falso subsurface) y nada de poros a este tamaño.
- **Metal:** ruido estirado en una dirección y una **banda especular de bordes duros** que se mueve con la luz de la Capa 1. Ahí está el 80 % del efecto «metal».
- **Agua:** dos capas del mismo tile de cáusticas desplazándose a velocidades distintas en screen. Parece animado y cuesta 2 fills.
- **Piedra:** fBm + grietas trazadas con semilla.

Costo: un fill con patrón cuesta casi lo mismo que un fill normal. Va después de las 5 porque se nota menos en un celular que la luz o la cámara.

**Q7 · Transiciones nuevas que no se sientan plantilla.** La clave no es inventar más formas, sino **elegir la transición por la relación entre las dos escenas** y dejar más cortes secos (el corte es bueno):
- **Match cut:** el objeto de una escena ocupa la misma posición que el de la siguiente (corazón → reloj en el mismo sitio). Es la que más sube la calidad y cuesta 0. Se diseña en la composición, no en el código.
- **Iris desde el objeto real:** que `cx/cy` del `circle` salga del `hero` de la escena y no del centro fijo. El anillo debe usar el color de la luz de la escena, no `C.yellow` fijo, que hoy repite la firma en todos los videos.
- **Destello de la luz protagonista:** la luz de la Capa 1 sube a tope y blanquea la escena, y la siguiente nace de ese brillo. Vale para cambios de tiempo.
- **Barrido rápido (whip pan):** las dos escenas se desplazan lateralmente con `smear` (Capa 5) en 0,25 s. Vale para cambios de tema.
- **Atravesar el objeto:** zoom dentro del objeto hasta que su interior es el fondo de la siguiente escena.
- Reglas: el mismo tipo nunca dos veces seguidas, ≤40 % de los cortes con transición, y la costura del bucle sin transición (ya es regla).

**Q8 · Color y grade.** Tres cosas, por orden de valor:
1. **Hora del día coherente:** un «guion de color» por video. 4-5 presets de `atmosphere()` + luz principal (amanecer, día, foco teatral, noche, interior del cuerpo), declarados por escena y compartidos entre temas. Unifica el canal sin repetir mundos.
2. **Recorte suave de saturación** en el encode, para que los rojos intensos (corazón, sangre) no se quemen en celulares con modo «vívido». Se puede hacer con una LUT `.cube` **generada por código propio** (un script Python que escribe la tabla: curva en S leve, recorte suave de croma y tonos de piel protegidos), así que no hay licencia que verificar.
3. El `eq` actual se queda. Honestidad: una LUT completa solo vale si se quiere un look concreto. Para «unificar» basta con el punto 1 y el recorte de saturación. Una LUT añade ~30-60 s de encode (estimación de la investigación, sin medir aquí). Ojo: el grade del encode también cambia el amarillo y el cian de los subtítulos, así que hay que revisar el contraste del texto tras el grade.

**Q9 · Qué NO tocar.**
- `draw(t)` puro, la captura fotograma a fotograma y la tubería a ffmpeg. Son la base de 3 videos al día y del QA por hoja.
- `caption-zone.js` + veto `check-captions.mjs`: recién estrenados y funcionando. Las capas nuevas **no** se dibujan encima del subtítulo (el subtítulo sigue siendo lo último).
- El pipeline voz 3 → `amp.json` → `talkMouth`.
- El grano **fijo** (el animado ya costó 157 MB).
- La regla anti-pulso y la costura del bucle sin transición.
- Nada de `ctx.filter` ni `shadowBlur` **por fotograma** sobre formas grandes: por CPU es lo más caro que existe en Canvas 2D. Todo el blur se paga una vez.
- El JPEG intermedio (q0.92) **no se toca en esta tanda**. Más gradientes y glows pueden hacer visible el banding, así que si aparece se prueba PNG en gimnasio, aparte, sin mezclarlo con estas capas.

**Q10 · Si solo pudiera dejar UNA capa este mes: la Capa 1, luz única que reacciona.** Se ve en **todos los fotogramas de todos los temas** (cuerpo, animales, espacio, historia), cuesta +8-11 ms y es la base de las demás: las motas brillan dentro de la luz, el metal brilla con la luz, la transición de destello usa la luz. Y es exactamente lo que separa «dibujo plano» de «mundo iluminado». Las partículas se notan mucho, pero sin luz coherente parecen pegatinas.

---

## Salto de arquitectura (aparte, para que no sea humo)

- **WebGL / shaders (luz por píxel, bloom real, distorsión, refracción):** sin GPU corre en SwiftShader. La investigación previa citó ~20 veces más lento que una GPU integrada modesta, con los 4 núcleos saturados, y Canvas 2D ~4 veces más rápido en la misma escena. Para este canal **no vale la pena**: bloom, rim y glow se logran con las Capas 1-3 por una fracción del costo. Solo tendría sentido con una GPU real en la máquina de render, y aun así cambiaría la captura y el QA.
- **Desenfoque o distorsión real por fotograma a pantalla completa** (`ctx.filter` animado, `feTurbulence`): ~539 ms/fotograma según la investigación. Es humo para 3 videos al día. La Capa 3 da el 90 % del efecto con pre-render.
- **Motion blur por mezcla de fotogramas (ffmpeg `tmix`) o interpolación (`minterpolate`):** se descarta. La estela de la Capa 5 es más barata y se controla por objeto.

---

## Orden de implementación semana a semana

Todo en gimnasio (copia del proyecto del piloto). Producción sigue igual hasta tu OK por capa. Cada semana entrega: liviano 720p + hoja + ráfaga + tiempo de render medido contra 247 s.

| Semana | Qué hace pacho | Prueba A/B | Aprueba si… |
|---|---|---|---|
| **1** (18-24 dic) | Copiar `fx-capas.js`, correr `bench.mjs` en tu VM. **Capa 1** en el piloto: 2 luces por escena, rim, rebote, `shadeVolumeL`, sombra que huye. | 0:11 / 0:33 / 0:49 piloto contra capa 1. Ráfaga 0,70/0,86/1,10 s: contorno estable (anti-pulso). | El borde de luz está del lado correcto, el pecho late con luz, el héroe no vibra y el render sube ≤ +25 s. |
| **2** (25-31 dic) | **Prueba de transferencia de la Capa 1** en un tema distinto con Stick Story (ej. noche/linterna) **sin parches de escena**. **Capa 5**: `gaze` + `blinkNatural` (exponer `pupil/headRot/lean` en `man()`/`person()`). | 0:00-0:04 y 0:24 a velocidad real. Hoja del tema nuevo. | La luz funciona en Stick Story solo con `makeLight`, la mirada llega al dato antes que la cabeza y no se adivina el ritmo del parpadeo. |
| **3** (1-7 ene) | **Capa 2** partículas (polvo en luz, estallido en la palabra de impacto, bokeh) + medición del tamaño del master. **Capa 4** `camMove` en 6 escenas + regla «no 3 iguales seguidas» en el validador. | 0:11 / 0:33 / 0:45 recomprimido en el celular. Hoja completa: ¿hay 2 escenas seguidas que se muevan igual? | Las motas no parecen suciedad, el master no se dispara de MB (comparar con 41 MB), el payoff con *pull* se siente más grande y nadie se marea. |
| **4** (8-14 ene) | **Capa 3** solo en 1-2 escenas por video (rack focus) + neblina horneada en el resto. IK `pointPath` + `settle` + `smear` donde haya gesto o salto. Video completo nuevo con las 5 capas. | Piloto contra video nuevo, hoja lado a lado + tiempo total de render. | El salto se ve en el celular, el render sube ≤ +40 s sobre 247 s y pasa el veto de subtítulos sin cambios. |

Después (tanda 2, solo si la 1 queda aprobada): materiales (Q6), transiciones por relación (Q7), guion de color (Q8).

---

## Archivos de esta entrega

- `kit-visual/fx-capas.js`: las 5 capas, solo depende de `lib.js`. `softDraw` necesita `useSetCtx(setCtx)` una vez al arrancar.
- `prueba-capas/`: banco de pruebas (`lib.js` es un **stub** que imita al real; en el proyecto se usa el `lib.js` del motor).
  - `node prueba-capas/bench.mjs [fotogramas]` → ms/fotograma por variante + JPEG en `prueba-capas/out/` + verificación de determinismo.
  - `ab-piloto-luz-particulas-foco-todo.jpg`: de izquierda a derecha piloto, +luz, +partículas, +foco, todo, en t=0,8 s (pico del latido).
- Nada publicado, nada subido a redes. $0.
