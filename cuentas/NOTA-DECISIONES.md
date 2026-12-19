# Cuentas — nota de decisiones (sombra, sin PR, nada a producción sin OK de Pablo)

**Qué es.** Las 8 piezas del reel se vuelven *cuentas* que se miden en segundos reales. Cada frase del guion declara qué pregunta **abre**, cuál **paga** (parcial o total) y qué **premio** entrega (1 detalle · 2 dato fuerte · 3 payoff). También declara en qué estado está el **hilo** visual. `cuentas.mjs` lleva el libro de cuentas y da PASS, REVIEW o FAIL antes de gastar voz o render. La estructura queda por debajo; arriba se puede variar todo.

## Resultado (misma vara, mismos datos verificados, mismo protagonista y piel)
![escalera](muestras/escalera-hoy-vs-cuentas.png)

| | Perseverance hoy | Perseverance cuentas | Pulpo hoy | Pulpo cuentas |
|---|---|---|---|---|
| promesa termina | — | 6,0 s | — | 5,9 s |
| primer premio fuerte tras el gancho | 27,6 s | **9,4 s** | 23,7 s | **9,4 s** |
| premios fuertes antes del payoff | 1 | 7 | 1 | 5 |
| preguntas vivas en la zona de fuga 16–21 s | 1 | 2 (una nueva a 13,2 s) | 1 | 2 (reabierta a 12,5 s) |
| payoff | 67 % | 76 % | 73 % | 65 % |
| fallos de cuentas | 6 | 0 | 7 | 0 |

La anotación de los guiones de hoy la hice yo (`guiones/hoy/*.json`, tiempos reales de VOZ-3 sacados de la NOTA). Conviene que alguien la revise: podría estar sesgada contra el sistema de hoy.

## Qué adapté de las 8 piezas
- **Gancho + promesa** se juntan en las 2 primeras frases (la promesa termina antes de 9 s). No hay una «introducción» aparte que gaste segundos. La promesa abre preguntas que **deben** pagarse enteras, y el payoff paga una de ellas. Las palabras del remate (`spoiler`) no pueden aparecer antes del payoff.
- **Dos bucles fijos → «siempre una pregunta viva».** Las preguntas se solapan como ladrillos: una se paga mientras otra sigue abierta. Antes de la zona de fuga tiene que abrirse o reabrirse una pregunta, y dentro de esa zona tiene que caer un premio fuerte. Una pregunta no puede pagarse entera en menos de 4 s, porque así no da tiempo a sentir curiosidad.
- **Cuerpos con datos → escalera de premios** con un hueco máximo de 8 s entre premios y de 15 s entre premios fuertes. Una frase de contexto que no abre, no paga ni premia cuenta como racha: se permite solo una seguida. El nombre, la fecha y el método solo entran dentro de una frase que ya paga algo.
- **Metáfora única → hilo con estados.** Es un objeto que cambia en la palabra clave de cada frase y lleva información: la burbuja de O₂ pasa por CO₂, calor, partida, gramos, aliento del perro y tanque del cohete; la gota de sangre pasa por cobre, presión baja, disparo y congelada al nadar. Tiene que volver al estado del fotograma 0, y esa es la costura del bucle. Si en un tema el hilo forzado lo empeora, `sin_hilo: "razón"` es válido.
- **Cierre**: se queda nuestro cierre (callback + «Ahora ya sabes que...» incompleto, y la frase 1 lo completa). Es mejor que el CTA del reel.

## Qué descarté (y lo digo)
- La fórmula «Pero espera:» como re-gancho fijo entre 15 y 25 s, y «pero eso no es lo más loco». Ahora cuentan como **muletilla** (REVIEW si se repiten). La reapertura cambia de forma en cada video: pregunta del espectador, pista que descarta, contador que sube…
- El orden fijo de 8 casillas y el «payoff ≥65 %» como regla dura. Ahora es un aviso por debajo del 55 %. Lo que importa es que la promesa no se pague antes de tiempo, no el porcentaje.
- El CTA como pieza 8: no lo impongo (ver abajo).

## Anti-plantilla
Cada guion declara su `huella` en 7 rasgos (gancho, forma de promesa, forma de los bucles, hilo, mundo, forma del payoff, arco). `--historial historial.json` compara contra los 6 últimos: si comparte 4 o más rasgos con uno, si arranca con las mismas 4 palabras o si repite muletillas, da REVIEW. Las dos muestras no comparten ningún rasgo entre sí. Contra ayer dan REVIEW, y es correcto: repiten tema a propósito para que la comparación sea justa. **Así como están no se pueden publicar en los próximos 14 días** (hay que cambiar el gancho de Perseverance).

## CTA (lo decide Pablo; la base es el cierre actual)
- **Base (recomendada):** callback + «Ahora ya sabes que...» → bucle.
- **Opción A:** CTA solo fuera de la voz: el primer comentario fijado con la pregunta (ya lo hacemos por red). No le cuesta nada al bucle.
- **Opción B:** frase hablada antes del cierre («Sígueme para…»). No la recomiendo: mete un beat muerto justo antes de la costura y rompe el bucle. Si se quiere probar, va como variable única en el experimento y nunca junto con cuentas.

## Riesgos
1. **El premio lo declara el autor**: la herramienta mide el ritmo, no la calidad del dato. La mitigación es que el auditor ciego que ya existe vote el nivel de premio sin ver la anotación.
2. **La voz de las muestras es una voz guía mbrola, no VOZ-3.** La estiré para que dure lo que el modelo de VOZ-3 predice (ajustado con 55 frases reales, error típico ±0,36 s por frase). En producción se vuelve a correr `check --voz` con los wav reales.
3. El pulpo nuevo dura 53 s contra 61 s el de hoy: el % visto favorece a los videos cortos. Por eso el experimento obliga a los dos brazos a durar entre 52 y 66 s.
4. La zona de fuga de 16–21 s sale de **2 videos con proxy** de Instagram. Vive en `cuentas.config.json` y la mueve el analista cuando haya curvas.
5. El hilo cuesta tiempo de autor por tema (no cuesta render). Por eso `sin_hilo` está permitido.
6. «Te digo…» (la promesa de Perseverance) podría volverse muletilla. La huella `promesa` lo vigila.

## Qué debería mirar Pablo para dar o negar el OK
1. Ver completos `muestras/perseverance-oxigeno-cuentas-720x1280-60.mp4` (Stick) y `muestras/pulpo-corazones-cuentas-720x1280-60.mp4` (Inside Out) al lado de los de hoy del paquete. Preguntas para cada uno: ¿a los 6 s sé qué me llevo?, ¿entre 16 y 21 s hay algo que tira?, ¿se paga entero?, ¿el final engancha con el principio?
2. ¿El hilo (burbuja / gota) carga información o se siente decoración?
3. El tono de las promesas («Te digo cuánto hizo, y para qué lo quieren» / «Y uno se apaga justo cuando más lo necesita»).
4. Aprobar o cambiar el experimento (`EXPERIMENTO.md`): 20 días, Instagram como red principal, pares por slot.
5. La opción de CTA.

Fuentes de los datos nuevos de Perseverance (800 °C, tamaño de tostadora, 12 g/h = doble de la meta, 122 g ≈ perro pequeño 10 h, 25 t contra ~1 t) en `guiones/nuevo/perseverance-oxigeno.json`. El pulpo usa los mismos datos y fuentes del video-02. Nada de esto está publicado ni programado.
