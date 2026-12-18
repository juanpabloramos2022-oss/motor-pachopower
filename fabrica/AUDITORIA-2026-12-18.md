# Auditoría del sistema fábrica «Ahora ya lo sabes» — 2026-12-18

Rama: `claude/quirky-edison-wtpts0` · Base: paquete del ZIP tal cual (primer commit) · Cada
corrección es un commit aparte con su prueba. Correr todo: `bash auditoria/correr_todo.sh`
(desde `fabrica/`; con `CHROME=/ruta/chrome` incluye el render).

Cómo leer las etiquetas: **[código]** = reproducido con una prueba que falla con el código
original y pasa con el corregido. **[doc]** = leído en el documento con línea citada. **[inferido]**
= conocimiento de plataforma, no verificable desde el paquete: lleva criterio de verificación.

---

## 1. Veredicto en 5 líneas

1. Sí puede llegar a monetizar, por **una sola ruta realista: YouTube (YPP)**. Facebook es por invitación, Instagram no paga por vistas y TikTok no paga en Colombia. Pero no será dentro de este mes: el umbral es 10M vistas de Shorts en 90 días (≈111.000/día) y el día 1 hizo ≈3.200 en YouTube, unas 35 veces menos.
2. Tal como está, **la fábrica produce pero no aprende**, porque el ciclo de medición está roto en tres puntos de código:
   - la bóveda lee Buffer, que no ve lo publicado por Metricool, y queda en 0 videos;
   - el motor marca «retención roja» el 100 % de los videos reales, así que ningún hit puede existir;
   - el motor promueve a «vigente» una regla sin ningún efecto el **100 %** de las veces.
3. **Se rompe primero en la medición** (día 2–3): sin bóveda no hay hit. Sin hit, serie, repetidor, largo y mezcla «explotar» nunca arrancan, y los 3 videos diarios siguen a ciegas.
4. **Segundo punto de quiebre, la publicación.** El validador veta el 12:30 de cada día cuando el 12:30 de ayer salió con segundos de retraso [código]. Además, si el plan de Metricool es el gratis que dice el propio documento (20 al mes), la programación de 360 al mes se cae el día 2 [doc, a verificar hoy].
5. **Tercer punto de quiebre, la revisión YPP por «contenido inauténtico».** Es el riesgo #1 del propio sistema y hoy nada lo mide fuera del texto del guion. Todo lo de arriba ya quedó corregido y probado en esta rama, salvo lo que depende de pablo (sección 6b).

---

## 2. Fallas encontradas (priorizadas)

No repito §10 a §12 de SISTEMA-COMPLETO. Donde toco un punto ya declarado, aporto el mecanismo exacto, la prueba o el arreglo nuevo.

### P0: rompen el sistema en producción

**P0-1. Bóveda ciega: Buffer no ve lo que publica Metricool.** [doc + código]
- **Dónde:** `boveda/boveda.py:130` pide `filter: { status: [sent] }` a Buffer, que solo lista lo que Buffer envió [inferido de cómo funciona la API de Buffer]. Todo se publica por Metricool (§1 y §3). `plan-seccion-operacion.md:403` dice «hits_medidos solo con números de bóveda».
- **Cómo se manifiesta:** `total_videos = 0` para siempre. `registro-equipo-diario:13` y `monetizacion.md:8` ya muestran el 0. Sin números de bóveda no hay hit; sin hit, series, repetidor y largo quedan «SIN VALIDAR» para siempre. Además, `autoreparacion-log:5` dice haber «rellenado desde bóveda» con una fuente vacía: el sistema se informa a sí mismo datos que no existen.
- **Arreglo (hecho):** `boveda.py --entrada export.json` guarda cualquier export normalizado. El analista vuelca lo que lee de Metricool en ese formato a las 23:50 y la bóveda corre a las 23:55. De paso quedan corregidos otros 5 errores:
  - un hito sin techo guardaba datos de 3 días como `day-1` y `day-3` a la vez;
  - «todo valor ≤1 es fracción» convertía 0,8 % en 80 %;
  - las impresiones se usaban como vistas;
  - re-correr el mismo día pisaba el snapshot;
  - un `index.json` corrupto se reseteaba en silencio.
- **Prueba:** `boveda/test_boveda.py` 4/4.
- **Verificación real pendiente:** el snapshot del 19-dic debe traer `total_videos ≥ 12` y `day-1.json` en tiempo para los videos del 17.

**P0-2. El umbral canónico de % visto hace imposible cualquier hit.** [código]
- **Dónde:** `afinamiento/README` v1 «% visto rojo <55, verde ≥70» y `engine.py` v1 `ret_roja`.
- **Cómo se manifiesta:** un Short de 60 s promedia ~25–35 % visto. El día 1 real dio IG 26,7 % y 34,4 % (`retencion.md`). Con v1:
  - todo video es «retención roja»;
  - todo video ≥2x es «falso_hit» (no se explota);
  - el score queda tapado en 0,49;
  - «retención_roja_semanal» queda encendida para siempre.
- **Evidencia:** en una simulación de 21 días con retención realista, v1 marca rojo el **100 %** y v2 el 9,5 % (`auditoria/evidencia-simulacion-afinamiento.json`). Con v1, los veredictos de un canal estable son 217 débil, 27 falso_hit, 8 flop y **0 hits**.
- **Arreglo (hecho):** el % visto pasa a ser relativo a la mediana propia del régimen (rojo <0,8×, verde ≥1,1×, fuerte ≥1,25×). Sin base solo vale un piso de catástrofe <15 %. Hay una sola definición de rojo, verde y fuerte para hit, flop, joya y score. Antes había tres definiciones distintas: rojo <50/55, flop <55/60 y fuerte ≥65.

**P0-3. El motor «aprende» reglas que no hacen nada.** [código]
- **Dónde:** `engine.py` v1 `rule_transition`.
- **Mecanismo:** v1 exige ≥6 aplicaciones y **≥4 victorias en absoluto**, no una proporción. Cuenta publicaciones (1 video = 4 entradas) y «ganó» se mide contra una mediana histórica.
  - Con 20 aplicaciones al 50 % de victorias (puro azar) la regla queda «vigente».
  - En un canal que crece, todo video nuevo le gana al pasado, así que cualquier regla «gana».
- **Evidencia:** en 300 simulaciones de una regla sin efecto, v1 la promueve el **100 %** de las veces y v2 el **3 %**. Incluso con «4 de 6» bien contado, el azar da 4/6 o más el 34 % de las veces.
- **Arreglo (hecho):**
  - evidencia por video distinto;
  - «ganó» medido contra un **control concurrente** (videos sin la regla, misma red y misma semana);
  - promoción solo con ≥8 videos, P(azar) ≤0,10 binomial y ≥2 redes;
  - degradación si en los últimos 10 videos gana ≤5.

**P0-4. El validador veta el 12:30 todos los días.** [código]
- **Dónde:** `pre_publish_validator.py` `eval_pub_01`, ventana `when − 24h < ts`.
- **Mecanismo:** la parrilla está a 24 h exactas. Si el 12:30 de ayer salió a las 12:30:40 (rezago normal), el 12:30 de hoy ve 3 posts en 24 h y recibe **veto**. Si el 16:30 sale a las 16:31, el 19:00 queda a 2,48 h, por debajo de 2,5 h: **veto**. Como «la hora real manda» y el validador prefiere `published_at`, esto pasa todos los días.
- **Arreglo (hecho):** `slot_tolerance_minutes: 30`.
- **Prueba:** `test_rezago_de_segundos_ayer_no_veta_1230_de_hoy`; con el original da veto.

**P0-5. Las ventanas «24 h» y «72 h» nunca se miden a 24 ni a 72 h.** [doc, horas calculadas]
- **Dónde:** `plan-seccion-adaptativo:213` «21:30 analista (lectura 24 h de ayer, 72 h de anteayer)»; Probador a las 06:45 «evalúa experimento de ayer 24/72 h».
- **Edades reales:**

| Quién | Lo que dice leer | Lo que lee de verdad |
|---|---|---|
| Analista 21:30 | «24 h de ayer» | 33 / 29 / 26,5 h |
| Analista 21:30 | «72 h de anteayer» | 57 / 53 / 50,5 h |
| Probador 06:45 | 24 h del 16:30 de ayer | 14,25 h |
| Bóveda 23:55 | el 19:00 del día | 4,9 h |

- **Efecto:** el 12:30 siempre se mide con ~6,5 h más que el 19:00. La comparación de slots del día 21 sale sesgada a favor del 12:30 por construcción. Las «máx. 3 correcciones para mañana» salen de datos de menos de 10 h (`retencion.md:4`), contra la regla «nada <24 h» (`adaptativo:133`).
- **Arreglo, sin agentes nuevos:**
  - los verificadores de salida, que ya corren a las 12:30, 16:30 y 19:00, leen además el **mismo slot de ayer (T+24 h exacto)** y el **de hace 3 días (T+72 h)**, y lo guardan con `edad_h`;
  - el analista de las 21:30 solo agrega;
  - el motor v2 rechaza una ventana fuera de tolerancia (24 h = 22–27 h, 72 h = 68–78 h) [código, `test_F11`];
  - el Probador evalúa a las 21:30, no a las 06:45.

**P0-6 (condicional). Cuota de Metricool.** [doc]
- **Dónde:** `equipo-marketing-diario:7` «Gratis limitado: … Metricool 1 marca/20 mes».
- **Mecanismo:** el plan necesita 3 × 4 × 30 = 360 programaciones al mes, y el día 1 ya usó 12. Si la cuenta está en plan gratis, la programación falla a mitad del día 2 y los verificadores solo detectan la ausencia a +15 min.
- **Verificación hoy:** confirmar el plan. Tras programar, `getScheduledPosts` del día debe devolver 12; si no, se avisa a pablo antes de las 12:00.

### P1: el sistema se engaña o se frena

**P1-1. El motor mira al futuro y se incluye a sí mismo.** [código, `test_F01`/`test_F02`]
- **Mecanismo:** la mediana de un video usaba todo el historial, incluidos el propio video y los posteriores. Los veredictos pasados cambiaban cada noche y el ledger no se podía reproducir.
- En un canal que crece, todo video reciente supera la mediana vieja y aparecen hits falsos.
- **Arreglo:**
  - la base usa solo días anteriores, con ventana móvil de 21 días;
  - un hit exige ≥2x también contra la mediana reciente de 7 días de la red;
  - si red×slot tiene menos de 7, la base cae a «red sin slot» y lo declara. Esto ataca §12 P0-2: el día 21 habrá 20 por slot, no 21, así que la base red×slot nunca llegaría a «estable» el día de la decisión.

**P1-2. Un video en 4 redes cuenta como 4 videos.** [código, `test_F06`]
- **Mecanismo:**
  - 1 video débil en 3 redes daba `mundo_agotado`: pausa del mundo 14 días por n = 1;
  - 1 video hit en 2 redes daba `mundo_probado`: entra a «explotar».
- **Arreglo:** veredicto por video (≥2 redes para hit) y patrones que cuentan videos distintos. Serie, repetidor y largo solo con hit **confirmado a 72 h** en ≥2 redes (la confirmación a 72 h no existía en el código: `CONFIRM_WINDOW` estaba definida y nunca se usaba).

**P1-3. El validador compara contra copias del mismo video.** [código, 5 pruebas en `TestHistorialPorVideo`]
- El historial trae una entrada por red, así que 1 video ocupa 4 lugares:
  - un solo casi-duplicado pHash da **veto** (cuenta como 4);
  - la cuota de BGM «máx. 3 en 20» la llena un solo video;
  - la cuota de arco «≤40 % de 10» se mide sobre 2,5 videos.
- Re-validar un video ya publicado en otra red (reserva, OK parcial, fallback) lo compara consigo mismo: similitud 1,0, **veto**.
- El historial se ordenaba como texto: mezclar `-05:00` con `Z` desordena las rachas.
- **Arreglo:** historial por video, sin el propio video, y orden por instante.

**P1-4. El freno de retención PUB-03 congelaría redes sanas.** [código, `TestRetencion`]
- **Mecanismo:** «3 seguidos con retención <0,30» con un % visto normal de 26,7 % pausa la red 48–72 h y lanza canarios.
- Es además incoherente con las unidades: 0,267 pausa y 26,7 no.
- **Arreglo:** manda el índice relativo (<0,6 vs la mediana propia); el valor absoluto solo vigila catástrofes (<0,15); los porcentajes se normalizan.

**P1-5. Heurísticas «a calibrar» que vetan por la puerta de atrás.** [código]
- **Mecanismo:** el README dice no vetar con heurísticas. Pero 3 alertas = BLOCK, y VIS-03, VIS-05 y AUD-02 son heurísticas. El margen de subtítulo mide «bordes en el tercio inferior», que es justo el «tercio inferior vivo» que exige la ley, y no ve subtítulos arriba.
- El watermark heurístico (detalle estático en las esquinas) era **veto** directo. Un cielo de estrellas o un mapa quieto en la esquina, o el logo propio, lo disparan.
- **Arreglo:** con `calibrated:false` cuentan para REVIEW y no para BLOCK. Watermark entre 0,15 y 0,6 es alerta para el ojo humano; por encima de 0,6, veto.

**P1-6. Masters rotos pasan la puerta.** [código; además, simulé la caída real]
- `capture.mjs` sin `mix.wav` renderizaba un master **mudo** con apenas un aviso en consola. Ese master pasaba AUD-01 (pico −inf) y llegaba como REVIEW.
- Un render que muere a mitad deja un MP4 **válido y corto** con el nombre final (lo reproduje: 0,37 s). Ninguna regla miraba la duración.
- `-shortest` con un `mix.wav` de otra duración cortaba en silencio la costura del bucle (ley 4).
- **Arreglo:**
  - se escribe a `.partial.mp4` y se renombra solo si ffprobe cuenta n/n fotogramas;
  - sin mix es error;
  - se mide la duración del mix;
  - el validador veta un master casi mudo (LUFS < −30) y una duración fuera de ±0,2 s de la esperada.
- **Prueba:** `pipeline/test_capture.sh` 4/4 con Chromium real.

**P1-7. El veto de subtítulos y el render leen datos distintos, y el viaje tapa al protagonista.** [código]
- `check-captions` valida `script.json` por **líneas**, pero el render llama `captionYAt(t, S)` sobre los **shots**. Son dos declaraciones del mismo «hero» que pueden divergir.
- El `main.js` del piloto llama `drawCaption(t)` **sin** `captionYAt`, o sea con el subtítulo fijo abajo, la causa exacta del caso Lewisuchus. El `kit-visual/README:18` lo llamaba «la plantilla exacta».
- Con el héroe al centro y ambas zonas libres, el subtítulo alterna y en cada cambio **viaja 0,28 s cruzando al protagonista**: ~216 ms por viaje × 18 viajes ≈ **3,9 s tapados por video**. El veto solo miraba las posiciones de llegada.
- **Arreglo (hecho):**
  - `transitSweeps` mide los cruces; `check-captions --estricto` los convierte en FAIL;
  - la plantilla expone `OP.captionAudit()` sobre los shots reales y `capture.mjs` la exige antes de escribir un fotograma;
  - el README corregido.
- **Muestra:** `auditoria/muestras/subtitulo-viaje-vs-fundido-camara-lenta.mp4` (0,2 MB, cámara lenta x2). Hoy el viaje cruza al personaje; la propuesta es un fundido en su sitio. La decisión es de pablo (6b).

**P1-8. Ningún experimento es atribuible (agrega números a §12).** [doc]
- El Probador rota 5 variables, así que cada variable recibe 1–2 videos por semana. Con su propia regla «n<7 por red», un veredicto tarda más de 5 semanas, más allá del cierre del 16-ene.
- El Probador es solo de IG (la prueba A/B de FB no es ejecutable), así que nunca cumple «≥2 redes»: ninguna regla suya puede volverse vigente.
- La variable «portada/frame0» va en el master único (`adaptativo:246`) y contamina las 4 redes.
- Retención aplica 3 correcciones a todo video, sin holdout.
- El slot 16:30 tiene 4 dueños: calendario (FIJO, SER, FLEX), Probador, Trial IG y exploración.
- **Arreglo:** un solo dueño de experimentos (el estratega), una variable por semana, aplicada en videos alternos como control concurrente (el motor v2 ya lo mide) y Probador suspendido mientras IG no sea elegible para Trial (sección 5).

**P1-9. La serie vive en el slot equivocado.** [doc + calendario parseado]
- Las 4 piezas de serie (21, 23, 26 y 29-dic) están a las **16:30**, que en IG es un Trial Reel mostrado a **no seguidores**. Los episodios 2 a 5 los verían personas que nunca vieron el 1.
- Su puerta exige un hit ≥2x con base ≥7, y la semilla tiene % visto 34,4 «rojo» con v1. Las 4 serán FLEX casi con seguridad.
- **Arreglo:** la serie va en el feed (19:00 o 12:30) y solo tras un hit confirmado a 72 h (motor v2).

**P1-10. El calendario rompe sus propias reglas.** [parseado: CSV de 90 filas]
- 4 ventanas de 10 videos con 5 del mismo arco (>40 %): «comparativa» desde el 06-ene y «dato_contraintuitivo» desde el 13-ene.
- Los 5 FLEX-HIT vienen preasignados como «dato_contraintuitivo» sin conocer el tema.
- 0 de 90 slots tienen etiqueta explotar/explorar/apuesta, así que la mezcla semanal no se puede verificar.
- El 17-ene a la vez «publica normal» (`plan-contenido-mes:8`, `plan-estado.json:326`) y «sin publicación» (`plan-seccion-calendario:3`, `plan-contenido-mes:157`), y el banco está «60/60 usado».
- El día 21 es el 06-ene (`conteo_dia21_desde 2026-12-17`), con 60 videos y 20 por slot, no los «63 / 21 por slot» que asume `plan-contenido:393`.
- La reserva («huesos») es el tema E10 programado el 25-dic: usar la reserva quema un tema del calendario.

**P1-11. La mezcla semanal exige «explotar» sin nada que explotar.** [código]
- **Mecanismo:** la fase aprendizaje pide explotar 10 de 21 con 0 hits.
- **Arreglo:** `mix_check(..., hits_confirmados=0)` fija explotar en 0 y pasa esos slots a explorar.

**P1-12. Una puerta humana dentro de un cron desatendido.** [doc]
- **Mecanismo:** `skills/faceless-shorts.md:37` dice «Plan in ONE screen, then wait for "Build it?"». A las 07:00 nadie responde hasta las 08:30, así que el productor se cuelga o se aprueba a sí mismo.
- La misma skill pide 5–8 hashtags, contra los 3–5 del validador.
- **Arreglo:** en un cron, esa puerta es el juez de guion y no la espera humana; hashtags 3–5. Es una edición de una línea en la skill.

**P1-13. El anti-plantilla medía el idioma, no la plantilla.** [código]
- **Mecanismo:** el coseno sobre palabras crudas da **0,63** entre dos guiones sin un tema en común, escritos con el molde del canal. El umbral de alerta es 0,72. La frase de bucle obligatoria está en el 100 % de los guiones.
- **Arreglo:** similitud sobre palabras de contenido, sin la frase de bucle.
- **Lo que sigue sin medirse** es lo que más pesa en la revisión YPP [inferido]: misma voz TTS, mismo cierre sonoro y misma estructura en 90 de 90 videos. Ver la sección 7.

**P1-14. Los bucles inflan las vistas.** [inferido]
- **Mecanismo:** el bucle está diseñado para repetirse y «≥110 % = bucle activo» se celebra. YouTube cuenta cada repetición como vista, pero YPP usa vistas «válidas» o «engaged». La distancia a 10M calculada con las vistas de Metricool sale optimista.
- **Verificación:** tomar las vistas válidas de YouTube Studio (no están en Metricool) para el tablero de monetización y limitar el % visto a 100 en el score.

**P1-15. Metadatos idénticos entre redes (alerta del día 1) sin verificador.** [código]
- **Mecanismo:** nadie comprobaba que cada red tuviera metadatos propios.
- **Arreglo:** `metadatos_hermanos` en MET-01. Un título >0,70 parecido al de otra red del mismo video da alerta.

### P2: higiene, con impacto menor o acotado

- **El sistema se califica sin evidencia.** El registro marca ✅ a gimnasio y monitoreo en corridas que «cedieron», y la autoreparación cuenta sus propios logs como «optimización».
  - **Regla:** ✅ solo con archivo de salida y hash; ⏭ si cedió; una reparación conserva el null original y anota el valor nuevo aparte.
- **Riesgo de temas** (clasificación inferida):
  - ~37 de 90 slots son de salud o cuerpo;
  - hay menores: D7 (cirugía cerebral infantil) y D9 (bebé);
  - hay personas vivas;
  - D3 (200+ dosis de vacuna COVID) toca la política médica de YouTube;
  - A2 usa cifras del 11-oct-2026.
  - **Arreglo:** el fact-check exige fuente primaria nombrada (hoy ~21 de 60 filas del banco nombran revista o institución; 6 dicen «verificar») y ningún consejo de salud. D3 va a revisión de pablo.
- **Largo del sábado sin slot ni datos.** A las 10:00 del sábado, el video del viernes tiene 15 h y solo hay 72 h para los videos de hasta el miércoles 10:00.
  - **Arreglo:** el largo se decide el domingo con hits confirmados de la semana y sale en su propio slot (no cuenta en los 3 diarios), con OK específico.

---

## 3. Sistema corregido y verificado (qué archivo, qué cambia, por qué)

| Archivo | Cambio | Prueba |
|---|---|---|
| `afinamiento/engine.py` | v2: F01–F11 (base as-of, tendencia, retención relativa, una definición, pisos en score, unidad = video, binomial + control, 72 h, base jerárquica, régimen obligatorio, edad de lectura) | `tests/test_engine_v2.py` 19/19 (18 fallan con v1) + las 19 originales (3 ajustadas: rec con régimen, la promoción 4/6 ahora NO promueve, evidencia con video_id) |
| `afinamiento/README.md`, `estado-afinamiento.json` | Umbrales canónicos v2; el test `test_umbrales_codigo_igual_a_estado` falla si divergen (ataca §12 P0-1 «umbrales copiados») | idem |
| `validador/pre_publish_validator.py`, `validator_spec.json` 1.1.0 | Tolerancia de rezago, orden por instante, historial por video, sin auto-comparación, PUB-03 relativo, heurísticas sin calibrar que no bloquean, watermark blando, master mudo, duración, metadatos hermanos, similitud de contenido | `test_auditoria_validador.py` 16 (15 fallan con el original) + 24 originales (3 ajustadas al contrato nuevo) |
| `pipeline/capture.mjs` | `.partial` + conteo de fotogramas, mix obligatorio y de igual duración, auditoría de subtítulos sobre los shots | `pipeline/test_capture.sh` 4/4 (Chromium real) |
| `kit-visual/caption-zone.js`, `check-captions.mjs`, `main-fx-template.js`, `README.md` | `transitSweeps`, `--estricto`, `OP.captionAudit`, plantilla correcta | `kit-visual/test-caption-zone.mjs` 5/5 |
| `boveda/boveda.py` | `--entrada` (Metricool), hitos con techo, % con unidad, vistas ≠ impresiones, sin pisar snapshot ni índice | `boveda/test_boveda.py` 4/4 |
| `auditoria/` | v1 congelado, simulación reproducible, evidencia JSON, muestra MP4, `correr_todo.sh` | — |
| `SISTEMA-COMPLETO.md` | Encabezado de corrección fechada que apunta aquí | — |

**Semilla día 1 con el motor v2:** los registros no traen `motor_version` ni `tipo_publicacion`, y el motor v2 lo declara como error en vez de suponer «feed/pachopower». El día 1 fue **pre-pachopower** (obligatorio desde el 18), así que debe registrarse como `motor_version: "pre-pachopower"`: si no, contamina la base del motor nuevo. Además, sus lecturas son tempranas (2,5–9,1 h) y no entran a ninguna ventana.

**Lo que no puedo verificar sin datos reales (con su criterio):**
- **Campos y unidades de Metricool:** el primer export debe traer `views` con su unidad; si `retentionRate` llega sin unidad, la bóveda deja null a propósito.
- **Vistas válidas de YT para YPP:** compararlas con las de Metricool en Studio el 21-dic.
- **El watermark heurístico sobre masters reales:** correr `media_analyzer` sobre los 3 masters del 17 y anotar la confianza. Si alguno pasa de 0,15, la heurística se calibra con eso.
- **El cruce de subtítulos en escenas reales:** requiere que los shots declaren `hero:{x,y,w,h}`; hoy el piloto no lo hace. `capture.mjs` avisa «sin OP.captionAudit».
- **Presupuesto de CPU con 2 renders + gimnasio + monitoreo:** medir `render_s` con y sin gimnasio en 3 masters.

---

## 4. Plan de afinamiento progresivo (hasta el día 21 = 2027-01-06 y el cierre del 16-ene)

### Reglas comunes a todas las actividades
- Ventanas exactas por slot: T+24 h (22–27 h) y T+72 h (68–78 h), leídas por el verificador de salida del mismo slot.
- Unidad = video.
- Decisión a 24 h solo para acciones baratas y reversibles (por ejemplo, un video de seguimiento). Serie, repetidor, largo y regla vigente solo con 72 h.
- Una variable a la vez. Control concurrente.
- Nada de lo que sigue cambia leyes de pablo ni publica.

### Tabla por actividad

| Actividad | Qué se mide | Ventana / base mínima | Decisión que dispara | Anti-ruido |
|---|---|---|---|---|
| **Diálogos** (micro-payoff, re-gancho, escalera) | índice de % visto vs mediana propia + visto/deslizado (IG, YT) | 24 h; ≥8 videos con la variable y ≥8 sin ella, misma semana | regla a «vigente» en el skill | binomial P(azar) ≤0,10 + control concurrente; caduca a los 21 días |
| **Contenido** (mundo, gancho, protagonista) | veredicto de video (≥2 redes) | 24 h señal, 72 h confirmación; base ≥7 por red (sin slot) | 24 h: follow-up de ángulo; 72 h: serie, repetidor o largo | trend guard (≥2x vs 7 días); mundo probado = 2 videos distintos |
| **Motor** (piezas pachopower, capa de luz) | defectos de QA, render s/master, % PASS validador; la retención **no** se atribuye al motor en un mes (el motor cambia régimen, no variable) | semanal | apagar una pieza por escena con motivo; A/B solo en gimnasio con ojo de pablo | nunca comparar pre y post pachopower en la misma base |
| **Agentes** | paquete a tiempo, % OK sin cambios, salidas a tiempo, evidencia con hash por corrida | diario; decisión semanal (domingo) | podar o fusionar un rol sin salida medible 2 semanas | un ✅ sin hash no cuenta |
| **Publicación** | rezago real por red, link verificado, conteo programado = 12, elegibilidad Trial | diario | alerta antes de las 12:00 si el conteo ≠ 12 | libro idempotente; nunca duplicar a ciegas |
| **Comunidad** | comentarios genuinos /1.000 vistas, % preguntas «parte 2» | 72 h; solo con ≥300 vistas | tema candidato a serie (insumo, no decisión) | spam fuera; las respuestas propias no cuentan |
| **Monetización** | vistas válidas de YT en 90 días móviles, suscriptores, ritmo requerido vs real | semanal (lunes) | largo semanal **solo** desde un hit confirmado; fan funding cuando haya 500 subs y 3M | vistas de Metricool ≠ vistas válidas; repeticiones de bucle fuera |

### Orden semana a semana

- **S0, 18–20 dic (instalar, no decidir):**
  - motor v2 en sombra (corre junto al v1 y escribe ambos);
  - validador 1.1;
  - `capture.mjs` nuevo;
  - bóveda alimentada desde Metricool;
  - lectura por slot con `edad_h`;
  - confirmar el plan de Metricool;
  - registrar el día 1 como `pre-pachopower`.
  - **Decisión permitida:** solo anomalías técnicas.
- **S1, 21–27 dic:** la base red sin slot llega a n≥7 hacia el 21-22-dic.
  - **Un experimento de guion para toda la semana:** micro-payoff antes de 15 s, en videos alternos (la mitad con la variable y la mitad sin ella). Es la hipótesis con más señal del día 1 (fuga 16–21 s).
  - Las piezas de serie del 21/23/26/29 se vuelven FLEX salvo hit confirmado.
  - Probador suspendido.
  - **Domingo 27:** primera lectura del experimento (n≈10 + 10). Se informa P(azar) aunque no se promueva.
- **S2, 28 dic–3 ene:**
  - primera promoción posible (≥8 videos, P ≤0,10);
  - primer hit confirmado a 72 h, que permite el primer follow-up y, solo si es hit en ≥2 redes, la primera propuesta de serie (en el feed, no en 16:30);
  - **segunda variable:** re-gancho entre 15 y 25 s.
- **S3, 4–6 ene, día 21 (06-ene 10:30):** propuesta a pablo con:
  - bases red×slot (20 por slot, «utilizable»; v2 no exige 21 para decidir);
  - comparación de slots con edades corregidas;
  - reglas vigentes y retiradas con su P(azar);
  - calibración de las heurísticas del validador contra los masters aprobados;
  - una decisión de parrilla. Nada cambia sin su palabra.
- **S4, 7–16 ene (monetización):**
  - tablero semanal de vistas válidas de YT vs 111.000/día;
  - largo semanal si hay hit confirmado;
  - revisión ciega de 10 videos frente al criterio de «contenido inauténtico» (¿se distinguen?);
  - el 16-ene, cierre del plan con lecciones como pruebas automáticas y plan del mes 2.

---

## 5. Agentes que sobran, faltan o se fusionan (con evidencia)

| Rol | Decisión | Evidencia |
|---|---|---|
| Probador Meta (06:45) | **Suspender** hasta que IG sea elegible para Trial; su variable pasa al estratega como el único dueño de experimentos | IG tiene 3 seguidores (inelegible); la prueba A/B de FB no es ejecutable; 1–2 videos por variable por semana; nunca llega a ≥2 redes; evalúa con 14 h, no 24 |
| Series (diario 11:00) | **Semanal** (domingo), disparado solo por un hit confirmado | depende de una bóveda vacía; su salida diaria es «SIN VALIDAR» por construcción |
| Monetización (diario 10:30) | **Semanal** (lunes) + tablero diario automático (script, no agente) | la distancia cambia poco en un día; hoy lee números en 0 |
| Autoreparación 09:20 + verificador 22:30 | **Fusionar** en un verificador con juez previo antes de escribir crons o estado | §11.8 ya lo nota; añado que la autoreparación «rellenó desde bóveda» con la bóveda vacía |
| Gimnasio (cada 4 h) + monitoreo TikTok (cada 2 h) | Gimnasio **solo de noche** (00:00–05:00); monitoreo cada 4 h | 4 CPU, máx. 2 renders: no deben competir con la producción de 07:00–08:30 |
| **Falta:** programador y verificador de parrilla 09:00–12:30 | **Agregar** (un cron): programa tras el OK, confirma `getScheduledPosts` = 12, ejecuta swap, noticia o fallback Trial→feed | nadie tiene ese tramo (§11.1 + la cuota de Metricool) |
| **No hace falta un agente nuevo** para medir | los verificadores de salida ya corren a la hora exacta | P0-5 |

Resultado: −1 activo (Probador), −2 diarios que pasan a semanales, 1 fusión y +1 cron de parrilla.

---

## 6. Qué NO tocar

**a) Ley de pablo, intacta en esta rama:**
- OK único, exacto y sin silencio = sí;
- estilos predeterminados y prohibidos;
- voz 3 frase por frase;
- subtítulo verbatim en una capa, que nunca tapa;
- bucle «ahora ya sabes que…» completado por la primera línea;
- serie 70/30 con 0 % de respuesta secuestrada;
- pachopower + anti-pulso;
- parrilla 12:30/16:30/19:00 sin cascada ni jitter;
- Trial IG 16:30 con fallback;
- nunca prometer frecuencia;
- master limpio, metadatos únicos y divulgación IA;
- TikTok sin simular residencia;
- $0.

**Funciona y se conserva:**
- `draw(t)` puro y determinista;
- la arquitectura Neón fail-closed con signoff;
- el libro idempotente video×red;
- «faltante = null, jamás 0»;
- una variable por experimento;
- el veto estático de zonas de subtítulo;
- el embudo «generar más, publicar 3».

**b) Decisiones que son de pablo (no las tomé):**
1. **Subtítulo al cambiar de zona:** viaje de 0,28 s (hoy cruza al protagonista ≈3,9 s por video) o fundido en su sitio. Ver la muestra. Si elige fundido, `check-captions --estricto` pasa a ser obligatorio.
2. **Serie fuera de 16:30 Trial**, al feed.
3. **Suspender el Probador** hasta que IG sea elegible.
4. **Confirmar el plan de Metricool** (cuota).
5. **D3 (vacuna COVID):** mantener o cambiar.

---

## 7. Si solo pudiera dejar UNA mejora este mes

**Cerrar el ciclo de medición: lectura exacta por slot (T+24 h / T+72 h desde Metricool) → bóveda → motor v2 (unidad video, retención relativa, control concurrente).**

Por qué esa y no otra: todo lo que el sistema llama «aprender» depende de ella, y hoy está roto en los tres eslabones:
- la bóveda ve 0 videos;
- las ventanas llegan a 14–33 h en vez de 24;
- el motor marca rojo todo y promueve reglas nulas.

Mientras siga así, el sistema publicará 90 videos y el 06-ene llegará al día 21 con conclusiones que son ruido con forma de regla.

Se notaría en las tres metas:
- **Retención:** la primera variable de guion probada bien (micro-payoff antes de 15 s, la fuga del día 1 está en 16–21 s) se vuelve regla con evidencia en vez de opinión.
- **Seguidores:** el primer hit real se reconoce y se confirma a 72 h, y se explota con el follow-up, la serie en el feed y el largo. Ese es el único mecanismo del plan que multiplica seguidores.
- **Monetización:** el tablero de vistas válidas de YT frente a 111.000/día dice desde la semana 2 si el ritmo alcanza para YPP en 90 días o si hay que cambiar de apuesta (más largo, menos Shorts). Esa es la decisión de negocio más grande del mes.

Ya está implementada y probada en esta rama. Falta el dato real de Metricool para encenderla.
