# PLAN DEL MES — Sección de operación (integración con MANUAL-EQUIPO-UNICO.md)

> Alcance: cómo se opera el plan de 30 días con el equipo que ya existe. No crea roles
> nuevos, no cambia horarios y no toca ningún cron: al final va el texto exacto para
> añadir a cada cron cuando pablo lo apruebe.
> Precedencia: si este plan contradice `MANUAL-EQUIPO-UNICO.md`, manda el manual.
> Reglas que el plan nunca pisa: 3 videos/día 12:30/16:30/19:00 Bogotá en las 4 redes,
> paquete 08:30-09:00, un solo OK de pablo en la mañana programa los 3 en las 4 redes,
> sin OK no se publica nada (silencio nunca = sí), Inside Out/Stick Story predeterminados,
> pachopower obligatorio desde 2026-12-18, voz 3 frase por frase, subtítulo verbatim
> 1 capa sin tapar protagonista/dato/UI, bucle «ahora ya sabes que...» + primera línea,
> serie 70/30 con 0% respuesta secuestrada, validador antes del paquete
> (PASS entra, REVIEW lo revisa verificador ciego/pacho, BLOCK no llega a pablo,
> PAUSE congela la cola de esa red).

## 1. Fases del mes (30 días, con puerta de salida)

El día 1 del plan es el primer día de publicación sostenida que pablo confirme; se
registra en `plan-estado.json` (`meta.fecha_inicio`). Las fases avanzan por calendario
**y** por puerta: si la puerta no se cumple, se sigue en la fase y se anota el motivo;
nadie declara fase cumplida sin evidencia en disco/bóveda.

| Fase | Días | Objetivo único | Puerta de salida (evidencia) |
|---|---|---|---|
| **F1 Base** | 1-7 | Ritmo sin fallos: 3/día publicados con OK, reserva de 2 siempre lista, validador y pachopower en todos | 7 días con paquete a tiempo; 0 publicaciones sin OK; reserva nunca en 0 al cierre; bóveda con snapshot diario |
| **F2 Ajuste** | 8-14 | Corregir con datos: retención manda en ganchos, analista mata/escala formatos y horarios se observan (no se mueven) | Retención entrega segundo de fuga + máx 3 correcciones diarias y estratega las aplica al día siguiente; lista de formatos escalar/matar con números 24h/72h |
| **F3 Escala controlada** | 15-21 | Explotar lo que pegó: repetidor rehace hits, series expande solo hit medido, largo semanal sale del hit | Al menos 1 hit medido identificado o declaración honesta «sin hit todavía» con plan B activo (ver §6); día 21: analista propone recalibración de franjas (±60 min máx) y pablo decide |
| **F4 Consolidación** | 22-30 | Cerrar distancia a monetización y dejar el mes siguiente listo: banco repuesto, series con arco, riesgos limpios | Monetización entrega distancia exacta por red + riesgos; banco de ideas repuesto; informe de cierre del mes con qué escalar/matar el mes siguiente |

Reglas de fase:
- Ninguna fase sube el volumen publicado: siempre 3/día. La capacidad extra va a
  borradores, ganchos variantes y reserva (embudo del manual), nunca a publicar más.
- Cambiar de fase no cambia horarios, estilos ni reglas de publicación. Lo único que
  cambia es el foco de cada rol (ver §2) y qué variable se mira primero en el reporte.
- Si una red entra en circuit breaker (manual), esa red sale del ritmo y sigue el
  protocolo; las demás redes y la fase continúan salvo orden de pablo.

## 2. Roles por fase

Cadena diaria fija (manual): 05:50 espía → 06:30 cazador → 07:00 estratega/productores
→ 08:30-09:00 paquete a pablo → 10:30 monetización → 11:00 series → 12:30/16:30/19:00
publicadores solo con OK → 20:00 comunidad → 21:30 analista → 21:50 retención →
22:30 verificador diario/autoreparador → 23:55 bóveda.
Semanal: sábado 10:00 largo, domingo 17:00 repetidor, domingo 18:30 auditor,
lunes 09:00 seguridad/licencias. Gimnasio/monitoreo ceden ante producción/publicación.

| Rol | F1 Base (1-7) | F2 Ajuste (8-14) | F3 Escala (15-21) | F4 Consolidación (22-30) |
|---|---|---|---|---|
| Espía 05:50 | Fichas de gancho que pegó en competencia, sin copiar | Prioriza ganchos del formato que mejor retiene acá | Busca variantes del tema/formato del hit propio | Fichas para el banco del mes siguiente |
| Cazador 06:30 | Máx 5 fichas fuente primaria/día | Igual + marca qué ficha encaja con formato que escala | Caza ángulos nuevos del hit, no repetición | Adelanta fichas de la primera semana del mes siguiente |
| Estratega+productores 07:00 | Elige 3+2 reserva, produce con pachopower, validador, paquete 08:30 | Aplica las ≤3 correcciones de retención de anoche; mata formato que analista marcó | Mete 1 pieza/día derivada del hit (sin pasar de 3 publicadas); ganchos variantes de reserva | Produce normal + deja temas/guiones de la semana 1 del mes siguiente listos la noche anterior |
| Monetización 10:30 | Línea base: requisitos y distancia exacta por red | Actualiza distancia; avisa si una red se aleja | Candidato a largo si acerca horas/requisitos | Cierre: distancia final, qué falta y en cuánto al ritmo actual (sin inventar fechas) |
| Series 11:00 | Solo candidata SIN VALIDAR si no hay hit | Candidata con datos 24h/72h, aún sin producir serie | Con hit medido: serie ≤5 episodios completos, arco y orden | Cierra arco abierto o deja arco listo para el mes siguiente; nada a medias sin anotar |
| Publicadores 12:30/16:30/19:00 | Verifican salida/link de lo programado con OK; si una red no aparece a la hora +15 min, revisar Metricool antes de reintentar, nunca duplicar | Igual | Igual; en red en canario (circuit breaker) aprobación manual pieza a pieza | Igual |
| Comunidad 20:00 | Responde primera hora, preguntas → temas | Preguntas repetidas → ficha para cazador/estratega | Comentarios del hit → ángulos de serie/repetidor | Temas de la audiencia para el banco del mes siguiente |
| Analista 21:30 | Números 4 redes, compara franjas/formatos | Escalar/matar con 24h/72h, no solo misma noche | Día 21: propuesta de recalibración de franjas para pablo | Informe de cierre del mes: qué funcionó, qué se mata, propuesta mes siguiente |
| Retención 21:50 | Segundo exacto de fuga o proxy marcado como proxy + ≤3 correcciones | Verifica si la corrección de ayer movió la fuga | Fuga en piezas del hit: qué parte sostiene y se replica | Patrón de fuga del mes en 3 reglas para el mes siguiente |
| Verificador 22:30 | Comprueba todos trabajaron (cron.runs+disco), autorepara, reporte completo a pablo sin omitir agente | Igual + verifica puerta de fase y que correcciones de retención se aplicaron | Igual + verifica día 21 y estado circuit breaker/canario si aplica | Igual + verifica checklist de cierre del mes (§7) |
| Bóveda 23:55 | Snapshot diario fechado | Igual | Igual | Snapshot de cierre del mes |
| Repetidor dom 17:00 | Chequeo ligero; sin hit medido no rehace nada | Rehace solo hit medido, 3 ganchos | Pieza clave: variantes del hit listas para la semana | Deja variantes listas para semana 1 del mes siguiente |
| Largo sáb 10:00 | Solo si hay hit; si no, chequeo ligero sin inventar | Candidato según monetización | Video 6-8 min del hit, para OK de pablo | Largo de cierre si el hit lo sostiene |
| Auditor dom 18:30 | Choques, crons viejos, reserva | Igual + solapes de rol | Igual + revisión de puerta F3 | Auditoría de cierre: qué podar/añadir con evidencia |
| Seguridad lun 09:00 | 2FA/licencias a fondo | Igual | Igual | Riesgos abiertos = 0 o anotados con dueño y fecha |
| Gimnasio/monitoreo | Entrenan solo si no compiten; rutina en silencio | Técnica que pide la fuga de retención | Técnica del formato del hit | Técnica para el mes siguiente; nunca reportan rutina |

## 3. Flujo diario (una sola fila, sin pisarse)

1. **05:50 Espía** deja fichas de gancho en disco y escribe su sección en
   `plan-estado.json`. **06:30 Cazador** deja máx 5 fichas fuente primaria.
2. **07:00 Estratega** lee estado (fase, correcciones de retención, escalar/matar de
   analista, temas de comunidad, distancia de monetización), elige 3 + 2 reserva del
   banco/fichas, produce con jueces detrás de cada creador, pasa validador y
   verificador ciego. BLOCK no llega a pablo: se rehace o entra reserva.
3. **08:30-09:00 Paquete a pablo**: 3 numerados + 2 reserva. Respuestas válidas:
   «OK todo» / «OK 1 y 3» / «No el 2». Un solo OK programa los 3 en las 4 redes por
   Metricool de una vez. Sin respuesta no se programa ni publica nada.
4. **10:30 Monetización** y **11:00 Series** trabajan sobre datos, no sobre la
   publicación del día: no bloquean ni mueven la cola.
5. **12:30/16:30/19:00 Publicadores** verifican salida y link por red; a la hora
   +15 min sin aparición, revisan Metricool antes de cualquier reintento; nunca
   duplican. Comunidad cubre la primera hora de comentarios de cada salida.
6. **20:00 Comunidad** cierra el día: responde, recoge preguntas → temas.
7. **21:30 Analista** (números 4 redes, 24h/72h de piezas anteriores) y
   **21:50 Retención** (segundo de fuga + ≤3 correcciones para mañana) escriben el
   estado que estratega leerá a las 07:00. La noche anterior quedan temas, fichas,
   guiones y ganchos variantes listos; nada queda programado sin el OK de la mañana.
8. **22:30 Verificador** comprueba con cron.runs+disco que todos trabajaron,
   autorepara la falta en el mismo turno (re-lanzar sin duplicar publicación,
   corregir cron, rellenar rol; autoreparar nunca publica) y entrega a pablo el
   reporte completo por agente, sin omitir ninguno, con motivo exacto del que no
   hizo nada y cierre «qué significa para mañana + perspectiva».
9. **23:55 Bóveda** guarda snapshot fechado. Solo guarda, no analiza.

Prioridad si chocan (manual): 1 publicación con OK y hora, 2 paquete a pablo,
3 producción de los 3 del día, 4 comunidad primera hora, 5 analista/bóveda,
6 gimnasio/monitoreo/espía extra. Máximo 2 renders en paralelo, resto en cola.
Un solo dueño por archivo; salidas en carpetas por fecha/rol, nunca pisar master ajeno.

## 4. Flujo semanal

| Día/hora | Qué pasa | Salida que alimenta el plan |
|---|---|---|
| Lunes 09:00 Seguridad | 2FA, licencias audio/mapas a fondo | Riesgos en `plan-estado.json > riesgos`; monetización lee, no duplica |
| Sábado 10:00 Largo | Video 6-8 min del hit de la semana, para OK | Candidato según monetización; sin hit, chequeo ligero declarado |
| Domingo 17:00 Repetidor | Rehace hit medido con 3 ganchos | Variantes entran a reserva/semana siguiente vía estratega |
| Domingo 18:30 Auditor | Choques horarios, crons viejos, solapes, reserva, 2FA/licencias | Propone podar/añadir solo si quita cuello medido; revisa puerta de fase |
| Domingo noche (verificador 22:30) | Cierre de semana en el reporte | Semana vs meta: publicados, hits, fuga dominante, distancia monetización, foco de la semana que entra |
| Día 21 (analista) | Propuesta recalibración de franjas ±60 min con analytics reales | pablo decide; hasta su palabra mandan 12:30/16:30/19:00 |
| Día 30 (analista+monetización+verificador) | Cierre del mes | Informe de cierre + banco y temas de la semana 1 del mes siguiente listos |

Repetidor/largo/seguridad/auditor hacen chequeo diario ligero vía verificador y
corrida profunda en su día semanal (manual). Sin datos/hit hacen chequeo ligero sin
inventar.

## 5. Registro de variables: `plan-estado.json` (propuesto)

Ruta propuesta: `~/workspace/ahora-ya-lo-sabes/plan-estado.json`
(hoy no existe; se crea cuando pablo apruebe esta sección, con la plantilla de abajo).

Reglas del archivo:
- **Una sola fuente de variables del plan.** Lo que no está aquí ni en la bóveda, no se
  afirma. Dato que no existe = `null` + motivo en `faltantes`, nunca un número inventado.
- **Dueño por sección:** cada rol escribe SOLO su sección (tabla §6) y lee las demás.
  Nadie reescribe sección ajena; si ve un error ajeno, lo anota en `alertas` y el
  verificador lo resuelve en su corrida.
- **Escritura segura:** leer → modificar solo la propia sección → validar JSON →
  escribir a temporal y renombrar (atómico). La cadena diaria es secuencial por hora,
  así que no hay escritura simultánea esperada; si el archivo no parsea, el rol NO lo
  sobrescribe: deja su salida en disco, anota la alerta y sigue (ver plan B §6).
- **Toda escritura lleva** `actualizado_por`, `actualizado_en` (ISO con zona
  America/Bogota) y una línea en `log` (append, nunca borrar historia).
- **Decisiones de pablo** se registran tal cual en `decisiones_pablo` (OK, cambios de
  franja, fase, circuit breaker). Sin registro, la decisión no se da por tomada.
- La bóveda sigue siendo la fuente de números crudos por red; `plan-estado.json`
  guarda solo las variables del plan derivadas (distancias, metas, estados), con
  referencia al snapshot usado.

Plantilla propuesta (campos; valores de ejemplo entre comillas, `null` = sin dato):

```json
{
  "meta": {
    "plan": "mes-30-dias",
    "fecha_inicio": null,
    "fecha_fin": null,
    "dia_del_plan": null,
    "fase_actual": "F1",
    "fase_desde": null,
    "puerta_fase_cumplida": false,
    "puerta_fase_motivo": null,
    "actualizado_por": null,
    "actualizado_en": null
  },
  "metas": {
    "videos_por_dia": 3,
    "franjas_bogota": ["12:30", "16:30", "19:00"],
    "redes": ["youtube", "tiktok", "instagram", "facebook"],
    "reserva_minima": 2,
    "serie_proporcion": "70/30",
    "respuesta_secuestrada": "0%"
  },
  "produccion": {
    "fecha": null,
    "paquete_enviado_en": null,
    "ok_pablo": null,
    "ok_detalle": null,
    "programados_metricool": null,
    "publicados_hoy": {"youtube": null, "tiktok": null, "instagram": null, "facebook": null},
    "links": [],
    "reserva_disponible": null,
    "validador": {"pass": null, "review": null, "block": null, "pause": null},
    "actualizado_por": null, "actualizado_en": null
  },
  "acumulado_mes": {
    "videos_publicados": null,
    "dias_con_3_publicados": null,
    "dias_sin_ok": null,
    "hits_medidos": [],
    "actualizado_por": null, "actualizado_en": null
  },
  "rendimiento": {
    "snapshot_boveda_usado": null,
    "por_red": {
      "youtube":   {"seguidores": null, "vistas_24h": null, "vistas_72h": null, "pct_no_seguidores": null},
      "tiktok":    {"seguidores": null, "vistas_24h": null, "vistas_72h": null, "pct_no_seguidores": null},
      "instagram": {"seguidores": null, "vistas_24h": null, "vistas_72h": null, "pct_no_seguidores": null},
      "facebook":  {"seguidores": null, "vistas_24h": null, "vistas_72h": null, "pct_no_seguidores": null}
    },
    "escalar": [],
    "matar": [],
    "recalibracion_dia21": {"propuesta": null, "decision_pablo": null},
    "actualizado_por": null, "actualizado_en": null
  },
  "retencion": {
    "fecha": null,
    "segundo_fuga": null,
    "es_proxy": null,
    "visto_vs_deslizado_pct": null,
    "correcciones_manana": [],
    "correccion_ayer_aplicada": null,
    "actualizado_por": null, "actualizado_en": null
  },
  "descubrimiento": {
    "espia_fichas_hoy": null,
    "cazador_fichas_hoy": null,
    "banco_ideas_disponibles": null,
    "temas_comunidad": [],
    "actualizado_por": null, "actualizado_en": null
  },
  "series": {
    "estado": "sin_hit",
    "hit_origen": null,
    "episodios_planeados": null,
    "episodios_publicados": null,
    "arco": null,
    "actualizado_por": null, "actualizado_en": null
  },
  "repetidor": {
    "hit_a_rehacer": null,
    "variantes_listas": null,
    "actualizado_por": null, "actualizado_en": null
  },
  "monetizacion": {
    "por_red": {
      "youtube":   {"requisito": null, "distancia_exacta": null, "riesgo": null},
      "tiktok":    {"requisito": null, "distancia_exacta": null, "riesgo": null},
      "instagram": {"requisito": null, "distancia_exacta": null, "riesgo": null},
      "facebook":  {"requisito": null, "distancia_exacta": null, "riesgo": null}
    },
    "candidato_largo": null,
    "actualizado_por": null, "actualizado_en": null
  },
  "comunidad": {
    "fecha": null,
    "comentarios_respondidos": null,
    "preguntas_para_temas": [],
    "actualizado_por": null, "actualizado_en": null
  },
  "riesgos": {
    "circuit_breaker": {"red": null, "clase": null, "desde": null, "estado": "inactivo"},
    "seguridad_licencias": [],
    "actualizado_por": null, "actualizado_en": null
  },
  "decisiones_pablo": [],
  "alertas": [],
  "faltantes": [],
  "checklist": {"diario": {}, "semanal": {}, "cierre_mes": {}},
  "log": []
}
```

Definiciones que no se negocian:
- **Hit medido**: pieza que analista marca como hit con números 24h/72h de la bóveda y
  queda en `acumulado_mes.hits_medidos`. Sin esa marca, series/repetidor/largo trabajan
  en modo «sin hit» (chequeo ligero o candidata SIN VALIDAR), nunca inventan el hit.
- **Proxy de retención**: si la red no entrega curva, retención declara proxy
  (`es_proxy: true`) y dice de qué señal sale. Proxy nunca se reporta como curva real.
- **Distancia exacta de monetización**: requisito menos valor actual de bóveda, por
  red, con fecha del snapshot. Sin snapshot, `null` + faltante.

## 6. Quién lee / quién escribe el plan

| Rol | Lee del plan (antes de trabajar) | Escribe en el plan (solo su sección) | No toca |
|---|---|---|---|
| Espía 05:50 | `meta.fase_actual`, `rendimiento.escalar/matar`, `retencion.correcciones_manana` | `descubrimiento.espia_fichas_hoy` + fichas en disco | No elige tema final, no caza noticias |
| Cazador 06:30 | `meta.fase_actual`, `comunidad.preguntas_para_temas`, `descubrimiento.banco_ideas_disponibles` | `descubrimiento.cazador_fichas_hoy` + fichas fuente primaria | No elige tema final (estratega) |
| Estratega 07:00 | Todo lo de anoche: `retencion`, `rendimiento.escalar/matar`, `descubrimiento`, `comunidad.temas`, `monetizacion.candidato_largo`, `series`, `riesgos.circuit_breaker` | `produccion` (paquete, validador, reserva), `meta.dia_del_plan/fase` al abrir el día, temas/guiones de mañana | No publica; no escribe números de rendimiento |
| Monetización 10:30 | Bóveda (snapshot), `acumulado_mes`, `riesgos.seguridad_licencias` | `monetizacion` completa + `monetizacion.md` | No aplica a programas sin OK; no papeles/2FA a fondo |
| Series 11:00 | `acumulado_mes.hits_medidos`, `comunidad.preguntas_para_temas`, banco | `series` + `series.md` | No rehace el hit (repetidor); sin hit solo candidata SIN VALIDAR |
| Publicadores | `produccion.ok_pablo/ok_detalle`, `riesgos.circuit_breaker` | `produccion.publicados_hoy`, `produccion.links` | Sin OK exacto no publica; nunca duplicar |
| Comunidad 20:00 | `produccion.links` del día, `series.estado` | `comunidad` + `descubrimiento.temas_comunidad` | No promete publicación ni discute |
| Analista 21:30 | Bóveda, `produccion`, `acumulado_mes`, franjas vigentes | `rendimiento`, `acumulado_mes.hits_medidos`, propuesta día 21 | No segundo exacto de fuga (retención) |
| Retención 21:50 | Guiones del día, curva/proxy, `retencion` de ayer | `retencion` completa + `retencion.md` | No inventa curva; proxy marcado |
| Repetidor dom 17:00 | `acumulado_mes.hits_medidos`, `retencion` del hit | `repetidor` + variantes en disco | No expande serie (series); sin hit no rehace |
| Verificador 22:30 | Todo el archivo + cron.runs + disco | `checklist.diario`, `alertas` resueltas, `meta.puerta_fase_*`, `registro-equipo-diario.md`; corrige secciones con evidencia si un rol faltó (anotando que fue autoreparación) | Autoreparar nunca publica |
| Bóveda 23:55 | Metricool | Snapshot fechado; `rendimiento.snapshot_boveda_usado` lo apunta analista al usarlo | Solo guarda, no analiza |
| Largo sáb / Auditor dom / Seguridad lun | `monetizacion.candidato_largo` / todo el plan / cuentas | Largo: salida en disco; Auditor: reporte + `alertas`; Seguridad: `riesgos.seguridad_licencias` | Largo no publica sin OK; auditor no crea agentes solo |

## 7. Riesgos y planes B

| Riesgo | Señal | Plan B (sin romper reglas) |
|---|---|---|
| pablo no responde el paquete | 09:00 sin OK | No se programa ni publica. Los 3 pasan a reserva del día siguiente si el tema sigue vivo; estratega lo anota en `produccion.ok_pablo: null` + motivo. Nunca insistir con tarjetas por video/red |
| Reserva en 0 (BLOCK en cadena) | `produccion.reserva_disponible: 0` | Estratega produce reemplazo desde banco75 antes del paquete; si no alcanza, paquete sale con lo que pasó validador y se declara el faltante a pablo. Nunca bajar el validador para llenar |
| Validador BLOCK repetido (plantilla) | 3 BLOCK en una semana o similitud sobre veto | Revisar rotación de arcos/hooks (14 días), cambiar mundo visual del tema; auditor lo revisa el domingo. Umbrales no se aflojan para que pase un video flojo |
| Red desploma / marca la cuenta | Caída de alcance o aviso oficial | Circuit breaker del manual: congelar cola de esa red 0-24h sin borrar, clasificar A política / B algorítmico / C técnico, enfriar 48-72h, canario 1/día 3-5 piezas con aprobación manual, salida >50% no seguidores y visto vs deslizado >65-70%, escala 1→2→3. Se registra en `riesgos.circuit_breaker` y se reporta a pablo el mismo día |
| Metricool no publica una red | Hora +15 min sin link | Revisar Metricool antes de reintentar; nunca duplicar la pieza. Si es clase C, arreglar ruta y verificar links |
| Sin hit al día 14 | `hits_medidos` vacío en F3 | Series sigue SIN VALIDAR, repetidor/largo en chequeo ligero; estratega rota mundo/ángulo con fichas de espía y preguntas de comunidad. No se declara hit por vistas de una sola noche |
| Retención sin curva (solo proxy) | Red no entrega curva | Proxy declarado con su señal; correcciones se marcan «a verificar con curva». Nunca inventar segundo exacto |
| Dato de monetización no verificable | Bóveda sin la métrica | `distancia_exacta: null` + faltante con fecha; monetización dice qué falta y dónde se consigue. No aplicar a ningún programa sin OK |
| Noticia del cazador resulta falsa | Fact-check la tumba | Ficha muere, entra reserva; queda anotado para no reciclar la fuente sin verificar |
| CPU/render en cola | 2 renders en paralelo y paquete en riesgo | Prioridad del manual: publicación > paquete > producción > comunidad > analista/bóveda > gimnasio/monitoreo (se saltan la corrida) |
| `plan-estado.json` corrupto o ausente | No parsea al leer | El rol no sobrescribe: deja salida en disco, anota alerta y sigue con el manual. Verificador 22:30 lo reconstruye desde bóveda + salidas en disco + log, y lo reporta |
| Agente no corrió | cron.runs sin corrida o sin salida en disco | Verificador autorepara en el mismo turno sin duplicar publicación y lo reporta con motivo exacto |
| Semana floja de audiencia | Analista: caída en las 4 redes sin aviso oficial | No subir volumen ni cambiar franjas por impulso: se espera a la recalibración día 21 con datos; mientras, ganchos y retención mandan |

## 8. Checklist de cumplimiento

Diario (verificador 22:30 marca en `checklist.diario` con evidencia cron.runs+disco):
- [ ] Espía y cazador dejaron fichas en disco (o motivo exacto de no hacerlo)
- [ ] Estratega eligió 3+2, aplicó correcciones de retención de anoche, validador corrió antes del paquete
- [ ] Paquete 08:30-09:00 enviado; OK de pablo registrado tal cual o `null` con motivo
- [ ] Solo se programó/publicó con OK; links verificados por red; cero duplicados
- [ ] Monetización y series actualizaron su sección (o chequeo ligero declarado)
- [ ] Comunidad respondió primera hora y dejó preguntas→temas
- [ ] Analista dejó números 24h/72h y escalar/matar; retención dejó fuga/proxy + ≤3 correcciones
- [ ] Reserva ≥2 al cierre o faltante declarado; `plan-estado.json` válido y con log del día
- [ ] Reporte completo a pablo sin omitir agente, con «qué significa para mañana + perspectiva»
- [ ] Bóveda: snapshot del día guardado (23:55; si el reporte sale antes, se marca pendiente)

Semanal (auditor domingo + verificador):
- [ ] Repetidor/largo/seguridad/auditor hicieron su corrida profunda o chequeo ligero declarado
- [ ] Puerta de fase revisada con evidencia; fase y motivo actualizados en `meta`
- [ ] Banco de ideas repuesto; hooks sin repetir en 14 días; serie 70/30 respetada
- [ ] Distancia de monetización actualizada por red; riesgos de seguridad con dueño
- [ ] Choques horarios/crons viejos revisados; ningún agente nuevo sin cuello medido

Cierre del mes (día 30):
- [ ] Informe de cierre: publicados vs meta, hits, fuga dominante, escalar/matar
- [ ] Distancia final de monetización por red y qué falta al ritmo actual
- [ ] Banco, temas y guiones de la semana 1 del mes siguiente listos
- [ ] Series cerradas o con arco anotado; nada a medias sin dueño
- [ ] Decisiones de pablo del mes registradas; propuesta del mes siguiente para su OK

## 9. Texto exacto para añadir a cada cron (NO aplicado; espera OK de pablo)

Bloque común (va literal al inicio del cuerpo de cada cron del canal):

```text
PLAN DEL MES: lee ~/workspace/ahora-ya-lo-sabes/plan-seccion-operacion.md y
~/workspace/ahora-ya-lo-sabes/plan-estado.json antes de trabajar. Manda
MANUAL-EQUIPO-UNICO.md ante cualquier choque. Escribe SOLO tu sección de
plan-estado.json (lectura → cambio de tu sección → validar JSON → temporal +
renombrar), con actualizado_por, actualizado_en (America/Bogota) y una línea en
log. Dato que no existe = null + motivo en faltantes; nunca inventes números,
hits ni curvas. Sin OK exacto de pablo no se publica nada; silencio nunca = sí.
Si plan-estado.json no existe o no parsea: no lo sobrescribas, deja tu salida en
disco, anota la alerta y sigue con el manual.
```

Bloque por rol (va literal después del bloque común, solo en su cron):

**Espía — `canal-espia-competencia-0550`:**
```text
Tu parte del plan: lee meta.fase_actual, rendimiento.escalar/matar y
retencion.correcciones_manana. Deja fichas de estructura de gancho en disco (sin
copiar video ni marca) y escribe descubrimiento.espia_fichas_hoy. No eliges tema
final y no cazas noticias.
```

**Cazador — `canal-cazador-0630`:**
```text
Tu parte del plan: lee meta.fase_actual y comunidad.preguntas_para_temas. Deja
máx 5 fichas con fuente primaria en disco y escribe
descubrimiento.cazador_fichas_hoy. No eliges el tema final: eso es del estratega.
```

**Estratega+productores — `canal-estratega-0700`:**
```text
Tu parte del plan: al abrir el día actualiza meta.dia_del_plan y meta.fase_actual.
Lee retencion.correcciones_manana (aplícalas hoy), rendimiento.escalar/matar,
descubrimiento, comunidad.temas_comunidad, series y riesgos.circuit_breaker.
Elige 3 + 2 reserva, produce con pachopower y jueces detrás de cada creador,
corre el validador antes del paquete (BLOCK no llega a pablo) y manda el paquete
numerado 08:30-09:00. Escribe la sección produccion completa. No publicas.
```

**Monetización — `canal-monetizacion-1030`:**
```text
Tu parte del plan: lee el último snapshot de bóveda y acumulado_mes. Escribe la
sección monetizacion (requisito, distancia exacta y riesgo por red, candidato a
largo) y monetizacion.md. Sin snapshot, distancia = null + faltante. No aplicas a
ningún programa sin OK de pablo y no haces papeles/2FA a fondo (seguridad lunes).
```

**Series — `canal-series-1100`:**
```text
Tu parte del plan: lee acumulado_mes.hits_medidos y comunidad.preguntas_para_temas.
Solo con hit medido armas serie de hasta 5 episodios completos con arco y orden;
sin hit, candidata marcada SIN VALIDAR. Escribe la sección series y series.md.
No rehaces el hit: eso es del repetidor. Serie 70/30, 0% respuesta secuestrada.
```

**Publicadores — 12:30 / 16:30 / 19:00 (cada corrida):**
```text
Tu parte del plan: lee produccion.ok_pablo, produccion.ok_detalle y
riesgos.circuit_breaker. Solo verificas salida y link de lo ya programado con el
OK de la mañana; sin OK exacto no publicas ni programas nada. Si una red no
aparece a la hora +15 min, revisa Metricool antes de reintentar y nunca
dupliques. Escribe produccion.publicados_hoy y produccion.links.
```

**Comunidad — `canal-comunidad-2000`:**
```text
Tu parte del plan: lee produccion.links del día. Responde la primera hora de
comentarios, recoge preguntas y escribe la sección comunidad y
descubrimiento.temas_comunidad. No prometes publicación ni discutes.
```

**Analista — `canal-analista-2130`:**
```text
Tu parte del plan: lee bóveda y produccion. Escribe rendimiento (por red, 24h/72h,
escalar/matar) y acumulado_mes.hits_medidos solo con números de bóveda. El día 21
propones recalibración de franjas (±60 min máx) para que pablo decida; no mueves
horarios por tu cuenta. No das el segundo exacto de fuga: eso es de retención.
```

**Retención — `canal-retencion-2150`:**
```text
Tu parte del plan: lee los guiones del día y tu sección de ayer. Escribe la
sección retencion: segundo exacto de fuga o proxy marcado como proxy con su
señal, visto vs deslizado si existe, y máx 3 correcciones para mañana. Verifica
si la corrección de ayer se aplicó y si movió la fuga. Nunca inventes la curva.
```

**Verificador diario — `canal-verificador-diario-2230`:**
```text
Tu parte del plan: lee todo plan-estado.json, cron.runs y disco. Comprueba que
todos los agentes trabajaron, autorepara la falta en el mismo turno sin duplicar
publicación (autoreparar nunca publica), marca checklist.diario con evidencia,
revisa la puerta de fase y actualiza meta.puerta_fase_*. Entrega a pablo el
reporte completo por agente sin omitir ninguno, con motivo exacto del que no hizo
nada y cierre de qué significa para mañana + perspectiva. Si plan-estado.json
está corrupto, reconstrúyelo desde bóveda, salidas en disco y log, y repórtalo.
```

**Bóveda — 23:55:**
```text
Tu parte del plan: guarda el snapshot fechado de estadísticas de las 4 redes.
Solo guardas, no analizas y no escribes conclusiones en plan-estado.json.
```

**Repetidor hits — domingo 17:00 (chequeo ligero diario vía verificador):**
```text
Tu parte del plan: lee acumulado_mes.hits_medidos y retencion del hit. Solo con
hit medido rehaces la pieza con 3 ganchos y escribes la sección repetidor; sin
hit, chequeo ligero declarado sin inventar. No expandes la serie: eso es de
series.
```

**Largo semanal — sábado 10:00:**
```text
Tu parte del plan: lee monetizacion.candidato_largo y acumulado_mes.hits_medidos.
Con hit de la semana produces el video de 6-8 min y lo dejas para OK de pablo;
sin hit, chequeo ligero declarado. No publicas sin OK.
```

**Auditor equipo — domingo 18:30:**
```text
Tu parte del plan: lee MANUAL-EQUIPO-UNICO.md, los crons y plan-estado.json
completo. Revisas choques horarios, crons viejos, roles solapados, reserva,
puerta de fase y checklist semanal. Propones podar/añadir agentes solo si quitan
un cuello de botella medido, con evidencia. No creas agentes por tu cuenta.
```

**Seguridad/licencias — lunes 09:00 (chequeo ligero diario vía verificador):**
```text
Tu parte del plan: revisas 2FA y licencias de audio/mapas a fondo y escribes
riesgos.seguridad_licencias con dueño y fecha por riesgo abierto. No sigues
requisitos de monetización a diario: eso es de monetización.
```

**Gimnasio / monitoreo:**
```text
Tu parte del plan: lees meta.fase_actual y retencion.correcciones_manana para
entrenar la técnica que el plan necesita. Solo Faceless Inside Out/Paper
Atlas/Stick Story + Map Shorts lugares, pachopower obligatorio. Cedes ante
producción y publicación; rutina en silencio, solo reportas video que pasa la
puerta o bloqueo real.
```

---
Estado de esta sección: propuesta operativa lista para OK de pablo. Nada de esto está
aplicado a crons ni crea `plan-estado.json` hasta su palabra; al aprobarse, se crea el
archivo con la plantilla de §5 y se pega el bloque común + bloque de rol en cada cron
en el mismo turno, verificando cada cron después de editarlo.
