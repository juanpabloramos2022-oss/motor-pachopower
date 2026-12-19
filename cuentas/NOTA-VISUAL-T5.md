# Tanda 5 — motor visual v5 (gráfica + animación) · nota de decisiones

Rama de sombra `claude/lucid-clarke-sx9vxa` (desde 9956e14). v5 se activa por módulo con `mundo.v === 5`; los módulos viejos no cambian (md5 de las hojas de gardner-sin-dormir, punto-ciego y perseverance-oxigeno-cuentas: **idéntico a la base** tras todos los cambios).

## Diagnóstico
Héroe tinta oscuro y pequeño sobre fondo oscuro (contraste 1,15 en Gardner), tercio inferior vacío, hilo tapando el subtítulo de arriba (Gardner viejo: L04/06/08/10/12), cajas de héroe gigantes en el script (la puerta no era verificable), parpadeo metrónomo, props que aparecen sin entrada/salida, cámara sin historia, sin sombra de contacto ni luz propia, sin portada.

## Qué hace v5
- **Composición:** héroe en el primer tercio (x≈330), dato a la derecha; al arrancar FALLA si héroe∩subtítulo, dato∩héroe >15 % o héroe/dato tocan `UI_ZONES`. Caja real del héroe (0,38×1,2 de su alto) en el script.
- **Cámara:** encuadre por zona de subtítulo (suelo de pantalla 1400 arriba / 1170 abajo) + empuje lento por historia (payoff/premio 3 +3,5 %, premio 2 +2 %, resto +1,2 %, primer/último plano 0 → costura limpia).
- **Luz:** charco de luz del héroe, sombra de contacto, grade con atmósfera. **Fondo vivo:** `paralaje.js` (capas con bruma), piso en perspectiva, ciclos exactos `S.cic`.
- **Props/transiciones:** entran subiendo 40→0 px con rebote y salen bajando; `fijos` pasa sin fundirse consigo mismo entre planos.
- **Hilo:** estela de 3 copias, aplastamiento único al aterrizar (0,18 s), sombra en el suelo.
- **Actuación:** anticipación continua, cuerpo 0,42 s y brazos con sobrepaso, ojos antes, parpadeo ligado al pensamiento (kw+0,05 y mitad de planos largos; la piel Inside Out parpadea internamente y no se puede controlar). Si el ancla del héroe cambia entre planos (cama → piso) la pose cambia al entrar el plano (`kwPose`), no en la palabra clave (arreglo de un hallazgo: en L14 el héroe seguía tumbado fuera de cuadro 1,5 s).
- **Subtítulos:** estilo del canal intacto; solo sombra suave y `captionFits()`.
- **Portada:** `portada.mjs <id>` → fotograma limpio, recorte 3:4 y miniatura 120×160; FALLA con spoiler, héroe fuera del 3:4 o contraste bajo.
- **Medición (`medir.mjs`):** contraste por píxel p75 en la máscara del héroe (≥4,5 Stick / ≥3,0 IO), cuadrícula (eje largo del héroe ≥35 % de 1440 dentro de y 240–1680), héroe congelado, cambio real con cámara fija ≥2 %. `--mundo claro|oscuro` para la heurística de identidad.

## A/B con el mismo guion (texto y marcas idénticos: `cuentas marcas` v5 = original)
| | contraste mín | cuadrícula (alto héroe) | cambio real mín | micropausas |
|---|---|---|---|---|
| Gardner viejo | 1,15 | 52,8 % (caja gigante, no real) | 0,012 | 0 |
| Gardner v5 | 12,4 | 44 % (caja real) | 0,023 | 0 |
| Punto ciego viejo | 4,8 | 52,8 % (idem) | 0,027 | 0 |
| Punto ciego v5 | 4,74 | 57,4 % | 0,034 | 0 |
Liviano y master v5: micropausas 0, saltos del motor 0, costura 0,39 (Gardner) / 0,76 (punto ciego) en el motor. Gardner v5: `puerta-esquema` PASS (el viejo FALLA por el hilo sobre el subtítulo). Hojas: `muestras/<id>-hoja-mp4.jpg`; portadas `-portada*.jpg`.

## Coste medido (4 vCPU, sin GPU)
Liviano 720×1280@60 ≈ 53–58 s de pared por video (~52 s de video), memoria total del sistema ≤ 2,6 GB. Master 1080×1920@60 ≈ 93 s, ≤ 2,85 GB (2 workers). `medir` ≈ 56 s. (RSS por proceso no medido: no hay `/usr/bin/time`; es el máximo del sistema.)

## Descartes
Bajar umbrales; tocar `cuentas.mjs`/texto de guiones/viejos `escenas-*.js`; destellos de pantalla completa; zoom pulsante; cambiar el lado del héroe; Paper Atlas. Piso cálido de madera en Gardner v5: la heurística de piel de la puerta (Kovac) lo marca en el héroe (4–5 %) → piso azul-gris; cuadro de pared naranja → verde azulado.

## Desviaciones del plan
Caja del héroe 0,38/1,2 (no 0,45/1,12); suelo superior 1400 (no 1360); `paralaje.js` aparte; lean +1,3° (con respiración 2,5° máx); la cuadrícula usa el eje largo para el héroe tumbado.

## Para Pablo (REVIEW)
- Chunks de subtítulo con fit < 0,82 en los guiones migrados (texto no tocado): Gardner mín 0,543; punto ciego mín 0,495.
- La rama remota no existía; la local vieja era ancestro de 9956e14 (avance directo).
- **Muestras nuevas NO hechas** (Sullivan «siete rayos», Inside Out «más alto por la mañana»): regla del plan = parar sin fuente primaria. Sullivan: 7 rayos 1942–1977 lo sostiene Guinness, no encontré NPS; NWS (mito del mismo sitio) y NWS/CDC (≈90 % sobrevive) sí. Inside Out sin investigar. Falta tu OK para «según Guinness» o tema alterno.

## No probado
Puerta real `puerta-entrega.py` (corre Muse); VOZ-3 real (voz guía espeak-ng/mbrola solo para tiempos); master con 1 worker y en la VM de 7,8 GiB; identidad queda en ALERTA heurístico.

## Muestras nuevas (tanda 5b) — liviano 720×1280@60, sin master
| | Sullivan (Stick) | Más alto por la mañana (Inside Out) |
|---|---|---|
| `cuentas check` | REVIEW (sin FAIL; avisos de ritmo) | REVIEW |
| fit de subtítulo mín (sin `--fit-review`) | 0,972 | 0,971 |
| `puerta-esquema` / `portada` | PASS / PASS (contraste 10,3) | PASS / PASS (5,36) |
| `medir` (MP4 + motor) | OK: 0 micropausas, 0 saltos, costura 0,20, contraste 8,95, cuadrícula 57,5 %, cambio real 0,0216 | OK: 0 micropausas, 0 saltos, costura 0,76, contraste 4,92 (≥3), cuadrícula 57,4 %, cambio real 0,0263 |
| liviano (pared / memoria sistema) | 72 s / 2,55 GB | 69 s / 2,57 GB |
Fuentes y lo que NO se afirma: `muestras/<id>-fuentes.md`. Sullivan: «según Guinness», sin NPS; mito y 90 % citados a NWS/CDC. Inside Out: la cifra sale de Tyrrell, Reilly & Troup **1985** (Spine; leído vía resúmenes), no de «Reilly 1984»; ingravidez = inmersión seca de 3 días (Treffel 2016), no astronautas.
Hallazgos al medir: (1) el tween del estado del hilo colgaba del kw del plano y se reiniciaba al cruzar de plano (salto Δ3,3) → ahora cuelga del kw donde el estado entró (`kwDe`); (2) el brillo del estado «gota» no seguía el alfa del cruce (salto) → alfa aplicado; (3) costura del bucle: L16 debe tener el mismo `cap` y props que L01 (Sullivan tenía sol en L16 → Δ20,8).
No probado: puerta real de Muse, VOZ-3, master de estas dos, memoria por proceso. La línea «Trabajaba al aire libre, justo donde caen los rayos» es inferencia, no dato: REVIEW de Pablo.
