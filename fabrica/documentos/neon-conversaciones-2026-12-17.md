# Conversaciones con Neón — análisis e integración (2026-12-17)

Orden de pablo 2026-12-17: integrar las 10 conversaciones con Gemini Neón como regla
ejecutable, sin pisar lo vigente. Extracciones en `neon-extracciones/01..10-*.md`
(resúmenes extraídos en navegador en vivo; el código completo de Neón no se copió ciego).

**Vigente que manda ante todo choque:** 3 videos/día 12:30/16:30/19:00 Bogotá en las
4 redes (21/semana); un solo OK de pablo al paquete de la mañana = se programan los 3
en las 4 redes de una vez por Metricool autoPublish, sin tarjetas por video/red;
sin OK no se publica; pachopower obligatorio desde 2026-12-18; subtítulos arriba/abajo
con veto (nunca tapan protagonista/dato/UI); voz 3 frase por frase, diálogo-atrapador,
bucle «ahora ya sabes que...» + primera línea que completa; Inside Out/Stick Story
predeterminados (Paper Atlas/Map Shorts solo si el tema lo pide).

**Dónde quedó integrado:** MANUAL-EQUIPO-UNICO.md §«Integración Neón 2026-12-17»,
skills `faceless-shorts`, `faceless-shorts-pacho` y `dialogo-atrapador`
§anti-plantilla, `~/memory/topics/video.md` §«Integración Neón 10 conversaciones»,
y el validador en `~/workspace/ahora-ya-lo-sabes/validador/` (carril de código aparte).

## Tabla de las 10 conversaciones

| # | Qué se habló | Integrado dónde | Ya era regla | No sirvió / por qué | Conflicto con pablo |
|---|---|---|---|---|---|
| 01 Volumen vs calidad 3 vs 15/día (`tLSgVThEz5B6`) | 1-3/día por canal óptimo; 15 canibaliza, antispam, desmonetización inauténtico/repetitivo; embudo generar 15 publicar 2-3 mejores; espaciado 4-6 h; master limpio; Trial Reels; escalar multi-idioma | Manual: embudo generar más publicar mejores (extra = borradores/ganchos variantes/reserva, salen 3), master limpio sin watermark | 3/día, consistencia, master 1080x1920@30, nada sin OK | Multi-idioma/15 canales: no ahora, canal recién nacido; Trial Reels sin verificar en nuestra cuenta IG | IG 1-2 feed + Trial vs nuestros 3 en las 4 redes; espaciado Neón vs 12:30/16:30/19:00 → propuesta, no vigente |
| 02 Reglas anti-penalización 12/día (`ASYnQ64euE6r`) | Compuertas veto por capas guion/visual/audio/metadatos/publicación: similitud, rotación arcos, gancho repetido, claims, pHash, anti-slideshow, prosodia, BGM licencias, divulgación IA, títulos variación, solo API oficial, circuit breaker, human-in-loop por lotes | Manual: compuertas por capas + validador antes del paquete (PASS/REVIEW/BLOCK/PAUSE, human signoff = OK pablo), divulgación IA, metadatos únicos; skills: anti-plantilla ejecutable | Fact-check/fuente primaria, licencias, divulgación IA, verificador ciego, human-in-loop = OK de pablo | «Solo API oficial» no se adopta: choca con la ruta aprobada Metricool/conectores; el marco 12/día no aplica (publicamos 3) | Auth solo-API vs Metricool automático tras un OK (orden pablo 17-dic) |
| 03 Circuit breaker / recuperación (`oMn2zocUnikq`) | Congelar cola 0-24 h sin borrar, métricas 5-10, auditar estado oficial, clasificar A política/B algorítmico/C técnico, visto vs deslizado >65-70, enfriar 48-72 h, canario 1/día 3-5, salida >50% no seguidores, escala gradual | Manual: protocolo circuit breaker completo, paso a paso, con reporte a pablo el mismo día | No borrar flop, analista 24/72 h, bóveda de métricas | Umbrales de salida sin calibrar con datos reales de canal nuevo: referencia, no ley; se ajustan con bóveda | Ninguno directo; congelar una red nunca sin avisar a pablo |
| 04 Spec JSON validador (`JjvBGJP8bzzL`) | 20 reglas SCR/VIS/AUD/MET/PUB con umbrales exactos: similitud guion veto 0,78/alerta 0,72, hook 4 palabras/14 d, arco máx 1 seguido 40%/10, claims ≥1, pHash, cambio visual ≤3,5 s, LUFS, prosodia, BGM, título ≤0,70, descripción ≤0,75, PUB-01 espaciados, breakers; pausa>veto, 3 alertas BLOCK, 1 REVIEW, human signoff | Skills: umbrales de guion/hook/arco/claims/títulos como regla ejecutable; manual: veredictos PASS/REVIEW/BLOCK/PAUSE antes del paquete; spec como base del validador en `validador/` | 1080x1920@30, subtítulo con margen/veto, mezcla voz ~-14 LUFS, divulgación IA | Umbrales exactos sin calibrar con datos reales: punto de partida, no aflojar para que pase un flojo; PUB-01 (YT 3/4 h, IG 2/6 h, FB 3/4 h) no manda sobre nuestro horario | PUB-01/IG 2 vs 3 diarios 12:30/16:30/19:00 en 4 redes |
| 05 Calendario semanal (`9ARBmOM8Qryh`) | 19 piezas/sem: 3 lun/mar/jue/vie/sáb, 2 mié/dom; horarios escalonados por red, IG pieza B a Trial Reels; jitter +2 a +12 min, desfase cascada, lote listo antes 21:00, recalibración día 21 ±60 min | Manual: lote noche anterior adaptado (temas/guiones listos, paquete+OK en la mañana) y recalibración día 21 como propuesta con analytics | Paquete de mañana + OK, reserva, analista de franjas | Cascada/jitter/desfase y mié-dom 2 no se aplican: chocan con lo vigente; Trial Reels sin verificar cuenta | 19/sem vs 21/sem de pablo; horarios cascada vs 12:30/16:30/19:00 fijos → propuesta pendiente de su palabra |
| 06 Script validador Python (`m8BkdA3B2zEy`) | `pre_publish_validator.py` stdlib, carga spec JSON, 20 reglas por capas, PASS/REVIEW/BLOCK/PAUSE_PIPELINE, exit codes, fail-closed, contrato candidate/history JSON | Manual/skills: el validador corre antes del paquete con esos veredictos; código se recrea/adapta en `validador/` (carril aparte), no se copia ciego | Fail-closed ya era espíritu del equipo (FAIL no llega a pablo) | Código Neón sin probar contra nuestro pipeline real; copiarlo ciego repetiría el error de PASS técnico sin ojo | Ninguno si se adapta; publicar automático sin OK queda prohibido aunque el validador dé PASS |
| 07 `media_analyzer.py` (`AQqmLdopnqcN`) | ffprobe/Pillow rellena tech/audio/visual/pHash del candidate; exactos tech/LUFS/clipping/pHash/SSIM; heurísticas prosodia/watermark/margen subtítulo | Referencia para el carril validador; manual: master limpio y veto de subtítulos siguen mandando | ffprobe + fotogramas mirados, check-captions veto, mezcla final verificada | Incompatibilidad: `visual_assets` dict vs lista del validador; faltan campos dynamics/motion/letterbox del spec; heurísticas prosodia/watermark/margen aproximadas, a calibrar | Margen heurístico no pisa el veto arriba/abajo de pablo (check-captions manda) |
| 08 Suite unittest (`rvtlmYjRcvRb`) | `test_pipeline_qa.py`: fixtures PASS/REVIEW/BLOCK/PAUSE + CLI, unit pHash/SSIM/watermark/márgenes, e2e MP4 limpio PASS y defectuoso BLOCK | Criterio para el carril validador: sin tests que pasen no entra al paquete de la mañana | Set dorado/pruebas antes de entregar ya era regla | Bug detectado: `eval_pub_03` usa `consecutive_low_retention` en thresholds y no en window; suite sin correr contra nuestro código real | Ninguno; test verde nunca sustituye ojo de pablo ni su OK |
| 09 `schedule_config.json` (`IVuRlDia9FAj`) | 19/sem America/Bogota, jitter determinista 2-12, rolling24 defer+buffer, IG feed 2 + trial 1, cascada por día/red, downgrade quitar mediodía, recalibración 21 d/55 piezas ±60 | Manual: solo recalibración día 21 como propuesta; el resto queda registrado como propuesta | Zona Bogotá, espaciado entre salidas, no ráfagas | Config entera no se aplica: implementa el calendario que choca con lo vigente | 19/sem, cascada, jitter, IG 2+trial vs 3 diarios fijos 4 redes de pablo |
| 10 `publish_orchestrator.py` (`kQb8VGj73Gar`) | Integra analyzer+validator+schedule, ZoneInfo Bogotá, jitter SHA256, defer rolling24, lockfiles de pausa, acciones PUBLISH_NOW/SCHEDULED/DEFERRED/PAUSED/VETOED/ERROR | Solo el concepto: pausa/veto del validador frena la cola (PAUSE/BLOCK en manual); orquestador no se adopta | Programación tras OK por Metricool, publicadores verifican y no duplican | Código 29 KB sin probar, pensado para publicar solo: choca con un OK = Metricool y sin OK nada; adoptarlo sería otra ruta de publicación sin verificar | Publicación autónoma vs orden pablo: un OK de mañana, Metricool automático, sin OK no publica |

## No sirvió, en resumen honesto
- **Horarios cascada/jitter/desfase y 19/sem** (05/09, parte de 01/04): chocan con
  12:30/16:30/19:00 y 21/sem de pablo. Propuesta para la recalibración del día 21,
  no vigente; ningún cron/publicador lo aplica solo.
- **Código Neón sin probar** (06/07/08/10): incompatibilidades reales
  (`visual_assets` dict vs lista, campos dynamics/motion/letterbox faltantes,
  bug `eval_pub_03`). Se adapta/recrea en `validador/` con tests propios.
- **Umbrales exactos sin calibrar** (03/04): canal nuevo, sin datos reales todavía;
  punto de partida que se ajusta con bóveda/analista, nunca aflojado para salvar un flojo.
- **Multi-idioma / 15 canales** (01): no ahora; primero que este canal monetice.
- **Trial Reels** (01/05/09): sin verificar disponibilidad en nuestra cuenta IG,
  y parte de IG 2 feed vs nuestros 3.
- **Heurísticas aproximadas** (07): prosodia, watermark y margen de subtítulo se
  calibran; manda el veto check-captions arriba/abajo.
- **«Solo API oficial»** (02/04): choca con la práctica aprobada Metricool/conectores;
  nuestra ruta verificada manda.

## Conflictos con pablo que quedan como propuesta (pendiente su palabra)
Horarios Neón en cascada por red, jitter +2 a +12 min, desfase entre redes,
miércoles/domingo 2 videos (19/sem), IG feed 2 + Trial Reels 1, espaciados PUB-01.
Nada de esto está vigente ni se aplica hasta que pablo lo diga, idealmente con los
datos de la recalibración del día 21 sobre la mesa.
