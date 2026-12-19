# Tanda 4 — motor visual reutilizable + diálogo medido (rama de sombra)

Estado: **pendiente puerta Muse** (`puerta-entrega.py` no existe en este entorno; no se declara PASS de la puerta). Voz = guía declarada, no VOZ-3: hay que re-verificar con `check --voz` cuando Muse ponga los wav.

## Qué cambió
- `core/hilo.js`: el hilo como pieza declarativa (estados → posición/radio/forma). Viaja en arco desde la palabra clave, estira solo el objeto, deriva lenta con ciclo exacto. `checkHilo`.
- `core/heroe.js`: el protagonista actúa la frase (`hace` + `emocion`), mezcla 0,5 s desde la pose previa, mirada al hilo. Stick = `stickPose` (cabeza tinta); Inside Out = `insideOutPose` (rayos X). Nunca se escala (anti-pulso).
- `main.js`: camino `mundo` (props cruzados 0,35 s, cámara anticipada 0,25 s + deriva, motas ambiente). **Camino viejo intacto**: hoja de Perseverance con el código viejo vs el nuevo, mismo timing → diferencia 0,0.
- `cuentas.mjs` sección «6 · diálogo» (FAIL: caps no verbatim, promesa fuera de frases 1–2, sin clave / clave sin 0,6 s de lectura, hueco >600 ms, frase sin cambio declarado; REVIEW: sílabas/s, metrónomo, variación, pausa pre-payoff 250–500 ms, dígitos sin tts, subtítulo >22 c/s) + `ritmo` en marcas. `preparar.mjs`: tiempos por sílaba y `--words`.
- `medir.mjs`: micropausa en el MP4 real, saltos/costura/micropausa en el motor sin subtítulo, cambio por frase, identidad (heurística).
- Muestras: Stick «Randy Gardner» (`gardner-sin-dormir`) e Inside Out «tu punto ciego» (`punto-ciego`).

## Evidencia (liviano 720×1280@60, voz guía)
| | Gardner | Punto ciego | Tanda 3 (antes) |
|---|---|---|---|
| cuentas | PASS (52,1 s) | REVIEW (51,2 s) | FAIL solo por «sin cambio declarado» (Perseverance L02,L11,L14; Pulpo L02,L08,L11,L14) |
| micropausas MP4 ≥0,25 s | 0 | 0 | Perseverance 26 · Pulpo 0 |
| saltos / micropausas motor | 0 / 0 | 0 / 0 | n/a |
| costura del bucle (Δ, máx 3,0) | 0,25 | 0,55 | MP4 con subtítulo: 6,79 / 8,72 |
| cambio mínimo por frase | 3,7 % | 8,4 % | — |
| identidad MP4 | ALERTA, 0 fallos | ALERTA, 0 fallos | — |
| veto subtítulos / consola | OK / 0 errores | OK / 0 errores | — |
Hojas de fotogramas del MP4 real miradas a ojo (mitad de cada frase + costura): identidad correcta, una capa de subtítulo, no tapa héroe/hilo/dato, el bucle cuadra. Masters 1080×1920@60 renderizados y medidos (micropausas 0), no se commitean por peso.

## Coste medido (este contenedor: 4 vCPU, sin GPU, 15 GiB; hay que re-medir en la VM de Muse, 7,8 GiB)
| paso | tiempo pared |
|---|---|
| preparar | ≈7 s · hoja ≈1,4 s · medir ≈45 s |
| liviano 720@60, 2 workers | Gardner 47,3 s · Punto ciego 51,3 s (RSS máx 224 MB) |
| master 1080×1920@60, 2 workers | Gardner 85,0 s (15,5 MB) · Punto ciego 94,5 s (17,1 MB) (RSS máx 359 MB) |
No se midió master con 1 worker.

## Descartes
- Alineación forzada (whisper/aeneas): dependencia nueva sin OK → se usan sílabas o `--words` de Muse.
- Migrar Perseverance/Pulpo a `hilo.js`: ya pasaron; «no reescribas módulos que pasan». Siguen fallando en la sección nueva solo por no declarar `hace/cambio` (no se editaron).
- Actuar escalando a un héroe animal: roza el anti-pulso.
- Paper Atlas/Map Shorts: ningún lugar nombrado. Cierre/CTA: no se toca por la prueba 19–25 dic.

## Hipótesis (no regla)
«Ritmo y pausas medidos en cuentas predicen retención». Se promovería con ≥30 videos con curva IG, Spearman ρ≥0,4 con IC90 que excluya 0 **y** caídas ≥1,5× en ±1 s de frases REVIEW. Hasta entonces solo se registra en `marcas.json`.

## Datos y límites (lo no probado)
- Fuentes (WebSearch; WebFetch bloqueado por red): Gulevich/Dement/Johnson 1966 (264 h, sueño de recuperación), NPR 2024, Porkka-Heiskanen 1997 (adenosina, en gatos), Mariotte 1660s, Komatsu 2006. Fuera del guion por no verificar: alucinaciones/microsueños, pinball, tamaño angular exacto del punto ciego (dice «unos quince grados»).
- «El cerebro no cobró todo» (payoff Gardner) es lectura del paper (etapa 4 no mayor que tras 100 h), no cita textual.
- Punto ciego queda en REVIEW: metrónomo L12–L13, variación de duraciones 0,13 <0,15; dura 51,2 s (<52 s del experimento A/B).
- Identidad en ALERTA: la heurística no verifica héroe tumbado (Gardner L12/L13) ni «2/3 muestras» (L14); el registro fiable y la firma de subtítulo/frame 0 los corre la puerta de Muse.
- Tiempos con voz guía (±0,36 s/frase): re-verificar sincronía, ritmo y puerta con VOZ-3 real.
