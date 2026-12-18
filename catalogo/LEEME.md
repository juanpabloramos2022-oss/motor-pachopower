# Catálogo de piezas — LEEME por familia

Todo en **sombra**: nada de aquí va a producción sin el OK de Pablo a la hoja de su familia.

## Cómo se usa

```bash
node catalogo/catalogo.mjs lista                       # qué hay: estado, familia, id, pieles
node catalogo/catalogo.mjs contrato                    # contrato de cada pieza (a b c d) + resumen
node catalogo/catalogo.mjs contrato accion.patear --identidad   # con (a) identidad: corre la escena en Chromium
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
83 piezas: 40 aprobadas (las de producción, registradas tal cual), 41 en sombra (lo nuevo), 2 propuestas (accesorios).

## Contrato de pieza («pieza sin contrato = no existe para producción»)

| letra | qué exige | cómo se comprueba |
|---|---|---|
| a | identidad en verde | la escena de la pieza pasa `check-identidad` (puerta de la tanda 4) |
| b | hoja de muestras de su familia | el archivo de `muestra` existe (en el ZIP de código, sin `muestras/`, queda «no verificable», no falla) |
| c | test determinista | el test declarado existe; los del catálogo verifican MD5 idéntico en dos renders |
| d | registrada | `modulo` existe y exporta `funcion` |
| e | veto de subtítulo / tercio inferior | va dentro de (a): la misma puerta veta subtítulo y tercio inferior |

Estados del contrato: `completo` (a–d), `heredado` (pieza aprobada de producción sin muestra ni test en este repo: se respeta tal cual),
`incompleto` (falla algo: exit 1 si es una pieza aprobada), `propuesta` (accesorios: decide Pablo con muestra).
Hoy: completo 44 · heredado 37 · propuesta 2 · incompleto 0.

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
Props de mano (caja, pan, taza, lápiz) en `PROPS_MANO`. Telescopio y microscopio como objeto son de la fase 2 / 3:
hoy la acción existe pero el prop no (cobertura lo marca *parcial*).
Emociones (`emocion.*`): las 8 del banco de actuación, registradas en sombra.
Muestras: `hoja-acciones-{stick,insideout}-720x1280.jpg`, `prueba-patada-{stick,insideout}-720x1280-60.mp4`.

### props
Producción (aprobados): domésticos (teléfono, botella, lata, linterna, mochila, nevera, sofá, lámpara, puerta, ventana, cuadro, planta,
encimera) y cuerpo (corazón, puño). Sombra: props de mano. Los props por mundo (espacio, cuerpo, animales, historia) son las fases 2–5:
están en `demanda.json`, todavía no en el registro.

### fondos (`kit-visual/fondos.js`)
Aprobados: sala, cocina, pasillo (Stick). Sombra: `nocheCanal` (exterior noche de producción: estrellas, columnas, suelo),
`interiorIO` (cuarto Inside Out), `fondoDato` (fondo plano para dato gigante).

### efectos
Aprobados: glow, sombra de contacto, grano, viñeta, impacto. Sombra: `efecto.fallback-bonito` (`kit-visual/fallback.js`).

### transiciones
fade, circle, wipe, zoom (producción, heredadas). El fundido sigue en 0,28 s (decisión de Pablo).

### accesorios (propuesta)
`accesorio.casco-burbuja` (para astronauta, fase 2) y `accesorio.gorro-corona-casco`. **No existen para producción**:
la cobertura los marca BLOQUEADO hasta que Pablo apruebe una muestra.

## Anti-hueco (`cobertura.py`)

El guion declara por escena: protagonista (tipo + pieza), acciones, props, efectos, fondo. Para cada pedido:

- **cubierto**: pieza aprobada en la piel del video.
- **parcial**: existe en sombra, o existe pero en otra piel, o la acción existe y el prop no.
- **bloqueado**: depende de un accesorio sin aprobar.
- **hueco**: no existe. Dice qué pieza construir y en qué fase (`demanda.json`), y la salida mientras tanto:
  **FALLBACK BONITO** = silueta + luz de foco + dato gigante (única capa de texto) + sonido diegético según el mundo.

Nunca se improvisa: o se construye la pieza (con su contrato) o se reescribe la escena con piezas que existen o con el fallback.
