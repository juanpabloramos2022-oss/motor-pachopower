# Catálogo de piezas — LEEME por familia

Nada va a producción sin el OK de Pablo a la hoja de su familia. Fases 0, 1 y 2 (espacio): **aprobadas** (18-dic). Fase 3 (cuerpo): **en sombra**, espera veredicto.
Las 8 emociones del banco de actuación siguen en sombra; su hoja va con la fase 3.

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
112 piezas. Aprobadas (83): producción tal cual, fases 0 y 1, fase 2 (espacio) y el casco burbuja solo para espacio.
En sombra (28): las 16 de la fase 3 (cuerpo), las 8 emociones y 4 piezas del motor. Propuesta (1): gorro/corona/casco genérico.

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
Hoy: completo 74 · heredado 37 · propuesta 1 · incompleto 0.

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

### espacio (`kit-visual/espacio.js`, fase 2, APROBADA 18-dic: producción para Perseverance 19-dic y Curiosity 23-dic)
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

### accesorios (`kit-visual/accesorios.js`)
- **casco burbuja: APROBADO solo en escenas de espacio, en Stick e Inside Out** (Pablo, 18-dic). Se pide con
  `stickPose(pose, { accesorio: 'casco-burbuja' })` o `insideOutPose(...)` y la escena declara `tema: 'espacio'`. Se dibuja en un bloque
  `accesorio` que la puerta valida contra el tema (`CONTRATO.accesoriosPorTema`): en cualquier otro tema la puerta FALLA y la cobertura
  lo marca BLOQUEADO. Vidrio casi transparente: la tinta del palito y la cara rayos X se siguen leyendo. Muestra: `escena=astronauta`.
- gorro / corona / casco genérico: siguen como propuesta (vetados).

### cuerpo (`kit-visual/cuerpo.js`, fase 3, sombra)
Mismo método que espacio (geometría única, acabado por piel con `vol()`, estático en sprites). El protagonista «cuerpo» es de
Inside Out (taxonomía); en Stick los órganos van como **objeto dentro de una lupa** junto al palito, que sigue siendo solo tinta.
- órganos: `cerebro` (impulsos que viajan; `amigdala` 0..1 la enciende), `amigdala`, `pulmones` (respiran), `corazon` (en Inside Out
  dibuja el corazón v2 aprobado; lo nuevo es la versión Stick), `estomago` (se contrae; `deshace` disuelve la comida en el jugo),
  `intestino` (bolos que avanzan), `ojo` (mira, dilata, parpadea), `pielCapas` (corte con pelo y sudor), `hueso`.
- microbiología: `bacteria` (bacilo con flagelos o coco), `celula` (núcleo, mitocondrias), `glandula` salival (gotas por el conducto).
- laboratorio: `microscopio` (para la acción aprobada `mirar-microscopio`).
- efectos: `chispas` (impulso, descarga), `lupa` (acercamiento con cola hacia un punto del cuerpo; sirve en cualquier tema).
- fondo: `fondoCuerpo` (`tejido` o `sangre` con glóbulos): Stick granate oscuro (mundo oscuro), Inside Out rosa claro (mundo claro).
- Escenas de muestra: `escena=digestion` (come pan → lupa a la panza: el estómago lo deshace), `escena=susto` (sobresalto → lupa a la
  cabeza: la amígdala se enciende y el corazón se acelera) y `escena=pieza&id=cuerpo.…`. Hojas: `hoja=cuerpo`, `hoja=emociones`.
- Puerta: un prop que el héroe SOSTIENE (pan, taza…) ya no cuenta como piel ajena en la máscara del palito (se excluye su caja).

## Anti-hueco (`cobertura.py`)

El guion declara por escena: protagonista (tipo + pieza), acciones, props, efectos, fondo. Para cada pedido:

- **cubierto**: pieza aprobada en la piel del video.
- **parcial**: existe en sombra, o existe pero en otra piel, o la acción existe y el prop no.
- **bloqueado**: depende de un accesorio sin aprobar.
- **hueco**: no existe. Dice qué pieza construir y en qué fase (`demanda.json`), y la salida mientras tanto:
  **FALLBACK BONITO** = silueta + luz de foco + dato gigante (única capa de texto) + sonido diegético según el mundo.

Nunca se improvisa: o se construye la pieza (con su contrato) o se reescribe la escena con piezas que existen o con el fallback.
