# Investigación: ¿se puede mejorar la calidad visual de los motores Faceless?

**Fecha:** 2026-12-17 · **Orden de pablo:** investigar antes de opinar; lo actual está bien, no mal.
**Alcance cumplido:** solo lectura e investigación web. No se tocó producción, ni los videos de hoy, ni crons, ni skills. Nada publicado, $0 gastado.

---

## Respuesta corta

**Sí, se pueden modificar, y mucho. No hace falta un motor nuevo: conviene un híbrido** — quedarse con el motor actual (que es bueno y rápido) y añadirle una **capa de efectos y actuación** encima, pieza por pieza, probada en videos de prueba antes de tocar producción.

La razón de fondo: hoy el límite visual **no es el motor, es que casi no usamos lo que el motor ya sabe hacer**. El código dibuja casi todo con colores planos: en los kits de los 3 estilos hay **cero gradientes**, cero modos de mezcla (multiply/screen), cero texturas, cero sombras de contacto bajo los personajes, cero transiciones entre escenas (corte seco) y una cámara que solo hace zoom. Todo eso se puede añadir dentro del mismo Canvas 2D sin GPU y sin frenar el render, si se hace con la técnica correcta: **pre-renderizar una vez lo caro (luz, textura, fondo desenfocado) y animar solo posición/escala/opacidad**.

Lo que NO conviene: WebGL/shaders a pantalla completa, Rive, filtros animados tipo turbulencia a pantalla completa. En esta VM sin GPU eso es lo más caro que existe y comería el tiempo de los 3 videos diarios (evidencia abajo).

---

## (a) Cómo funcionan hoy los motores por dentro, en cristiano

### No son 4 motores: es 1 motor con 3 disfraces + 1 motor de mapas aparte

Evidencia: los archivos núcleo `src/core/lib.js` y `src/core/timing.js` son **idénticos byte a byte** en Inside Out, Stick Story y Paper Atlas (mismo hash md5 en los tres `example/` de `~/workspace/custom-skills/faceless-shorts/styles/`). Lo que cambia por estilo es solo:

- `src/core/kit.js` — la "caja de piezas" dibujadas de cada estilo (personaje palito y cuartos en Stick Story, 170 líneas; órganos y hombre rayos-X en Inside Out, 345 líneas; papel recortado y pergamino en Paper Atlas, 152 líneas).
- `src/shots.js` — las escenas de cada video, escritas desde cero por video (hoy: 264, 322 y 139 líneas en los 3 videos del 2026-12-17).
- La paleta de colores y el look de subtítulo.

**Map Shorts es otro animal:** un script Python (`~/workspace/gimnasio-pacho/engine_neon/mapas.py`, 133 líneas) que arma un mosaico de teselas satelitales reales (Esri hoy; Sentinel-2 CC BY para monetizar, según `~/workspace/gimnasio-pacho/MAPAS-TIKTOK.md`) y hace zoom cinematográfico con pin. No comparte código con Faceless.

### El truco central (y es bueno): cada fotograma es una función pura del tiempo

- `index.html` crea un canvas 1080×1920. `src/main.js` expone `draw(t)`: dado el segundo `t`, dibuja la escena exacta de ese instante. Sin estado, sin reloj real: el fotograma 1.437 siempre sale igual.
- Todo se sincroniza contra la voz: `src/core/timing.js` carga los tiempos de cada frase y palabra (`data/lines.json`, `data/words.json`), y las escenas se anclan a "cuando dice esta palabra" (`Wd()`), no a segundos a ojo.
- La captura (`tools/capture.mjs`, 122 líneas) abre Chromium headless **sin GPU** (`--disable-gpu`, línea 44), pide los 1.800 fotogramas uno a uno (`OP.frame(t)` → JPEG calidad 0.93) y los pasa por tubería a ffmpeg (x264 `veryfast`, CRF 18, línea 110). Determinista: ningún fotograma se pierde ni se repite.
- El azar es sembrado (`rnd(i)` con seno, `lib.js:25`): las piedras y estrellas salen en el mismo sitio en cada render. Esto es oro para QA: la hoja de fotogramas que miramos es exactamente el video.

**Esto no se toca.** Es la razón de que 3 videos/día sean viables y de que el bucle final→principio se pueda verificar al fotograma.

### Dónde están los límites visuales reales hoy (con evidencia)

1. **Color plano, sin luz.** Conteo sobre el código de hoy: gradientes en los kits = **0** (solo 2 y 6 usos sueltos, hechos a mano, en los `shots.js` de Lewisuchus y océanos; 0 en rata topo). Modos de mezcla (`globalCompositeOperation`) = 0 en todo. `shadowBlur` solo existe en Paper Atlas (`cut()`, kit línea 16: sombra suave del papel). El único `ctx.filter` es el resplandor nocturno del palito (`kit.js:30` de Stick Story). Resultado en pantalla: mundos bonitos pero "de cartulina", sin atmósfera, sin volumen, sin hora del día.
2. **Sin sombras de contacto.** El personaje palito (`person()`, kit Stick Story líneas 27-49) y el hombre de Inside Out (`man()`, kit líneas 312-340) no proyectan sombra sobre el suelo: flotan sobre el fondo. Es el detalle que más "barato" hace ver una escena plana, y arreglarlo cuesta una elipse difuminada.
3. **Cámara de un solo truco.** `main.js:18-22`: punch-in del 6% al corte + zoom lento del 6% durante la escena. No hay paneo, ni rotación, ni parallax (capas a distinta velocidad), ni cambio de foco. Todas las escenas se mueven igual → sensación de plantilla, justo lo que pablo vetó.
4. **Cortes secos siempre.** Entre escena y escena no hay transición: `draw(t)` elige la escena activa y punto (`main.js:28-35`). Solo hay fundido a negro al principio y al final (`main.js:27-29`). No existe ni un crossfade, ni un wipe con forma, ni morph entre objetos.
5. **Actuación limitada pero con buena base.** El palito ya tiene rig por ángulos (hombro/codo, cadera/rodilla, `limb()` kit líneas 16-20), 6 emociones, mirada, parpadeo, caminar por seno. Lo que falta: squash & stretch (aplastar/estirar al saltar o caer), anticipación (agacharse antes de saltar), movimiento secundario (la gorra/ropa sigue con retraso), IK (que la mano **agarre** un objeto en un punto exacto en vez de posar ángulos a ojo), y boca que hable con la voz (hoy la boca es fija por emoción, `face()` kit líneas 63-69).
6. **Solo 3 curvas de easing** (`eo`, `eio`, `eob` en `lib.js:22-24`): todo entra y sale con la misma física. No hay rebote elástico, ni resorte, ni "overshoot" variado. En los `shots.js` de hoy: 35 `seg()`, 18 `eio()`, 12 `eob()`, 64 senos a mano.
7. **Cero textura.** Salvo las fibras del pergamino en Paper Atlas (`parchment()`, kit líneas 24-28), no hay grano, ni papel, ni ruido: los fondos son color liso, que además sufre banding al comprimir en TikTok/YouTube.
8. **Cero imágenes.** `drawImage` solo se usa en la hoja de estilo (`board.js:34`). Todo se dibuja con formas: cuando el tema pide algo real (un animal, un lugar, una foto), el dibujo compite en desventaja. Map Shorts ya demostró lo contrario: foto satelital real + animación encima se ve "de verdad".
9. **JPEG intermedio.** Cada fotograma viaja como JPEG q0.93 (`main.js:44`, `capture.mjs:114`) antes de x264: doble compresión sobre colores planos y texto, justo donde el JPEG más artefactos deja. Cambiable por PNG o píxeles crudos por la misma tubería.
10. **Cada video reescribe su mundo.** `shots.js` nace de cero por video (139-322 líneas hoy): los fondos, animales y props buenos de un video no vuelven solos al siguiente. El kit crece solo si alguien lo integra a mano. Este es el cuello de botella de calidad **y** de velocidad, más que el render.

### Tiempo de render: sobra, si no hacemos tonterías

- VM: 4 núcleos AMD EPYC, 7,8 GiB RAM, sin GPU (verificado en la máquina).
- Referencia externa medida: captura determinista de escena ligera ≈ 83 ms/fotograma en contenedor 4 vCPU → 1.800 fotogramas ≈ 2,5 min, más ~0,5 min de encode x264 a 1080×1920 en 2 núcleos ([hibug.me](https://www.hibug.me/render-video-from-web-page-headless-chrome); [dev.to/obole](https://dev.to/obole/-preset-slow-bought-016-ten-ffmpeg-settings-measured-on-two-arm-cores-40hh): `veryfast` ≈ 22 s para 61,8 s de video vertical). Con escena media, estimación honesta: **5-10 min/video**. Para 3/día sobra; el cuello real es autoría y QA, no render.
- En cambio, filtros SVG animados en headless midieron ~539 ms/fotograma → **~16 min solo de captura** ([remotion-reloaded spike](https://github.com/rawhalo/remotion-reloaded/blob/HEAD/spike/FINDINGS-EFFECTS.md)), y WebGL en SwiftShader saturó 3,9 de 4 vCPU siendo ~20× más lento que una GPU integrada modesta ([linuxgpu.eu](https://linuxgpu.eu/en/blog/ai-agent-gpu-browser-claude/); una página 3D: ~24 s con SwiftShader vs ~6 s con llvmpipe, [microlink.io](https://microlink.io/blog/webgl-without-a-gpu)). Canvas 2D fue ~4× más rápido que WebGL por software en la misma escena 720p ([visualfries](https://github.com/contentfries/visualfries/blob/HEAD/src/routes/docs/rendering/+page.md)).

---

## (b) Veredicto: híbrido — modificar el motor que hay, no crear uno nuevo

**Modificar, en capas optativas.** Razones:

1. **Lo caro de construir ya está hecho y funciona:** sincronía palabra-a-palabra con la voz, captura determinista fotograma exacto, QA por hoja de contactos, bucle verificable, subtítulos verbatim. Un motor nuevo tiraría eso y habría que re-probarlo todo contra los vetos de pablo. Semanas de riesgo para ganar lo mismo que se gana añadiendo piezas.
2. **El límite es de repertorio, no de arquitectura.** Canvas 2D ya soporta gradientes, mezclas, máscaras, patrones, sombras suaves e imágenes: simplemente no los usamos (conteos arriba). Añadirlos es escribir un módulo `fx.js` compartido y usarlo desde los kits; `draw(t)` sigue puro y determinista.
3. **Cada mejora entra como interruptor por escena.** Si una pieza sale mal, se apaga en esa escena y el video sale como hoy. Producción nunca queda rehén de un experimento: esa es la diferencia entre "mejorar el motor" y "apostar el canal".
4. **Motor nuevo solo tendría sentido para 3D real o partículas GPU**, y sin GPU eso es justamente lo prohibido por coste (y los estilos 3D ya fueron descartados por pablo por pesados). Rive además exige editor gráfico y su plan gratis exporta con splash de la marca; el runtime MIT no salva la autoría ([rive.app/pricing](https://rive.app/pricing)). Lottie sin After Effects es escribir JSON frágil a mano para obtener lo que ya generamos por código.
5. **GSAP sí entra, pero como caja de herramientas, no como motor.** Desde abril 2025 es 100% gratis también para uso comercial, incluidos MorphSVG/DrawSVG/SplitText antes de pago ([Webflow](https://webflow.com/blog/gsap-becomes-free)). Útil para morph de formas y rutas que se dibujan; pero ojo: nuestro `draw(t)` puro exige usarlo con `timeline.seek(t)` determinista, y para easing simple nuestro propio `lib.js` ampliado basta y pesa cero. Decisión: primero easing propio; GSAP solo si el morph lo justifica en el piloto.

**Qué tanto se puede modificar, en una frase:** todo lo visual (luz, textura, profundidad, cámara, transiciones, actuación, tipografía animada, foto real encima) sin tocar voz, guion, subtítulos, bucle ni la cadena de publicación. Lo que no se puede sin GPU: 3D real, iluminación dinámica por píxel en tiempo real, simulaciones físicas densas. Nada de eso hace falta para este canal.

---

## (c) Ideas concretas, ordenadas por impacto / esfuerzo / riesgo

Formato: qué se vería distinto → qué pieza del código tocaría → cómo se prueba sin romper producción. Todas se prueban igual: en un proyecto de gimnasio separado, hoja de fotogramas + video liviano, y solo entran a producción si pablo las aprueba con sus ojos. Ninguna exige cambiar `capture.mjs` salvo la nº 9.

### 1. Luz y atmósfera pre-renderizada (impacto alto · esfuerzo bajo · riesgo bajo)
- **En pantalla:** cada escena gana hora y clima: resplandor del sol/luna, luz cálida de lámpara que baña la pared, viñeta suave que lleva el ojo al centro, órganos con volumen en Inside Out, noche que se siente noche. Deja de verse "cartulina".
- **Código:** nuevo `src/core/fx.js` compartido con `glow(x,y,r,color)`, `vignette()`, `lightCone()`, `shadeVolume()` usando gradientes radiales pre-difuminados + `multiply`/`screen` **estáticos** (solo se mueven con transform). Evidencia de coste ~0 así, y de que blur/blend animados a pantalla completa hunden el fps ([intervolutions](https://intervolutions.com/devlog/60fps-o-nada-rendimiento-web/)).
- **Prueba:** misma escena del piloto con/sin luz, hoja comparativa A/B.

### 2. Sombra de contacto + suelo con profundidad (alto · bajo · bajo)
- **En pantalla:** personaje y props "pisan" el suelo; al saltar, la sombra se achica y se aclara. Es el truco nº 1 para que lo plano se vea puesto en un mundo.
- **Código:** `contactShadow(x,y,w,a)` en `fx.js`, llamada desde `person()`/`man()` y props grandes. Una elipse con gradiente radial, sin blur animado.
- **Prueba:** fotogramas de salto/caída en el piloto.

### 3. Parallax multicapa + fondo pre-desenfocado (alto · medio · bajo)
- **En pantalla:** profundidad de cine sin 3D: fondo lejano desenfocado se mueve lento, personaje nítido se mueve más, primer plano borroso cruza rápido. El cañón de Lewisuchus, el túnel de la rata topo y el espacio de océanos ganarían capas reales.
- **Código:** `main.js` cámara: hoy un solo transform (líneas 18-22); pasar a capas declaradas por escena (`layers: [{draw, depth}]`) con paneo+zoom por capa. El desenfoque se paga una vez al preparar el fondo (canvas fuera de pantalla), no por fotograma ([mahsan 2.5D](https://mahsan.app/library/motion/parallax-2-5d/): capas a distinta velocidad + blur lejos/cerca + atmósfera entre capas).
- **Prueba:** una escena de paisaje del piloto en 3 capas vs plana.

### 4. Actuación: squash & stretch, anticipación, seguimiento (alto · medio · bajo)
- **En pantalla:** el palito se agacha antes de saltar, se estira en el aire, se aplasta al caer, la gorra llega tarde. Vida de caricatura profesional con el mismo personaje.
- **Código:** envolver `person()`/`man()` con escala no uniforme según velocidad vertical + curvas nuevas en `lib.js` (elastic, back, bounce, spring amortiguado). Coste CPU despreciable: son escalas y rotaciones.
- **Prueba:** beat de salto/susto del piloto, mirado fotograma a fotograma.

### 5. Boca que habla + micro-expresiones (alto · medio · medio)
- **En pantalla:** el personaje narra con la voz 3: boca que abre/cierra con las sílabas, cejas que reaccionan antes que el cuerpo. Hoy la boca es un trazo fijo por emoción.
- **Código:** 6-8 formas de boca (cerrada, A, E, O, U, F/V, M/B/P, sonrisa) elegidas por amplitud de la voz en ese instante (ya tenemos tiempos por palabra; la amplitud sale del WAV en `build_audio.py`) + parpadeo automático. Honestidad: no es lip-sync fonético real; con 6-8 visemas + cejas se disimula mucho a este tamaño. El set completo estándar son 15 visemas, innecesario aquí.
- **Prueba:** primer plano hablando 5 s; si se ve "boca de pez", se descarta sin daño.

### 6. Transiciones con forma entre escenas (medio-alto · bajo · bajo)
- **En pantalla:** en vez de corte seco siempre: crossfade corto en cambios de tiempo, wipe circular al entrar "dentro del cuerpo", morph de un objeto en otro (hueso → regla, corazón → reloj). Ritmo más de película, menos de diapositivas.
- **Código:** `main.js draw(t)`: durante 0,25-0,4 s dibujar escena saliente y entrante con máscara/alfa según tipo declarado en el shot. Como `draw(t)` es puro, dibujar dos escenas en la ventana de transición es trivial y determinista. Morph de paths: interpolación propia de puntos o GSAP MorphSVG (gratis comercial, fuente arriba) si el piloto lo pide.
- **Prueba:** 3 transiciones en el piloto; el bucle final→principio queda intacto (sin transición en la costura).

### 7. Textura y grano de canal (medio · bajo · bajo)
- **En pantalla:** papel/fibra en Paper Atlas de verdad, grano sutil que unifica los 3 estilos como "la misma casa" y disimula el banding de los gradientes tras la compresión de TikTok.
- **Código:** tile de ruido 256×256 generado una vez (canvas fuera de pantalla) repetido con `createPattern` a alfa baja en `fx.js`; o grano en ffmpeg (`noise=alls=2-4`) dentro del mismo encode. Nada de `feTurbulence` animado: medido carísimo (~539 ms/fotograma, fuente arriba); pre-renderizado cuesta ~0 ([sunsided](https://sunsided.github.io/web-visual-fx/ripple); MDN feTurbulence).
- **Prueba:** fotograma con/sin grano tras subirlo a calidad de plataforma (recomprimir y mirar).

### 8. Color de canal en el encode (medio · bajo · bajo)
- **En pantalla:** contraste y saturación consistentes en los 3 estilos y en Map Shorts; la firma visual se reconoce en el feed antes de leer el título.
- **Código:** cadena ffmpeg en `capture.mjs` línea 110: `curves`/`eq` suaves (casi gratis) o LUT `.cube` **propia** si se quiere look fijo (medido: `lut3d` añade ~25 s en clip 1080p de 120 s en i9 por conversión RGB; en nuestra VM estimación +30-60 s/video, aceptable) ([ffmpeg-cookbook](https://www.ffmpeg-cookbook.com/en/articles/lut3d-filter/)). Viñeta leve aquí o en canvas, no en ambos.
- **Prueba:** mismo master con/sin grade, A/B en el celular.

### 9. Captura sin JPEG intermedio + renders en paralelo por segmentos (medio · medio · medio)
- **En pantalla:** bordes y texto más limpios en el master (sin doble compresión); y renders más rápidos para poder iterar más el mismo día.
- **Código:** `capture.mjs`: PNG o píxeles crudos por tubería en vez de JPEG q0.93; opcional 2 instancias Chromium por mitades (el manual ya permite máx. 2 renders en paralelo) y `--disable-frame-rate-limit`. Screencast CDP descartado: sigue reloj real y pierde fotogramas bajo carga ([hibug.me](https://www.hibug.me/render-video-from-web-page-headless-chrome)).
- **Prueba:** medir tiempo y mirar fotograma de texto al 200% antes/después. Riesgo medio solo por tocar la tubería: se prueba en gimnasio, producción sigue con la actual hasta aprobar.

### 10. Foto real + dibujo encima, selectivo (alto en temas de lugar/animal · esfuerzo medio-alto · riesgo medio)
- **En pantalla:** para lugares y animales donde dibujar pierde: foto real recortada en 2-3 capas con cámara lenta (2.5D) y el personaje/subtítulo dibujados encima a resolución nativa. Map Shorts ya prueba que lo real + animación se ve premium.
- **Código:** `drawImage` con capas y parallax (idea 3) en `shots.js`; registro de licencia por asset. Fuentes $0: Pexels/Pixabay (licencia propia, uso comercial sin atribución, no es CC0: prohibido revender sin alterar) u Openverse/Wikimedia filtrando CC0/CC BY por archivo ([scaleblogging](https://scaleblogging.com/best-free-stock-photo-websites-for-bloggers/)). Imagen IA: no asumir $0 comercial sin verificar términos del generador. Recorte malo = se ve el truco: cámara corta y lenta ([vellamotion](https://vellamotion.com/2-5d-parallax-effect)).
- **Prueba:** un beat del piloto con foto; si el recorte canta, fuera.

### 11. IK de 2 huesos para manos/pies que agarran (medio · medio · bajo)
- **En pantalla:** la mano llega exacta al objeto que agarra/señala; el pie se planta sin patinar al caminar. Detalle que el ojo nota sin saber por qué.
- **Código:** IK analítico de 2 huesos (~30 líneas) o FABRIK propio (~50 líneas, converge en 1-10 iteraciones, coste despreciable; clampar ángulos para que codos/rodillas no se doblen al revés) ([mysimulator FABRIK](https://www.mysimulator.uk/content/tutorials/fabrik-ik.html)). Spine queda fuera: su runtime exige licencia de editor de pago ([spriterig](https://spriterig.com/guides/sprite-rigging-tools)).
- **Prueba:** escena de agarrar/señalar en el piloto.

### 12. Tipografía que actúa (medio · bajo · bajo)
- **En pantalla:** la palabra clave del subtítulo entra con peso (cae, rebota, se estira) en vez de solo pop de escala; números que cuentan, rutas de mapa que se dibujan solas (DrawSVG o trazo propio por `setLineDash`).
- **Código:** `captions.js drawCaption()` (líneas 43-47) + curvas nuevas; rutas con dash animado en kits. Sin romper la regla: una capa, verbatim, anti-spoiler.
- **Prueba:** subtítulo del piloto A/B.

### 13. Kit que crece solo: biblioteca de mundos reutilizables (alto a 30 días · esfuerzo organizativo · riesgo bajo)
- **En pantalla:** cada video nuevo parte de fondos/props/animales ya pulidos en vez de redibujar; la calidad sube por acumulación y el tiempo por video baja.
- **Código/proceso:** todo componente nuevo de `shots.js` que pase QA se promueve a `kit.js` del estilo con dueño de integración (regla ya firmada por pablo: aprendizaje = pieza reutilizable verificable, no libreta). Hoy eso no está pasando sistemáticamente: los mundos de hoy (cañón, túnel, espacio) quedaron atrapados en sus `shots.js`.
- **Prueba:** el piloto se construye **solo** con piezas promovidas + las nuevas de esta lista; si necesita redibujar algo que ya existía, la biblioteca falló.

---

## (d) Prototipo piloto propuesto (para que pablo juzgue con sus ojos)

**Tema distinto a los de hoy, kit transferido:** «Tu corazón late 100.000 veces al día… sin que le pidas permiso» — Inside Out (predeterminado), 60 s, voz 3, bucle «ahora ya sabes que...» → primera línea. Dato a verificar en fuente primaria antes de producir, como siempre.

**Qué llevaría nuevo (solo 5 piezas, las de mayor impacto/esfuerzo):**
1. Luz y atmósfera (idea 1) + sombra de contacto (2) en todas las escenas.
2. Parallax 3 capas con fondo pre-desenfocado (3) en la escena dentro del pecho.
3. Actuación squash/anticipación (4) en el personaje.
4. Boca que habla 6-8 visemas (5) en primer plano.
5. Dos transiciones con forma (6): wipe circular al entrar al cuerpo + morph corazón→reloj.
   Más grano/color de canal (7+8) en el encode.

**Cómo se juzga:** video liviano + hoja de fotogramas + 3 fotogramas A/B (misma escena estilo hoy vs piloto). Pablo aprueba pieza por pieza; lo aprobado entra al kit y a producción, lo rechazado se apaga y no vuelve. El piloto vive en gimnasio, no compite con los 3 del día ni se publica sin su OK, como todo.

**Coste:** $0 licencias. Render estimado dentro del rango actual (5-10 min) porque todo lo nuevo es transform/gradiente estático; se mide y se reporta el tiempo real contra un video de hoy.

---

## (e) Qué NO vale la pena (y por qué, con evidencia)

- **WebGL / shaders a pantalla completa:** sin GPU cae en SwiftShader: ~20× más lento que GPU integrada modesta y satura los 4 núcleos ([linuxgpu.eu](https://linuxgpu.eu/en/blog/ai-agent-gpu-browser-claude/); [microlink.io](https://microlink.io/blog/webgl-without-a-gpu)). Canvas 2D rindió ~4× más en la misma escena ([visualfries](https://github.com/contentfries/visualfries/blob/HEAD/src/routes/docs/rendering/+page.md)). Glow y distorsión se logran igual con gradientes pre-renderizados.
- **Rive:** runtime MIT, pero exportar limpio exige plan pago ($9/mes) y el gratis pone splash de la marca; autoría sin su editor gráfico es impráctica ([rive.app/pricing](https://rive.app/pricing)). No es $0 limpio.
- **Lottie como motor:** runtimes MIT, pero autoría sin After Effects = JSON frágil a mano; beneficio dudoso si ya generamos por código. Solo tendría sentido reutilizar animaciones ajenas con licencia clara por archivo.
- **`feTurbulence` / displacement / blur animados a pantalla completa:** ~539 ms/fotograma medidos → ~16 min de captura por video ([remotion-reloaded](https://github.com/rawhalo/remotion-reloaded/blob/HEAD/spike/FINDINGS-EFFECTS.md)). La misma textura pre-renderizada cuesta ~0.
- **`minterpolate` de ffmpeg:** caro, monohilo y con artefactos de deformación; ya renderizamos a 30 fps nativos ([baeldung](https://www.baeldung.com/linux/ffmpeg-interpolate-frames)). Motion blur por mezcla de fotogramas (`tmix`) solo con peso bajo, en beats de acción y antes de subtítulos, o mejor: smear por código estirando en dirección de la velocidad.
- **Render a 720p + upscale como master:** no crea detalle y ablanda texto/bordes vectoriales; válido para prueba liviana, no para subir. Fondo a media resolución + personaje/texto nativos sí es truco válido si falta velocidad.
- **x264 `slow`:** medido, ahorra 0,16% de tamaño costando más tiempo ([dev.to/obole](https://dev.to/obole/-preset-slow-bought-016-ten-ffmpeg-settings-measured-on-two-arm-cores-40hh)). `veryfast/faster` CRF 18-20 es el punto correcto.
- **Motor nuevo desde cero / revivir estilos 3D descartados:** tira la sincronía con la voz, la captura determinista y el QA que ya funcionan, y choca con el veredicto de pablo (pesados sin GPU). Nada de lo pedido por pablo exige eso.
- **Grano fuerte / LUTs descargadas sin licencia clara:** el grano fuerte sube bitrate y la plataforma lo machaca; la LUT debe ser propia o libre verificada.

---

## Fuentes

**Código inspeccionado (evidencia interna):**
- `~/workspace/custom-skills/faceless-shorts/SKILL.md`, `~/workspace/custom-skills/faceless-shorts-pacho/SKILL.md`, `~/workspace/custom-skills/dialogo-atrapador/SKILL.md`, `~/workspace/ahora-ya-lo-sabes/MANUAL-EQUIPO-UNICO.md`
- Estilos: `~/workspace/custom-skills/faceless-shorts/styles/{inside-out,stick-story,paper-atlas}/` (`STYLE.md`, `example/src/core/{lib,timing,captions,kit}.js`, `example/src/shots.js`) — `lib.js`/`timing.js` idénticos entre estilos (md5)
- Videos de hoy (solo lectura): `~/workspace/ahora-ya-lo-sabes/equipo/2026-12-17/video-0{1,2,3}-*/proyecto/src/{main.js,shots.js,core/*.js}`, `tools/capture.mjs`
- Mapas: `~/workspace/gimnasio-pacho/engine_neon/mapas.py`, `~/workspace/gimnasio-pacho/MAPAS-TIKTOK.md`

**Web (consultado 2026-12-17):**
- GSAP gratis comercial desde abr-2025: https://webflow.com/blog/gsap-becomes-free
- WebGL sin GPU / SwiftShader coste: https://linuxgpu.eu/en/blog/ai-agent-gpu-browser-claude/ · https://microlink.io/blog/webgl-without-a-gpu · https://github.com/remotional/gargantua-binary-kerr/blob/HEAD/docs/HEADLESS.md
- Canvas 2D vs WebGL software ~4×: https://github.com/contentfries/visualfries/blob/HEAD/src/routes/docs/rendering/+page.md
- Filtros SVG animados ~539 ms/fotograma: https://github.com/rawhalo/remotion-reloaded/blob/HEAD/spike/FINDINGS-EFFECTS.md · feTurbulence: https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/feTurbulence · https://sunsided.github.io/web-visual-fx/ripple
- Blur/blend animados vs gradiente pre-difuminado: https://intervolutions.com/devlog/60fps-o-nada-rendimiento-web/
- Parallax 2.5D: https://mahsan.app/library/motion/parallax-2-5d/ · https://vellamotion.com/2-5d-parallax-effect
- FABRIK: https://www.mysimulator.uk/content/tutorials/fabrik-ik.html · Spine licencia: https://spriterig.com/guides/sprite-rigging-tools
- Rive precios/splash: https://rive.app/pricing
- Captura determinista ~83 ms/fotograma: https://www.hibug.me/render-video-from-web-page-headless-chrome
- x264 presets medidos: https://dev.to/obole/-preset-slow-bought-016-ten-ffmpeg-settings-measured-on-two-arm-cores-40hh
- lut3d coste medido: https://www.ffmpeg-cookbook.com/en/articles/lut3d-filter/ · grading/grano/viñeta: https://domer.io/blog/ffmpeg-cinematic-effects-fast-video-clips
- minterpolate coste: https://www.baeldung.com/linux/ffmpeg-interpolate-frames
- Fotos libres licencias: https://scaleblogging.com/best-free-stock-photo-websites-for-bloggers/

*Nota de honestidad: los tiempos de render externos son de hardware parecido, no de esta VM exacta; el piloto debe medir el tiempo real aquí antes de prometer nada. Las estimaciones están marcadas como estimación en el texto.*
