# Catálogo — plan y entregas por fase (2026-12-18)

**Estado:** fases 0, 1, 2 y 3 APROBADAS por Pablo (18-dic), y las 8 emociones. Fase 4 (animales) entregada en sombra: espera veredicto.

Pedido de Pablo: que el motor encaje distintas escenas y ampliar el catálogo, cubriendo **todos los estilos y tipos de protagonista**
(Inside Out y Stick por defecto; Paper Atlas y Map Shorts cuando el tema lo pide). Todo en sombra.

## Fases

| fase | qué | estado |
|---|---|---|
| 0 | registro (`catalogo/catalogo.json`) + contrato ejecutable + cobertura anti-hueco | **aprobada (18-dic)** |
| 1 | rig único de acciones + secundarios + prueba reina «uno patea, el otro cae» | **aprobada (18-dic)** |
| 2 | espacio: cohete, rover, telescopio, planeta, sol, agujero negro, meteorito, galaxia, sonda, destello, fondos espacio / Marte / plataforma — **fechas duras: Perseverance 19-dic, Curiosity 23-dic** | **aprobada (18-dic)** |
| 3 | cuerpo: cerebro, amígdala, pulmones, corazón (Stick), estómago, intestino, ojo, piel, hueso, bacteria, célula, glándula, microscopio + chispas, lupa, fondo cuerpo | **aprobada (18-dic)** |
| 4 | animales de la serie: pulpo, ajolote, tardígrado, camarón mantis, reno, abeja, pez, fósil, rata topo, ratón + flechas, cámara de laboratorio + fondos agua, laboratorio, campo, madriguera, nieve | **entregada en sombra: espera veredicto** |
| 5 | historia y planeta: barco, muralla, pirámide, templo… + mar, desierto, volcán, ciudad noche, bosque, túnel (madriguera y nieve se adelantaron a la fase 4) | no empezada |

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

# Fase 4 · ANIMALES DE LA SERIE (entregada en sombra, 18-dic)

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

## Decisiones para Pablo (fase 4)

1. Hoja de animales (Stick e Inside Out): ¿aprobados los 10 animales, las flechas, la cámara de laboratorio y los 5 fondos?
2. **Piel de animal en Stick**: cuerpo de tinta + ojos y boca blancos + un color de acento por especie. ¿Así, o prefieres el animal a
   color plano (como los props) junto al palito?
3. **Inside Out**: todos los animales siguen la receta del ajolote y el ratón del video 1. ¿Bien?
4. Escenas pulpo y rata topo: ¿movimiento y timing aprobados?
5. Madriguera y nieve se adelantaron de la fase 5: ¿de acuerdo?
6. Para seguir con la fase 5 (historia y planeta) necesito el OK de la fase 4.
