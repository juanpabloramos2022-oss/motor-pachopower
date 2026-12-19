# Experimento A (hoy) vs B (cuentas) — preregistrado

**Pregunta:** ¿la arquitectura de cuentas retiene mejor que el diálogo-atrapador de hoy, sin romper el gancho?
**Variable única:** la arquitectura del guion. Se mantienen iguales voz, subtítulos, cierre, pieles, frecuencia, horarios y forma de publicar (si se usa Trial de Meta, se usa en los dos brazos). Durante el experimento no se prueba ninguna otra cosa.

| | |
|---|---|
| Unidad | un video |
| Asignación | `node cuentas/experimento.mjs plan --inicio AAAA-MM-DD --bloques 10 --semilla N` antes de elegir temas. Bloque = 2 días: cada slot (12:30, 16:30, 19:00) va un día A y el otro B, y cada día mezcla los dos brazos. El tema se elige con el banco de siempre y después se le asigna el brazo que diga el plan, así el tema no se elige a la medida del brazo. Ningún tema se produce en los dos brazos. |
| Métrica principal | % visto de Instagram (avg_watch / duración) a **24 h exactas** (±1 h). Hoy es la única red con dato. Las demás redes se reportan aparte y **nunca se suman**. |
| Comparación | por pares dentro de slot y bloque: log(B/A). Se reporta la mediana, un IC80 por bootstrap, P(B>A) y cuántos pares gana B. |
| Guardarraíles | visto/deslizado (el gancho no cambia, así que B no puede caer más de 5 pp); como mucho 2 videos B con comentarios de «no cumplió lo que prometió»; los dos brazos entre 52 y 66 s (si no, la duración se vuelve la palanca); la confirmación a 72 h usa la misma regla. |
| Lecturas | 9 pares (6 días) y 30 pares (20 días). Se **para** si B pierde 7 de 9 o si se rompe un guardarraíl. Se **promueve** si la mediana de B/A es al menos +10 % y P(B>A) ≥ 90 % a los 30 pares, y además se confirma a 72 h. Si no hay diferencia creíble, se queda A, que es más simple. |
| Secundario (cuando haya curvas) | % de espectadores que siguen a los 20 s y caída alrededor de cada evento de `marcas.json` (abre, paga, premio, payoff). Así se aprende qué pieza retiene, no solo si el paquete gana. |

**Qué tan creíble con nuestro volumen** (`experimento.mjs potencia`, suponiendo un ruido entre videos de ~35 % en el % visto, que hay que calibrar con las primeras dos semanas):

| efecto real | 9 pares (6 días) | 30 pares (20 días) | falso positivo |
|---|---|---|---|
| +20 % | 31 % | 67 % | ~10 % |
| +35 % | 55 % | 93 % | ~10 % |

Hay que decirlo sin adornos: con 3 videos al día solo una mejora grande (≥30 %) se ve con claridad en 20 días. Una de +20 % se detecta 2 de cada 3 veces. La regla está pensada para no promover por ruido (falso positivo ~10 %), no para encontrar efectos chicos. Si B gana, el siguiente experimento es **B contra B sin hilo**, para saber si el hilo paga su costo de autor.

`analizar resultados.csv` imprime el veredicto con estas reglas. Columnas: `bloque,slot,brazo,video,piel,duracion_s,avg_watch_s,visto_pct,coment_promesa_rota,edad_h`.
