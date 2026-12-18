# SISTEMA COMPLETO — Fábrica «Ahora ya lo sabes» (2026-12-18)

> **Corrección fechada 2026-12-18 (auditoría externa):** ver `AUDITORIA-2026-12-18.md`.
> Manda sobre este documento en: umbrales de afinamiento (§6, ahora v2 en
> `afinamiento/README.md`), validador (spec 1.1.0), ventanas de medición (§3/§6:
> lectura por slot a T+24/T+72 exactos), bóveda (fuente Metricool) y render (§4.7).

Documento maestro para auditoría externa. Si otro documento del ZIP contradice
una sección marcada LEY aquí o el MANUAL-EQUIPO-UNICO con corrección fechada
más reciente, manda la corrección fechada. Los umbrales canónicos de
afinamiento viven SOLO en `afinamiento/README.md`; cualquier otro número en
documentos viejos es histórico.

## 1. Qué es y meta
Canal faceless de curiosidades verificadas que se ven (cuerpo, animales,
historia con persona, espacio, mapas). Dueño: pablo (aprueba, nunca sale en
cámara). Coordinador: pacho (agente Muse Spark 1.3 en VM Linux 4 CPU,
7,8 GiB RAM, sin GPU útil, Node 24, FFmpeg 8.1, Python 3.12). Meta: monetizar
y facturar. Presupuesto herramientas/assets: $0 salvo palabra de pablo.
Producción: 3 videos/día ~60 s, 12:30/16:30/19:00 America/Bogota, en YouTube
Shorts, TikTok, Instagram Reels y Facebook Reels (21/semana). Instagram 16:30
= Trial Reel desde 2026-12-18 (fallback feed mismo slot si inelegible por
seguidores; se registra y Trial se activa automático al ser elegible).
Parrilla sin cascada/jitter/días de 2; recalibración día 21: 2027-01-06
10:30, propuesta con analytics, nada cambia sin palabra de pablo.

## 2. Leyes de pablo (no entran al ciclo de aprendizaje, no se degradan)
1. Nada se publica/paga/borra/aplica a programas sin OK exacto de pablo.
   Silencio nunca = sí. Un solo OK al paquete de la mañana (3 numerados + 2
   reserva) programa los 3 en las 4 redes de una vez vía Metricool
   autoPublish, sin tarjetas por video/red. OK parcial nombra slots; reserva
   aprobada sustituye sin nuevo OK. Canario/largo/graduación Trial: OK
   específico. Noticia tras OK solo desplaza slot flexible con aviso.
2. Estilos predeterminados: Inside Out y Stick Story. Paper Atlas y Map
   Shorts solo si el tema lo pide o pablo lo dice. Prohibidos sin veredicto
   nuevo: Deep Dive, Night File, Tall Tale 3D, Stickman genérico, KazChart,
   lemo-opuscar. Ricks/motion-educator solo ultra alta calidad si pablo pide.
3. Voz 3 frase por frase solo para videos; nunca default/Kokoro/ElevenLabs/
   grabación de pablo como narración. Dentro del video no se dice cómo se
   generó la voz. Subtítulo verbatim 1:1, una capa de texto por beat,
   anti-spoiler, nunca tapa protagonista/cara/objeto/dato/UI (veto
   caption-zone antes de renderizar; si ninguna zona libre, recomponer
   escena, no achicar subtítulo).
4. Bucle exacto: payoff/callback → «ahora ya lo sabes» de marca integrado en
   la frase incompleta «ahora ya sabes que...» → la primera línea la completa
   gramaticalmente al reiniciar, sin repetir la idea del gancho. Último
   fotograma conecta con el primero. Costura del bucle sin transición.
5. Serie 70/30 techo (70% individuales completos, 30% serie completa),
   0% respuesta secuestrada parte 1/2.
6. pachopower obligatorio desde 2026-12-18 (7 mejoras + parpadeo + capa 1
   luz integrada en gimnasio). Anti-pulso: nunca aplicar pulso de un
   elemento al cuerpo entero; pulso solo elemento+glow, héroe respira lento.
7. Tercio inferior vivo; sin carita flotante que cambia expresión; identidad
   del personaje constante; una frase = escena o cambio visible; lugar
   nombrado = mapa animado bajada dron al punto exacto.
8. Nunca prometer frecuencia en bio/portada. Bio opción 3 e identidad
   bombillo-ojo dorado aplicadas en las 4 redes. Un solo ZIP/enlace = un
   solo permiso. Master limpio sin watermark de otra red; metadatos únicos
   por red; divulgación IA donde la red lo pide.
9. Verificación visual con ojo propio (fotogramas del MP4 final) antes de
   entregar; PASS técnico nunca manda sobre el ojo de pablo. Informes de
   subagentes no son evidencia: verificar disco/fotogramas/audio.
10. TikTok desde Colombia: sin simular residencia ni comprar cuenta.

## 3. Cadena diaria completa (hora Bogotá, rol, entrada → salida, juez)
- 05:50 Espía competencia: videos que explotaron → fichas de estructura de
  gancho (también perdedores como base). No copia video/marca; no caza
  noticias.
- 06:30 Cazador: noticias/tendencias → máx 5 fichas con fuente primaria
  (NASA/ESA/universidad/paper), ventana 24–72 h, score de desplazamiento.
  No elige tema final. «Sugiere» nunca se narra como «demuestra».
- 06:45 Probador Meta: elegibilidad Trial IG, evalúa experimento de ayer
  24/72 h, deja experimento de hoy con UNA variable de envoltorio. FB sin
  Trial: reels recomendados + A/B Business Suite preparado; variante solo
  reemplaza slot FB 16:30 si ruta verificada + OK paquete, nunca extra
  duplicado. Graduación ≥1,5x mediana o visto/deslizado ≥65–70%.
- 07:00 Estratega + productores + jueces: lee plan del mes + plan-estado +
  afinamiento + fichas + banco 75 ideas + retención ayer. Elige 3 (+2
  reserva 55–70 s), guion diálogo-atrapador, fact-check fuente primaria,
  juez ideas, juez ganchos, diseñador frame0/títulos/SEO por red,
  verificador ciego, validador Neón, produce masters. Embudo: generar más
  ideas/ganchos/borradores, publicar solo los 3 mejores. No publica.
- 08:30–09:00 Paquete a pablo: 3 numerados livianos ~720p + reservas.
  Pablo: OK todo / OK parcial / no el N. Sin respuesta no se programa.
- 09:20 Autoreparación #1: examina todo (coherencia horarios/roles/reglas/
  validador/OK/pachopower/subtítulos/plan), corrige lo permitido sin
  publicar ni pisar veredictos, log explícito «sin errores»/«sin
  optimizaciones» si aplica. Silenciosa salvo bloqueo de pablo.
- 10:30 Monetización: requisitos por red, distancia exacta, riesgos
  política/licencias, candidato a largo. No aplica a programas sin OK.
- 11:00 Series: arco hasta 5 episodios completos solo desde hit medido o
  comentarios sobre umbral; sin hit, candidata SIN VALIDAR. No rehace hit.
- 12:00 Reporte mediodía: todos los agentes sin omitir, incluidos los que
  aún no trabajaron con motivo y hora programada, evidencia crons+disco.
- 12:30/16:30/19:00 Publicadores/verificadores de salida: con OK ya están
  programados en Metricool; verifican link público, registran bóveda y hora
  real, avisan a pablo. Si una red no aparece a +15 min, revisar Metricool
  antes de reintentar, nunca duplicar a ciegas. Libro idempotente
  video×red: aprobado→programado→publicado→verificado+link.
- 18:20 Guardametas Facebook: niveles/tareas semanales/monetización FB;
  reconstruye con métricas, no inventa panel; captura a pablo solo lunes si
  falta. Historias/foto solo propuesta en paquete con OK, máx 1/día.
- 20:00 Comunidad: comentarios codificados
  (pregunta/parte2/corrección/debate/spam) → temas; primeros comentarios
  propios; no promete publicación ni discute.
- 21:30 Analista: números 4 redes 24/72 h, índices vs mediana propia,
  patrones, escribe registros de afinamiento. No segundo exacto de fuga.
- 21:50 Retención: curva o proxy declarado, zona de fuga, máx 3 correcciones
  como HIPÓTESIS de variable única. No inventa curva.
- 22:30 Verificador + autoreparación #2 + reporte final: cron.runs+disco,
  todos sin omitir, autorepara faltas sin publicar, ledger y ciclo de vida
  de reglas, «sin errores»/«sin optimizaciones» explícito.
- 23:55 Bóveda: snapshot estadísticas fechado; solo guarda, no analiza.
Semanal: sábado 10:00 largo 6–8 min desde hit (OK específico); domingo
17:00 repetidor hits (rehacer con 3 ganchos, arco nuevo); domingo 18:30
auditor equipo (choques, deriva plantilla, umbrales, poda); lunes 09:00
seguridad/licencias (2FA, audio/mapas a fondo). Gimnasio cada 4 h y
monitoreo TikTok cada 2 h (07:00–23:00) entrenan técnica; ceden ante
producción/publicación; rutina en silencio, solo video que pasa puerta o
bloqueo real. Prioridad ante choque: publicación con OK > paquete > producción
> comunidad primera hora > analista/bóveda > gimnasio/espía extra. Máx 2
renders en paralelo; un dueño por archivo; carpetas por fecha/rol.
Rol constante = carril con relevo el mismo turno, nunca huérfano. Más
agentes solo si quitan cuello de botella medido sin duplicar; cada creador
con juez detrás.

## 4. Generación de un video, principio a fin
1. Tema: plan del mes (18-dic-2026 a 16-ene-2027, 90 videos: 62 fijos + 6
   estacionales + 18 flexibles + 4 serie condicional; 12:30
   exploratorio/noticia, 16:30 serie-flexible, 19:00 principal) o noticia
   score ≥8 que desplaza flexible (nunca principal salvo ventana <24 h) o
   banco 75 ideas. Protagonista persona/animal/cuerpo primero.
2. Ficha diálogo-atrapador 4 líneas: creencia errónea, fuerza/conflicto,
   pieza que resuelve, frase citable ≤10 palabras + arco declarado +
   experimento si aplica. Sin ficha no hay guion.
3. Guion: anomalía primeras 4 palabras; prohibido «¿Sabías que?»; frase
   4–10 palabras = escena/cambio visible; cadena pero/por eso; 60 s =
   145–160 palabras/18–20 frases; verbos físicos ≥65%; racha estática ≤2;
   pico sorpresa cada ≤4 frases; relleno ≤15%; ≥1 claim con fuente primaria;
   español panlatino tuteo. Taxonomía payoff: micro-payoff <15 s, re-gancho
   15–25 s, payoff principal ≥55% (60 s ≥65% si micro ya pagó), escalera
   cada ~12–15 s, callback+bucle. Hook no repetido en 14 días; mismo arco
   máx 1 seguido y ≤40% últimos 10; similitud guion ≥0,78 veto/≥0,72 alerta.
4. Jueces: juez ganchos, fact-checker, auditor ciego adversarial (dimensión
   <7 rehace/mata; tests café 15 s, frase citable, pulgar ciego). Correcta
   pero aburrida = FAIL.
5. Voz: voz 3 frase por frase; doble pista display_text/tts_text (cifras en
   letra); pausas continuidad 140–190 ms, giro 250–320, pre-cierre 380–460.
   build_audio genera amp.json (RMS cada 40 ms) para boca visema. Mezcla:
   voz ~−15 LUFS, master ~−14 LUFS, TP ≤−1,5, ducking/EQ, un sonido
   diegético específico por beat, pack propio 100 efectos por código.
6. Visual/motor pachopower: Canvas 2D puro, draw(t) pura determinista
   (mismo t = mismo fotograma, bytes idénticos verificado). Lo caro se
   pre-renderiza (gradientes, grano fijo 0,09, fondos blur); por fotograma
   transformaciones/opacidad. 7 mejoras: luz/atmósfera, sombra contacto+
   suelo, parallax+fondo blur, actuación squash/anticipación+blink(t,seed)
   ~130 ms cada ~3,4 s, boca visema amp.json, transiciones/morph, grano+
   color canal. Capa 1 luz (primera mejora Claude): borde del lado correcto,
   pecho aclara con latido, anti-pulso en código; bench VM piloto 80,8
   ms/fotograma, luz 96,3 (+15,5), partículas +1,2, foco +40,6, cámara/
   actuación ~0, todo +60,2; VM ~2,4x más lenta que la de Claude. Veredicto
   pablo capa luz: «No sentí que cambió mucho» (sutil); segundo ejercicio
   motion graphics en curso por separado. Cada escena declara
   hero/heroes/dataBox; caption-zone elige arriba/abajo/alterna viaje 0,28 s,
   centro x=470 ancho máx 800; check-captions veto. Frame0 = miniatura.
   Cambio visual ≤3,5 s, nada estático >4,5 s.
7. Render pipeline: Chrome headless sin GPU sirve proyecto HTTP local;
   OP.frame(t,q) vía CDP dibuja y devuelve canvas.toDataURL JPEG base64
   (master 0,93 / draft 0,8); Node escribe stdin a FFmpeg image2pipe libx264
   (master veryfast CRF18, liviano 720×1280 CRF28) yuv420p + mix.wav.
   Master 1080×1920@30 (~1821 fotogramas, ~247 s captura piloto); liviano
   ~720p para chat. Optimización pipeline pedida en ejercicio motion.
8. QA: hoja de fotogramas completa + fotogramas clave + ráfaga picos
   pulso/transición mirados con ojo propio; identidad constante, sin
   flotantes, subtítulo verbatim 1 capa, bucle, audio inteligible en celular,
   portada reel. Validador Neón 20 reglas SCR/VIS/AUD/MET/PUB: PASS entra,
   REVIEW 1 alerta revisa verificador ciego con motivo, BLOCK veto/3 alertas
   rehace/reserva, PAUSE circuit breaker congela red. 24 tests validador.
9. Metadatos por red: título único sin spoiler (similitud ≤0,70, prefijo
   máx 2), descripción ≤0,75, hashtags 3–5 por red, primer comentario dato
   extra/pregunta real, divulgación IA, manifiesto licencias/fuentes.
10. Paquete → OK pablo → programación Metricool 4 redes → verificación
    links → bóveda → comunidad → analista/retención → afinamiento.

## 5. Skills y documentos que gobiernan
- skills/dialogo-atrapador.md: guion/voz/subtítulos/puerta/bucle/serie.
- skills/faceless-shorts.md + faceless-shorts-pacho.md: estilos, flujo
  gated, QA, anti-plantilla, pachopower, caption veto. (Upstream
  CLAUDE_CODE_SKILL no va en ZIP; el estándar del canal manda sobre él.)
- documentos/MANUAL-EQUIPO-UNICO.md: equipo, prioridades, Neón, circuit
  breaker, Trial, Probador, afinamiento v1. Manda ante choques.
- documentos/plan-*.md: mes, calendario, adaptativo 17 escenarios, operación.
- afinamiento/: README (umbrales canónicos), engine.py determinista,
  estado, ledger, semilla día 1, 19 tests adversariales.
- kit-visual/: fx.js, fx-capas.js, caption-zone, captions, check-captions,
  plantilla main, build_audio. ejemplo-piloto/: escena real main+shots.
- validador/: spec 20 reglas, validator, media_analyzer, orquestador
  (propuesta archivada, NO ruta por defecto ni autorización publicar),
  schedule_config Neón propuesta (NO vigente).
- motor/: plan capas, bench VM, contexto extra. pipeline/capture.mjs real.
- boveda/: snapshot/publicaciones. documentos/INVENTARIO-CRONS.md: nombres.
No van en ZIP: claves, correos, IDs de cuenta/voz, cuerpos completos de
crons, perfiles con IDs, datos personales/financieros, sala Claude/Ronald&Jay
(otro frente, no mezclar), memoria completa de pablo.

## 6. Afinamiento autónomo v1 (detalle en afinamiento/README)
5 capas con dueño: captura (registro video×red, 6 familias variables:
contenido, diálogo, motor, publicación, proceso, resultado 2/24/72 h/7 d),
medición (decisión 24 h, confirmación 72 h; antes solo anomalía técnica;
igual edad/red/régimen Trial≠feed, motor, banda duración; faltante=null
jamás 0; puerta completitud), juicio engine.py (medianas propias, índices
con pisos mediana 0/<300 vistas no fabrican hit, hit/falso-hit/joya/flop,
score anti-Goodhart retención 35% y retención roja tapa score 0,49),
experimento (1 variable, hipótesis+valida_si pre-registrados, exploración
rota slots, Probador envoltorio/estratega contenido), memoria de reglas
(hipótesis→probando→vigente solo ≥6 aplicaciones, ≥4 ganando, ≥2 redes;
degradación contraevidencia; caducidad 21/30 d; ledger rollback; reglas
pablo = ley). Unidad estadística = video, no publicación. Bandit restringido
semanal 10–70% solo exploración tras 1 semana en sombra. Bundle versionado
manual+skills+crons+validador+kit+mezcla con rollback; lección = test antes
de reintentar. Calibración: estratega predice, analista mide error 72 h.
KPIs fábrica: paquete a tiempo, % OK sin cambios, defectos QA, render s,
validador por causa, salidas a tiempo, reserva, agentes sin evidencia.
Diccionario métricas por red sin proxies inventados (IG visto=100−skip proxy
declarado; YT nativo o null; TikTok/FB null si no hay nativo; % visto =
avg_watch/duración; tasas/1000 solo ≥300 vistas; seguidores solo si red
atribuye por pieza; hora real manda edad).

## 7. Plan adaptativo y escenarios
Variables contra mediana propia red×slot×régimen; retención manda sobre
vistas. Hit ≥2x con señales, fuerte ≥3x ángulo hermano+repetidor (explotar
máx 16/21 slots en 7 d), superhit ≥5x; flop <0,4 y retención mala mata
patrón; 3 flops/7 d pausa mundo. Noticia ≥8 desplaza flexible. Serie techo
70/30, subir 40% solo semana prueba con propuesta a pablo. 17 escenarios
señal/umbral/respuesta/qué cambia/qué no en plan-seccion-adaptativo.
Circuit breaker: congelar red 0–24 h sin borrar, capturar 5–10 piezas,
clasificar A política/B algorítmico/C técnico, enfriar 48–72 h, canario
1/día 3–5 piezas OK pieza a pieza, salida >50% no seguidores y
visto/deslizado >65–70%, escala 1→2→3, lección al validador.

## 8. Monetización (detalle documentos/monetizacion*.md)
YouTube: 1.000 subs + 10M Shorts válidos/90 d o 4.000 h largo/12 m (fan
funding 500+3M). Afirmación «20M desde 1-feb-2027» SIN verificar en fuente
primaria: no usar para decisiones. Facebook monetización contenido solo
invitación, sin mínimo público; Estrellas 500 seg/30 d. Instagram regalos
500, suscripciones 10.000, sin pago por vistas general. TikTok Colombia sin
Creator Rewards: vitrina/LIVE/marcas. Largo semanal 6–8 min desde hit sube
horas/RPM. Riesgo #1: contenido inauténtico/plantilla repetida 3/día.
Audiencia hispana España/EE.UU. además Latam; videos 60–90 s en mezcla.
Objetivos diario/semana/30/90 en monetizacion-objetivos (algunos números
históricos pre-día1; distancia real se recalcula diario 10:30).

## 9. Estado real día 1 (2026-12-17, primer día publicado)
3 videos completos en 4 redes tras OK 09:00 y corrección bucle: Lewisuchus
Stick 60,97 s, rata topo Inside Out 61,36 s, océanos OSIRIS-APEX Stick
63,47 s, masters v2 1080×1920@30. Lecturas tempranas (no ventana 24 h):
IG rata 1.128 vistas/47 likes 100% no seguidores skip 25% prom 21/61 s;
IG Lewisuchus 293/8. FB rata 235, Lewisuchus 184, océanos 84. TikTok
Lewisuchus ~897/105, rata ~522/20, océanos ~159/2, 1 seguidor, 154 likes
totales (captura pablo 00:48). YouTube 3 subs, rata 1,2K, Lewisuchus 1,1K,
océanos 855 (captura pablo). Retención proxy: fuga zona 16–21 s; correcciones
bajadas a hipótesis en afinamiento v1. Comunidad: 0 comentarios audiencia/
spam; primeros comentarios propios FB 3/3, YT 3/3, IG 2/3, TikTok 0/3
visibles. Metadatos idénticos 4 redes día 1 = alerta; desde 18-dic únicos.
Reserva: huesos 64 s completa, cuerpo brilla 34 s corta; falta segunda
reserva equivalente 55–70 s. Perfiles 4 redes completos (foto/bio/enlaces);
TikTok nombre visible pendiente intento 2026-12-21 10:00. Probador Meta y
autoreparación 09:20 creados tarde el 17: primera corrida 18-dic.

## 10. Riesgos/huecos conocidos (para que los ataques, no los repitas)
- n=1 día: casi todo umbral sin calibrar; riesgo sobreajuste a ruido.
- Métricas incompletas por red (curvas, seguidores por pieza, FB/IG bóveda).
- Metricool como ruta única publicación/stats: rezago, elegibilidad Trial,
  campos divulgación/comentario desiguales por red.
- VM única 4 CPU sin GPU: render cuello, reinicios, máx 2 paralelos.
- Plantilla repetida vs firma consistente: frontera difusa Inside/Stick.
- Agentes muchos: solape, costo coordinación, informes sin evidencia.
- Plan mes fijo vs noticia/hit: rigidez o deriva.
- Voz TTS única: fatiga, errores pronunciación, dependencia proveedor.
- Licencias mapas/audio/fuentes al monetizar; 2FA sin verificar a fondo.
- OK mañana como cuello humano único; paquete tarde = slots en riesgo.

## 11. Hallazgos de inventario de crons (2026-12-18, para atacar)
27 crons leídos (17 cadena diaria + semanales/runonce/gimnasio), todos
enabled America/Bogota en disco; estado vivo del programador no verificado
en este paquete. Incoherencias/huecos concretos:
1. Quién programa en Metricool tras el OK no tiene cron/dueño propio: lo hace
   quien recibe el OK; verificadores de salida solo detectan ausencia.
2. Recordatorio 11:30 si falta OK prometido en flujo, sin cron que lo haga;
   reporte mediodía 12:00 llega a 30 min de la primera salida.
3. Guardametas lunes 06:20 en manual/diseño sin cron; solo diario 18:20.
4. Chequeo diario ligero de semanales (repetidor/largo/seguridad/auditor)
   sin cron diario; depende del verificador 22:30.
5. Umbrales viejos en documentos secundarios: hit ≥3x/flop <0,5x/cazador 6
   fichas vs canónicos afinamiento hit ≥2x/flop <0,4+retención/cazador 5.
6. Varios escritores plan-estado/afinamiento en ventana pegada 21:30–22:30;
   regla un escritor por campo existe, choque simultáneo no probado.
7. Mañana comprimida 05:50→06:30→06:45→07:00→paquete 08:30: retraso en un
   eslabón deja a los siguientes con fichas viejas. Estratega 07:00 es el
   cuello mayor: elige/guiona/produce 5 videos/valida/empaqueta/programa.
8. Autoreparaciones 09:20/22:30 escriben crons/estado y relanzan roles con
   juez posterior, no previo; verificador se juzga a sí mismo hasta domingo.
9. Comunidad 20:00 escribe respuestas/fija/oculta spam sin juez previo.
10. Bóveda lee Buffer pero publicación/stats van por Metricool: dos fuentes
    que pueden divergir; historial gratis 30 días, fallo silencioso pierde.
11. Gimnasio 4h + monitoreo 2h comparten CPU; salto si hay producción vive
    solo en cuerpo del cron. Respaldo gimnasio Drive sin juez en reporte.
12. Cron runonce tablero 2026-12-14 ya vencido sigue enabled en disco.
13. Subroles del estratega (jueces/fact-check/diseñador/verificador ciego)
    sin cron.runs propio: reporte sin omitir depende de evidencia en disco.

## 12. Auditoría de coherencia interna (2026-12-18, segunda pasada)
Veredicto interno: guardas buenas, pero aún no sistema único ejecutable;
conviven generaciones de reglas y un ejecutor puede leer una norma derogada.
P0: (1) umbrales copiados divergentes y graduación Trial sin operador ni
destino definido; (2) mediana por régimen fragmentada puede no alcanzar base
al día 21, motor incluye propio registro, etiquetas base estado vs plan;
(3) duración contradictoria estilos 25–45 s vs guion/monetización 60–90 s;
(4) payoff/re-gancho tres relojes y corrección n=2 escrita como regla en
skill antes de promoción; (5) cierre bucle: skill prohíbe doble cierre pero
manual/plan/series ordenan «ahora ya lo sabes» + «ahora ya sabes que...»;
(6) contrato OK/reserva incompleto (slots, fallback, A/B FB, historias,
comentario, metadatos, noticia tras OK); (7) cadena principal manual/plan
omite roles nuevos y plan §9 dice crons no aplicados; (8) comunidad primera
hora sin dueño 13:30/17:30; (9) serie sin puerta numérica, revisión antes
24 h, puerta afinamiento quizá imposible con proxies, serie 16:30 nace
Trial fuera feed, calendario 4/90 vs 70/30 ~6/semana; (10) monetización
foto 17-dic, objetivos 20–30 videos/test 14:30/feb-2027 sin verificar, sin
ritmo requerido (10M/90 d ≈111.000 vistas/día YT, ~37.000/video), largo sin
slot de publicación.
P1: diccionario métricas proxy en conflicto; score pesos README 85% vs motor
con guardados/comentarios/descubrimiento sin definir y renormalización con
faltantes; experimentos no atribuibles (3 correcciones + Probador mismo
16:30 serie/noticia/exploración, promoción cuenta entradas no videos);
calendario 62 fijos sin etiquetar mezcla, exploración siempre 12:30 contra
rotación, noticia ≥8 sin rúbrica, reservas sin temas; taxonomía arcos
duplicada calendario vs diálogo/validador; validador PUB-01 descripción
vieja, PUB-03 retención <0,30 sin definir, no valida pachopower/caption,
signoff pre/post OK confuso; día 21 tres calendarios y 17-ene contradictorio;
roles se pisan sin árbitro (follow-up hit, elegibilidad FB, veredicto);
datos fragmentados sin mapa de fuentes/archivo histórico.
P2: skills faceless duplicadas divergentes; 5 piezas/90 min sin capacidad
medida ni escalera degradación; seguridad temas salud/personas vivas y
verificación divulgación post-publicación incompletas, Metricool punto
único; sin criterios pivote/presupuesto; secciones derogadas retenidas.
Orden arreglo interno propuesto: página canónica única → medición →
publicación → calendario → tablero monetización → poda skills/secciones.
