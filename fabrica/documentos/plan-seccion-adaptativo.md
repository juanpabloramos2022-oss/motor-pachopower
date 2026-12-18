# Sistema adaptativo — Ahora ya lo sabes

**Alcance:** canal de 3 videos/día en 4 redes (YouTube, TikTok, Instagram y Facebook), slots vigentes **12:30, 16:30 y 19:00 Bogotá**. Inside Out y Stick Story son los formatos predeterminados; Paper Atlas y Map Shorts solo cuando el tema lo pide o pablo lo dice. Voz 3 frase por frase, subtítulo verbatim en una capa, bucle final→principio y cierre «ahora ya lo sabes». Serie 70/30 con 0% de respuesta secuestrada.

**Este documento no afirma ninguna métrica actual del canal.** Todos los umbrales son reglas de decisión de arranque: sirven para actuar sin improvisar y se recalibran con datos reales en el ciclo del día 21. Los requisitos oficiales de monetización no se escriben aquí de memoria: el agente de monetización los verifica en la fuente oficial de cada red el día que los reporta.

## 1. Principio rector: adaptarse sin perseguir ruido

El sistema separa tres velocidades de cambio. Mezclarlas es el error que convierte un mal día en un cambio de identidad:

| Velocidad | Qué puede cambiar | Cuándo | Quién decide |
|---|---|---|---|
| Rápida | Tema del día, gancho, orden de los 3 slots, follow-up de un hit, respuesta a noticia | Diario | Estratega propone, juez valida, pablo aprueba el paquete |
| Media | Mezcla explotar/explorar, mundos que se escalan o se matan, peso de serie, formato por tipo de tema, asignación de slots | Semanal | Analista + retención proponen, auditor revisa, pablo aprueba |
| Lenta | Horarios (±60 min máx.), duración objetivo, formatos predeterminados, nicho, identidad, volumen diario | Día 21 o mensual | Solo pablo, con propuesta escrita y datos |

Reglas que ninguna señal puede romper:

1. **Nada se publica ni se programa sin OK exacto de pablo.** Silencio nunca = sí. Un OK al paquete de la mañana cubre los 3 videos en las 4 redes; no se piden permisos por video ni por red.
2. **Un solo video no cambia el sistema.** Cambia, como máximo, el tema de mañana. Los cambios de mezcla exigen patrón (ver §5).
3. **Retención manda sobre vistas.** Vistas altas con retención roja = promesa que no se cumplió; no se explota ese tema hasta corregir el guion.
4. **Cada red se juzga contra su propia mediana**, nunca contra otra red. TikTok no castiga a YouTube ni al revés.
5. **Comparaciones solo a igual edad:** 2 h contra 2 h, 24 h contra 24 h, 72 h contra 72 h. Nunca un video de 2 h contra la mediana de 24 h.
6. **Dato que no existe se declara faltante.** Proxy se marca como proxy. Ningún agente inventa curva, alcance ni seguidores.

## 2. Variables: qué se mide, cómo y para qué

Cada publicación genera **un registro por red** (el mismo video produce 4 registros). Campos mínimos: fecha, slot, red, tema/mundo, formato, tipo de gancho (primeras 4 palabras), duración, individual o episodio de serie, etiqueta explotar/explorar/apuesta, evergreen o noticia, protagonista (persona/animal/cuerpo/lugar/objeto), y las métricas de abajo en cada ventana.

### 2.1 Ventanas de medición

| Ventana | Uso permitido | Uso prohibido |
|---|---|---|
| T+2 h | Detectar anomalía técnica (0 vistas, error de subida) o despegue excepcional | Declarar hit/flop, cambiar temas |
| T+24 h | **Decisión principal:** hit/flop, follow-up, tema de mañana | Cambiar horarios o formatos |
| T+72 h | Confirmación: ¿el hit sostuvo? ¿el flop revivió? Alimenta la mediana | Reabrir decisiones ya ejecutadas sin señal nueva |
| T+7 días | Cola larga: valor de catálogo, candidato a repetidor o serie | Juzgar el slot (ya es otro contexto) |

### 2.2 Variables núcleo

| Variable | Definición operativa | Qué responde | Trampa a evitar |
|---|---|---|---|
| **Visto vs. deslizado** (viewed vs. swiped away) | % de impresiones en el feed que se quedaron a ver en vez de deslizar. Dato nativo donde la red lo entregue (YouTube Shorts); en redes que no lo entreguen se usa proxy declarado: tasa de vistas de 3 s sobre reproducciones iniciadas, o retención a los 3 s si existe | ¿El frame 0 + primeras 4 palabras detienen el dedo? | Comparar el proxy de una red con el dato nativo de otra como si fueran lo mismo |
| **% visto** | Duración media de visualización ÷ duración del video × 100. >100% = hubo bucle/repetición | ¿El guion sostiene hasta el payoff y el bucle funciona? | Videos más cortos inflan el %: comparar dentro de banda de duración similar (±15 s) o anotar la duración junto al dato |
| **Curva / segundo de fuga** | Punto de la curva de retención con la caída más brusca, cruzado con la frase que suena en ese segundo | ¿Qué frase o escena exacta expulsa gente? | Inventar la curva cuando la red no la da: sin curva, el agente de retención trabaja con proxy y lo marca |
| **Compartidos por 1.000 vistas** | Compartidos ÷ vistas × 1.000 | ¿Esto se manda a otra persona? Es la señal de valor social más limpia | Mirar compartidos absolutos: un video grande siempre gana |
| **Comentarios por 1.000 vistas + calidad** | Tasa por 1.000 y codificación de una muestra (hasta 50 comentarios): pregunta genuina, pide parte 2, corrige un dato, debate, spam/bot, odio | ¿Genera conversación real o solo ruido? | Optimizar para comentarios con cebo («comenta X»): prohibido; el comentario que vale es el no pedido |
| **Seguidores ganados por 1.000 vistas** | Seguidores atribuidos por la red ÷ vistas × 1.000 | ¿El video convierte espectadores en audiencia propia? | Atribuir a un video seguidores que la red reporta solo a nivel cuenta: si no hay atribución por pieza, se anota a nivel día y no se reparte a ojo |
| **% no seguidores** | Alcance o vistas de no seguidores ÷ total × 100, según lo entregue cada red | ¿La red nos está distribuyendo fuera de la casa o solo a los de siempre? | Celebrar % alto con alcance minúsculo: siempre leer junto a vistas absolutas |
| **Vistas / alcance** | Vistas a igual edad (24 h principal), siempre como índice contra mediana (§3) | ¿Cuánto distribuyó? | Comparar absolutos entre redes o entre slots |
| **Guardados por 1.000** (secundaria) | Guardados ÷ vistas × 1.000, donde exista | Valor de referencia («esto lo quiero otra vez») | Tratarla como núcleo en redes que no la entregan igual |

### 2.3 Umbrales absolutos de arranque (guardarraíles, no verdades)

Aplican solo a visto/deslizado y % visto, porque son porcentajes comparables entre videos. El resto de variables se juzga **relativo a la mediana** (§3), porque un número absoluto de compartidos sin historial sería inventado.

| Variable | 🔴 Rojo | 🟡 Amarillo | 🟢 Verde | ⭐ Fuerte |
|---|---|---|---|---|
| Visto vs. deslizado | <50% | 50–64% | 65–74% | ≥75% |
| % visto (video ~60 s) | <55% | 55–69% | 70–89% | 90–109% · ≥110% = bucle activo |

Lectura cruzada obligatoria:

- **Visto verde + % visto rojo** = el gancho promete y el guion no paga. Se corrige guion/payoff, no el tema.
- **Visto rojo + % visto verde** = joya mal envuelta: el contenido sostiene, el frame 0/título/primeras 4 palabras no detienen. Se retesta con otro envoltorio antes de matar el tema.
- **Ambos rojos** = tema o ejecución muertos en esa red; no se retesta sin cambiar algo estructural.
- **Ambos verdes con vistas bajas** = problema de distribución, no de contenido: revisar slot, red y metadatos antes de tocar el guion.

## 3. Mediana móvil: la línea base contra la que todo se juzga

### 3.1 Qué medianas existen

1. **Mediana red×slot** (la principal): últimos **21 videos comparables** de esa red en ese slot. Como cada slot sale 1 vez/día por red, 21 videos ≈ 21 días. Responde: «¿este 19:00 en TikTok fue bueno para un 19:00 en TikTok?»
2. **Mediana red** (contexto): últimos **30 videos** de la red en cualquier slot. Detecta si un slot entero se está quedando atrás.
3. **Mediana de mundo/formato** (aprendizaje): últimos videos del mismo mundo temático o formato en esa red, mínimo 5 para opinar. Responde si el tema, y no el día, explica el resultado.

Se usa **mediana y no promedio** porque un viral deforma el promedio durante semanas y convierte todo lo normal en «fracaso». La mediana casi no se mueve con un outlier: el viral se celebra sin volverlo la expectativa.

### 3.2 Reglas de cálculo

- Entra a la mediana solo el dato **maduro de 24 h** (y se actualiza la foto a 72 h sin reescribir decisiones).
- **Entran los flops.** Sacarlos inflaría la base y escondería el problema.
- **Salen** solo registros con fallo técnico verificado (no se publicó, se publicó duplicado, error de Metricool/conector) o publicación en red restringida marcada como tal. Salen con nota en bóveda, nunca en silencio.
- El viral **entra** a la mediana (apenas la mueve) pero **no** entra a ninguna meta ni proyección como si fuera repetible.
- Índice de un video = valor ÷ mediana red×slot. Índice 1,0 = día normal de ese slot en esa red; 2,0 = el doble; 0,4 = menos de la mitad.
- Para tasas por 1.000 y porcentajes también se calcula índice contra su mediana, además del guardarraíl absoluto de §2.3.

### 3.3 Cuánta historia hace falta para creerle

| Videos comparables en la mediana | Estado | Qué se permite decidir |
|---|---|---|
| <7 | Sin base | Solo guardarraíles absolutos (§2.3) y comparación entre los 3 videos del mismo día. Nada de matar temas |
| 7–13 | Provisional | Hit/flop tentativo, follow-up de hit claro. No cambios de mezcla |
| 14–20 | Utilizable | Hit/flop firme, ajustes de mezcla semanales |
| ≥21 | Estable | Recalibración día 21, cambios de slot/horario propuestos a pablo |

Mientras no haya base, el sistema no finge precisión: el analista reporta «sin base suficiente, lectura por guardarraíles» y punto.

## 4. Reglas hit / flop

Clasificación por red a las 24 h, confirmada a las 72 h. Un mismo video puede ser hit en una red y flop en otra: se clasifica por registro, y el veredicto del video es el patrón entre redes (§7, escenario 3).

### 4.1 Definiciones

**⭐ Superhit** — Índice de vistas ≥5,0 en una red, o hit en 3–4 redes a la vez.
**🟢 Hit** — Índice de vistas ≥2,0 **y** al menos 2 de estas 4: visto/deslizado ≥65% o ≥10 puntos sobre su mediana; % visto ≥80% o índice ≥1,15; compartidos/1.000 índice ≥1,5; seguidores/1.000 índice ≥1,5.
**🟡 Prometedor** — Índice 1,3–2,0 con retención en verde, o índice ≥2,0 con retención amarilla (distribuye pero no enamora).
**⚪ Normal** — Índice 0,7–1,3 sin rojos de retención. Es el pan de cada día: no se celebra ni se castiga.
**🟠 Débil** — Índice 0,4–0,7, o cualquier índice con un rojo de retención.
**🔴 Flop** — Índice <0,4 **y** (visto/deslizado <55% o % visto <60%). Vistas bajas con retención verde **no** es flop: es joya oculta.
**💎 Joya oculta** — Índice <0,7 pero retención verde/fuerte y compartidos o seguidores índice ≥1,5. Diagnóstico: distribución/envoltorio, no contenido.
**🎭 Falso hit** — Índice ≥2,0 con retención roja o compartidos índice <0,7. La red empujó una promesa que el video no cumplió. No se explota el tema tal cual; se audita el gancho contra el payoff.

### 4.2 Qué dispara cada veredicto

| Veredicto | Acción automática (dentro del paquete que pablo aprueba) | Plazo |
|---|---|---|
| Superhit | Follow-up del mismo mundo en slot principal + episodio de serie candidato + comunidad responde comentarios top. Repetidor agenda variante con 3 ganchos nuevos | Follow-up en 24–48 h |
| Hit | Un follow-up (ángulo nuevo, no copia) en 48 h; el mundo sube peso en la mezcla semanal | 48 h |
| Prometedor | Se anota el mundo como «vigilar»; segundo video del mundo dentro de la semana para confirmar | 7 días |
| Normal | Nada. Alimenta la mediana | — |
| Débil | Retención entrega segundo de fuga + máx. 3 correcciones aplicables mañana | Esa noche |
| Flop | No se repite mundo+gancho; se clasifica causa (tema / gancho / guion / envoltorio / red) antes de cualquier retest | Esa noche |
| Joya oculta | Retest con frame 0, título y primeras 4 palabras nuevos, mismo núcleo verificado; slot igual o mejor, nunca peor | 7 días |
| Falso hit | Fact-checker + juez de ganchos auditan promesa vs. payoff; el follow-up solo sale con promesa corregida | Antes del follow-up |

### 4.3 Patrones, no anécdotas

- **3 flops en 7 días en la misma red** → revisión de esa red (envoltorio, metadatos, horario, estado de cuenta) antes de culpar temas.
- **3 débiles/flops seguidos del mismo mundo** → mundo a pausa 14 días (ver escenario 5).
- **2 hits del mismo mundo en 14 días** → mundo pasa a «probado» y entra al bloque explotar.
- **Retención roja en ≥50% de los videos de la semana** → el problema es de guion/ritmo, no de temas: la semana siguiente baja exploración de temas y sube corrección de estructura (payoff más temprano, una frase = un cambio visible).
- Ningún patrón se declara con datos de menos de 24 h ni mezclando edades.

## 5. Explotar vs. explorar: la mezcla semanal

La semana tiene **21 slots** (3/día × 7). Cada slot lleva etiqueta:

- **Explotar:** mundo, formato o estructura ya probados (hit previo o retención verde repetida). Riesgo bajo, sostiene la mediana.
- **Explorar:** una sola variable nueva por video — mundo nuevo, gancho nuevo, formato no predeterminado que el tema pide, duración distinta, protagonista distinto. Si cambian dos variables, no se aprende nada: prohibido fuera de noticia.
- **Apuesta:** noticia caliente, serie nueva, tema que la comunidad pidió, experimento de envoltorio de una joya oculta. Riesgo alto, aprendizaje alto.

### 5.1 Mezclas según fase

| Fase | Explotar | Explorar | Apuesta | Cuándo |
|---|---|---|---|---|
| Aprendizaje (días 1–21) | 10/21 (~50%) | 7/21 (~33%) | 4/21 (~17%) | Sin base estable: se explora más, pero con mundos probados como ancla |
| Régimen (base estable) | 13/21 (~62%) | 5/21 (~24%) | 3/21 (~14%) | Estado normal del canal |
| Post-hit (máx. 7 días) | 16/21 (~76%) | 3/21 (~14%) | 2/21 (~10%) | Hay un mundo caliente: se cosecha sin dejar de sembrar |
| Corrección (racha flop o retención roja semanal) | 8/21 (~38%) | 9/21 (~43%) | 4/21 (~19%) | Lo probado dejó de funcionar: se reabre búsqueda, una variable por video |

La mezcla es **semanal, no diaria**: un día puede ser 3 explotar si hay follow-up de hit + noticia, siempre que la semana cierre en la mezcla de la fase. El estratega lleva la cuenta en el paquete de la mañana («semana va 9E/4X/2A de 13/5/3»).

### 5.2 Relación con serie 70/30

Son ejes distintos y se cruzan sin anularse: ~15 individuales y ~6 de serie por semana (70/30), y cada uno de esos 21 además es explotar, explorar o apuesta. Un episodio de serie nacido de un hit cuenta como explotar; el piloto de una serie nueva cuenta como apuesta. Nunca se secuestra la respuesta: cada episodio se cierra solo, aunque deje puerta al siguiente.

### 5.3 Reglas de exploración sana

- Explorar **no** significa tema raro sin verificar: fact-check y juez de ganchos aplican igual o más duro.
- Toda exploración declara antes de publicar qué variable prueba y qué resultado la valida (ej.: «mundo océano, mismo formato; valida si retención verde en ≥2 redes»).
- Una exploración se juzga con **mínimo 3 videos** del mismo experimento antes de matar o escalar, salvo veto de calidad o flop total repetido.
- La exploración se **rota entre slots**: si todo lo nuevo sale a las 12:30, nunca sabremos si falló la idea o el horario. Cada semana, al menos 1 exploración en el slot principal 19:00.

## 6. Slots flexibles sin romper el horario

Horarios vigentes: **12:30 / 16:30 / 19:00 Bogotá**, con el 19:00 como principal. La flexibilidad está en **qué video va en qué slot**, no en mover la hora por cuenta propia.

| Slot | Rol por defecto | Qué va ahí |
|---|---|---|
| 12:30 | Prueba / descubrimiento | Exploración del día, tema de noticia que no puede esperar, joya oculta en retest |
| 16:30 | Puente | Individual sólido, episodio de serie, follow-up de prometedor |
| 19:00 | Principal | El video con mayor probabilidad de hit: follow-up de hit, mundo probado, mejor gancho del paquete |

Reglas de asignación:

1. El paquete de la mañana ya llega con slot propuesto por video y una línea de por qué. Pablo aprueba el paquete completo o pide cambios («OK 1 y 3», «el 2 no», «cambia el orden»).
2. **Sobre de flexibilidad:** si pablo lo autoriza una vez por escrito, pacho puede intercambiar el orden de los 3 videos ya aprobados antes de programar (por noticia o por señal T+2 h del primer slot) sin pedir otro OK, avisando en el reporte. Sin esa autorización vigente, cualquier cambio de orden o de video vuelve a pablo. El sobre nunca cubre: publicar un video no aprobado, cambiar la hora, ni publicar en una red extra.
3. Noticia caliente puede **desplazar** al video más débil del día a reserva; el desplazado no se pierde, entra al banco con fecha.
4. Follow-up de hit va al **19:00** salvo que la noticia mande; nunca se entierra un follow-up en el slot de prueba.
5. Mover horas es decisión lenta: solo en recalibración día 21, máximo ±60 min, sin reducir el espaciado entre salidas, con propuesta del analista y palabra de pablo. Hasta entonces mandan 12:30/16:30/19:00.
6. Si un slot no puede salir (sin OK, fallo técnico, red restringida), **no se compensa** publicando doble en el siguiente. Se anota el hueco y se sigue el ritmo: la constancia vale más que el relleno.

## 7. Quién propone, quién valida, quién aprueba

| Rol | Propone | Valida / veta | Aprueba | Ejecuta |
|---|---|---|---|---|
| Espía competencia (05:50) | Formatos y temas que están funcionando fuera, con evidencia | — | — | Informe a bóveda |
| Cazador noticias (06:30) | Noticias con fuente primaria y ángulo verificable | Descarta rumor sin fuente | — | Fichas verificadas |
| Estratega (07:00) | Los 3 del día + 2 reserva, mezcla de la semana, slot por video | — | — | Paquete 08:30–09:00 |
| Juez de ideas / juez de ganchos | Ganchos variantes | **Veta** idea débil o gancho que promete lo que el guion no paga | — | Veredicto anotado |
| Fact-checker | — | **Veta** dato sin fuente o cifra no verificada | — | Ficha de verificación |
| Productores + diseñador frame 0/SEO | Ejecución visual, títulos por red | — | — | Master + metadatos |
| Validador automático + verificador ciego | — | PASS entra; REVIEW (1 alerta) lo revisa el verificador ciego y se anota el motivo; **BLOCK** (veto o 3 alertas) no llega a pablo; PAUSE congela la cola de esa red | — | Reporte del validador |
| Series (11:00) | Arco y episodios desde hit medido o comentarios | No rehace el hit (eso es repetidor) | — | series.md |
| Monetización (10:30) | Distancia a requisitos por red, riesgos, candidato a largo | Alerta riesgo de política | — | monetizacion.md |
| **Pablo** | Temas cuando quiera | — | **Aprueba el paquete (OK exacto). Único que aprueba publicar, cambios de horario, nicho, volumen y gasto** | — |
| Publicadores (12:30/16:30/19:00) | — | Verifican que salió y el link existe; si una red no aparece a la hora +15 min, revisan Metricool antes de reintentar, nunca duplican | — | Programan solo con OK; reportan links |
| Comunidad (20:00) | Respuestas y temas que pide la audiencia | Marca spam/odio, no alimenta cebo | — | Responde según guía aprobada |
| Analista (21:30) | Qué escalar/matar, lectura 24 h/72 h por red y slot | Contrasta contra mediana; declara dato faltante | — | Reporte de números |
| Retención (21:50) | Segundo de fuga + máx. 3 correcciones para mañana | No inventa curva; proxy marcado | — | retencion.md |
| Verificador diario (22:30) | — | Comprueba que todos trabajaron (cron.runs + disco), autorepara faltas **sin publicar** | — | Reporte por agente a pablo |
| Repetidor hits (dom. 17:00) | Variante de hit con 3 ganchos nuevos | — | — | Propuestas/videos |
| Auditor equipo (dom. 18:30) | Podar/añadir agentes solo si quita cuello medido | Revisa choques, crons viejos, mezcla semanal | — | Reporte de auditoría |
| Seguridad/licencias (lun. 09:00) | — | 2FA, licencias de audio/mapas, estado de cuentas | — | Registro de riesgos |
| Pacho (coordinador) | Sintetiza y presenta el paquete en cristiano | Verifica evidencia en disco antes de reportar | No aprueba publicación por su cuenta | Coordina carriles y relevos |

Principio: **cada creador tiene un juez detrás; ningún agente se aprueba a sí mismo; el validador nunca publica; el OK de pablo es el único signoff humano.**

## 8. Ciclos de decisión

### Diario
05:50 espía → 06:30 cazador → 07:00 estratega/productores con jueces y fact-check → validador + verificador ciego → **08:30–09:00 paquete a pablo (3 numerados + 2 reserva, mezcla de la semana, slot y porqué de cada uno)** → 10:30 monetización → 11:00 series → 12:30/16:30/19:00 publicación solo con OK y verificación de links → 20:00 comunidad → 21:30 analista (lectura 24 h de ayer, 72 h de anteayer, T+2 h solo anomalía) → 21:50 retención (segundo de fuga, máx. 3 correcciones) → 22:30 verificador diario con reporte por agente → 23:55 bóveda. Decisiones del día: temas, ganchos, orden, follow-ups. Nada más.

### Semanal (domingo)
Analista + retención + auditor cierran la semana: medianas actualizadas, mundos que suben a probado o bajan a pausa, mezcla de la fase siguiente, peso de serie real vs. 70/30, slot con peor índice sostenido, exploraciones con veredicto (escalar / repetir / matar) y propuesta de la semana en una página para pablo. Repetidor propone variantes de los hits de la semana. Si la semana fue de corrección, se declara y se dice qué se aprendió; no se maquilla.

### Día 21 (recalibración)
Con 63 videos publicados (21 por slot por red si no hubo huecos): analista propone, con datos, (a) mover horarios máximo ±60 min o dejarlos, (b) duración objetivo según % visto por banda, (c) si Paper Atlas/Map Shorts merecen más peso por tema, (d) mezcla explotar/explorar de régimen, (e) umbrales de §2.3 y §4 ajustados a la distribución real (percentiles del canal, no de internet). **Pablo decide cada punto; sin su palabra, todo sigue como está.** Los umbrales nuevos quedan escritos con fecha y motivo; nunca se afloja un umbral para que un video flojo pase.

### Monetización (continuo, revisión formal mensual)
Monetización reporta a diario distancia a requisitos por red **verificada en fuente oficial ese día**, expresada como % del requisito cumplido y qué falta en concreto. Revisión formal mensual: qué red está más cerca, qué formato empuja esa red sin dañar las demás, candidato a video largo semanal, riesgos de política (contenido repetitivo, reutilizado, afirmaciones). Aplicar a cualquier programa, dar datos o aceptar términos: solo con OK de pablo.

---

## 9. Los 17 escenarios

Cada escenario: **señal/umbral** que lo activa, **respuesta** paso a paso con dueño y plazo, **qué cambia** y **qué NO** cambia ni se hace.

### 1. Viral inesperado
- **Señal/umbral:** índice de vistas ≥5,0 a las 24 h en alguna red, o T+2 h ya supera la mediana de 24 h de su slot (despegue excepcional, solo alerta, no veredicto).
- **Respuesta:** analista confirma a las 24 h con retención y compartidos (¿viral sano o falso hit?); comunidad responde comentarios genuinos el mismo día y fija el comentario que mejor abre conversación, sin cebo; estratega prepara follow-up del mismo mundo con ángulo nuevo para el 19:00 de mañana o pasado; series evalúa si da arco de hasta 5 episodios completos; repetidor agenda variante con 3 ganchos para el domingo; monetización revisa si el pico acerca algún requisito y lo reporta con fuente.
- **Qué cambia:** mezcla pasa a post-hit máximo 7 días; el mundo sube a probado; el follow-up ocupa el slot principal.
- **Qué NO:** no se sube el volumen diario, no se copia el viral tal cual con otro título, no se promete parte 2 en comentarios si no está aprobada, no se convierte el pico en meta ni en expectativa para la mediana, no se gasta plata en pauta sin palabra de pablo.

### 2. Flop total
- **Señal/umbral:** flop (§4.1) en 3–4 redes a las 24 h, o índice <0,25 en todas. Un flop en una sola red no es flop total: es escenario 3.
- **Respuesta:** retención entrega esa noche causa clasificada (tema / gancho / guion / envoltorio) con segundo de fuga o proxy marcado; juez de ganchos compara promesa vs. payoff; el mundo queda en observación y no se repite mundo+gancho; el paquete de mañana vuelve a mundos probados en el slot principal; si es el tercer flop en 7 días, se activa fase de corrección y revisión de estructura de guion.
- **Qué cambia:** tema de mañana, correcciones de guion (máx. 3), etiqueta del mundo.
- **Qué NO:** no se borra el video (destruye evidencia y la cola de 72 h a veces revive), no se cambia formato ni horario por un flop, no se culpa al algoritmo sin revisar primero gancho y retención, no se baja la vara del validador para «compensar».

### 3. Una red despega y otra no
- **Señal/umbral:** hit o prometedor en ≥1 red y débil/flop en ≥1 otra, mismo video, a las 24 h.
- **Respuesta:** analista compara por red: visto/deslizado, % visto, % no seguidores y metadatos (título, frame 0, descripción) de cada versión; si la retención es verde en ambas pero una no distribuyó, el problema es de envoltorio/distribución de esa red: se ajusta título y frame 0 de esa red en el siguiente video del mundo; si la retención es roja solo en una, se revisa qué espera esa audiencia (ritmo, duración) sin tocar el master para todas; el follow-up se diseña para la red que despegó sin castigar a las demás.
- **Qué cambia:** metadatos por red, envoltorio del follow-up, lectura del mundo (probado en esa red, no global).
- **Qué NO:** no se declara el tema muerto ni triunfador global, no se deja de publicar en la red floja, no se hace una versión distinta del video por red salvo metadatos (el master es uno), no se mueve el horario de todas por una.

### 4. Un comentario pide parte 2
- **Señal/umbral:** petición de continuación repetida: ≥5 comentarios genuinos pidiendo parte 2 o ≥2% de los comentarios codificados, o un comentario fijado con respuesta masiva. Un solo comentario no activa nada.
- **Respuesta:** comunidad lo reporta esa noche con conteo, no con captura suelta; series evalúa si hay material verificado para un episodio completo que se cierre solo; si lo hay, entra como apuesta o explotar según el rendimiento del original y se propone en el paquete; comunidad responde agradeciendo sin prometer fecha ni parte 2 hasta que pablo apruebe el paquete donde va.
- **Qué cambia:** cola de temas, posible episodio de serie dentro del 30%.
- **Qué NO:** no se secuestra la respuesta del video original (ya se cerró solo), no se promete en comentarios lo no aprobado, no se hace parte 2 de un flop solo porque un comentario la pide, no se convierte el canal en responder pedidos sin filtro del juez de ideas.

### 5. Tema agotado
- **Señal/umbral:** 3 videos seguidos del mismo mundo en débil/flop, o retención del mundo cayendo 3 videos seguidos aunque las vistas aguanten, o comentarios codificados con «otra vez lo mismo» repetido.
- **Respuesta:** mundo a pausa 14 días; estratega lo reemplaza en la mezcla por el siguiente mundo probado o exploración; repetidor no lo toca durante la pausa; al volver, entra como exploración con ángulo o protagonista distinto, no como explotar, y necesita retención verde para recuperar peso.
- **Qué cambia:** mezcla semanal, banco de ideas (el mundo se marca «en pausa hasta [fecha]»).
- **Qué NO:** no se exprime el mundo con ganchos cada vez más exagerados (eso crea falsos hits y riesgo de política), no se mata el mundo para siempre por una racha, no se rellena el hueco bajando fact-check.

### 6. Copia de la competencia
- **Señal/umbral:** espía detecta video de otro canal con nuestro tema, gancho casi idéntico o estructura calcada, publicado después del nuestro; o, al revés, nuestro borrador se parece demasiado a uno ajeno previo (similitud de guion sobre el umbral del validador).
- **Respuesta:** si nos copiaron: se documenta en bóveda con fechas y links, se sigue el plan (nuestra ventaja es velocidad y serie, no pleito), y el follow-up se adelanta si el mundo está caliente; solo si hay uso directo de nuestro material (audio, visual, texto literal) seguridad prepara el reporte a la red y pablo decide si se presenta. Si el parecido es nuestro: el validador bloquea, se reescribe ángulo y gancho antes del paquete.
- **Qué cambia:** calendario del follow-up, registro en bóveda, posible reporte con OK de pablo.
- **Qué NO:** no se acusa en público ni en comentarios sin evidencia, no se copia de vuelta, no se cambia el nicho por un copión, no se presenta reclamo sin palabra de pablo.

### 7. Cambio de algoritmo o de política
- **Señal/umbral:** anuncio oficial de una red que toca distribución o monetización, **o** caída simultánea de índice y % no seguidores en ≥50% de los videos de 7 días en una red sin causa interna clara. Un mal día no es cambio de algoritmo.
- **Respuesta:** analista separa hecho oficial (fuente primaria, fecha) de rumor; monetización y seguridad revisan si la política nueva nos toca (contenido repetitivo, reutilizado, afirmaciones de salud/dinero, divulgación IA); se ajusta primero lo que la política pida cumplir, y la distribución se observa 7 días antes de tocar formato; cualquier ajuste entra como exploración de una variable, medido contra la mediana previa marcada como «antes del cambio».
- **Qué cambia:** checklist del validador si la política lo exige, etiqueta de era en las medianas, exploraciones de envoltorio.
- **Qué NO:** no se reacciona a hilos de gurús sin fuente oficial, no se cambia todo a la vez (imposible saber qué funcionó), no se busca el atajo que viole la política nueva, no se pausa el canal esperando «que se estabilice».

### 8. Cuenta restringida
- **Señal/umbral:** aviso oficial de restricción, limitación de alcance, desmonetización o función bloqueada en una red; o circuit breaker: desplome de alcance con visto/deslizado y % no seguidores por el piso sin aviso.
- **Respuesta:** protocolo vigente — congelar la cola de esa plataforma 0–24 h sin borrar nada; capturar métricas de las últimas 5–10 piezas y el estado oficial de la cuenta; clasificar A política / B algorítmico / C técnico; corregir por rama (A: causa y apelación si aplica; B: anti-plantilla, gancho y retención; C: ruta Metricool/conector sin duplicar); enfriar 48–72 h; canario de 1 video/día por 3–5 piezas con aprobación pieza a pieza; salida con >50% de no seguidores y visto/deslizado >65–70% sostenidos; escala gradual 1→2→3. Todo se reporta a pablo el mismo día.
- **Qué cambia:** ritmo solo en esa red, aprobación pieza a pieza durante el canario, regla nueva en el validador con lo aprendido.
- **Qué NO:** no se borra contenido, no se crea cuenta alterna para evadir, no se publica en la red congelada sin palabra de pablo, no se frenan las demás redes salvo orden suya, no se apela con datos inventados.

### 9. Semana sin OK
- **Señal/umbral:** pablo no aprueba paquetes durante varios días seguidos (viaje, enfermedad, trabajo). Desde el primer día sin OK ya aplica la regla; a los 3 días se declara «semana sin OK» en el reporte.
- **Respuesta:** no se publica nada, punto; la producción no se detiene del todo: se adelantan fichas verificadas, guiones y ganchos variantes (sin producir masters en serie que envejezcan), se mantiene banco y reserva frescos, espía/cazador/analista siguen y la bóveda registra el hueco con su causa; el verificador reporta cada día «sin OK, sin publicación, banco listo» sin presionar; al volver pablo, se le presenta paquete normal del día, no un atracón de atrasados, y la mediana marca el hueco para no comparar contra días que no existieron.
- **Qué cambia:** producción pasa a modo banco; la mezcla semanal se recalcula sobre los días reales.
- **Qué NO:** silencio nunca se interpreta como sí, no se programa «por si acaso», no se publican los atrasados en bloque al volver, no se le echa la culpa al canal ni se baja la calidad para «recuperar».

### 10. Producción atrasada
- **Señal/umbral:** a las 08:30 no están los 3 masters validados, o el validador deja el paquete en 1–2 videos, o un productor falla dos días seguidos.
- **Respuesta:** el paquete sale a pablo con lo que pasó el validador + reserva aprobada en días anteriores marcada como reserva; nunca se mete un video sin validar para completar el número; pacho reporta causa exacta (qué carril, qué faltó) y el verificador autorepara el carril (relanzar, rellenar rol) sin duplicar trabajo; si el atraso se repite 3 días en una semana, auditor propone quitar el cuello medido (reserva más grande, adelantar guiones la noche anterior, agente extra solo si elimina el cuello).
- **Qué cambia:** composición del paquete ese día, adelanto nocturno de temas/guiones, tamaño de la reserva.
- **Qué NO:** no se baja el validador ni el fact-check para llegar, no se publica tarde a cualquier hora sin OK nuevo, no se compensa mañana con 4–5 videos, no se esconde el atraso en el reporte.

### 11. Bloqueado por el validador (o validador caído)
- **Señal/umbral:** veredicto BLOCK en un video del paquete, PAUSE activo en una red, o el validador automático no corre / no entrega reporte antes del paquete.
- **Respuesta:** BLOCK: el video no llega a pablo; se rehace la causa exacta (similitud, gancho repetido, metadatos, subtítulo que tapa, claim sin fuente) o entra la reserva; REVIEW: verificador ciego decide y anota motivo si pasa. PAUSE: se congela la cola de esa red y aplica escenario 8. Validador caído: el verificador ciego hace la revisión manual completa con la misma checklist y lo declara en el paquete («validador automático caído, revisión manual»); se repara el validador ese día y se anota en bóveda.
- **Qué cambia:** video reemplazado o rehecho, causa convertida en regla/checklist si se repite.
- **Qué NO:** no se afloja el umbral para que pase, no se salta el validador «por esta vez», no se le presenta a pablo un BLOCK disfrazado de opción, no se publica en red en PAUSE.

### 12. Noticia mundial que desplaza todo
- **Señal/umbral:** hecho de alcance mundial con fuente primaria verificable y ángulo de curiosidad/historia/mapa que encaja en el nicho, con ventana de interés de horas, no días.
- **Respuesta:** cazador entrega ficha con fuente primaria y qué se sabe / qué no se sabe; estratega propone desplazar el video más débil del día (o del siguiente slot si el paquete ya salió) y el desplazado va a reserva; fact-checker revisa con lupa extra porque la noticia caliente es donde más se cuela el error; si el hecho es tragedia en curso, el tono se ajusta: dato verificable y contexto, cero morbo y cero gancho de clickbait sobre víctimas; pablo aprueba el cambio como parte del paquete o como OK puntual si es fuera de hora.
- **Qué cambia:** un slot del día, mezcla de la semana (cuenta como apuesta), reserva.
- **Qué NO:** no se publica rumor «por llegar primero», no se convierte el canal en noticiero (al día siguiente vuelve la mezcla normal), no se desplaza el follow-up de un hit salvo que la noticia sea mayor, no se opina de política partidista disfrazado de dato.

### 13. Festivos
- **Señal/umbral:** festivo en Colombia o fecha fuerte en la audiencia (Navidad, Año Nuevo, Semana Santa, Halloween, Día de la Madre) detectado con 14 días de anticipación en el calendario del estratega.
- **Respuesta:** se preparan 2–3 temas de temporada verificados dentro del nicho (historia, mapa, dato raro de la fecha) como exploración/apuesta de esa semana; se asume audiencia en otro ritmo sin cambiar horarios por corazonada: el festivo se mide contra la mediana normal y se etiqueta «festivo» para no contaminar la lectura; comunidad refuerza respuesta esos días si el tráfico sube; si pablo descansa y no hay OK, aplica escenario 9 sin drama.
- **Qué cambia:** temas de la semana, etiqueta de medición, carga de comunidad.
- **Qué NO:** no se promete frecuencia especial en bio ni portada, no se cambia el horario «porque es festivo» sin datos de festivos anteriores, no se fuerza tema de temporada que no pase fact-check ni encaje en el nicho.

### 14. Hit en horario débil
- **Señal/umbral:** hit en 12:30 o 16:30 (índice ≥2,0 contra la mediana de ese slot) mientras el 19:00 del mismo día queda normal o débil.
- **Respuesta:** primero se lee bien: el índice ya compara contra su propio slot, así que el hit es real y no un espejismo del horario; el follow-up va al 19:00 en 24–48 h para darle el mejor escenario; analista anota el caso para la recalibración día 21 (¿el slot «débil» en realidad rinde con ciertos mundos?); si el patrón se repite 3 veces en 21 días con mundos parecidos, se propone a pablo reasignar roles de slot para ese tipo de tema.
- **Qué cambia:** slot del follow-up, hipótesis registrada para día 21, asignación tema→slot de ese mundo.
- **Qué NO:** no se mueve la hora del slot por un caso, no se declara que «el 12:30 es el nuevo principal», no se castiga el video del 19:00 que quedó normal comparándolo con el hit.

### 15. La serie supera a los individuales
- **Señal/umbral:** en una semana completa, la mediana de índice de los episodios de serie supera a la de individuales en ≥1,5×, con retención verde y comentarios pidiendo continuación sobre el umbral del escenario 4.
- **Respuesta:** series propone subir el peso de serie de 30% a 40% la semana siguiente como prueba de una semana (máximo 8–9 episodios de 21), con arco cerrado y cada episodio completo; estratega protege al menos 1 exploración y el slot principal rota entre serie e individual fuerte; al cierre de la semana de prueba, analista compara contra la semana base y pablo decide si el nuevo peso queda, sube o vuelve a 70/30.
- **Qué cambia:** mezcla serie/individual por una semana de prueba, carga del agente de series.
- **Qué NO:** no se pasa a 100% serie (el canal pierde descubrimiento de mundos nuevos), no se secuestra la respuesta para «obligar» a ver el siguiente, no se estira una serie agotada: si la retención de episodios cae 3 seguidos, aplica escenario 5.

### 16. El público pide otro nicho
- **Señal/umbral:** petición repetida y codificada en comentarios (≥5% de comentarios genuinos de la semana pidiendo el mismo tema fuera del nicho) o un video de borde de nicho que rinde como hit con comentarios pidiendo más de eso.
- **Respuesta:** comunidad y analista lo reportan con conteo y ejemplos, sin inflar; estratega evalúa si el pedido cabe como **mundo nuevo dentro del nicho** (curiosidades verificadas que se ven) — casi todo cabe si el ángulo es dato/mapa/historia — y lo prueba como exploración de 3 videos con una variable; si es otro nicho de verdad (otro público, otro formato, otra identidad), se le presenta a pablo como decisión lenta con costos: qué se deja de hacer, riesgo de diluir la mediana y la monetización; pablo decide.
- **Qué cambia:** banco de mundos, exploraciones de la semana; el nicho solo cambia con palabra de pablo.
- **Qué NO:** no se cambia el nicho por comentarios de una semana, no se persigue cada pedido (la audiencia que comenta no es toda la audiencia), no se abre canal nuevo ni se renombra nada sin decisión de pablo, no se promete el cambio en comentarios.

### 17. Monetización cerca o lejos
- **Señal/umbral:** cerca = alguna red ≥80% del requisito oficial vigente (verificado ese día en fuente oficial) o a menos de 30 días al ritmo de la mediana móvil; lejos = todas las redes <50% o ritmo que aleja la fecha en vez de acercarla dos revisiones mensuales seguidas.
- **Respuesta cerca:** monetización entrega distancia exacta por red y qué falta en concreto; estratega sesga la mezcla hacia el formato/mundo que empuja esa red sin dañar las demás (ej.: si falta tiempo de visualización, candidato a largo semanal y serie con retención verde; si faltan seguidores, mundos con mejor seguidores/1.000); seguridad deja papeles, 2FA y licencias listos antes de llegar; aplicar al programa solo con OK de pablo y datos verificados por él.
- **Respuesta lejos:** revisión honesta de causa con datos: ¿distribución (índice y % no seguidores), retención, conversión a seguidores o simplemente edad del canal? Se ataca la causa medida con la fase que corresponda (corrección si hay racha, exploración si el mundo no convierte) y se fija la siguiente revisión mensual con una meta de proceso (retención verde en X% de videos, mezcla cumplida), no una promesa de fecha.
- **Qué cambia:** sesgo de mezcla hacia la red cercana, candidato a largo, preparación de papeles; o plan de corrección con meta de proceso si está lejos.
- **Qué NO:** no se compra seguidores ni vistas, no se simula residencia ni se compra cuenta, no se infla volumen a 12–15/día (canibaliza y arriesga desmonetización por contenido repetitivo), no se promete a pablo una fecha de monetización, no se aplican programas ni se dan datos sin su OK.

---

## 10. Registro mínimo para que el sistema aprenda

Sin registro no hay adaptación, hay corazonadas. La bóveda guarda por video×red: etiquetas de §2, métricas 2 h/24 h/72 h/7 días, veredicto §4, causa si fue débil/flop, y decisión tomada. El analista no reescribe la historia: si un flop revivió a las 72 h, se anota la revisión junto al veredicto original. Cada cambio de umbral, mezcla u horario queda con fecha, motivo y quién lo aprobó. Lo que no está en bóveda, para el sistema no pasó.
