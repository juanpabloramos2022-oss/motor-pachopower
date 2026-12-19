# Asesoría 19-dic y plan v7 «plano-historia»

## Contexto

Pablo pidió asesoría de todo el sistema, no otra tanda de retoques: siente que los videos quedan incompletos y que el avance es pequeño. Miré las 3 referencias cuadro a cuadro, la muestra del corazón, las hojas v6 y el código del motor y de las puertas. Conclusión: el techo no está en el pulido de v6 sino en su **puesta en escena** (presentador + escenario fijo + icono) y en que **nada obliga a que lo dicho se vea**. El plan construye un camino v7 opcional, con v5 y v6 intactos, en rama sombra y sin merge.

**Decisiones de Pablo ya cerradas (19-dic):**
1. Duración escalonada. El salto es doble: estructura y densidad como las referencias **y** calidad visual por encima de v6 en cada fotograma (luz, materia, profundidad, cámara, actuación, dato físico, números animados). Las referencias son vara de estructura, no de imagen.
2. Etiquetas + subtítulo compacto. El subtítulo sigue verbatim, legible en celular y no tapa protagonista ni dato. La etiqueta nombra la idea clave, no repite el subtítulo.
3. Efectos + cama por código. La voz manda siempre. Volumen cercano a las referencias sin saturar.
4. 3 al día, todos v7, producción desde la noche anterior, puerta completa y revisión plano por plano.
5. **Tomas cortas de Three.js dentro del video 2D** (6 a 10 s: dron, mapa 3D, plano monumental). Costo medido por Muse en la VM sin GPU: ~850 ms por fotograma a 720×1280 con sombras. Un video completo en 3D no aguanta 3 diarios; como ingrediente estrella sí. El mensaje llegó cortado en «el 3D entra donde…»; lo leo como «donde se lo gana, no de relleno».

---

## 0. Qué faltó

**Crítico (limita lo que puedo afirmar):**
- **Retención real.** No hay ningún dato de vistas, retención ni seguidores en el repo. La zona de fuga 16–21 s sale de 2 videos con proxy (`cuentas/NOTA-DECISIONES.md:43`). El Metricool de esta sesión solo tiene otra marca, no este canal. Todo lo que diga sobre retención es hipótesis.
- **No puedo oír.** Medí volumen y silencios, pero no distingo música de efectos ni juzgo la energía de VOZ-3.
- **Tiempos por palabra de la voz real.** Sin `words.json`, `preparar.mjs` reparte las palabras por sílabas (`cuentas/cuentas.mjs:68`). La palabra clave puede caer corrida; es candidato a explicar la actuación floja de L10 con voz real. No sé si Muse lo genera.
- **La prueba de Three.js de Muse.** No tengo la escena, la versión de three, los flags de Chrome con que WebGL corrió sin GPU, ni el costo a 1080×1920. El costo master de este plan es una estimación por píxeles (×2,25).
- **Las puertas de la VM.** `puerta-entrega.py`, `render-slot.sh`, `sonido/mezcla.py` y `build_audio.py` no están en el repo. No sé qué mide la puerta final.
- **Los prompts de los agentes** (guionista, productores, jueces). En el repo solo está `.claude/settings.json`.

**No crítico:** los MP4 v6 completos con voz real; transcripción de las referencias; cuánto tarda hoy un agente en escribir un archivo de escenas; qué fps sirve cada red tras recodificar.

**Lo que no se tuvo en cuenta:**
- El experimento registrado «hoy vs cuentas» arranca el 22-dic con variable única (`cuentas/EXPERIMENTO.md`). Pasar todo a v7 lo corta y deja la comparación v6→v7 como antes/después, sin control.
- La imagen también es un dato: lo que se dibuje como hecho debe estar en las fuentes.
- El repo ya tiene cuatro cajas de herramientas que v6 no usa (ver §1.5).
- «Tall Tale 3D» está descartado como estilo. Las tomas 3D no lo reviven: son un ingrediente dentro de Stick e Inside Out, con su identidad.

**Puedo diagnosticar con evidencia:** puesta en escena, densidad, completitud, audio medido, debilidad de las puertas, límites del código. **Queda como hipótesis:** que v7 retenga más, la duración ideal, el efecto de la música y del 3D.

---

## 1. Diagnóstico

### 1.1 El techo es la puesta en escena
| Medido igual en todos (ffmpeg, 2 fps, escena > 0,12) | Ref 1 | Ref 2 | Ref 3 | Sullivan v5 | Mañana v5 | Corazón v6 |
|---|---|---|---|---|---|---|
| Cambio de plano cada | 2,3 s | 1,9 s | 3,6 s | 4,5 s | 6,4 s | 3,9 s |
| Fondos distintos (mirado) | ~9 en 24 s | ~12 en 24 s | 2 en 24 s, un evento por segundo | 2 en 58 s (v6) | 3 en 57 s (v6) | 1 en 15 s |

- Referencias: lo que la voz dice **es** la imagen, a pantalla completa. No hay presentador; los personajes son los de la historia.
- Nosotros: un presentador a un tercio, el mismo escenario y un icono al lado. El 40 % inferior del cuadro es piso vacío.
- En la hoja de Sullivan v6 el rayo-hilo mide unos 20 px en un cuadro de 270.

### 1.2 Nada obliga a que lo dicho se vea
- El guion no tiene ningún campo que declare qué debe verse. Solo `hace`, `hilo` y la palabra clave.
- Sullivan v6: de 13 cosas concretas que nombra el guion se dibujan unas 4 (conteo mío sobre guion y hoja). No se ven «Roy Sullivan», «guardián», «Virginia», «Guinness», «1942», «1977», «treinta y cinco años» ni «mito».
- `core/dato-fisico.js:3` prohíbe texto en escena: por eso los números salían como puntos. La muestra del corazón lo corrigió a mano.

### 1.3 Las puertas miden lo declarado, no lo que se ve
- Muestra del corazón: el contador tapa el brazo del héroe a los 2,2 s y la cabeza a los 14,4 s, y la puerta dio PASS. La escena declara la caja `DW` (x 560–830) y dibuja en `NUM` (x 300–860).
- La actuación se mide como energía de pose calculada, no con píxeles (`hoja.mjs:25-28`). Solo `medir.mjs` lee el MP4.

### 1.4 El contrato v6 impide la densidad por regla
`core/plano.js`: tope de 3 planos monumental o sin héroe (`:40`), cortes separados (`:51`), zoom 0,96–1,08 (`:61`), subtítulo de 132 px alternando (`:44`). El libro de cuentas falla por encima de 75 s (`cuentas.mjs:96`). Son decisiones, no límites técnicos.

### 1.5 Hay herramientas hechas que v6 no usa
- `core/actuacion.js` (373 líneas): director de actuación con emoción, mirada, manos y timing por palabra.
- `kit-visual/skills-motion.js`: `conteo`, `odometro`, `aguja`, `impacto`, `revelado`, `trazo`, `versus`.
- `kit-visual/fx-capas.js`: `rimLight`, `bounceLight`, `shadowOffset`, `particles`, `defocus`.
- `kit-visual/enfoque.js`: foco por palabra.
- Catálogo: `animales.js`, `cuerpo.js`, `espacio.js`, `historia.js`, `objetos.js`, `kit-stick.js` (unas 60 piezas y 21 fondos).
- 19 acciones de cuerpo en `core/acciones.js`.

### 1.6 Sonido
| | Ref 1 | Ref 2 | Ref 3 | Corazón v6 | Sullivan | Mañana |
|---|---|---|---|---|---|---|
| Volumen integrado (LUFS) | −8,3 | −8,4 | −8,3 | −16,0 | −16,4 | −16,7 |
| Silencios > 0,25 s | 0 | 1 | 1 | 1 en 15 s | — | — |

Las referencias llevan cama continua. Nuestra mezcla apunta a −14 (`preparar.mjs:56`) y sale a −16; la cama actual es de 55 y 82 Hz, inaudible en celular.

### 1.7 Guion
El libro de cuentas mide preguntas y premios, y eso sirve. No mide si la frase se puede dibujar. Las referencias cuentan historias con personaje y giro, y cierran transformando la imagen inicial (el cartel «peor perro» pasa a «mejor perro»).

### 1.8 Render
No es el techo en 2D. Master en la VM: 6,8–7,3 s de render por segundo de video. Según `PLAN-MOTION-PACHOPOWER.md:187-197` el dibujo es cerca de un tercio del costo por fotograma; el resto es JPEG, transporte y x264 (dato de la tanda 2, se vuelve a medir en 7b). En 3D sí es el techo: 850 ms por fotograma a 720 son 51 s de render por segundo de video, siete veces el master 2D.

---

## 2. Opciones del salto

| | Qué cambia | Qué se vería | Métrica | Render VM | Producción | Riesgo |
|---|---|---|---|---|---|---|
| **A. v7 plano-historia + tomas 3D** | Motor por beats, contrato «se ve», biblioteca de piezas y lugares, luz y actuación integradas, sonido, 1 toma 3D donde se lo gana | Plano nuevo cada ≤ 3 s, todo lo dicho animado, sujeto grande, un momento de profundidad real | Completitud 100 %, densidad, volumen | 2D ≤ 12 s por s; 3D ≤ 25 min por video | Alta al inicio; baja con la biblioteca | Autoría y revisión |
| B. Densificar v6 | Etiquetas, contadores y más escenarios en v6 | Lo de la muestra del corazón | Completitud parcial | Igual que hoy | Baja | Techo intacto |
| C. Solo historias largas | Libro de cuentas hasta 150 s | El presentador, más tiempo | Duración | Lineal | Media | Retención peor |
| D. Arte externo | Ilustración generada o de stock | Más rica, menos nuestra | — | Baja | Media | Identidad, licencias, pagos |
| E. Todo en 3D | Three.js en cada plano | Profundidad real siempre | — | ~1 h por video a 720 | — | No cabe en 3 diarios |

---

## 3. Recomendación

**A, con el contrato «se ve» como primera pieza.** Es la única que ataca los dos techos a la vez. La calidad por fotograma se consigue poniendo el oficio en la biblioteca (lugares con 5 capas de profundidad y luz clave, luz de borde y sombra automáticas en cada sujeto, actuación dirigida por palabra), no en cada escena a mano. Con el generador `nacer7`, cada video nace completo y después se dirige. El 3D entra como un lugar más del motor 2D, así voz, subtítulos y puertas no se enteran.

Tres avisos honestos:
- Con 3 de 3 en v7 no queda brazo de control. La comparación será antes/después y no prueba causa.
- Propongo expresar el presupuesto de render en segundos por segundo de video en la VM. Tope de parada v7 en 2D: master ≤ 12, liviano ≤ 6,5. La decisión es tuya.
- Three.js es la primera dependencia externa del motor. La tomo como aprobada por tu decisión 5, fijada a una versión y copiada dentro del repo.

---

## 4. Plan por tandas

Una tanda por sesión. Rama `claude/gallant-feynman-cu5lrz`. En cada tanda: regresión (§Verificación) antes de entregar y nota de lo no probado.

### Reglas v7 (solo `mundo.v === 7`; v5 y v6 no cambian)
- **Se mantienen:** Stick exacto y piel de rayos X fija, verbatim, nada tapa protagonista ni dato, antidestello ≤ 0,25, costura del bucle, 60 fps, masters en fila, fuente primaria.
- **Cambian:** subtítulo de 88 px fijo arriba; 1 etiqueta más 1 objeto con texto por plano; sin tope de planos sin héroe; cámara libre por encuadre; objeto-hilo en ≥ 4 frases en vez de en todas; el héroe actúa la historia.
- **Nuevas:** todo lo que se dibuje como hecho está en las fuentes; el 3D solo entra por el reparto de tomas.

### Reparto de tomas 2D / 3D (el sistema que decide)
Una **toma 3D** es un grupo de beats seguidos que comparten un mundo 3D con cámara continua. Los eventos por palabra (etiqueta, contador) siguen siendo piezas 2D encima.

**Cuándo vale el 3D** (puntos por beat; candidato con ≥ 4):
| Señal en el guion (`ve`) | Puntos |
|---|---|
| Lugar nombrado al que la cámara llega (`que: lugar`) | +2 |
| Escala: comparación de tamaños donde la perspectiva es el dato (`que: comparacion` con tamaños) | +2 |
| Recorrido de cámara: bajar, subir, cruzar, rodear, caer desde | +2 |
| Dato monumental: cantidad como volumen en el espacio (`que: numero` con `volumen: true`) | +2 |
| Premio ≥ 2 o payoff | +1 |
| Sujeto actuando en primer plano o medio | −3 |
| Beat de pregunta, lista, etiqueta sola o contador sin volumen | −3 |

**Cuándo no:** emoción y actuación; nada que el paralaje 2D de 5 capas resuelva igual (prueba: si al quitar el movimiento en profundidad el plano sigue diciendo lo mismo, es 2D); tomas de menos de 6 s; primer y último beat (portada y costura del bucle se quedan en 2D); cuando el mundo 3D no está en la biblioteca y el beat no es premio ≥ 2.

**Reglas duras:**
| Regla | Valor |
|---|---|
| Duración de una toma | 6 a 10 s |
| Tomas por video | 1; 2 solo si caben en el presupuesto y las separan ≥ 15 s |
| Presupuesto por video | 25 min de render 3D (master + liviano). Segundos 3D = 1500 / (costo liviano + costo master, en s por s de video) |
| Presupuesto diario | 75 min de render 3D entre los 3 videos |
| Personajes en 3D | Solo como cartel plano dibujado por `person()` o `heroeInsideOut`, ≤ 25 % del alto. Así la identidad no cambia |
| Entrada y salida | Transición `objeto`, `empuje` o `color`; nunca corte seco |

Con el costo medido hoy (51 s por s a 720; master estimado 115 s por s):
| Segundos 3D | Liviano | Master (estimado) | Por video | 3 videos |
|---|---|---|---|---|
| 6 | 5,1 min | 11,5 min | 16,6 min | 50 min |
| 8 | 6,8 min | 15,3 min | 22,1 min | 66 min |
| 9 (tope de hoy) | 7,7 min | 17,3 min | 25 min | 75 min |

Si hornear las sombras baja el costo, los segundos suben solos por la fórmula; si el master real sale más caro, bajan.

### Tanda 7a — Contrato «se ve» y reparto en el guion (sin render)
| Tarea | Archivo | Cambio | Prueba y resultado esperado |
|---|---|---|---|
| 7a.1 | `cuentas/PLAN-V7.md` (nuevo) | Copiar este plan | El archivo existe en el commit |
| 7a.2 | — | Guardar línea base: salida de `check` de los 10 guiones de `guiones/nuevo/` y md5 de las 6 hojas | Archivos en el scratchpad |
| 7a.3 | `cuentas/cuentas.mjs` | `export function mencionables(text)`: devuelve `[{tipo, texto}]` con cifras, numerales en palabras, años («mil novecientos…», «dos mil…»), «N de cada M», unidades y nombres propios (mayúscula que no abre la frase) | Sobre Sullivan v6 lista: Roy Sullivan, Virginia, Guinness, mil novecientos cuarenta y dos, mil novecientos setenta y siete, treinta y cinco años, nueve de cada diez y los «siete» |
| 7a.4 | `cuentas/cuentas.mjs` | Bloque «7 · se ve», activo solo si `G.contrato === 've'`. Campo por línea `ve: [{que, en, …}]` con `que` ∈ sujeto, objeto, accion, lugar, numero, fecha, comparacion, etiqueta. FAIL: `[ve/frase-sin-imagen]`, `[ve/sin-imagen]` (mencionable sin `ve` ni `ve_omite`), `[ve/en]` (`en` no está en `text`), `[ve/etiqueta]` (> 4 palabras, > 22 caracteres o igual a un bloque de `caps`). REVIEW: `[ve/abstracta]`. Imprime «completitud en papel N/M» | Un guion sin 1942 en `ve` sale con código 1 y nombra L04 |
| 7a.5 | `cuentas/cuentas.mjs:165` | Con contrato `ve`: el hilo debe estar en ≥ 4 frases, primera y última incluidas | Sullivan v7 pasa; v6 sin cambios |
| 7a.6 | `cuentas/cuentas.mjs` | Subcomando `reparto guion.json`: aplica la tabla de puntos, elige las tomas hasta agotar el presupuesto e imprime beat / motor / razón / segundos / minutos estimados. Costos en `CFG.tres = {sLiviano: 51, sMaster: 115, minVideo: 25, toma: [6, 10]}`. El guion puede forzar o vetar con `toma3d: {forzar\|vetar, razon}` (queda como REVIEW). FAIL: `[3d/presupuesto]`, `[3d/duracion]`, `[3d/borde]` (primer o último beat) | Sullivan v7: una toma en L09–L10, el resto 2D |
| 7a.7 | `cuentas/guiones/nuevo/sullivan-siete-rayos-v7.json` (nuevo) | Copia del v6 con `id` y `escenas: "sullivan7"`, `contrato: "ve"` y `ve` por línea según el guion gráfico de 7d. Texto idéntico | `check` da PASS y completitud 100 % |
| 7a.8 | `cuentas/README.md` | Documentar `contrato`, `ve` y `reparto` | — |

Regresión propia: la salida de `check` de los 10 guiones viejos es idéntica byte a byte a la línea base.

### Tanda 7b — Motor v7 (2D)
Archivos nuevos en `cuentas/render/core/v7/`. Copiar (no mover) `kit-visual/skills-motion.js`, `enfoque.js` y `fx-capas.js` a `cuentas/render/core/`.

| Tarea | Archivo | Cambio |
|---|---|---|
| 7b.1 | `core/caption-zone.js`, `core/captions.js` | Zona `top7 = {cx 470, cy 380, maxW 800, size 88}`. `drawCaption` y `captionFits` leen `opts.size ?? CAP.size` (`captions.js:59,115`) |
| 7b.2 | `v7/plano7.js` | `planificar7(G, E, T)`. Un plano por frase es una lista de 1 a 3 **beats**: `{en, lugar, encuadre, trans, cam, piezas}`. Retícula: subtítulo `captionBox('top7')`, etiqueta y 520–640, escena y 680–1530 y x 40–900 |
| 7b.3 | `v7/motor7.js` | `arrancar7(...)` expone la misma API `OP` (`duration`, `draw`, `frame`, `veto`, `planos`, `fits`, `captions`, `bench`) más `OP.beats()`, `OP.cajas(t)` y `OP.soloPieza(id)` |
| 7b.4 | `v7/lugares.js` | `lugar(id, {hora, dom, acento})` devuelve un escenario compatible con v6 (`capas`, `luz`, `vivo`, `tono`) más `clave: {x, y, col}`. Mínimo 5 capas, una de frente (d > 1) desenfocada y horneada. Iniciales: bosque, pradera, cielo, estudio, fogata, interior. Partir de las fábricas de `escenas-sullivan6.js:64-74` y `escenas-manana6.js:65-78` |
| 7b.5 | `v7/reparto.js` | `actor(id, o)` y `grupo(n, o)`. Usa `person` (`core/kit-stick.js:27`), `heroeInsideOut` (`core/figura.js:213`), `accion` (`core/acciones.js`), `compilar` y `poseActuada` (`core/actuacion.js`) con `actua: '<emoción> @w:<palabra> …'` |
| 7b.6 | `v7/luz7.js` | Automático en toda pieza de la capa sujeto: sombra proyectada opuesta a la clave, luz de borde del color de la clave, rebote del suelo. `destello({en, col})` con salto de luminancia ≤ 0,25 |
| 7b.7 | `main.js` | Tras importar `E` (`:162`): si `E.mundo?.v === 7`, llamar a `arrancar7` y salir. Nada más |
| 7b.8 | `guiones/prueba/prueba7.json`, `escenas-prueba7.js` | 4 frases, 8 beats, 3 lugares, 2 actores, 1 etiqueta, las 5 transiciones |

Orden de dibujo: cámara → lugar (capas d ≤ 1, `vivo`, luz v6) → sombras → piezas de capa media → sujetos con luz de borde → capa de frente y partículas → atmósfera → transición → fx → etiqueta → subtítulo.

Errores `[v7/…]` al arrancar:
| Regla | Umbral |
|---|---|
| `beat-corto` / `beat-largo` | < 0,8 s / > 4,5 s |
| `ritmo` | Mediana de beat ≤ 3,0 s; mismo lugar 2D seguido ≤ 8 s |
| `lugares` | ≥ 6 distintos por minuto |
| `encuadre` | Valores: general, medio, primer-plano, detalle, monumental, aereo. ≥ 4 distintos; no más de 2 beats seguidos iguales; el primero no es general |
| `trans` | Valores: corte, barrido, empuje, objeto, color. Corte ≤ 60 %; «objeto» ≥ 2 por video |
| `profundidad` | Lugar 2D con < 5 capas o sin capa de frente |
| `ve-sin-pieza` | Todo `ve` tiene una pieza con `cumple` cuya `en` coincide |
| `tamano` | Pieza principal ≥ 25 % del recorte 3:4; número o fecha ≥ 12 %; texto de etiqueta ≥ 54 px |
| `solape` | Cajas reales (`OP.cajas`) sin tocar subtítulo, etiqueta ni UI; entre piezas ≤ 15 % |
| `texto` | 1 etiqueta y 1 pieza con texto por beat como máximo |
| `costura` | Último beat igual al primero en lugar, encuadre y piezas |
| `sin-words` | REVIEW si los tiempos por palabra no son reales |

Pruebas: `preparar.mjs prueba7.json --voz-guia` y `hoja.mjs prueba7` sin errores. Seis copias rotas de `prueba7` disparan cada una su error. `banco-v6.mjs prueba7 --solo-bench` da ms por fotograma a 1080 y 720, con tabla por técnica (borde, sombra, frente, partículas); solo se queda lo que paga.

### Tanda 7c — Biblioteca de piezas y generador
| Tarea | Archivo | Cambio |
|---|---|---|
| 7c.1 | `v7/piezas.js` | Piezas con contrato `{id, caja, en, cumple, capa, dibujar(S)}`: `etiqueta`, `contador` (base: muestra del corazón, con `odometro`), `marquesina`, `calendario`, `lineaTiempo`, `termometro`, `barra`, `nDeCada`, `sello`, `cartel`, `libro`, `burbuja`, `onomatopeya`, `rayo`. Las de objeto aceptan `materia` (`core/materia.js`) |
| 7c.2 | `v7/catalogo7.js` | Adaptador `(S) → (lt, o)` para las piezas y fondos del catálogo existente |
| 7c.3 | `cuentas/render/nacer7.mjs` | `node nacer7.mjs guion.json` escribe `escenas-<id>7.js`: un beat por cada `ve`, con pieza, lugar y composición por defecto según `que`. Las tomas que el reparto marcó 3D nacen en 2D con `// toma3d pendiente` |
| 7c.4 | `cuentas/muestras/piezas7-hoja.jpg` | Hoja con cada pieza en 3 momentos |

Pruebas: `nacer7` sobre Sullivan v7 arranca sin errores `[v7/…]` y con completitud 100 % sin tocar nada a mano. Miro la hoja de piezas: ninguna flota, todas tienen sombra y borde.

### Tanda 7d — Sullivan v7 contra v6 (todo 2D)
Mismo texto y mismos wav de VOZ-3. Archivo `cuentas/render/escenas-sullivan7.js`, partiendo de `nacer7`.

Guion gráfico (27 beats en 58 s; solo lo que está en `sullivan-siete-rayos-fuentes.md`):
| Frase | Beats |
|---|---|
| L01 | Detalle: Roy desde arriba bajo la tormenta; en «Siete» caen 7 rayos y se encienden 7 marcas. En «hombre», plano medio: el rayo le cae, destello. Etiqueta «7 RAYOS, 1 HOMBRE» |
| L02 | «suerte»: trébol gigante que Roy sostiene, etiqueta «¿SUERTE?». «sobrevive»: Roy humeante, etiqueta «¿CÓMO SOBREVIVIÓ?» |
| L03 | «Roy Sullivan»: primer plano con placa de nombre. «guardián»: le cae el sombrero, cartel de madera «PARQUE». «Virginia»: aéreo del bosque, etiqueta «VIRGINIA» |
| L04 | «Guinness»: libro que se abre, sello «RÉCORD». Fecha: marquesina «1942», cae el rayo 1, marca 1 de 7 |
| L05 | Nube que persigue a Roy corriendo, etiqueta «¿LO BUSCABAN?» |
| L06 | Monumental sin héroe: árbol enorme, 3 rayos en el mismo punto, contador ×1 ×2 ×3 |
| L07 | Cartel «NUNCA REPITE»; en «mito» le cae el sello «MITO» |
| L08 | «séptimo»: se enciende la marca 7. «1977»: marquesina y rayo 7 |
| L09–L10 | **Toma candidata a 3D** (en 7d va en 2D). Recorrido sobre una pradera inmensa con 7 rayos clavados como hitos de 1942 a 1977; odómetro 0→35 «AÑOS». En L10 la cámara baja hasta Roy diminuto en campo abierto, rayos lejanos. Etiqueta «AL AIRE LIBRE» |
| L11 | Roy encogido ante un rayo detenido, etiqueta «¿NO MATA SIEMPRE?» |
| L12 | Sin héroe: 10 figuras, cae el rayo; en «nueve» se levantan 9. Contador «9 DE 10» |
| L13 | Los 9 saludan, empuje de cámara |
| L14 | «sobrevivir»: Roy entre los 9. «siete»: le caen las 7 marcas, «×7» |
| L15 | Fogata: Roy contando, 7 marcas encima |
| L16 | Vuelve al beat 1 de L01 |

Entrega: hoja v6 y hoja v7 lado a lado, liviano y master, tiempos y memoria con `banco-v6.mjs`. Muse corre la puerta final con VOZ-3 y `words.json`.

### Tanda 7e — Puertas que miden lo que se ve
| Tarea | Archivo | Cambio | Umbral |
|---|---|---|---|
| 7e.1 | `hoja.mjs` | En v7, hoja con un fotograma por beat y tabla frase / `ve` / pieza / estado | — |
| 7e.2 | `motor7.js`, `hoja.mjs` | `OP.veCambio()`: con `soloPieza`, píxeles que cambian en la caja de cada `ve` entre −0,3 y +0,5 s de su palabra | ≥ 15 % de la caja; antes de la palabra ≤ 3 % |
| 7e.3 | `hoja.mjs` | Actuación por píxeles: cambio de la silueta del actor en su palabra `@w` | ≥ 8 % de su caja |
| 7e.4 | `cuentas/render/densidad.mjs` (nuevo) | Sobre el MP4: cambio de plano y medios segundos quietos, con el mismo ffmpeg de §1.1 | Cambio cada ≤ 3,0 s; quietos ≤ 3 % |
| 7e.5 | `hoja.mjs` | Costura por píxeles entre el último y el primer fotograma | ≤ 3,0 (como `medir.mjs`) |

Calibración obligatoria: Sullivan v6 debe fallar en densidad y Sullivan v7 pasar. Si ambos pasan o ambos fallan, se reporta el umbral y no se entrega.

### Tanda 7f — Tomas 3D con Three.js
**Antes de empezar, Muse entrega:** la escena de prueba, la versión de three y los flags de Chrome que usó. Si no llegan, se usa la última versión estable y se prueba `--use-angle=swiftshader --enable-unsafe-swiftshader`.

**Integración: la toma 3D es un lugar más.** Three dibuja en un lienzo WebGL oculto y el motor 2D lo pega como fondo del beat con `ctx.drawImage`. Todo lo demás (piezas, etiqueta, fx del canal, subtítulo, audio, captura) sigue igual. Cada fotograma es función pura de `t`, así que sirve con 1 o 2 workers.

| Tarea | Archivo | Cambio |
|---|---|---|
| 7f.1 | `cuentas/render/vendor/three/` (nuevo) | `three.module.min.js` de la versión fijada, con su LICENSE y un `VERSION.txt` con versión y sha256. Sin npm ni CDN: la VM renderiza sin red |
| 7f.2 | `pipeline/capture-v2.mjs:53-55` y los `chromium.launch` de `hoja.mjs`, `medir.mjs`, `banco-v6.mjs` | Con `TRES=1` en el entorno, cambiar `--disable-gpu` por los flags de WebGL por software. Sin `TRES`, la línea queda igual que hoy |
| 7f.3 | `v7/tres/mundo3d.js` | `crearMundo3d(RS)`: un solo `WebGLRenderer` del tamaño del lienzo, sombras horneadas una vez por toma (`shadowMap.autoUpdate = false`) cuando solo se mueve la cámara. `OP.gl()` devuelve el renderizador; error `[v7/3d-sin-webgl]` si no hay contexto. Verificar el API en la documentación de la versión fijada |
| 7f.4 | `v7/tres/lugares3d.js` | `lugar3d(id, opts)` devuelve un lugar con `tipo: '3d'`, `tono`, `clave` y `render(S)`. Iniciales: `terreno` (relieve de pocos polígonos), `monumento` (objeto con `materia`), `volumen` (cantidad como pila o campo de unidades, hasta 5000 instancias). Materiales planos con la paleta de `tono` y la misma dirección y color de la luz clave que los lugares 2D |
| 7f.5 | `v7/tres/camara3d.js` | Recorridos con nombre: `bajada`, `subida`, `orbita`, `travelling`. Arrancan y terminan con velocidad distinta de cero |
| 7f.6 | `v7/tres/ancla3d.js` | `proyecta(punto3d) → pantalla` para clavar piezas 2D (etiqueta, contador, cartel del actor) a puntos del mundo |
| 7f.7 | `v7/plano7.js` | Errores `[v7/3d-…]`: toma fuera de 6–10 s; más segundos que el presupuesto; toma en el primer o último beat; entrada o salida por corte; actor > 25 % del alto; beat 3D que el `reparto` no aprobó |
| 7f.8 | `motor7.js` | `?off=3d` cambia el fondo 3D por un degradado del `tono`, para las medidas que no lo necesitan |
| 7f.9 | `cuentas/render/micro-7f.mjs` (nuevo) | Banco como `micro-6b.mjs`: ms por fotograma a 720 y 1080 con sombras vivas, horneadas y sin sombras, con y sin antialias. Escribe `muestras/micro-7f.json` y actualiza `CFG.tres` con lo medido |
| 7f.10 | `escenas-sullivan7.js` | La toma L09–L10 pasa a `lugar3d('terreno')` con `travelling` y `bajada`. Se conserva la versión 2D como `escenas-sullivan7-2d.js` |
| 7f.11 | `CLAUDE.md` | Una línea en «Canal»: las tomas 3D son un ingrediente por reparto, no un estilo; Tall Tale 3D sigue descartado |

**Verificación de la toma 3D (en `hoja.mjs` y `medir.mjs`, solo si hay tomas):**
| Qué | Cómo | Umbral |
|---|---|---|
| Hoja de la toma | Un fotograma cada 0,5 s de la toma, más los 2 de cada lado de cada costura puestos juntos | Mirada con ojo propio |
| Identidad | Los actores salen de `person()` o `heroeInsideOut` como cartel; `check-identidad.py` sobre la hoja | Sin fallos; alto ≤ 25 % |
| Color del mundo | `OP.mundoColor()` de v6 sobre fotogramas 3D contra `tono.dom` | Distancia ≤ 0,15 |
| Costura con el 2D anterior y siguiente | Salto de luminancia; salto del objeto ancla en pantalla; lado de la luz clave | ≤ 0,25; ≤ 40 px; mismo lado |
| Sin micropausa | `medir.mjs` sobre el MP4 en la toma y ±1 s de cada costura; md5 por fotograma con `--check-md5` | 0 micropausas; 0 fotogramas repetidos |
| Voz y subtítulo | `hoja.mjs`: verbatim, cajas y veto en los beats 3D igual que en los 2D | Sin fallos |
| Costo | `banco-v6.mjs` con ventana `[inicio fin]` de la toma | Dentro de los 25 min; PSS ≤ 2850 MB |

**Prueba de que el 3D se lo gana:** la toma L09–L10 en 2D y en 3D lado a lado. Si mirándolas no se nota la diferencia, se dice y la toma se queda en 2D.

**Repartir el costo en la noche:** cada toma se revisa primero suelta (`capture-v2.mjs video toma.mp4 <inicio> <fin>`) antes de pagar el master entero. En la fila van primero los livianos de los 3 videos, para que la revisión plano por plano arranque, y después los masters, el de la toma más cara primero.

### Tanda 7g — Sonido
| Tarea | Archivo | Cambio |
|---|---|---|
| 7g.1 | `cuentas/render/sonido7.mjs` (nuevo) | Síntesis en Float32 a 48 kHz: `pop`, `barrido`, `tic`, `golpe`, `ding`, `trueno`, `latido`, `viento` (para tomas 3D) y una cama de acorde con pulso suave entre 200 y 2000 Hz |
| 7g.2 | `preparar.mjs` | Solo con contrato `ve`: tres buses (voz, efectos, cama). Un efecto por cada `ve` según `que` y por cada cambio de frase. La cama baja 12 dB bajo la voz con `sidechaincompress`. Normalización en dos pasadas a −10 LUFS con pico real ≤ −1 dB |
| 7g.3 | `preparar.mjs` | Puerta de audio: volumen del MP4 entre −10,5 y −9,5 LUFS; pico ≤ −1 dB; la voz al menos 12 LU por encima de efectos más cama; 0 silencios > 0,25 s |

Prueba: `ffmpeg -af ebur128=peak=true` sobre los buses y la mezcla. La mezcla de los guiones sin contrato sale con el mismo md5 que antes. Lo que no puedo probar: cómo suena. Lo oye Pablo.

### Tanda 7h — Historias de 90 a 110 s
- `cuentas/cuentas.mjs`: con `formato: "historia"`, `durMax` 110, y un giro (reapertura con premio ≥ 2) cada ≤ 20 s. El resto de reglas igual.
- Primer guion nuevo escrito con el guion gráfico y el reparto por delante, verificado con fuente primaria, pasado por 7a.
- Mismas puertas que 7d, 7e y 7f. 150 s queda fuera hasta tener retención real.

### Tanda 7i — Producción diaria y medición
- `cuentas/NOTA-PRODUCCION-V7.md` (nuevo): cadena de la noche anterior (guion con `ve` → `reparto` → fact-check de texto e imagen → VOZ-3 con `words.json` → `nacer7` → dirección por plano → toma 3D suelta → hoja por beat → renders en fila → puerta final → verificador ciego plano por plano → paquete de la mañana), con los cambios que necesita cada rol. Los prompts viven fuera del repo: los aplica Muse.
- Tiempo de fila estimado por noche, 3 videos de 58 s con 8 s de 3D cada uno: 2D ≤ 54 min más 3D 66 min, unas 2 horas. Con historias de 100 s: unas 2 h 40 min.
- Protocolo de biblioteca: toda pieza, lugar o mundo 3D nuevo de un video entra a `v7/` con su hoja.
- Medición: mediana de % visto, saltos a 3 s y seguidores de los últimos 9 videos v6 contra los primeros 9 v7, por red y franja. Se reporta como antes/después. Si v7 cae más de 15 %, se avisa a Pablo antes de seguir.

**Fuera del plan:** mapa 3D con contornos reales de países o estados (necesita un archivo de geodatos de dominio público copiado al repo; lo propongo cuando un tema lo pida y con tu OK); Paper Atlas y Map Shorts en 2D; migrar los guiones viejos; tocar la portada; la puerta final de la VM.

---

## 5. Qué no haría
- **Seguir puliendo v6.** Las secuelas de L06 y L12 no mueven el techo.
- **Copiar el dibujo de las referencias** o su «¿Sabías que?». Su imagen es más simple que v6.
- **3D de relleno.** Sin señal del reparto no hay toma, aunque sobre presupuesto.
- **Personajes modelados en 3D.** Rompen la identidad de Stick e Inside Out; van como cartel plano.
- **Video completo en 3D** o revivir Tall Tale 3D: no cabe en 3 diarios.
- **Imágenes generadas o de stock.** Rompen identidad, verificación y la regla de no pagar.
- **Saltar a 150 s sin retención real.**
- **Subir a −8 LUFS.** Las referencias están aplastadas; −10 queda cerca sin saturar.
- **Más puertas sobre declaraciones.** Toda puerta nueva mide píxeles o audio.
- **Texto por todas partes.** Una etiqueta y un objeto con texto por plano.
- **Bajar a 30 fps o master a 720** sin medir qué sirve cada red; es tu regla.
- **Más dependencias** que three (alineadores, bibliotecas de audio, cargadores de modelos).

---

## Verificación de punta a punta
1. **Regresión v5 y v6** en cada tanda: `preparar.mjs <guion> --voz-guia`, `hoja.mjs <id> --fit-review` y md5 de `build/<id>/hoja.jpg` contra la línea base (4 guiones v5 de `NOTA-VISUAL-T6.md` más Sullivan v6 y Mañana v6). `git status` sin cambios en sus `*-script.json`. Necesita `espeak-ng` con `mb-es2`.
2. **Papel:** `node cuentas/cuentas.mjs check` con PASS y completitud 100 %; `reparto` dentro del presupuesto.
3. **Motor:** `hoja.mjs` sin errores `[v7/…]`; hoja por beat mirada plano por plano contra el veto.
4. **Toma 3D:** la tabla de verificación de 7f completa, y la comparación 2D contra 3D mirada.
5. **MP4:** `densidad.mjs`, `medir.mjs` y volumen con `ebur128`.
6. **Costo:** `banco-v6.mjs <id> --captura master` y `liviano`, en fila: segundos por segundo de video, minutos de 3D y PSS ≤ 2850 MB.
7. **Antes/después:** hojas v6 y v7 de Sullivan lado a lado y tabla de métricas.
8. **En la VM (Muse):** VOZ-3 real con `words.json`, `puerta-entrega.py`, costo 3D real a 1080 y tiempos de fila. Sin eso no se declara PASS.
