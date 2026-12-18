# Catálogo de piezas — LEEME por familia

Nada va a producción sin el OK de Pablo a la hoja de su familia. Fases 0 y 1: **aprobadas** (18-dic). Fase 2 (espacio): **en sombra**, espera veredicto.

## Cómo se usa

```bash
node catalogo/catalogo.mjs lista                       # qué hay: estado, familia, id, pieles
node catalogo/catalogo.mjs contrato                    # contrato de cada pieza (a b c d) + resumen
node catalogo/catalogo.mjs contrato accion.patear --identidad   # con (a) identidad: corre la escena en Chromium
node catalogo/catalogo.mjs contrato --cpu                       # con (f) CPU: mide cada pieza sin GPU (como la VM de pacho)
node banco-cine/perf.mjs "perf=espacio.sol&piel=stick"           # ms por cuadro de una pieza sola (mediana, p95, primer cuadro)
node banco-cine/catalogo.mjs hoja "escena=pieza&id=espacio.sol&piel=insideOut" f.jpg --t=1   # una pieza como protagonista
python3 -I catalogo/cobertura.py tests/datos/cobertura/oceanos.escenas.json    # anti-hueco de un guion (salida legible)
python3 -I catalogo/cobertura.py <escenas.json> --json                         # lo mismo para máquinas; exit 1 si hay HUECO
node banco-cine/catalogo.mjs hoja  "hoja=acciones&piel=insideOut" out.jpg      # hoja de muestras 720×1280
node banco-cine/catalogo.mjs hoja  "escena=patada&piel=stick" f.jpg --t=2.6    # un fotograma de una escena
node banco-cine/catalogo.mjs video "escena=patada&piel=stick" out.mp4          # 720×1280 a 60 fps
```

## Registro (`catalogo.json`)

Cada pieza: `id`, `familia`, `mundo`, `estilos` (pieles en las que existe), `modulo` + `funcion` (dónde vive en el código),
`estado` (`aprobada` · `sombra` · `propuesta`), `origen`, `alias` (palabras con que la pide un guion), `parametros`,
`escena` (query de `banco-cine/catalogo.html` que la muestra), `muestra`, `test`.
96 piezas. Aprobadas: las de producción (tal cual) y las de las fases 0 y 1 (OK de Pablo, 18-dic). En sombra: las 13 de la fase 2 (espacio)
y las 8 emociones del banco de actuación (no estaban en la hoja de 0–1). Propuestas: 2 accesorios.

## Contrato de pieza («pieza sin contrato = no existe para producción»)

| letra | qué exige | cómo se comprueba |
|---|---|---|
| a | identidad en verde | la escena de la pieza pasa `check-identidad` (puerta de la tanda 4) |
| b | hoja de muestras de su familia | el archivo de `muestra` existe (en el ZIP de código, sin `muestras/`, queda «no verificable», no falla) |
| c | test determinista | el test declarado existe; los del catálogo verifican MD5 idéntico en dos renders |
| d | registrada | `modulo` existe y exporta `funcion` |
| e | veto de subtítulo / tercio inferior | va dentro de (a): la misma puerta veta subtítulo y tercio inferior |
| f | liviana para CPU (la VM de pacho no tiene GPU) | con `--cpu`: la pieza sola, en cada piel y a tamaño de protagonista, cuesta ≤ 0,30 × la patada Inside Out aprobada medida en la misma corrida; primer cuadro (armar sprites) ≤ 120 ms. Escenas completas ≤ 1,2 × |

Estados del contrato: `completo` (a–d), `heredado` (pieza aprobada de producción sin muestra ni test en este repo: se respeta tal cual),
`incompleto` (falla algo: exit 1 si es una pieza aprobada), `propuesta` (accesorios: decide Pablo con muestra).
Hoy: completo 57 · heredado 37 · propuesta 2 · incompleto 0.

## Familias

### personajes
- `personaje.stick.person` = `person()` de producción (`kit-visual/kit-stick.js`, byte a byte). Nunca cabeza blanca.
- `personaje.insideOut.heroe` = piel rayos X fija de producción.
- `personaje.secundario` (sombra): **misma piel** que el héroe; solo varía **escala** y **un rasgo de tinta**: `pelo`, `barba`, `moño`.
  Otro rasgo lanza error. Accesorios: ninguno (gorro, casco, corona = FAIL hasta que Pablo apruebe una muestra).
  Muestras: `muestras/catalogo/hoja-secundarios-{stick,insideout}-720x1280.jpg`.

### acciones (`kit-visual/acciones.js`)
Rig único: **una pose** en el vocabulario de ángulos de `person()`; `stickPose` la dibuja con `person()` y `insideOutPose`
la pasa por cinemática directa a la figura Inside Out. Misma pose, dos pieles.
20 acciones, cada una con **antic → contacto → reacción → asentamiento**:
patear, recibir-patada, caer-espaldas, caer-frente, resbalar, empujar, ser-empujado, cargar, señalar, nadar, volar, saltar,
correr, sentarse, dormir, comer, beber, escribir, mirar-telescopio, mirar-microscopio.
`accion(id, t)` devuelve la pose; `faseEn(id, t)` la fase. Las caídas giran sobre la cadera y quedan apoyadas en el suelo.
Props de mano (caja, pan, taza, lápiz) en `PROPS_MANO`. El telescopio como objeto llegó con la fase 2 (sombra); el microscopio llega con la fase 3.
Emociones (`emocion.*`): las 8 del banco de actuación, registradas en sombra.
Muestras: `hoja-acciones-{stick,insideout}-720x1280.jpg`, `prueba-patada-{stick,insideout}-720x1280-60.mp4`.

### props
Producción (aprobados): domésticos (teléfono, botella, lata, linterna, mochila, nevera, sofá, lámpara, puerta, ventana, cuadro, planta,
encimera) y cuerpo (corazón, puño). Aprobados también los props de mano (fases 0–1). Los props de espacio ya están (fase 2, ver abajo); cuerpo, animales e historia son las fases 3–5
(`demanda.json`).

### fondos (`kit-visual/fondos.js`)
Aprobados: sala, cocina, pasillo (Stick). Sombra: `nocheCanal` (exterior noche de producción: estrellas, columnas, suelo),
`interiorIO` (cuarto Inside Out), `fondoDato` (fondo plano para dato gigante).

### efectos
Aprobados: glow, sombra de contacto, grano, viñeta, impacto. Sombra: `efecto.fallback-bonito` (`kit-visual/fallback.js`).

### transiciones
fade, circle, wipe, zoom (producción, heredadas). El fundido sigue en 0,28 s (decisión de Pablo).

### espacio (`kit-visual/espacio.js`, fase 2, sombra)
Misma geometría y dos acabados: **Stick** plano como los props de `kit-stick.js` (color base + media luna de sombra plana + filo de luz,
sin contorno; el palito sigue siendo de tinta) e **Inside Out** con volumen como el corazón v2 (degradado, contorno suave, brillo).
- props: `cohete` (fuego, humo, inclinación), `rover` (seis ruedas que giran con lo recorrido, suspensión, mástil que mira, brazo que se
  extiende y taladra; `brazoRover()` da la geometría), `telescopio`, `planeta` (tierra, luna, marte, saturno; `fase` para media luna;
  la superficie gira), `sol`, `agujeroNegro` (disco que gira, lente, anillo de fotones), `meteorito`, `galaxia`, `sonda`.
- efectos: `destello` (con su envolvente), `halo` (pre-renderizado), `estelas` (velocidad).
- fondos: `fondoEspacio` (se repite sin costura: la cámara puede subir sin fin), `fondoMarte` (Stick atardecer oscuro; IO día claro),
  `fondoPlataforma` (torre + plataforma; Stick noche, IO atardecer).
- Todo lo estático es un sprite que se pinta una vez; por cuadro solo hay drawImage y pocas primitivas. Sin filtros ni blur, sin «screen».
- Escenas de muestra: `escena=cohete` (ignición → despegue → la cámara lo sigue hasta ver la Tierra) y `escena=rover` (entra, mira,
  extiende el brazo, taladra, destello en la muestra), y `escena=pieza&id=…` para cada pieza sola. Hojas: `hoja=espacio`.
- Lo que cuentan las muestras es genérico («un rover explora Marte y taladra rocas»); los datos de Perseverance y Curiosity los pone el guion.

### accesorios (propuesta)
`accesorio.casco-burbuja` (para astronauta: ya tiene muestra, `muestras/catalogo/espacio/propuesta-casco-burbuja-720x1280.jpg`) y `accesorio.gorro-corona-casco`. **No existen para producción**:
la cobertura los marca BLOQUEADO hasta que Pablo apruebe una muestra.

## Anti-hueco (`cobertura.py`)

El guion declara por escena: protagonista (tipo + pieza), acciones, props, efectos, fondo. Para cada pedido:

- **cubierto**: pieza aprobada en la piel del video.
- **parcial**: existe en sombra, o existe pero en otra piel, o la acción existe y el prop no.
- **bloqueado**: depende de un accesorio sin aprobar.
- **hueco**: no existe. Dice qué pieza construir y en qué fase (`demanda.json`), y la salida mientras tanto:
  **FALLBACK BONITO** = silueta + luz de foco + dato gigante (única capa de texto) + sonido diegético según el mundo.

Nunca se improvisa: o se construye la pieza (con su contrato) o se reescribe la escena con piezas que existen o con el fallback.
