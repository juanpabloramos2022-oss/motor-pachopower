# Catálogo — plan y entrega de las fases 0 y 1 (2026-12-18)

Pedido de Pablo: que el motor encaje distintas escenas y ampliar el catálogo, cubriendo **todos los estilos y tipos de protagonista**
(Inside Out y Stick por defecto; Paper Atlas y Map Shorts cuando el tema lo pide). Todo en sombra.

## Fases

| fase | qué | estado |
|---|---|---|
| 0 | registro (`catalogo/catalogo.json`) + contrato ejecutable + cobertura anti-hueco | **entregada: espera veredicto** |
| 1 | rig único de acciones + secundarios + prueba reina «uno patea, el otro cae» | **entregada: espera veredicto** |
| 2 | espacio: cohete, rover, telescopio, planeta, sol, agujero negro, meteorito, galaxia, sonda, destello, fondo espacio — **fecha dura 23-dic (Curiosity)** | no empezada (espera OK de 0–1) |
| 3 | cuerpo: cerebro, pulmones, intestino, ojo, piel, hueso, bacteria, célula, glándula, estómago, amígdala | no empezada |
| 4 | animales de la serie: pulpo, ajolote, tardígrado, camarón mantis, reno, abeja, pez, fósil, rata topo, ratón | no empezada |
| 5 | historia y planeta: barco, muralla, pirámide, templo… + mar, desierto, nieve, volcán, ciudad noche, bosque, túnel, madriguera | no empezada |

Cada fase termina con su hoja de muestras para veredicto de Pablo antes de seguir con la siguiente.

## Qué se entrega (fases 0 y 1)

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
