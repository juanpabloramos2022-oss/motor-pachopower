# Tanda 3 · seis frentes (2026-12-18) — diseño, evidencia, coste, riesgos y orden de adopción

Todo entra **en sombra**: nada de esto publica, programa ni promueve. Cada pieza se probó en este contenedor
(Linux, 4 CPU, sin GPU, Node 22, Python 3.12, FFmpeg) antes de entregarla. Lo que no se pudo verificar está
marcado como tal. Rama: `claude/elegant-edison-xm7tg8`.

**Cómo verificar todo de una vez**
```bash
node --test tests/*.test.mjs                                        # 27 tests: actuación, frame 0, mapas
python3 -I -m unittest discover -s tests -p 'test_*.py'             # 24 tests: sonido (≈40 s), títulos
python3 -I guionista/tests/test_guionista.py                        # 26 tests
python3 -I series/tests/test_series.py                              # 25 tests
python3 -I afinamiento/tests/test_engine_v2.py                      # 19 tests (motor sin tocar)
node banco-cine/render.mjs checks · node banco-cine/portadas.mjs · node banco-cine/mapas.mjs checks
```

| frente | pieza | evidencia principal | coste medido |
|---|---|---|---|
| 1 actuación | `kit-visual/actuacion.js` + `figura.js` | rango de rasgos A≈0 vs B (cejas 1,27, boca 0,77, hombros 31 px); 0 vetos; 11 tests | 0,012 ms/fotograma (pose+mirada); dibujo igual que hoy (34,4 vs 34,1 ms, ruido) |
| 2 sonido | `sonido/mezcla.py` + `verificar_audio.py` + puerta | B PASS: −14,1 LUFS, TP −2,2, voz/fondo 14,6 dB, silencio 49 dB; A FAIL; MD5 idéntico; 8 tests | 11,7 s de mezcla por 25 s de audio |
| 3 guionista | `guionista/` | promoción falsa 0,71 %/rasgo, 6,95 % familiar con Holm; n mínimo 60 para +15 %; 26 tests, 11 mutantes cazados | linter 1,5 ms; aprende 39 ms |
| 4 frame 0 + títulos | `kit-visual/portada.js`, `portadas/titulos.py` | frame 0 de hoy FAIL (no muestra la anomalía), 3 composiciones PASS/ALERTA; títulos 4 redes únicos; 24 tests | 20–25 ms dibujo, 28–64 ms medir (una vez por video); títulos 77 ms |
| 5 mapas | `kit-visual/mapa.js` + `mapas/` | cámara B 27,9 px/f máx vs A 68; B 0 vetos vs A 11 FAIL; determinista; 8 tests | 25,6 ms/fotograma a 1080×1920 |
| 6 series | `series/` | arco de 7 con restricciones duras certificadas; nacimiento demo = NO (correcto); 25 tests | plan 1,6 s; anti-secuestro 0,66 ms |

---

## 1 · Director de actuación (prioridad 1)

**Hueco:** el héroe de hoy respira, parpadea, habla y mira lo nombrado, pero no *actúa*: la cara y el cuerpo
quedan parejos todo el video (medido: rango de cejas, sonrisa, boca, hombros, cadera ≈ 0 en la variante A).

**Diseño** (`kit-visual/actuacion.js`, una línea por beat en el guion, campo `actua`):
```
"actua": ["asombro .8 @w:100.000 mira:corazon manos:cabeza timing:doble-toma"]
```
- 8 emociones (neutro, curiosidad, duda, susto, asombro, alivio, euforia, asco), cada una con un arco propio:
  anticipación contraria → ataque con curva de intención → pose sostenida viva → suelta. Entre emociones hay
  cruce de pesos, así que nunca pelean dos.
- Acción superpuesta: cara 0 ms → cabeza 60 → cuerpo 120 → manos 160. El susto es reflejo (casi simultáneo).
- Timing cómico: `pausa` (0,32 s quieto antes del payoff, que también es el cue del silencio en el sonido),
  `doble-toma`, `retrasada`, `remate`.
- 8 gestos de manos nuevos en `figura.js` (cabeza, cubre, muestra/px, pecho, barbilla, arriba, encoge, aparta) y canales
  nuevos (ojo, pupila, ceja asimétrica, boca en O, hombros). Los brazos se dibujan sobre la cabeza.
- Personalidad por estilo: Inside Out actúa con la cara; Stick Story con el cuerpo (cara mínima a propósito: sin
  carita flotante). Un video = un perfil (identidad constante, veto).
- `actuarProp`: la misma emoción actúa un objeto (pin, órgano, bandera). Se usa en el pin del mapa (frente 5).
- `cuesActuacion`: pausas, golpes y tomas como cues para la mezcla (frente 2).

**Vetos** (`checkActuacion`, `checkPoseSalida`): FAIL por cambio de emoción en < 0,45 s (tic), pausa que pisa la
reacción anterior, `señala` sin elemento, Stick sin cuerpo, beat en los últimos 0,25 s (costura del bucle), campo
de pose fuera de la lista blanca (anti-pulso), mezcla de perfiles. ALERTA por 3 beats iguales seguidos (plantilla),
> 30 % de beats a intensidad alta, doble toma a < 20 s de otra, pausa fuera de un payoff, salto de articulación
> 38 px/fotograma fuera de un golpe declarado.

**Evidencia:** `muestras/tanda3/actuacion-A-vs-B.mp4` (lado a lado, 60 fps, con sonido B) y
`actuacion-galeria-8-emociones.jpg` (Inside Out | Stick). Determinismo: bytes idénticos. Defectos encontrados mirando hojas y corregidos antes de
entregar: manos «cabeza» flotando sobre la cabeza, «barbilla» que parecía una correa, brazos de Stick ocultos
detrás de la cabeza, asco idéntico a susto, costura del bucle con escenografía distinta, saltos de 65/47/41 px
por fotograma en la doble toma.

**Riesgos:** la actuación sobreactuada cansa (por eso el tope de intensidad y la alerta de plantilla); la línea
`actua` la escribe el guionista y puede salir mecánica; la doble toma es un recurso que se gasta.
**Adopción:** 1) copiar `actuacion.js` y `figura.js` al core y correr el veto en sombra sobre los guiones del día;
2) un video Inside Out con `actua` en 3–4 beats; 3) Stick; 4) registrar `actuacion_beats` en el afinamiento como
pieza motor (hipótesis hasta que el motor la promueva).

## 2 · Sonido de cine por código (prioridad 2)

**Diseño** (`sonido/mezcla.py`, stdlib + FFmpeg, mismo input = mismos bytes):
- Cama por **mundo** (cuerpo, océano, espacio, historia, mapa, naturaleza; con alias de temas): 2 capas de pad
  cruzadas sin clics + arpegio, y un ambiente con ruido de semilla fija. Nada descargado: sin licencias que vigilar.
- Ducking fino guiado por la amplitud real de la voz (mira 60 ms adelante): −11 dB bajo la voz y respira +2,5 dB
  en huecos ≥ 0,3 s.
- **Silencio diseñado** antes del payoff en la pausa del director (−40 dB), riser que termina justo ahí e impacto
  en el golpe. Capa de tensión que crece del re-gancho a la pausa.
- Efectos con sello por beat (toma, susto, asombro, euforia, pop), sin repetir dentro de 0,25 s.
- Costura del bucle: la cola de cada capa se cruza con su cabeza, así que el final empata con el frame 0.
- Voz: highpass 80 → compresor → presencia 3 kHz → −16 LUFS. Final a −14 LUFS y TP ≤ −1,5 con limitador iterado.
- Stems (voz, fondo, efectos, estructura.json) para que la verificación sea medible.

**Verificación ejecutable** (`sonido/verificar_audio.py`, y ahora también dentro de `kit-visual/puerta-entrega.py`
con `--stems`): FAIL por |I − objetivo| > 1 LU, TP > −1,0 dBTP, aire muerto ≥ 0,8 s, voz sobre fondo < 10 dB,
silencio diseñado que no cae 20 dB. ALERTA por costura > 6 dB, voz/fondo < 14 dB, fondo mudo > 30 %.

**Evidencia:** máster `muestras/tanda3/master-corazon-1080x1920-60.mp4` pasó la puerta real: 1080×1920@60,
1521 fotogramas, −14,1 LUFS, TP −2,2 dBTP, voz sobre fondo 14,6 dB (mínimo 11,4), silencio 49,1 dB, costura
−4,6 dB, verbatim y veto de subtítulos OK. A (mezcla plana de hoy aproximada) falla la puerta: costura −14,7 dB y
silencio de 6,8 dB. Escuchar `sonido-A-hoy-luego-B-cine.m4a`; ver `sonido-stems-B.png`. El propio verificador
encontró un bug mío antes de entregar (el fondo se quedaba mudo al 95 % por un grafo de cruce mal armado) y
detectó voz/fondo de 12,9 dB, que corregí bajando la cama.

**Lo que no está verificado:** la voz del banco es espeak-ng, no Voz 3; los niveles (cama −27, ambiente −33,5,
tensión −30) hay que confirmarlos con Voz 3 real. El oído de Pablo decide si la cama sintetizada gusta.
**Riesgos:** cama sintetizada que suene a «música de sistema»; un mundo nuevo sin paleta cae en «naturaleza».
**Adopción:** 1) puerta con loudness/TP ya (solo agrega FAIL objetivos; el video de océanos del día 1 midió
−13,99 LUFS y TP −2,71, así que pasaría; los otros dos no traen la medida en sus notas); 2) `verificar_audio.py` sobre la mezcla actual en sombra una semana; 3) `mezcla.py` en
un video por día con stems, decidiendo de oído.

## 3 · Guionista que aprende de retención

Detalle en `guionista/LEEME.md`. Resumen: 18 rasgos por guion, curva por frase cuando haya curva real (y una zona
proxy marcada como tal cuando solo hay promedios), aprendizaje con unidad = video contra la mediana de su régimen,
prueba de signo + Beta(5,5) + Holm, alerta de confusión, y **monitoreo por defecto**: sin una mirada declarada no
promueve nada. Diseño de experimentos de una variable (cuadrado latino de slots, ≤ 1 experimental/día, IG 16:30
Trial fuera del análisis, una sola mirada a T+72 h) y linter de guion (reglas de Pablo = FAIL; hipótesis = ALERTA).

**Evidencia (simulación, semilla 20261218):** sin efecto real, promoción falsa 0,71 % por rasgo y 6,95 % familiar
con Holm; si se le mandaran 10 rasgos al motor sin corrección, 40,4 %; mirar cada día con α completo, 20,8 %.
Potencia para un efecto real de +15 %: 82,5 % recién con **n = 60** videos experimentales (~60 días); con +30 %,
n = 12–20. **Decisión que es de Pablo:** aceptar esos tiempos o probar solo cambios grandes.
Demo día 1: «n insuficiente, nada se promueve» (correcto). Verifiqué yo: 26/26 tests y demo con MD5 idéntico.
El linter pasa el guion del banco con 2 alertas de hipótesis.

## 4 · Frame 0 y títulos que paran el dedo

**Idea central:** en Shorts/Reels/TikTok el feed reproduce solo, así que el «thumbnail» que decide el deslizar es
el **frame 0**. No es un póster aparte: es la primera imagen del video y su texto es el subtítulo del gancho en
grande (ronald-caja, una capa, verbatim). Así la promesa = el gancho por construcción.

**Frame 0** (`kit-visual/portada.js`):
- Texto = **prefijo verbatim** de la línea 1 hasta la anomalía más su unidad («LATE UNAS **100.000** VECES»).
  Es el bloque de los chunks 1+2 del subtítulo. Si la anomalía llega después de la 4.ª palabra, FAIL (misma regla
  que el linter L01): se reescribe el gancho.
- 3 composiciones que rotan entre videos (máx. 1 seguida, ≤ 40 % de 10): **escala** (objeto gigante, héroe chico),
  **reacción** (héroe en primer plano actuando con el director), **dato** (la palabra clave gigante dentro del
  mismo subtítulo).
- Vetos estáticos: verbatim, ≤ 6 palabras, ≥ 96 px (~23 px de letra en la cuadrícula del perfil), clave presente,
  objeto visible nombrado en el gancho, sin palabra del payoff, sin invadir UI, sin tapar héroe/objeto, dentro del
  recorte 4:5 del feed.
- Vetos por píxeles del fotograma real: contraste WCAG ≥ 4,5:1 (glifos contra su anillo), alto real de letra en
  cuadrícula ≥ 20 px, foco (≥ 50 % del detalle en texto + protagonista + objeto), pantalla no plana.

**Evidencia** (`muestras/tanda3/frame0-A-vs-3-composiciones.jpg`, fila de abajo = recorte 4:5 de la portada):
hoy = FAIL (el primer chunk «LATE UNAS» no muestra la anomalía); escala y reacción PASS (contraste 8,9:1, letra
34 px en cuadrícula, foco 0,87–0,90); dato ALERTA (texto a 108 px). Mirando la hoja encontré que las arterias del
corazón gigante se metían bajo el texto aunque el veto pasaba: la caja del objeto no contaba lo que sobresale.
Lo corregí (caja con `arriba`) y quedó un test de regresión.

**Títulos** (`portadas/titulos.py`): pacho escribe 4–6 campos cortos por video (`metadatos`: sujeto, tema, dato,
dato corto, pregunta, contraste) en lugar de cuatro títulos a mano. El generador **no parafrasea** (no inventa
datos): arma 4 estructuras (dato / pregunta / contraste / buscable), adapta por red (YouTube: tema buscable en los
primeros 40 caracteres y sin emoji; TikTok/IG: un emoji; largos por red) y rota la estructura entre redes y días.
Vetos FAIL: fórmulas prohibidas, promesa de frecuencia o CTA de folleto (regla 11), «parte 2»/continuará,
palabra del payoff, cifra que el video no dice, sujeto que el guion no nombra, largo. ALERTA: similitud > 0,70
con 20 títulos recientes (misma métrica que el validador MET-01), prefijo repetido, títulos casi iguales entre
redes, > 1 emoji, MAYÚSCULAS. Hashtags 3–5 distintos por red.

**Cómo medirlo sin CTR (proxy honesto):**
- Frame 0 → `visto_deslizado_pct` (YouTube «visto vs deslizado»; la bóveda ya lo registra también en IG) como
  índice contra la mediana del régimen. El motor ya tiene el veredicto `joya_mal_envuelta` (visto rojo + % visto
  verde = el envoltorio falla): ese es el disparador para re-envolver con la siguiente composición en el repetidor
  del domingo. La composición es una variable de experimento más (frente 3): con +15 % de efecto hacen falta ~60
  videos; con efectos grandes, 12–20.
- Título → la única comparación causal disponible es la prueba A/B de Reels de Meta Business Suite en Facebook
  (mismo video, reparto al azar). El script deja hasta 3 variantes listas; la ruta hay que verificarla antes de
  usarla. En Shorts el título casi no se ve: se mide su papel buscable con la parte de vistas desde búsqueda a 7 días.
  En TikTok/IG es caption: solo vetos y rotación.
- Portada del perfil: solo la ven quienes entran al perfil. Se verifica el recorte; no se optimiza.

**Riesgos:** los campos `metadatos` mal escritos dan títulos malos (por eso los vetos de cifra/sujeto/spoiler);
el frame 0 a 3 líneas ocupa un tercio de la pantalla (la composición lo absorbe, y la alerta de 108 px avisa).
**Adopción:** 1) `checkFrame0` en sombra sobre los frame 0 del día; 2) `titulos.py` en sombra contra los títulos
que se escriben a mano; 3) frame 0 con prefijo + clave en un video/día; 4) A/B de Facebook cuando la ruta esté
verificada.

## 5 · Motor de mapas cinematográfico

**Hoy:** Map Shorts es un script Python aparte (mosaico de teselas + zoom con pin) que no comparte código con
Faceless; según la investigación del 17-dic usa **teselas Esri** («Esri hoy; Sentinel-2 para monetizar»).

**Diseño** (`kit-visual/mapa.js`, Canvas 2D, dentro de pachopower):
- Un solo espacio: **globo ortográfico**. Del mundo entero a un valle es la misma cámara acercándose: la transición
  mundo → lugar → dato no tiene cortes ni cambio de proyección.
- Cámara con **intención**: `establecer` (mundo → lugar), `viajar` (lugar → lugar), `revelar` (empuje corto ÷1,35
  y quieto: el dato aparece al llegar), `quieto` (deriva mínima). Las trayectorias usan la solución óptima de
  zoom + paneo de van Wijk & Nuij (2003): en un viaje largo se aleja lo justo para que se entienda y vuelve a bajar.
  La duración por defecto crece con la distancia. Curva inOutSine: arranca y llega en reposo.
- Ruta por círculo máximo con trazo progresivo sincronizado con la cámara; pin actuado por `actuarProp`.
- Etiquetas: 8 posiciones por ancla, por prioridad, con veto de UI, subtítulo, héroe, pin y otras etiquetas. Si no
  hay lugar, se **omiten y se informa** (no se tapan). Solo con la cámara quieta, con fundido de 0,28 s.
- LOD: Natural Earth 1:110m para globo/continente, 1:50m bajo w = 0,55 rad; recorte por horizonte y por caja angular.
- Veto `checkMapa`: cámara > 38 px/fotograma (hipótesis calibrable), etiqueta visible en vuelo, etiqueta tapando,
  dato revelado fuera de pantalla, último fotograma ≠ cámara del frame 0 (bucle).

**Evidencia** (`muestras/tanda3/mapas-A-vs-B.mp4`, hojas `mapa-*-hoja.jpg`): recorrido de prueba mundo → Argentina
→ Parque Talampaya → Madrid → mundo (sin narración ni dato). Con las mismas tomas y duraciones, A (zoom ingenuo +
etiquetas fijas) llega a 68 px/fotograma y tiene 11 FAIL de etiquetas tapando subtítulo/rail/UI; B llega a 27,9
px/fotograma, 0 vetos, y omite 3 etiquetas sin lugar (Brasil, Bolivia, Uruguay chocarían con el subtítulo o el rail).
Determinista (MD5 idéntico en 2 cargas). 25,6 ms/fotograma a 1080×1920 (A: 24,0; hasta 30 700 puntos por fotograma).
Mirando las hojas corregí dos cosas antes de entregar: etiquetas de países vecinos demasiado chicas, y «Chile»
colocada encima de Argentina. Ahora las etiquetas de país van centradas sobre el punto de etiqueta de Natural
Earth (`LABEL_X/Y`) y las de puntos (ciudad, pin) alrededor del ancla; hay test de regresión.

**Licencias para monetizar** (dato verificado = fuente consultada hoy; el resto a confirmar por seguridad/licencias):

| fuente | estado | qué hacer |
|---|---|---|
| Natural Earth (vector, lo que usa este motor) | **dominio público**, verificado en `LICENSE.md` del repo oficial; crédito opcional | usar |
| Teselas Esri World Imagery (Map Shorts hoy) | **riesgo**: los términos de Esri piden cuenta y atribución y no son una licencia abierta para video monetizado | revisar términos o dejar de usarlas antes de monetizar |
| Copernicus Sentinel-2 (datos) | abiertos con atribución «Contains modified Copernicus Sentinel data [año]» | usar con atribución; armar mosaicos propios |
| Sentinel-2 cloudless de EOX (mosaico ya hecho) | según el año: la versión 2016 era CC BY 4.0, las posteriores CC BY-NC-SA (no comercial) | verificar el año exacto; sin NC no se usa |
| flagcdn / banderas | las banderas en sí suelen ser dominio público; los términos del servicio, a confirmar | verificar o dibujar banderas por código |
| OpenStreetMap | ODbL: atribución «© OpenStreetMap contributors»; las teselas de openstreetmap.org no son para uso intensivo | si se usa, datos propios renderizados y con atribución |

**Riesgos:** el globo vectorial no tiene la textura de un satélite (lo que sí da Sentinel-2): para «revelar» un
lugar real hace falta un raster con licencia limpia; la etiqueta que se omite puede ser justo la importante
(subir su prioridad en el guion). Paper Atlas/Map Shorts solo si el tema lo pide (regla 4).
**Adopción:** 1) inventario de licencias de Map Shorts (lunes, seguridad); 2) `mapa.js` en el próximo video que
pida mapa, en sombra contra la versión de hoy; 3) capa raster Sentinel-2 propia con atribución para el plano final.

## 6 · Fábrica de series

Detalle en `series/LEEME.md`. Arco de ~7 con restricciones duras (vecinos distintos en ≥ 3 de 5 ejes, pico en
ep 4–5, ningún valor > 3 veces), búsqueda en haz certificada exacta, callback solo hacia atrás y sin secuestro
(`check_secuestro`, resiste tildes, leet, homoglifos), nacimiento atado al motor (hit confirmado a 72 h en ≥ 2 redes
o orden de Pablo), pausa/muerte por veredictos a T+72 h, calendario 70/30 y hoja de producción anti-plantilla.
Verifiqué yo: 25/25 tests y plan con MD5 idéntico. Demo: nacimiento **NO** (solo hay lecturas tempranas), arco
rata topo → pulpo → ornitorrinco → tardígrado (pico) → Turritopsis → rana de bosque → camarón mantis, reserva
ajolote; **ningún episodio producible**: todos sin fuente primaria verificada.

---

## Hallazgos fuera de los frentes (reportados, no corregidos)

1. **Motor de afinamiento (`engine.py`)** — confirmé uno a mano y los demás los reportan los agentes de los frentes 3
   y 6 con tests: `regimen_key` lanza KeyError si falta `slot` (**confirmado**); la n de la base cuenta registros
   sin la métrica; `evidencia_con_control` mezcla Trial con feed; `rule_transition` no corrige por miradas repetidas
   ni por varios rasgos; `hit_confirmado_72h` cuenta redes que no fueron hit; superhit a 5× sin mirar retención;
   texto «≥ 6 aplicaciones, ≥ 4 ganan» en README/skill contra n ≥ 8 + binomial en el código.
2. **La semilla de la serie nunca podrá ser hit para el motor:** la rata topo salió el día 1, así que su base es
   n = 0 para siempre. Vías reales: orden de Pablo o un hit posterior del mismo mundo.
3. `afinamiento/tests/test_engine.py` (v1) da 17/19 con el motor v2: 2 pruebas esperan el comportamiento viejo.
4. Contradicciones de documentos: series «hasta 5» episodios contra ~7; todo el plan del mes a las 16:30; dos
   vocabularios de arco; tardígrado propuesto en Stick con escala planetaria.

## Orden de adopción global (de menor a mayor riesgo)

1. Puerta con loudness/TP + `verificar_audio.py` en sombra (frente 2). Solo agrega FAIL objetivos.
2. Linter de guion + `check_secuestro` + vetos de títulos antes del paquete (frentes 3, 6, 4). Solo leen texto.
3. Registros con régimen completo para que el motor pueda juzgar (prerrequisito de 3, 4 y 6).
4. Director de actuación en un video Inside Out por día (frente 1), con la hoja mirada.
5. Frame 0 con prefijo + clave y composición rotada (frente 4); medir `visto_deslizado_pct`.
6. Mezcla de cine en un video por día con stems, decidida de oído (frente 2).
7. Mapas: inventario de licencias ya; `mapa.js` cuando un tema pida mapa (frente 5).
8. Series: fact-check de candidatos y decisión de Pablo (frente 6).

Nada de esto se publica sin el OK exacto de Pablo.
