# Guionista que aprende de retención (Frente 3)

Python 3, solo librería estándar, determinista (mismo input = mismos bytes; el azar solo
con semilla fija). Importa `../afinamiento/engine.py` sin modificarlo. No publica, no
programa y no promueve reglas: propone, y `engine.rule_transition` decide.

## Diseño (5 piezas)
| Archivo | Qué hace |
|---|---|
| `rasgos.py` | Esquema `RASGOS_VERSION` de 18 rasgos por video desde `script.json` (+ `data/lines.json` y `words.json` si existen). Sin `lines.json` los tiempos se estiman (tasa 2,6 pal/s o duración real, repartida por sílabas TTS) y se marca `estimado: True`. `rol` por línea (gancho, contexto, micro_payoff, regancho, payoff, callback, cierre): el declarado manda; si falta, se infiere y queda `inferido: True`. `para_registro()` entrega los nombres de `engine.DIALOGUE_FEATURES` y no pisa un `tipo_gancho` puesto a mano. |
| `curva.py` | Con curva por segundo: pérdida en puntos y riesgo h = −d ln R/dt por frase. Fuga = riesgo > 2× la mediana del propio video; el gancho va aparte, porque esa caída es de deslizar. Agrega por rol contando cada video una vez. Si solo hay proxy, `zona_proxy` dice qué frase suena en el segundo promedio y marca la honestidad: nunca fabrica una curva. |
| `aprende.py` | Rasgo binario → resultado por VIDEO = ln(% visto / mediana de su régimen) con `engine.base_para` → control en la misma red y semana ISO → `engine._por_video` → prueba de signo (`engine.binom_cola`) + posterior Beta(5,5) + Holm sobre todos los rasgos evaluados. Para ser candidata hace falta: n ≥ 8, p_Holm ≤ α, ganar en ≥2 redes, no ser solo-proxy (al motor solo van los videos que tienen curva) y no tener confusión con mundo/formato/slot/motor/banda (prueba de permutación). Sin `mirada` declarada es **monitoreo** y no promueve. |
| `experimentos.py` | Experimento de UNA variable: máx 1 experimental/día dentro de la cuota «explorar», cuadrado latino de slots, IG 16:30 Trial fuera del análisis, constantes que el guion mantiene, `n_min` sacado de la simulación y una sola mirada a T+72 h del video n_min. La salida va a `experimentos_activos` y al bloque `experimento` de `validate_record`, más un checklist diario. |
| `linter_guion.py` | FAIL = reglas de Pablo (anomalía en las 4 primeras palabras, fórmulas prohibidas, frases de 4–10 palabras con tope 11, bucle «ahora ya sabes que...»). ALERTA = hipótesis (micro-payoff <15 s, re-gancho 15–25 s, payoff ≥55/65 %, escalera ≤15 s, callback, contexto ≤2, presupuesto 60 s, constantes del experimento). Las alertas nunca bloquean. |

`simulacion.py` genera `resultados-simulacion.json`. `demo_dia1.py` genera `demo-dia1.json`.
`dia1/*.script.json` son reconstrucciones declaradas de los 3 guiones del 17-dic y del piloto.

## Uso
```
python3 -I guionista/linter_guion.py proyecto/script.json          # busca data/lines.json solo
python3 -I guionista/rasgos.py proyecto/script.json [--duracion 61.3]
python3 -I guionista/aprende.py registros.json rasgos.json --estado afinamiento/estado-afinamiento.json [--mirada 1/1]
python3 -I guionista/experimentos.py disenar --variable micro_payoff_temprano --desde 2026-12-21 --checklist 2026-12-22
python3 -I guionista/simulacion.py        # ~3 min; reescribe resultados-simulacion.json (bytes idénticos)
python3 -I guionista/demo_dia1.py
python3 -I guionista/tests/test_guionista.py   # o: python3 -m pytest guionista/tests
```
La línea 1 puede declarar `"anomalia": "abuelo dinosaurio"`, que es una subcadena del texto. Si no la declara, se buscan cifras o palabras de rareza; si no hay ninguna, L01 da FAIL (fail-closed).

## Evidencia (resultados-simulacion.json, semilla 20261218)
- Nula, 30 videos × 10 rasgos, 2000 temporadas, una mirada: falso positivo por rasgo **0,71 %**, familiar con Holm **6,95 %** (IC95 5,9–8,2). Si se le mandaran los 10 rasgos al motor solo, sin Holm ni compuertas: **40,4 %**.
- Mirando cada día con α completo: **20,8 %**. Por eso el modo por defecto es monitoreo (0 %) y las miradas se planifican con α/K (Bonferroni: **6,4 %**).
- Potencia de un experimento de una variable con +15 % real (1 exp + 2 controles/día): n=8 **21,8 %**, 12 **38,0 %**, 20 **47,1 %**, 30 **55,6 %**, 45 70,5 %, 60 **82,5 %** (n_min), 90 94,3 %. Falso positivo del diseño en la nula: 0,8–2,8 %. Con +30 %: n=12 79,6 %, n=20 91,6 %.
- Sensibilidad: con σ de video 0,30 en lugar de 0,20, la potencia en n=60 baja a 59 %. Observacional (30 videos, 10 rasgos, uno con +15 %): 9,9 %.
- Demo día 1: **n insuficiente, nada se promueve** (0 registros en ventana 24 h). El linter y la zona proxy coinciden con el diagnóstico de retención (payoff tardío en Lewisuchus y rata topo). La estimación de tiempos se equivoca entre 0,01 y 1,48 s frente a los segundos anotados.
- Tests: 26/26 (runner propio y pytest). 11 mutantes (sin Holm, Trial mezclado, proxy promueve, conteo por publicación, faltante→0, proxy que fabrica curva, sin monitoreo, prohibidas como alerta, sin confusión, cuadrado latino roto, proxy al motor): los 11 detectados.

## Coste medido (esta VM, 1 hilo)
rasgos 1,2 ms/guion · linter 1,5 ms (CLI completo 55–66 ms con arranque) · curva 0,06 ms/video ·
aprende 30 videos × 2 redes × 10 rasgos 39 ms (4 redes 118 ms) · experimento + plan 0,2 ms ·
suite de tests 2,3 s · simulación completa 3 min 7 s.

## Riesgos
- **Potencia real baja:** detectar +15 % pide unos 60 videos experimentales (unos 60 días a 1 por día). Con 8–30 videos, un «no promovida» no prueba que el rasgo no sirva. Para efectos de +30 % alcanza con n≈20.
- **Coste del control:** durante el experimento, 2 de cada 3 videos NO aplican la variable. Es una decisión de Pablo. La alternativa es invertir los brazos (la mayoría con la variable), pero ese diseño necesita su propia simulación.
- **Ruido supuesto:** σ_video 0,20 y σ_red 0,10 no están medidos (n=2). Hay que volver a correr la simulación cuando haya ≥30 videos con curva.
- **Heurísticas:** los roles y la anomalía inferidos se equivocan. Ejemplos: «tres dimensiones» está excluido a mano, y una cifra de fecha cuenta como contexto. Declarar `rol` y `anomalia` los fija.
- **Tiempos estimados:** el error llega a unos 1,5 s, así que la zona proxy puede caer una frase al lado. La demo lo marca con `ambigua_con_frase`. `words.json` de build_audio reparte por longitud: tampoco es alineación forzada.

## Defectos observados en engine.py (no se tocaron)
1. La `n` de la base cuenta registros que no tienen la métrica. Ejemplo: 8 registros y solo 1 con % visto dan una base «provisional» con mediana de 1 valor, y el video sale «rojo». aprende lo esquiva calculando la base solo con los registros que tienen el dato.
2. `evidencia_con_control` agrupa solo por red × semana ISO, así que mezcla Trial con feed, slots y bandas, y compara la métrica cruda. Hay una prueba concreta: un control Trial invierte el «ganó».
3. `rule_transition` no corrige ni por miradas repetidas ni por varios rasgos a la vez. Si se le mandan 10 rasgos nulos en una sola mirada, el falso positivo familiar es 40,4 %. Si se mira cada día con α completo, aun con Holm, es 20,8 %.
4. Hay un texto desfasado: README, estado (`promueve_con`) y el skill dicen «≥6 aplicaciones, ≥4 ganan», pero el código usa n ≥ 8 y p ≤ 0,10.

## Orden de adopción (en sombra, con OK de Pablo)
1. `linter_guion.py` en el paso de guion: solo FAIL de reglas ya vigentes y cero riesgo.
2. `rasgos.py` + `para_registro` en cada registro del analista. Exigir `data/lines.json` real.
3. `curva.py` el día que YouTube Studio entregue curva. Mientras tanto, solo `zona_proxy`.
4. `aprende.py` en monitoreo dentro del reporte 21:50, sin promover.
5. `experimentos.py`: el primer experimento solo con OK explícito de Pablo sobre n_min y el coste del control. La decisión se toma con `--mirada 1/1` a T+72 h del video n_min.
