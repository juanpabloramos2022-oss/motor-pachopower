# Fábrica de series (Frente 6) — Ahora ya lo sabes

Propone series; no produce, no programa, no publica. **Nada sale sin OK exacto de Pablo.**
Python 3 solo librería estándar, determinista (mismo input = mismos bytes; verificado por MD5).
Importa `../afinamiento/engine.py` en solo lectura (sin escribir `.pyc` allí).

## Diseño
- **Ficha**: promesa de una frase sin frecuencia (veto «cada día», «diario», «todos los lunes»…), estilo fijo
  (Inside Out base; Stick Story opcional ≤3), mundo y regla de la serie.
- **Arco (~7)**: ep1 = semilla publicada. Búsqueda en haz (600) con desempate sembrado (sha256); exhaustiva si el
  espacio es pequeño; además se **certifica** con ramificación y acotación exacta (demo: el haz alcanza el óptimo 1,5).
  Duras: vecinos difieren en ≥3 de 5 ejes (familia de regla, escala, estilo, tipo de gancho, arco), arco nunca
  repetido seguido, ningún valor >3 en 7 (el estilo base está exento: 2 estilos no pueden repartir 7 en ≤3),
  pico de intensidad en ep4–5, final en el tercil superior, Stick Story nunca en escala planeta/cartográfica ni
  corte subterráneo, protagonista único. Sin fuente primaria = `PENDIENTE_VERIFICAR`, no producible.
  Fuente válida = dict {referencia, tipo primario, verificado_por, fecha_verificacion}; un texto no cuenta.
- **Callback sin secuestro**: solo hacia atrás, en eps 3/5/7 (opcional, no en todos), 1 frase, zona re-gancho,
  nunca primeras 4 palabras ni payoff, condicionado a que el episodio citado esté publicado. Enlace al siguiente
  fuera del guion (comentario fijado/descripción) y solo cuando ese episodio ya está publicado.
- **`check_secuestro(guion)`**: FAIL por «parte 2», «en el próximo», «mañana te cuento», «sígueme para saber»,
  «continuará», «no te lo voy a decir», «te lo cuento después», «si llegamos a mil likes», callback a episodio
  futuro/no publicado (por número, por metadatos o nombrando al protagonista futuro), sin payoff, final sin
  «ahora ya sabes que...» o completado, primera línea que no completa el bucle. Resiste tildes, mayúsculas,
  puntuación, letras espaciadas, silabeo con guiones, leet, letras repetidas, homoglifos cirílicos, invisibles.
- **Nacimiento** (vía `engine.analyze` → `agregar_por_video`): `hit_confirmado_72h` **y** hit sostenido a 72 h en
  ≥2 redes que lo dieron (corrige un defecto del engine), completitud del engine, retención no roja y ≥3
  candidatos verificados; o `--orden-pablo` (cuenta como «apuesta»). Si no: `candidata_en_observacion`
  (o `archivada` si a 72 h es flop/débil/falso hit).
- **Muerte/pausa** (veredicto del engine a T+72 h por episodio): 2 débiles seguidos (flop cuenta como ≥débil) o
  1 flop con retención roja → pausa; roja en 2 de los últimos 3 → pausa; 3 caídas seguidas del índice → el
  próximo es el último (completo); máx 7; temporada 2 solo si mediana del índice ≥1,3.
- **Calendario**: exhaustivo; 2–3 días, 1 por día (contando otras series), ≤6 de 21 por semana ISO y por
  ventana de 7 días, rota los 3 slots (también respecto a la semilla), pico y final fuera de 16:30, ≤⌈m/3⌉ en
  16:30, nunca domingo 16:30 (repetidor). **Trial IG 16:30**: el episodio que cae ahí sale en IG como Trial
  (ley de Pablo); vale porque cada episodio paga solo, y el engine lo compara solo contra régimen trial.
  Reporta cupos de `engine.MIX` consumidos.
- **Hoja de producción**: fija voz 3, subtítulo verbatim, cierre/bucle, identidad, mundo; rota estilo de
  subtítulo y hold visual (sin repetir consecutivo), escala de frame 0, tipo de gancho, arco. Anti-plantilla:
  Jaccard de las 4 primeras palabras del gancho ≤0,5, mismo prefijo ≤2, similitud de guion (shingles de 3
  tokens, sin la línea de cierre) ≥0,78 veto / ≥0,72 alerta.

## Uso
```
python3 series/fabrica.py plan series/candidatos/animales-que-rompen-una-regla.json \
    --registros afinamiento/registros-semilla-2026-12-17.json --hoy 2026-12-18 [--orden-pablo]
python3 series/fabrica.py secuestro guion.txt --episodio 3 --publicados 1,2   # exit 1 = FAIL
python3 series/fabrica.py bench
python3 -I series/tests/test_series.py      # o: python3 -m pytest series/tests
```
Salida: `series/plan-<id>.json` + `series/plan-<id>.md`. Guion: líneas con `[rol]` opcional
(`[payoff]`, `[callback_atras]`), o JSON `{"lineas": [{texto, rol}], "callback_atras": {episodio, texto}}`.

## Demo (hoy, 2026-12-18)
Nacimiento **NO**: la semilla solo tiene lecturas tempranas (2,5–9,1 h), sin 24 h ni 72 h, régimen incompleto
y base n=0. Hallazgo: la rata topo salió el día 1, así que por F01 su base será n=0 **para siempre** y el
engine nunca podrá declararla hit; vías reales: orden de Pablo, o un video posterior del mismo mundo que sea hit
confirmado. Arco de 7 (rata topo, pulpo, ornitorrinco, tardígrado, medusa Turritopsis, rana de bosque, camarón
mantis; reserva: ajolote). **Ningún episodio producible**: todos `PENDIENTE_VERIFICAR`. Calendario hipotético
21–31 dic (ninguno programado).

## Coste medido (este contenedor)
Plan completo 1,6 s (haz 0,5 s + certificado exacto 1,1 s); `check_secuestro` 0,66 ms por guion; tests 25/25
en ~12 s; fuzz 300 entradas degeneradas sin fallos.

## Riesgos
- Validador por patrones: un secuestro redactado con palabras nuevas puede pasar; «parte 2» literal en otro
  sentido da falso positivo (conservador). El auditor ciego sigue siendo la puerta final.
- Intensidad estimada = hipótesis del guionista; la curva ordena, no predice.
- Retraso de una entrega: con separación 2–3 días, el T+72 h del episodio anterior nunca está listo para el
  paquete del siguiente; la pausa actúa con un episodio de retraso (decide con el ep k−2).
- El techo 70/30 se garantiza para las series registradas en `ocupados_otras_series`; el resto del calendario
  lo cuadra el estratega.
- Una serie por orden de Pablo consume todos los cupos «apuesta» de la fase aprendizaje en la semana 52.

## Orden de adopción
1. `check_secuestro` dentro del validador antes del paquete (bajo riesgo, inmediato).
2. Registros con régimen completo (tipo_publicacion, motor_version) para que el engine pueda juzgar.
3. Fact-check de los candidatos (fuente primaria como dict) — sin esto no hay episodio producible.
4. Decisión de Pablo: orden explícita para la serie o esperar un hit confirmado del mundo.
5. `evaluar_salud` a T+72 h de cada episodio en el analista 21:30; calendario y hojas en el paquete de la mañana.
