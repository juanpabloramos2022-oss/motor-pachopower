# Sistema de afinamiento autónomo — Ahora ya lo sabes (2026-12-18, orden pablo)

La fábrica aprende sola sin perseguir ruido. Este sistema **propone y clasifica**;
nunca publica, nunca aprueba, nunca pisa un veredicto de pablo. El OK de la mañana
sigue siendo el único signoff.

## Arquitectura (5 capas, cada una con dueño)

1. **Captura** — un registro por video×red con variables de las 6 familias:
   contenido (mundo/formato/arco/gancho/protagonista/etiqueta/serie), diálogo
   (primer micro-payoff s, re-gancho s, nº payoffs, palabras, verbo físico %),
   motor (caption style/zona, piezas pachopower, transiciones, frame0, cambios
   visuales, estático máx, render s, defectos QA), publicación (hora real,
   tipo feed/Trial, metadatos únicos, primer comentario, divulgación IA),
   proceso (validador, OK, a tiempo) y resultado (métricas 2h/24h/72h/7d).
   Sin registro no hay aprendizaje: lo que no está, no pasó.
2. **Medición** — ventanas fijas; decisión 24h, confirmación 72h, cola 7d.
   Antes de 24h solo anomalía técnica. Igual edad, misma red, **mismo régimen**
   (red×slot×feed/Trial×versión motor×banda duración). Dato faltante = null
   declarado, jamás 0. Puerta de completitud: sin retención 24h en ≥2 redes y
   views en ≥3, no hay veredicto global ni serie validada.
3. **Juicio** — `engine.py` determinista: medianas propias (viral no deforma),
   índices con pisos (mediana 0 o <300 vistas no fabrican hit), clasificación
   hit/falso-hit/joya/flop/etc., score compuesto anti-Goodhart (retención 35%,
   vistas 20%, compartidos/seguidores 15% c/u; retención roja tapa score a 0,49:
   el clickbait no compra nota), patrones (3 flops/red, retención roja semanal,
   mundo agotado/probado), mezcla semanal por fase.
4. **Experimento** — una variable por video explorado, hipótesis y `valida_si`
   pre-registrados antes de publicar. Exploración rota entre slots. Probador Meta
   es el carril de experimento de envoltorio; estratega el de contenido.
5. **Memoria de reglas** — toda corrección aprendida nace **hipótesis**, pasa a
   probando y solo se vuelve **vigente** con ≥6 aplicaciones, ≥4 ganando contra
   su mediana y en ≥2 redes. Contraevidencia repetida la degrada; sin
   recuperación se retira. Ledger `ledger.jsonl`: cada decisión con fecha,
   evidencia, dueño y rollback. Las reglas de pablo no entran al ciclo: son ley.

## Taxonomía de payoff (cierra la contradicción temprano vs tardío)
- **Micro-payoff** antes del segundo 15: primer dato raro/número que paga el gancho.
- **Re-gancho** 15–25 s: pregunta o giro nuevo con cambio visual.
- **Payoff principal** ≥55% del video: la respuesta grande, palabra reveladora al final.
- **Callback + bucle**: penúltima frase de valor → «ahora ya sabes que...» →
  primera línea completa. Escalera: un payoff cada ~12–15 s, ninguno huérfano.

## Umbrales canónicos v1 (única fuente; skills/crons referencian, no copian)
Hit índice vistas ≥2,0 + ≥2 señales fuertes; hit fuerte ≥3x (repetidor);
superhit ≥5x; flop índice <0,4 **y** retención mala; débil <0,7 o rojo;
joya <0,7 con retención verde y tasa ≥1,5; falso hit ≥2x con retención roja.
Graduación Trial ≥1,5x es del carril Probador, no redefine hit. Serie 70/30
techo; subir a 40% solo semana de prueba con propuesta a pablo.
Visto/deslizado: rojo <50, verde ≥65, fuerte ≥75. % visto ~60s: rojo <55,
verde ≥70 (comparar solo dentro de banda de duración).

## Diccionario de métricas (no mezclar definiciones)
- Instagram visto/deslizado = 100 − skip_rate (proxy declarado).
- YouTube visto/deslizado = nativo Shorts si Studio lo entrega; si no, null.
- TikTok/Facebook sin dato nativo = null, no proxy inventado.
- % visto = avg_watch ÷ duración (proxy donde no hay curva; >100 = bucle).
- Tasas por 1.000 solo con ≥300 vistas y mediana ≥0,5; si no, «sin base de tasa».
- Seguidores solo si la red atribuye por pieza; si no, nivel día, no repartir a ojo.
- Hora real de publicación manda para la edad, no el slot programado.

## Qué afina cada carril (sin duplicar)
| Carril | Afina | No toca |
|---|---|---|
| Espía 05:50 | formatos/estructuras externas + base de competencia (también perdedores) | temas finales |
| Cazador 06:30 | noticias con fuente primaria, score de desplazamiento | guion |
| Probador Meta 06:45 | 1 variable envoltorio/Trial por día | contenido de los 3 |
| Estratega 07:00 | mezcla, slots, mundos, experimentos del día | publicar |
| Jueces/fact-check/validador | compuertas; REVIEW repetido misma causa → BLOCK | umbrales |
| Monetización 10:30 | distancia a requisitos + métricas monetizables + riesgo política | mezcla (propone sesgo) |
| Series 11:00 | arco solo desde hit medido/comentarios sobre umbral | rehacer hit |
| Publicadores | libro idempotente video×red: aprobado→programado→publicado→verificado+link; reintento solo tras consultar estado real | duplicar |
| Comunidad 20:00 | comentarios codificados (pregunta/parte2/corrección/debate/spam) → temas | prometer |
| Analista 21:30 | números 24/72h, índices, patrones, escribe registros | correcciones de guion |
| Retención 21:50 | zona de fuga + máx 3 correcciones como **hipótesis** con variable única | reglas vigentes directas |
| Verificador 22:30 | cumplimiento, ledger, ciclo de vida de reglas, autoreparación operativa | publicar |
| Auditor domingo | deriva de plantilla, agentes, umbrales, poda | — |
| Gimnasio/monitoreo | técnica motor con golden frames y presupuesto render | producción del día |

## Anti-Goodhart y anti-deriva
North star compuesto, nunca una métrica: retención + tiempo visto absoluto +
compartidos/guardados + seguidores + comentarios genuinos − señales de riesgo
(política, similitud, promesa incumplida). Auditoría ciega semanal promesa vs
payoff y muestra de 10 videos (¿se distinguen o es plantilla con sinónimos?).
Si % visto sube y compartidos/seguidores caen = falso progreso, se marca.

## Proceso y motor también se afinan
KPIs de fábrica: paquete a tiempo, % OK sin cambios, defectos QA por video,
render s/master, validador PASS/REVIEW/BLOCK por causa, salidas a tiempo por red,
reserva equivalente 55–70 s, agentes sin evidencia. Presupuesto: máx 2 renders
paralelos; pieza pachopower que se ve mal se apaga en esa escena con motivo y
entra al ledger como hipótesis de motor, no como gusto suelto.

## Archivos
- `engine.py` motor determinista · `tests/test_engine.py` 19 pruebas adversariales
- `estado-afinamiento.json` reglas vivas + fase + mezcla · `ledger.jsonl` decisiones
- `registros-semilla-2026-12-17.json` día 1 (lecturas tempranas, NO ventana 24h)
- Plan adaptativo completo: `../plan-seccion-adaptativo.md` (17 escenarios)

## Segunda vuelta adversarial (2026-12-18)
- **Unidad estadística = video, no publicación:** 12 registros no son 12 observaciones independientes; promover reglas cuenta videos/días distintos, redes aportan consistencia.
- **Bandit restringido semanal:** reparte solo el presupuesto de exploración entre brazos aprobados por jueces (gancho/mundo/formato/payoff/envoltorio/pieza motor), probabilidades recortadas 10–70%, recompensa score 72h recortada, actualización dominical, nunca elige publicar ni rompe mezcla/OK. Se activa tras 1 semana en sombra del engine.
- **Caducidad de reglas:** guion/gancho revisa 21d, mundo/formato/motor 30d, publicación día21/mensual, monetización mensual; sin revalidar baja a «revisar» en auditor domingo.
- **Bundle + rollback:** manual+skills+crons+validador+kit+mezcla se versionan juntos; regresión = volver al bundle bueno, degradar regla en ledger y convertir lección en test antes de reintentar.
- **Calibración:** estratega predice antes de publicar; analista mide error a 72h. Agente se evalúa por mejorar una decisión o evitar un fallo, no por producir texto.
