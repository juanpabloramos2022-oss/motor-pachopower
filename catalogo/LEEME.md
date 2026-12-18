# Catálogo de piezas — LEEME por familia

**Catálogo cerrado (18-dic):** fases 0–5 **aprobadas**, con las 8 emociones, la receta de especies y los pedidos del plan.
OK de adopción de TODAS las capas (0–7). Integración en Muse probada por capas: `node catalogo/adoptar.mjs integrar <motor> --aplicar`
(PLAN-CATALOGO.md, «Cierre»). Nada nuevo entra sin el OK de Pablo a su hoja.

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
152 piezas. Aprobadas (149): producción tal cual, fases 0–5, las 8 emociones, receta y pedidos, director de actuación y puerta de
identidad, y el casco burbuja solo para espacio. En sombra (2): motor.mapa y motor.portada (tanda 3). Propuesta (1): gorro/corona/casco genérico.
Estados: `aprobada` · `sombra` · `propuesta` · `retirada` (rompió un video: la cobertura la trata como hueco y sale el fallback).

## Contrato de pieza («pieza sin contrato = no existe para producción»)

| letra | qué exige | cómo se comprueba |
|---|---|---|
| a | identidad en verde | la escena de la pieza pasa `check-identidad` (puerta de la tanda 4) |
| b | hoja de muestras de su familia | el archivo de `muestra` existe (en el ZIP de código, sin `muestras/`, queda «no verificable», no falla) |
| c | test determinista | el test declarado existe; los del catálogo verifican MD5 idéntico en dos renders |
| d | registrada | `modulo` existe y exporta `funcion` |
| e | veto de subtítulo / tercio inferior | va dentro de (a): la misma puerta veta subtítulo y tercio inferior |
| f | liviana para CPU (la VM de Muse no tiene GPU) | con `--cpu`: la pieza sola, en cada piel y a tamaño de protagonista, cuesta ≤ 0,30 × la patada Inside Out aprobada medida en la misma corrida; primer cuadro (armar sprites) ≤ 120 ms. Escenas completas ≤ 1,2 × |

Estados del contrato: `completo` (a–d), `heredado` (pieza aprobada de producción sin muestra ni test en este repo: se respeta tal cual),
`incompleto` (falla algo: exit 1 si es una pieza aprobada), `propuesta` (accesorios: decide Pablo con muestra).
Hoy: completo 114 · heredado 37 · propuesta 1 · incompleto 0. (f) se mide por piel; si no entra, repite hasta 3 veces y se queda con la mejor razón
(la carga de otros procesos solo infla tiempos).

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
  Ajuste de integración (Stick): sin velo sobre la cabeza, sin aro de cuello y el borde abierto donde pasa el cuello, para que el palito
  siga siendo UNA figura de tinta (el modo MP4 lo leía como «cabeza no de tinta»: falso positivo). En Inside Out queda igual que la muestra.
- gorro / corona / casco genérico: siguen como propuesta (vetados).

### cuerpo (`kit-visual/cuerpo.js`, fase 3, APROBADA 18-dic)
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
- **Regla de Pablo (veredicto fase 3), ejecutada por la puerta:** en Stick el órgano va SIEMPRE dentro de la lupa que sale del palito
  (un órgano suelto = FAIL); en Inside Out va directo como protagonista cuando la escena es del órgano y con lupa cuando la escena
  es del héroe (persona). En la escena de pieza Stick el palito está en su mundo de noche y el tejido solo se ve dentro de la lupa.

### animales de la serie (`kit-visual/animales.js`, fase 4, APROBADA 18-dic: Stick de tinta + ojos blancos + un acento; IO receta del video 1)
- **Piel de animal** (a confirmar con la hoja): en **Inside Out**, el animal aprobado del **video 1** (ajolote y ratón): formas
  suaves y redondas sin contorno, panza más clara, ojo de cuenta negra con brillo, sonrisa fina y rubor. En **Stick**, el animal habla
  el idioma del palito: cuerpo de **tinta**, ojos y boca **blancos como person()** y **un solo color de acento** que identifica la
  especie (agallas del ajolote, rayas de la abeja, astas del reno, dientes de la rata topo, ventosas del pulpo…).
- animales: `ajolote`, `raton`, `rataTopo` (cava: los dientes castañetean), `pulpo` (8 brazos que se enrollan, nada a chorro),
  `pez`, `abeja` (alas que baten), `reno` (camina, astas), `tardigrado`, `camaronMantis` (`golpe` 0..1 con la maza; en IO ojos de
  colores), `fosil` de dinosaurio (huesos color hueso en las dos pieles: es un objeto).
- del episodio 1 (rata topo): `flechas` (flujo de aire/agua por una curva) y `camaraLab` (caja de vidrio sellada con manómetro).
- fondos: `fondoAgua` (el mar del video 1), `fondoLaboratorio` (el laboratorio del video 1), `fondoCampo`, `fondoMadriguera` y
  `fondoNieve` (estos dos estaban en la fase 5; se adelantaron porque los piden la rata topo y el reno).
- Escenas de muestra: `escena=pulpo` (entra nadando → lupa con sus tres corazones), `escena=ratatopo` (avanza por el túnel y cava
  con los dientes) y `escena=pieza&id=animal.…` para cada animal en su hábitat. Hoja: `hoja=animales`.

### historia y planeta (`kit-visual/historia.js`, fase 5, APROBADA 18-dic)
- historia: `barco` (dromón con remos, vela y sifón de fuego griego), `muralla` (bandera que ondea), `piramide`, `templo`,
  `letrina` romana (el agua corre), `daga` (brillo que la recorre), `calendarioMaya` (el anillo de 52 gira), `ciudadSumergida`,
  `panPompeya` (carbonizado, puede humear).
- fondos de planeta: `fondoMar` (olas en capas), `fondoDesierto`, `fondoVolcan` (`erupcion` 0..1: lava, humo, piedras),
  `fondoCiudadNoche` (ventanas que se encienden), `fondoBosque`, `fondoTunel` (anillos que se acercan, rieles; oscuro en las dos pieles).
- Las personas de época son el héroe del canal sin ropa ni accesorios: la época la cuentan el mundo, los objetos y el dato.
- Escenas: `escena=pompeya` (el héroe señala el Vesubio → lupa al pan), `escena=dromon` (la galera rema y lanza fuego griego). Hoja: `hoja=historia`.

### receta de especies (`kit-visual/receta-especie.js`) — cómo se suma una especie nueva sin inventar piel
1. Se escribe una RECETA (no un dibujo): colores (`io` cuerpo IO, `panza`, `extra`, `acento` = el único color en Stick), cuerpo
   (elipse), cabeza (`hocico`: pico · redondo · punta), `ojos` (lado · arriba), `patas` (cortas · rana · ninguna), `cola`
   (castor · larga · ninguna) y qué parte lleva el acento. Nadadores sin patas: `flotante(receta)`.
2. `especie(receta)` la arma con las piezas del ajolote y el ratón aprobados: IO = receta del video 1; Stick = tinta + ojos blancos + acento.
3. Registro en `catalogo.json` (sombra, sonido, `escena=pieza&id=…`), hábitat (`habitat` en la receta), `node catalogo/zonas.mjs`.
4. Hoja + puerta + CPU + MD5 (tests) → OK de Pablo. Así se hicieron **ornitorrinco, rana y medusa** (los pide el plan de la serie).

### pedidos del plan (`kit-visual/objetos.js`)
Las piezas que `cobertura.py --plan` pidió para los próximos episodios: `huevo` (eclosiona), `relojArena` (la arena baja),
`cristalesHielo` (crecen), `arcoiris` (7 bandas; `bandas: 12` = más colores), `fondoRio`. En sombra, con su hoja (`hoja=pedidos`).

## Anti-hueco (`cobertura.py`)

El guion declara por escena: protagonista (tipo + pieza), acciones, props, efectos, fondo. Para cada pedido:

- **cubierto**: pieza aprobada en la piel del video.
- **parcial**: existe en sombra, o existe pero en otra piel, o la acción existe y el prop no.
- **bloqueado**: depende de un accesorio sin aprobar.
- **hueco**: no existe. Dice qué pieza construir y en qué fase (`demanda.json`), y la salida mientras tanto:
  **FALLBACK BONITO** = silueta + luz de foco + dato gigante (única capa de texto) + sonido diegético según el mundo.

Nunca se improvisa: o se construye la pieza (con su contrato) o se reescribe la escena con piezas que existen o con el fallback.

### Pedidos del plan (anti-hueco ANTES de necesitar)
`python3 -I catalogo/cobertura.py --plan tests/datos/cobertura/plan --hoy=AAAA-MM-DD [--escribir]` recorre las declaraciones de los
próximos videos (con `fecha`) y arma la cola: pieza, estado, primer video, **fecha límite**, **quién** y **qué sale si no llega**.
Un hueco lo construye Claude en sombra con contrato y manda la hoja 3 días antes; una pieza en sombra necesita el OK de Pablo 2 días
antes; si no llega, ese día sale el FALLBACK BONITO. El tema nunca se descarta por falta de gráfico.

## Herramientas de integración (resumen; detalle en PLAN-CATALOGO.md, «Integración al flujo diario»)

| para qué | comando |
|---|---|
| sellar lo aprobado / ver si cambió | `node catalogo/catalogo.mjs lock` · `node catalogo/catalogo.mjs verificar` |
| sacar una pieza que rompió un video / devolverla | `node catalogo/catalogo.mjs retirar <id> --motivo="…"` · `reponer <id>` · `restaurar <módulo>` |
| adoptar a producción por capas | `node catalogo/adoptar.mjs plan` · `integrar <motor> [--aplicar] [--capas=…]` (prueba cada capa y solo entonces copia) · `verificar <motor>` · `deshacer <capa> <motor>` |
| dónde va la acción de cada pieza | `node catalogo/zonas.mjs` → `kit-visual/zonas-datos.js`; uso: `kit-visual/zonas.js` (`cajaPieza`, `zonaSubtitulo`, `encajar`) |
| sonido diegético por pieza | `python3 -I sonido/diegeticos.py lista · render <receta> out.wav · pieza <id>` (campo `sonido` / `sonidos`) |
| costo real de una escena completa | `node banco-cine/perf.mjs "escena=estres&piel=insideOut"` (tope 1,5 × la patada IO) |
