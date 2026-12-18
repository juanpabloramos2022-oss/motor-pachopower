# Catálogo — plan y entregas por fase (2026-12-18)

**Estado: CATÁLOGO CERRADO (18-dic).** Fases 0–5 APROBADAS por Pablo, con las 8 emociones, la receta de especies y los pedidos del plan.
OK de adopción a producción de TODAS las capas (18-dic): 0–4 (espacio primero por Perseverance y Curiosity), 5 historia y planeta,
7 receta de especies y pedidos del plan, y 6 director de actuación. **Catálogo cerrado y aprobado completo.**
El paquete final se integra en Muse **probado por capas** (ver «Cierre: integración en Muse»).

Pedido de Pablo: que el motor encaje distintas escenas y ampliar el catálogo, cubriendo **todos los estilos y tipos de protagonista**
(Inside Out y Stick por defecto; Paper Atlas y Map Shorts cuando el tema lo pide). Todo en sombra.

## Fases

| fase | qué | estado |
|---|---|---|
| 0 | registro (`catalogo/catalogo.json`) + contrato ejecutable + cobertura anti-hueco | **aprobada (18-dic)** |
| 1 | rig único de acciones + secundarios + prueba reina «uno patea, el otro cae» | **aprobada (18-dic)** |
| 2 | espacio: cohete, rover, telescopio, planeta, sol, agujero negro, meteorito, galaxia, sonda, destello, fondos espacio / Marte / plataforma — **fechas duras: Perseverance 19-dic, Curiosity 23-dic** | **aprobada (18-dic)** |
| 3 | cuerpo: cerebro, amígdala, pulmones, corazón (Stick), estómago, intestino, ojo, piel, hueso, bacteria, célula, glándula, microscopio + chispas, lupa, fondo cuerpo | **aprobada (18-dic)** |
| 4 | animales de la serie: pulpo, ajolote, tardígrado, camarón mantis, reno, abeja, pez, fósil, rata topo, ratón + flechas, cámara de laboratorio + fondos agua, laboratorio, campo, madriguera, nieve | **aprobada (18-dic)** |
| 5 | historia y planeta: dromón, muralla, pirámide, templo, letrina, daga, calendario maya, ciudad sumergida, pan de Pompeya + mar, desierto, volcán, ciudad de noche, bosque, túnel; y lo que pidió el plan (ornitorrinco, rana, medusa, huevo, reloj de arena, hielo, arcoíris, río) | **aprobada (18-dic)** |

Cada fase termina con su hoja de muestras para veredicto de Pablo antes de seguir con la siguiente.

## Fases 0 y 1 (aprobadas el 18-dic)

Decisiones de Pablo: las 20 poses en Stick e Inside Out aprobadas; secundarios escala + un rasgo aprobados; timing de la patada aprobado;
fallback bonito como salida estándar aprobado; casco de astronauta solo como propuesta con muestra. En el registro, las piezas de
esas hojas pasaron a `aprobada` (acciones, secundario, props de mano, fallback, fondos noche/interior/dato). Las 8 emociones del banco
de actuación siguen en sombra: no estaban en la hoja.

### Qué se entregó (fases 0 y 1)

**Código** (`codigo-catalogo.zip`)
- `catalogo/catalogo.json`, `catalogo/demanda.json`, `catalogo/catalogo.mjs` (lista, contrato), `catalogo/cobertura.py` (anti-hueco).
- `kit-visual/acciones.js` (rig: 20 acciones × 4 fases, `stickPose`, `insideOutPose`, rasgos, props de mano),
  `kit-visual/fondos.js`, `kit-visual/fallback.js`.
- `banco-cine/catalogo.html` + `catalogo-demo.js` (hojas y escenas), `banco-cine/catalogo.mjs` (render hoja / fotograma / video 60 fps).
- `tests/catalogo.test.mjs` (12 tests) + `tests/datos/cobertura/*.escenas.json` (3 guiones reales del 17-dic).

**Muestras** (aparte, `muestras/`)
- `hoja-veredicto-catalogo-fase0-1.jpg`: todo junto para el veredicto.
- `catalogo/hoja-acciones-{stick,insideout}-720x1280.jpg`, `catalogo/hoja-secundarios-{stick,insideout}-720x1280.jpg`,
  `catalogo/fallback-{stick,insideout}-720x1280.jpg`, `catalogo/prueba-patada-{stick,insideout}-720x1280-60.mp4`.

## Pruebas (corridas antes de entregar)

- `node --test tests/*.test.mjs` con los MP4 reales: **57/57** (45 anteriores + 12 del catálogo). Sin los MP4 los tests de reales se saltan.
- Python: `tests/` 24/24, guionista 26/26, series 25/25.
- Puerta de identidad (`check-identidad`) en verde: patada Stick, patada Inside Out, director Stick/IO, fallback Stick/IO.
- Determinismo: la hoja de acciones da el mismo MD5 en dos renders (test).
- Contrato: completo 44 · heredado 37 · propuesta 2 · **incompleto 0**.

## Cobertura de 3 guiones reales (salida de `cobertura.py`)

- **Espacio** (océanos / OSIRIS-APEX, Stick): HUECO — 9 escenas en hueco (y 1 bloqueada), las piezas que faltan son de la fase 2 (tierra, sonda, destello, fondo espacio…);
  «casco de astronauta» **BLOQUEADO** (accesorio sin aprobar); «mirar-telescopio» parcial (la acción existe, el telescopio no).
- **Cuerpo** (piloto corazón, Inside Out): corazón, puño y héroe cubiertos; fondos y la emoción «duda» parciales (sombra);
  cerebro es hueco de la fase 3; bandeja y chispas eléctricas son huecos sin fase → fallback bonito o reescribir.
- **Animal** (rata topo, Inside Out con protagonista animal): HUECO — las 6 escenas en hueco: rata topo (fase 4), madriguera (fase 5)…; el medidor existe solo en Stick (parcial).

Ejemplo de salida:
```
S1   HUECO      líneas [1]
     · protagonista «tierra» → hueco: no existe en el catálogo
       construir: espacio.planeta (fase 2: espacio, fecha dura 2026-12-23 Curiosity (FIJO))
       salida: reescribir con FALLBACK BONITO: silueta «planeta» + luz de foco + dato gigante + sonido «zumbido grave + destello»
```

## Correcciones hechas al revisar las muestras

- Caídas: el brazo del lado del suelo atravesaba el piso y tapaba el subtítulo («cae.») en Inside Out → ahora queda apoyado a lo largo del cuerpo.
- Hoja de acciones: las figuras acostadas se cortaban en el borde de la celda y pisaban la etiqueta → más chicas, subidas y centradas; etiquetas largas se ajustan al ancho.
- Fallback: tenía dos capas de texto → el dato gigante es la única capa (subtítulo), en la zona baja fuera de la escala de escena.

## Decisiones para Pablo

1. **Hoja de acciones (Stick e Inside Out)**: ¿aprobadas las 20 poses? Lo aprobado pasa de sombra a producción.
2. **Secundarios**: misma piel, escala + un rasgo (pelo, barba, moño). ¿Aprobado?
3. **Prueba reina** (patada, 4,6 s a 60 fps, dos pieles): ¿timing de antic/contacto/caída correcto?
4. **Fallback bonito**: ¿aprobado como salida estándar de un hueco?
5. **Accesorios** (no se tocaron, siguen FAIL): para la fase 2 hará falta decidir el casco burbuja de astronauta; se hará como
   **propuesta con muestra**, nunca directo a producción.
6. Para empezar la fase 2 (fecha dura 23-dic) necesito el OK de 0–1.

Sin claves, sin correos; voz como VOZ-3. 60 fps, fundido 0,28 s, Trial Reel y rotación de subtítulos sin cambios.


---

# Fase 2 · ESPACIO (APROBADA el 18-dic)

Decisiones de Pablo: las 13 piezas aprobadas y a producción para Perseverance (19-dic) y Curiosity (23-dic); movimiento y timing de
cohete y rover aprobados; Marte atardecer oscuro en Stick y día claro en Inside Out, aprobado; **casco burbuja aprobado solo para escenas
de espacio, en las dos pieles** (en cualquier otro tema sigue vetado); las 8 emociones siguen en sombra hasta verlas en una hoja.
Hecho con eso: registro en `aprobada`; regla `accesoriosPorTema` en el contrato de identidad (la puerta y la cobertura vetan el casco
fuera de espacio, y ahora también validan accesorios en Inside Out); `kit-visual/accesorios.js`; escena de muestra `astronauta`.

**Para adoptarlo en producción** (lo hace el equipo, no este repo): copiar `kit-visual/espacio.js` y `kit-visual/accesorios.js` junto
a sus dependencias del motor (`lib.js`, `figura.js` por `sprite`, `identidad.js` por los bloques del registro). Las piezas no
necesitan npm ni GPU. Las escenas `cohete` y `rover` de `banco-cine/catalogo-demo.js` sirven de plantilla de uso.

## Lo que se entregó en la fase 2

Meta: que un video de espacio (Perseverance mañana, Curiosity el 23) se cuente con piezas del canal, sin improvisar, en las dos pieles,
y que todo corra rápido en la VM de pacho, que no tiene GPU.

## Qué hay

- `kit-visual/espacio.js`: 10 piezas (cohete, rover, telescopio, planeta con tierra/luna/marte/saturno y fase de media luna, sol,
  agujero negro, meteorito, galaxia, sonda, destello) y 3 fondos (espacio, Marte, plataforma de lanzamiento). Misma geometría en las
  dos pieles: **Stick** plano como los props de producción (sin contorno; el palito sigue de tinta) e **Inside Out** con volumen como el
  corazón v2. Lo que se mueve se mueve de verdad: ruedas que giran según lo recorrido, brazo del rover que se despliega y taladra,
  llama que parpadea, disco del agujero negro que gira, superficie de los planetas que rota.
- Escenas de muestra (720×1280 a 60 fps, dos pieles): **cohete** (ignición → despegue → la cámara lo sigue hasta ver la Tierra) y
  **rover** (entra, mira con el mástil, despliega el brazo, taladra una roca, destello en la muestra). Más `escena=pieza&id=…` para cada
  pieza sola como protagonista.
- **Contrato (f) CPU**, nuevo: cada pieza se mide sola en Chromium sin GPU. Su costo por cuadro no puede pasar de 0,30 × la patada
  Inside Out aprobada medida en la misma corrida (así vale igual en esta máquina y en la VM). Escena completa: ≤ 1,2 ×.
- **Casco burbuja**: muestra de propuesta (Stick e Inside Out, con y sin casco). No entra al código de producción; la puerta lo sigue vetando.
- Registro: 13 piezas nuevas en sombra; `demanda.json` suma fondo Marte y plataforma.

## Pruebas (corridas antes de entregar)

- `node --test tests/*.test.mjs` con los MP4 reales: **64/64** (57 anteriores + 7 de espacio). Python: 24/24, guionista 26/26, series 25/25.
- Puerta de identidad PASS: cohete y rover en Stick e Inside Out; cada pieza sola (telescopio, sol, agujero negro, meteorito, galaxia, sonda) en las dos pieles.
- Determinismo: la hoja de espacio da el mismo MD5 en dos renders (Stick e Inside Out).
- CPU (1080×1920, sin GPU; referencia patada Inside Out ≈ 16 ms/cuadro → tope por pieza ≈ 4,7 ms):

| pieza | Stick ms | IO ms | | pieza | Stick ms | IO ms |
|---|---|---|---|---|---|---|
| cohete (fuego + humo) | 1,6 | 1,0 | | galaxia | 3,7 | 3,6 |
| rover (taladrando) | 3,3 | 2,7 | | sonda | 2,8 | 3,1 |
| telescopio | 1,6 | 1,3 | | destello | 1,9 | 1,9 |
| planeta r 300 | 3,7 | 3,2 | | fondo espacio | 1,5 | 1,3 |
| sol | 3,2 | 2,9 | | fondo Marte | 1,4 | 1,5 |
| agujero negro | 4,3 | 3,9 | | fondo plataforma | 1,3 | 1,3 |
| meteorito | 1,1 | 1,4 | | **escena cohete / rover** | 14,7 / 11,0 | 13,9 / 10,2 |

  Para llegar ahí se cambió el halo «screen» por composición normal y los rayos del sol de sprite rotado a triángulos vectoriales
  (el sol bajó de 11 a 3 ms). Las escenas nuevas cuestan menos que la patada Inside Out ya aprobada.

## Cobertura con la fase 2 en sombra

- **Océanos / OSIRIS-APEX** (Stick): de 9 escenas en hueco a 8 parciales, 1 hueco y 1 bloqueada. La escena en hueco son las «olas», que son de la fase 5:
  sale con fallback bonito. La bloqueada es el casco: se reescribe sin él o decide Pablo. «mirar-telescopio» ya está cubierto.
- **Plantilla rover en Marte** (forma típica del video de Perseverance/Curiosity; el guion real no está en el repo): **sin huecos**.
  Todo PARCIAL: solo falta el OK de Pablo a la hoja de espacio. Con el OK, queda cubierta.

## Decisiones que se pidieron a Pablo (fase 2; respondidas arriba)

1. Hoja de espacio (Stick e Inside Out): ¿aprobadas las 13 piezas? Con el OK pasan a producción para Perseverance (19-dic) y Curiosity (23-dic).
2. Escenas cohete y rover: ¿movimiento y timing aprobados?
3. Marte en Stick va de atardecer oscuro (mundo oscuro del canal) y en Inside Out de día claro. ¿Bien así?
4. **Casco burbuja** (propuesta con muestra): ¿con casco o sin casco? Mientras no lo apruebes, la puerta lo veta y la cobertura lo marca BLOQUEADO.
5. Para seguir con la fase 3 (cuerpo) necesito el OK de la fase 2.


---

# Fase 3 · CUERPO (APROBADA el 18-dic)

Decisiones de Pablo: las 16 piezas aprobadas; en Stick los órganos van dentro de la lupa que sale del palito; en Inside Out el órgano
va directo como protagonista cuando la escena es del órgano, y con lupa cuando la escena es del héroe; fondo granate oscuro en Stick y
rosa claro en Inside Out, aprobado; digestión y susto aprobados; las 8 emociones aprobadas en las dos pieles.
Hecho con eso: registro en `aprobada` (cuerpo y emociones); la regla de los órganos entra a la puerta de identidad (órgano suelto en
Stick, o en una escena de héroe en Inside Out = FAIL; probado con una trampa); la escena de pieza Stick muestra el órgano en la lupa
del palito, que queda en su mundo de noche.

## Lo que se entregó en la fase 3

## Qué hay

- `kit-visual/cuerpo.js`: 13 piezas (cerebro, amígdala, pulmones, corazón Stick, estómago, intestino, ojo, piel en capas, hueso,
  bacteria, célula, glándula salival, microscopio), 2 efectos (chispas, lupa) y el fondo del cuerpo (tejido o sangre).
  Misma geometría en las dos pieles: Stick plano y Inside Out con volumen, como espacio. En Inside Out el corazón sigue siendo el v2
  aprobado de producción.
- Cómo se cuenta el cuerpo sin inventar piel: en **Inside Out** el órgano puede ser protagonista (tipo «cuerpo»); en **Stick** el
  órgano va dentro de una **lupa** que sale del palito (el palito sigue siendo solo tinta y la lupa no lo tapa).
- Escenas de muestra (720×1280 a 60 fps, dos pieles):
  - **digestión**: el héroe come pan (acción aprobada) → lupa a la panza: el estómago se contrae y el pan se deshace en el jugo.
  - **susto**: sobresalto con chispas → lupa a la cabeza: los impulsos corren, la amígdala se enciende y el corazón se acelera.
- **Hoja de las 8 emociones** (Stick e Inside Out) para que Pablo las vea: siguen en sombra hasta su veredicto.
- Puerta: el prop que el héroe sostiene (pan, taza…) ya no cuenta como piel ajena en la máscara del palito.

## Pruebas (corridas antes de entregar)

- `node --test tests/*.test.mjs` con los MP4 reales: **72/72** (8 nuevos: 7 de cuerpo + 1 del casco solo en espacio).
  Python: 24/24, guionista 26/26, series 25/25.
- Puerta de identidad PASS: digestión y susto en Stick e Inside Out; cada pieza de cuerpo sola en las dos pieles; astronauta con casco en
  espacio PASS y el mismo casco con tema cuerpo o historia FAIL.
- Determinismo MD5: hojas de cuerpo y de emociones idénticas en dos renders.
- CPU sin GPU (1080×1920; referencia patada Inside Out ≈ 18 ms → tope por pieza ≈ 5,4 ms): todas entre 1,6 y 3,0 ms
  (las más caras: estómago y célula, 3,0). Escenas: digestión 11,6 (Stick) / 18,5 (IO) ms, susto 12,7 / 19,3 ms, dentro de 1,2 ×.

## Cobertura con la fase 3 en sombra

- **Piloto corazón** (Inside Out): antes 3 huecos (cerebro, bandeja, chispas). Ahora el cerebro y las chispas son PARCIAL (falta solo el
  OK) y queda 1 hueco, la «bandeja», que no es de cuerpo: sale con fallback bonito o se reescribe.
- **Océanos** (Stick): con espacio aprobado, 9 de 10 escenas CUBIERTAS; la escena de las «olas» es de la fase 5 (fallback).

## Decisiones que se pidieron a Pablo (fase 3; respondidas arriba)

1. Hoja de cuerpo (Stick e Inside Out): ¿aprobadas las 16 piezas?
2. Recurso de la **lupa** para mostrar órganos en Stick (el palito no se toca): ¿aprobado? En Inside Out, ¿lupa también, o prefieres el
   órgano directo como protagonista?
3. Fondo del cuerpo: granate oscuro en Stick y rosa claro en Inside Out, como Marte. ¿Bien así?
4. Escenas digestión y susto: ¿movimiento y timing aprobados?
5. **Hoja de las 8 emociones**: ¿cuáles apruebas?
6. Para seguir con la fase 4 (animales de la serie) necesito el OK de la fase 3.


---

# Fase 4 · ANIMALES DE LA SERIE (APROBADA el 18-dic)

Decisiones de Pablo: los 10 animales, las flechas, la cámara de laboratorio y los 5 fondos aprobados; en Stick los animales van de
tinta con ojos blancos y un acento por especie (no de color plano); en Inside Out todos con la receta del ajolote y el ratón del
video 1; pulpo y rata topo aprobados; madriguera y nieve bien adelantadas. Hecho con eso: registro en `aprobada`; la receta pasó a
código (`receta-especie.js`) para que toda especie nueva salga igual.

## Lo que se entregó en la fase 4

## Qué hay

- `kit-visual/animales.js`: 10 animales (ajolote, ratón, rata topo, pulpo, pez, abeja, reno, tardígrado, camarón mantis, fósil de
  dinosaurio), 2 piezas del episodio 1 (flechas de flujo, cámara de laboratorio) y 5 fondos (agua, laboratorio, campo, madriguera,
  nieve). Madriguera y nieve venían en la fase 5; se adelantaron porque los piden la rata topo y el reno.
- **Piel de animal sin inventos:**
  - Inside Out = el animal APROBADO del video 1 (ajolote y ratón): formas suaves sin contorno, panza clara, ojo de cuenta con brillo,
    sonrisa fina, rubor. El resto de la serie se dibuja con esa misma receta.
  - Stick = cuerpo de tinta del canal + ojos y boca blancos como `person()` + UN color de acento por especie.
- Lo que se mueve: patas que caminan, brazos del pulpo que se enrollan y nado a chorro, alas de la abeja, astas del reno, dientes de
  la rata topo que castañetean al cavar, maza del camarón mantis, cola del pez, agallas del ajolote.
- Escenas de muestra (720×1280 a 60 fps, dos pieles):
  - **pulpo**: entra nadando a chorro → lupa con sus tres corazones latiendo (piezas de cuerpo ya aprobadas).
  - **rata topo**: avanza por el túnel y cava con los dientes.
  - y cada animal solo en su hábitat (`escena=pieza&id=animal.…`).

## Pruebas (corridas antes de entregar)

- `node --test tests/*.test.mjs` con los MP4 reales: **80/80** (7 nuevos de animales + 1 de la regla de órganos). Python: 24/24,
  guionista 26/26, series 25/25.
- Puerta de identidad PASS: pulpo y rata topo en las dos pieles (el animal registrado como pieza protagonista); cada animal solo en su
  hábitat; flechas y cámara de laboratorio.
- Determinismo MD5: la hoja de animales es idéntica en dos renders (Stick e Inside Out).
- CPU sin GPU (1080×1920, tope por pieza 0,30 × la patada Inside Out aprobada): animales entre 0,6 y 3,1 ms (el más caro, el pulpo
  en Inside Out); fondos entre 1,0 y 1,7 ms. Escenas: pulpo 14,3 / 13,5 ms, rata topo 9,8 / 11,1 ms (Stick / IO).
- Las pruebas de CPU ahora repiten la medición hasta 3 veces si no entran: con todas las pruebas corriendo en paralelo, la carga
  ajena inflaba tiempos (falló una vez así; sola pasaba). Se queda la mejor razón pieza/referencia: la carga solo infla, nunca achica.

## Cobertura

- **Rata topo** (episodio 1 de la serie, Inside Out): antes 6 escenas en hueco; ahora **0 huecos**, todo PARCIAL — solo falta el OK de
  Pablo a la hoja de animales. Las «flechas de aire» y la «cámara de laboratorio» del guion se construyeron en esta fase.
- **Piloto corazón**: con cuerpo aprobado, cerebro y chispas quedan CUBIERTOS; solo la «bandeja» sale con fallback.

## Decisiones que se pidieron a Pablo (fase 4; respondidas arriba)

1. Hoja de animales (Stick e Inside Out): ¿aprobados los 10 animales, las flechas, la cámara de laboratorio y los 5 fondos?
2. **Piel de animal en Stick**: cuerpo de tinta + ojos y boca blancos + un color de acento por especie. ¿Así, o prefieres el animal a
   color plano (como los props) junto al palito?
3. **Inside Out**: todos los animales siguen la receta del ajolote y el ratón del video 1. ¿Bien?
4. Escenas pulpo y rata topo: ¿movimiento y timing aprobados?
5. Madriguera y nieve se adelantaron de la fase 5: ¿de acuerdo?
6. Para seguir con la fase 5 (historia y planeta) necesito el OK de la fase 4.


---

# Fase 5 · HISTORIA Y PLANETA (APROBADA el 18-dic)

Decisiones de Pablo: las 15 piezas de historia y planeta y las escenas de Pompeya y del dromón aprobadas; ornitorrinco, rana y medusa
aprobados; huevo, reloj de arena, cristales de hielo, arcoíris y fondo de río aprobados; ajuste del casco en Stick aprobado (sin velo, sin
aro de cuello, borde abierto en el cuello, solo en escenas de espacio); pulpo y rata topo asomando desde el primer cuadro, aprobado;
OK de adopción del director de actuación; OK para adoptar las capas 0 a 4 en ese orden.

## Lo que se entregó en la fase 5

## Qué hay
- `kit-visual/historia.js`: 9 piezas de historia (dromón con fuego griego, muralla, pirámide, templo, letrina romana, daga, calendario
  maya, ciudad sumergida, pan de Pompeya) y 6 fondos de planeta (mar, desierto, volcán con erupción, ciudad de noche, bosque, túnel).
  Mismo método aprobado: Stick plano, Inside Out con volumen; las personas de época son el héroe del canal sin disfraz.
- Escenas (720×1280 a 60 fps, dos pieles): **Pompeya** (el héroe señala el Vesubio en erupción → lupa al pan carbonizado, «de casi 2000
  años») y **dromón** (la galera rema y lanza fuego griego: el tema del video 2 original, ahora con la piel del canal).
- **Receta de especies** hecha código y probada con las tres especies que pide el plan y no existían: **ornitorrinco** (ep. 3, 23-dic),
  **medusa** (ep. 5) y **rana** (ep. 6).
- **Pedidos del plan** construidos antes de necesitarlos: huevo (ep. 3), reloj de arena (ep. 5), cristales de hielo (ep. 6),
  arcoíris (ep. 7) y fondo río (ep. 3).

## Pruebas (corridas antes de entregar)
- `node --test tests/*.test.mjs` con los MP4 reales: **96/96** (16 nuevos: 7 de la fase 5 y 9 de integración). Python: 24/24, guionista 26/26, series 25/25.
- Puerta PASS: Pompeya y dromón en las dos pieles; cada pieza nueva sola en las dos pieles.
- CPU por pieza (1080×1920, sin GPU, tope ≈ 0,30 × la patada IO): historia 1,8–5,6 ms (el dromón con fuego es el más caro), fondos
  1,7–5,2 ms (el mar); el calendario bajó de 9,2 a 3,4 ms al dibujar su anillo con vectores en vez de rotar un sprite grande, y el
  volcán y el mar se aligeraron (menos humo, olas por franjas). Especies de la receta 0,8–2,3 ms; pedidos 0,8–1,9 ms.
- Escenas: Pompeya 14,2 / 15,7 ms, dromón 16,5 / 16,0 ms (Stick / IO), dentro de 1,2 ×.

---

# INTEGRACIÓN AL FLUJO DIARIO (lo que pidió Pablo antes de cerrar)

**1. Un solo ZIP final de código, sin desincronizar.** `sh armar-entrega.sh catalogo-final` arma desde el commit: `codigo-catalogo-final.zip`
(todo el código de todas las fases, sin ningún .md) y `documentos-catalogo-final.zip` (plan, LEEME, manifiesto archivo por archivo).
Para no desincronizar, el código lleva `catalogo/aprobado.lock.json` (md5 de cada módulo con piezas aprobadas + commit) y la adopción
deja en producción `catalogo-adoptado.json` (md5 de cada archivo copiado). `adoptar.mjs verificar <producción>` dice si algo se tocó.

**2. Cuando un tema pide una pieza que no existe.** El tema manda, nunca se descarta. El flujo:
1. El estratega declara las escenas del guion (o las previstas del plan). `cobertura.py` dice por escena cubierto / parcial / bloqueado / hueco.
2. **Hueco** → Claude la construye en sombra con contrato completo (identidad, hoja, MD5, CPU, zona, sonido) y manda la hoja a Pablo
   **3 días antes** del video. **Parcial** (en sombra) → Pablo da el OK a la hoja **2 días antes**. **Bloqueado** (accesorio fuera de su
   tema) → Pablo decide o se reescribe la escena sin eso.
3. Si el OK no llega a tiempo, ese video sale con **FALLBACK BONITO** (silueta + foco + dato gigante + sonido del mundo). Nunca se improvisa.
4. Si es una especie nueva, se usa la **receta** (punto 9).

**3. Cobertura medida contra los próximos videos.** `cobertura.py --plan <carpeta> --hoy=…` arma la cola de pedidos con fecha límite,
quién y qué sale si no llega. Corrida contra los episodios 2–7 de la serie «Animales que rompen una regla» (21 al 31-dic; necesidades
previstas desde el plan, se reemplazan por las del guion cuando se escriba): antes de esta fase daba **5 huecos** (río, huevo, reloj de
arena, cristales de hielo, arcoíris) y **3 especies sin pieza** (ornitorrinco, medusa, rana). Se construyeron todas: hoy **0 huecos**, 10
pedidos en PARCIAL esperando el OK; el más urgente, el **ornitorrinco, río y huevo: OK antes del 21-dic** (el ep. 3 sale el 23).

**4. Puerta de identidad sin falsos positivos.** Probado con trampas y con casos reales, en registro y en MP4:
- prop en la mano: la máscara del palito excluye la caja del prop sostenido (pan, taza…).
- lupa: un órgano dentro de la lupa está bien; suelto en Stick o en una escena del héroe en IO = FAIL (regla de Pablo).
- casco: en el MP4 el aro del casco cortaba la silueta de tinta del palito y daba «cabeza no de tinta»; se abrió el aro en el cuello y
  se quitó el velo y el aro de cuello en Stick (en IO queda igual). Ahora PASA; el casco fuera de espacio sigue FALLANDO.
- animales de tinta junto al palito (escena «mixta»: palito con pan + reno de tinta + lupa): PASS en registro y en MP4.

**5. Dónde va la acción: el subtítulo nunca tapa y el frame 0 para el dedo.** Medido, no estimado:
- La puerta mide los píxeles del protagonista (con − sin pieza, sin el subtítulo encima). Si más del 15 % del protagonista queda bajo el
  subtítulo = FAIL. Si en el frame 0 el protagonista ocupa menos del 3 % del cuadro = FAIL.
- Cada pieza declara su caja de acción (`catalogo/zonas.mjs` → `kit-visual/zonas-datos.js`, 51 piezas). `kit-visual/zonas.js` da la
  caja en cualquier escena (`cajaPieza`), elige la zona del subtítulo que no la tapa (`zonaSubtitulo`, con `caption-zone.js`) y la
  encaja entera en la zona libre (`encajar`).
- La regla nueva del frame 0 encontró casos en escenas ya aprobadas: el pulpo y la rata topo entraban desde fuera del cuadro
  (0,4 % y 1 % en el frame 0). Ahora asoman desde el primer cuadro (6 % y 3,8 %); el resto del movimiento no cambió.

**6. Sonido diegético por pieza.** `sonido/diegeticos.py`: 25 recetas de FFmpeg sembradas (mismos bytes siempre, sin audio de terceros):
motor de cohete, servo, taladro, latido, respiración, gorgoteo, burbujas, oleaje, viento, volcán, fuego, remos, metal, piedra,
engranaje, zumbido de abeja, pasos en nieve, chillido… Cada pieza visual declara `sonido` (y `sonidos` por acción: el rover avanza →
servo, taladra → taladro). Entra en la mezcla como capa de efecto a −27 LUFS (la voz manda a −16). Las emociones usan los efectos de
reacción que ya tiene `mezcla.py`.

**7. Costo en escena completa, no solo pieza sola.** `escena=estres`: fondo más caro (mar) + héroe + pulpo + dromón con fuego + lupa
con corazón y sangre + destello + halo + subtítulos. Dibujo por cuadro a 1080×1920 sin GPU: **20,2 ms Stick / 24,6 ms IO**
(1,05× y 1,33× la patada IO aprobada); tope de peor caso 1,5×. De punta a punta (dibujo + JPEG + x264) en este contenedor de 4 núcleos:
**4 s de video en ~14 s** (≈ 3,5× tiempo real): un video de 60 s ≈ 3,5 min de render en el peor caso.

**8. Versiones con vuelta atrás.** `catalogo.mjs lock` sella lo aprobado (md5 + commit); `verificar` falla si un módulo con piezas
aprobadas cambió sin OK y dice cómo volver (`restaurar <módulo>` lo trae del commit del lock). Si una pieza rompe un video:
`retirar <id> --motivo=…` → la cobertura la da por hueco y ese video sale con fallback hasta que se arregle; `reponer <id>` la devuelve.
En producción, `catalogo-adoptado.json` guarda el historial de capas: volver = copiar la capa anterior.

**9. Receta escrita para especies nuevas en las dos pieles.** `kit-visual/receta-especie.js` (y el LEEME): se declara una receta
(colores, cuerpo, cabeza/hocico, ojos, patas, cola, parte con acento) y `especie()` la arma con las piezas aprobadas del ajolote y
el ratón. Probada con ornitorrinco, rana y medusa (`flotante()` para los que no tienen patas).

**10. Orden de adopción a producción por capas.** `catalogo/adoptar.mjs plan` (cada archivo en la primera capa que lo necesita;
una capa exige antes las capas de las que depende por imports):
- **Capa 0** núcleo y puerta (identidad, zonas, `captions.js` con el arreglo del frame 0 aprobado) — no cambia ningún video por sí sola.
- **Capa 1** rig de acciones, secundarios, fondos base, fallback (lib.js y kit-stick.js son byte a byte los de producción).
- **Capa 2** espacio + casco (lista: Perseverance 19-dic, Curiosity 23-dic). **Capa 3** cuerpo. **Capa 4** animales.
- **Capa 5** historia y planeta y **capa 7** receta y pedidos: OK de adopción de Pablo (18-dic, al cierre).
- **Capa 6** director de actuación: OK de adopción de Pablo (18-dic).
`copiar <capa> <producción>` simula; con `--aplicar` copia a `src/core/` y deja el manifiesto con md5.

## Pruebas finales
- `node --test tests/*.test.mjs` con los MP4 reales: **96/96**. Desde el ZIP de código extraído se saltan solo los que necesitan los MP4 reales.
- Python: tests 24/24, guionista 26/26, series 25/25.
- Contrato: completo 114 · heredado 37 · propuesta 1 · incompleto 0. `catalogo.mjs verificar`: lo aprobado está byte a byte como se aprobó.
- `node --test` corre los archivos en paralelo: las pruebas de CPU repiten la medición hasta 3 veces si la carga ajena las infla.

## Decisiones que se pidieron a Pablo (fase 5 e integración; respondidas arriba)
1. Hoja de historia y planeta (Stick e Inside Out): ¿aprobadas las 15 piezas? ¿Pompeya y dromón aprobados?
2. **Receta de especies**: ¿aprobados ornitorrinco, rana y medusa? El ornitorrinco sale el 23-dic: **su OK antes del 21-dic**.
3. **Pedidos del plan**: ¿aprobados huevo, reloj de arena, cristales de hielo, arcoíris y fondo río? (río y huevo también antes del 21-dic).
4. **Casco en Stick**: para que la puerta no lo confunda, el casco del palito quedó sin velo, sin aro de cuello y con el borde abierto
   en el cuello. ¿De acuerdo? (En Inside Out queda igual que la muestra aprobada.)
5. **Frame 0**: el pulpo y la rata topo ahora asoman desde el primer cuadro (antes entraban desde fuera). ¿De acuerdo?
6. **Capa 6**: ¿OK de adopción del director de actuación (`motor.actuacion`), que mueve las emociones ya aprobadas?
7. ¿OK de adopción a producción de las capas 0–4 en ese orden (espacio primero por Perseverance)?


---

# CIERRE: integración en Muse, probada por capas

## Qué se entrega
- `codigo-catalogo-final.zip`: TODO el código de todas las fases, sin ningún .md (kit-visual, catalogo, banco-cine, sonido, tests y datos,
  pipeline y motores de las tandas anteriores). Incluye `catalogo/aprobado.lock.json` (sello: md5 de cada módulo con piezas aprobadas).
- `documentos-catalogo-final.zip`: este plan, los LEEME, el README y el manifiesto archivo por archivo de los dos ZIP.
- Registro: 152 piezas, **149 aprobadas**. Siguen fuera de producción: `motor.mapa` y `motor.portada` (tanda 3, en sombra, sin OK)
  y gorro/corona/casco genérico (propuesta vetada). El casco burbuja vale solo en escenas de espacio.

## Paso a paso en Muse (CPU pura, sin GPU)
1. Requisitos de la máquina: Node ≥ 20, Playwright con su Chromium, ffmpeg y python3 (los mismos que ya usa el motor). El paso 3 los
   comprueba y se detiene si falta alguno.
2. Descomprimir el ZIP en una carpeta aparte (por ejemplo `~/catalogo-final`), **no** encima del motor.
3. Ensayo sin tocar nada (corre las pruebas de cada capa en Muse y muestra qué copiaría):
   `node catalogo/adoptar.mjs integrar <carpeta-del-motor>`
4. Integración real, capa por capa en orden 0 → 1 → 2 → 3 → 4 → 5 → 7 → 6 (todas con OK de adopción):
   `node catalogo/adoptar.mjs integrar <carpeta-del-motor> --aplicar`
   - antes de copiar una capa corre SUS pruebas en Muse (identidad, contrato, puerta, CPU relativa a la patada aprobada, MD5);
   - si pasan, la copia a `<motor>/src/core/`, guarda respaldo de lo que pisa y deja `catalogo-adoptado.json` con md5 y OK de adopción;
   - verifica byte a byte que producción = lo probado;
   - si una capa falla, se detiene ahí: esa capa no se copia y las anteriores quedan adoptadas y verificadas.
5. Si hace falta repetir solo algunas capas (por ejemplo tras un `deshacer`): `--capas=…` con la lista, en orden.
6. Día a día: `node catalogo/adoptar.mjs verificar <carpeta-del-motor>` (¿alguien tocó algo?) y
   `python3 -I catalogo/cobertura.py --plan <carpeta de guiones>` (pedidos de los próximos videos).
7. Vuelta atrás sin git: `node catalogo/adoptar.mjs deshacer <capa> <carpeta-del-motor>` devuelve los archivos que esa capa pisó.
   Si una pieza rompe un video: `node catalogo/catalogo.mjs retirar <id> --motivo="…"` → ese video sale con fallback hasta que se arregle.

## Qué hay que conectar en el motor (una vez)
- `captions.js` de la capa 0 ya trae el arreglo del frame 0 aprobado (gancho a tamaño completo).
- Para que la puerta valide cada render: en el `main.js` del motor, `import { instrumentarOP } from './core/identidad.js'` y
  `instrumentarOP(window.OP, draw, cv)` (2 líneas; ver la cabecera de `identidad.js`), y cada escena declara formato, protagonista,
  mundo y tema (`OP.decl`). Las escenas de `banco-cine/catalogo-demo.js` sirven de plantilla de uso de cada pieza.
- Los módulos usan `./lib.js`, `./figura.js`, `./identidad.js`… en `src/core/`: van todos juntos por capas.

## Pruebas del cierre
- En el repo, con los MP4 reales: `node --test tests/*.test.mjs` **97/97**; Python: tests 24/24, guionista 26/26, series 25/25.
- Desde el ZIP final extraído, como en Muse: **96 pasan, 1 se salta** (la muestra del rehecho no va en el ZIP), Python igual.
- **Ensayo completo de integración** desde el ZIP extraído sobre una carpeta de motor de prueba:
  `integrar --aplicar` → requisitos OK · sello OK · capa 0 (13 pruebas, 40 s) · capa 1 (12, 14 s) · capa 2 (8, 89 s) · capa 3 (8, 115 s) ·
  capa 4 (7, 93 s) · capa 6 (12, 13 s): **todas adoptadas y verificadas byte a byte, ~6 min en total** en este contenedor de 4 núcleos.
  Luego `--capas=5,7` (historia, receta y pedidos): pruebas OK y adoptadas; `deshacer 7` la retiró y `verificar` siguió en OK.
- En el ensayo, la prueba de la capa 3 se quedó esperando dentro del primer runner (sola pasaba): se corrigió corriendo cada capa en un
  proceso aparte, sin stdin, con registro en `<motor>/.catalogo-pruebas/capa-N.log` y corte a los 40 min. Con eso pasó completo.
- Las pruebas de la capa 0 que usan los MP4 reales del canal se saltan si no están; en Muse se pueden activar con
  `IDENTIDAD_REALES=<carpeta con video-01/02-liviano.mp4>` e `IDENTIDAD_VIDEO3=<video-03-liviano.mp4>`.

## Cobertura al cierre (los 4 guiones de prueba)
- Océanos / OSIRIS-APEX (Stick): **10/10 escenas cubiertas**.
- Piloto corazón (Inside Out): 7 cubiertas; 1 hueco, la «bandeja» (no es de ninguna fase): sale con fallback bonito o se pide con contrato.
- Rata topo (Inside Out): 5 cubiertas; 1 parcial, el «medidor», que existe solo en Stick (adaptarlo a Inside Out es un pedido con contrato).
- Plantilla rover en Marte: cubierta. Plan de la serie, episodios 2–7 (21 al 31-dic): **sin pedidos pendientes**.


## Adopción completa (18-dic, último OK de Pablo)
Pablo dio el OK de adopción de las capas 5 (historia y planeta) y 7 (receta de especies y pedidos del plan). Con eso **todas** las capas
tienen OK de adopción y `integrar --aplicar`, sin más opciones, adopta el catálogo completo en orden 0 → 1 → 2 → 3 → 4 → 5 → 7 → 6,
probando cada capa en Muse antes de copiarla. Ensayo final desde el ZIP extraído: ver el informe de esta entrega.
- Ensayo final: en una corrida de toda la suite en paralelo, una prueba de identidad quedó esperando a un Chromium que dejó de
  responder. Arreglo en el runner de la puerta (`check-identidad.mjs`): cada llamada a DevTools tiene tope (180 s,
  `IDENTIDAD_TOPE_CDP`) y, si Chromium se cuelga o se cae, la corrida se repite una vez con un navegador nuevo. Ninguna regla cambió;
  el sello (`aprobado.lock.json`) se renovó con ese archivo.

## Ensayo final de la entrega (catálogo completo, desde el ZIP extraído, como en Muse)
- `node --test tests/*.test.mjs`: **96 pasan, 1 se salta** (la muestra del rehecho no va en el ZIP). Python: 24/24, guionista 26/26, series 25/25.
- `integrar --aplicar`, sin opciones: requisitos OK · sello OK · capas **0 → 1 → 2 → 3 → 4 → 5 → 7 → 6**, cada una con sus pruebas en
  verde antes de copiarse (13 · 12 · 8 · 8 · 7 · 7 · 7 · 12 pruebas), las 8 adoptadas con su OK de adopción y verificadas byte a byte;
  **unos 10 minutos** en un contenedor de 4 núcleos sin GPU.
