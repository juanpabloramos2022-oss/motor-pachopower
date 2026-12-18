---
name: faceless-shorts-pacho
description: Videos del canal Ahora ya lo sabes en el estándar Faceless aprobado por pablo (2026-12-15/16): solo Inside Out, Paper Atlas, Stick Story y Map Shorts para lugares, con voz 3 frase por frase, subtítulo verbatim en una capa y bucle «ahora ya sabes que...». Usar cuando pablo pida un faceless short, un map short o un video del canal.
---

# Faceless Shorts — skill de pacho

Flujo: tema verificado → guion con `dialogo-atrapador` → un estilo aprobado según el tema → voz 3 frase por frase → cada frase con su escena/cambio visible → render 9:16 → entrega verificada por fotogramas y mezcla final.

## Estilos (solo estos)
**Predeterminados (elección de pablo 2026-12-16): Inside Out y Stick Story.** Paper Atlas y Map Shorts siguen aprobados pero NO predeterminados: solo cuando el tema lo pida o pablo lo diga.
1. **Inside Out** (predeterminado) — explicador 2D plano tipo rayos X (cuerpo/objetos por dentro).
2. **Stick Story** (predeterminado) — figura de palitos plana original; nunca temas de escala cartográfica ni corte subterráneo.
3. **Paper Atlas** (aprobado, no predeterminado) — historia en papel recortado con mapas.
4. **Map Shorts** (aprobado, no predeterminado) — lugares: mapa animado, cámara que baja como dron hasta el punto exacto. Lugar nombrado = Map Shorts.

Descartados prohibidos, no usar ni ofrecer: Deep Dive, Night File, Tall Tale 3D, Stickman, KazChart, lemo-opuscar, y como estilos del canal Datos Neón, Sujeto de Prueba y Multi-estilo LumReels. Ricks/motion-educator solo ultra alta calidad, nunca motor por defecto ni de cron. Solo cambian con veredicto nuevo explícito de pablo.

## Reglas
- Guion con `dialogo-atrapador` antes de producir: anomalía en las primeras 4 palabras, prohibido «¿Sabías que?», frase de 4-10 palabras, payoff tarde. Datos verificados con fuente antes de producir.
- Voz 3 frase por frase, ID exacto `VOZ-3`. Prohibidas como narración del canal: voz default, Kokoro, ElevenLabs, Marcela y grabación de pablo.
- Subtítulo verbatim contra `display_text`, una sola capa por beat, anti-spoiler; rota karaoke/pop/versus/marcador según el video. Sin rótulo que repita el subtítulo.
- Una frase = una escena o cambio visible; estímulo nuevo cada 2,5-5 s; nada de carita flotante ni plantilla repetida entre videos.
- Cierre único, que es el bucle: payoff/callback y luego la frase incompleta «ahora ya sabes que...» que la primera línea completa al reiniciar. Sin «ahora ya lo sabes» completo más gancho repetido, sin doble cierre.
- Verificar fotogramas con ojo propio y la mezcla final antes de entregar. Prueba liviana ~720p, master 1080x1920@30 para subir. Nada se publica sin palabra exacta de pablo.

## Bucle, serie, calendario e ideas (2026-12-16, orden pablo)
- **Bucle obligatorio (corrección pablo 2026-12-17):** la última frase queda INCOMPLETA y la primera línea del video la completa gramaticalmente al reiniciar, sin repetir contenido. Forma del canal: final «ahora ya sabes que...» → principio «<primera línea completa>» (ej.: «ahora ya sabes que...» + «El abuelo dinosaurio medía apenas un metro de largo.»). PROHIBIDO el microgancho que repite la idea del gancho tras el cierre (mal: «ahora ya lo sabes. Y medía solo un metro...» + principio que vuelve a decir lo mismo). Último fotograma conecta visualmente con el primero (misma composición del frame 0). Cero despedida, cero pantalla muerta. Orden final: payoff/callback → «ahora ya sabes que...» (frase incompleta, una sola línea).
- Serie 70/30: 70% individuales completos, 30% serie completa, 0% respuesta secuestrada en parte 1/2.
- Calendario: 3 diarios 12:30/16:30/19:00 Bogotá en las 4 redes, un solo OK de mañana programa todo y sin OK no se publica, rotando Inside Out/Stick; Instagram 16:30 es Trial Reel desde 2026-12-18 (reel normal en el mismo slot si no es elegible); sin cascada, jitter ni días de 2, y recalibración el día 21 (2027-01-06) con analytics reales, nada cambia antes sin palabra de pablo. Noticia caliente verificada desplaza evergreen. Nunca prometer frecuencia.
- Temas del banco `~/workspace/ahora-ya-lo-sabes/banco-ideas-60s-2026-12-16.md`; caza-noticias diario fuente primaria, máx 5 fichas.

## Monetización (2026-12-16)
Nicho único curiosidades verificadas, protagonista persona/animal/cuerpo primero, firma consistente, horarios 12:30/16:30/19:00 Bogotá con Trial Reel IG 16:30 desde 2026-12-18 y recalibración día 21 (2027-01-06), hit>=3x mediana remake, flop<0.5x matar. Ver ~/workspace/ahora-ya-lo-sabes/monetizacion-objetivos-2026-12-16.md

## Nueva calidad visual bajo regla (aprobada por pablo 2026-12-17 10:34)
Piloto v2 aprobado = **pachopower** 😎 (nombre de pablo 2026-12-17; capa visual propia sobre Faceless, obligatorio desde 2026-12-18; 2026-12-17 exento) = calidad POR DEFECTO de toda producción futura, no opt-in: 7 mejoras + parpadeo siempre que la escena las admita (luz/atmósfera, sombra de contacto+suelo, parallax+fondo blur, actuación squash/anticipación + `blink(t,seed)`, boca visema por amplitud voz 3, transiciones con forma+morph, grano+color de canal). Kit: `~/workspace/ahora-ya-lo-sabes/kit-visual/`. REGLA ANTI-PULSO: nunca aplicar el pulso de un elemento (latido/vibración) al cuerpo entero del personaje; pulso solo en el elemento y su glow, héroe con respiración lenta independiente. Verificación por fotogramas obligatoria (hoja + ráfaga en picos) antes de entregar. Pieza que se ve mal en una escena se apaga solo ahí, con motivo anotado. Bucle sin transición en la costura.

## Subtítulos que nunca tapan la acción (orden de pablo 2026-12-17, desde 2026-12-18)
Ningún subtítulo tapa personaje, cara, objeto protagonista ni dato visual. Cada escena declara
`hero:{x,y,w,h}` (o `heroes`/`dataBox`) y opcional `capZone:'top'|'bottom'|'auto'`; la pieza
`kit-visual/caption-zone.js` elige: acción abajo → subtítulo arriba, acción arriba → abajo,
ambas libres → alterna en el mismo video, viaje suave 0,28 s, centro x=470 ancho máx 800
(nunca el rail de botones ni la descripción). Veto antes de renderizar:
`node tools/check-captions.mjs script.json` — solape con protagonista/dato/UI = FAIL, se
recompone la escena. Detalle y prueba en `~/workspace/ahora-ya-lo-sabes/kit-visual/README.md`.

## Anti-plantilla ejecutable (Neón 2026-12-17, orden pablo; no pisa diálogo-atrapador ni bucle)
Generar más, publicar los mejores: lo extra va a borradores, ganchos variantes y reserva (2 aprobados); salen 3/día 12:30/16:30/19:00 Bogotá en 4 redes, un solo OK de mañana = Metricool programa todo sin tarjetas, sin OK no publica. Antes del paquete 08:30-09:00 cada video pasa el validador `~/workspace/ahora-ya-lo-sabes/validador/` (guion/visual/audio/metadatos/publicación): PASS entra, REVIEW (1 alerta) lo revisa verificador ciego con motivo, BLOCK (veto o 3 alertas) no llega a pablo, PAUSE congela esa red (circuit breaker en MANUAL-EQUIPO-UNICO). Human signoff = OK de pablo.
- **Arcos rotan:** declarar arco por guion (paradoja/versus/escala/error→arreglo/POV/ranking/qué pasaría si); mismo arco máx. 1 seguido y ≤40% de últimos 10. Repite la firma (voz 3, pachopower desde 18-dic, subtítulo verbatim 1 capa veto arriba/abajo, bucle/cierre); rota arco, gancho, Frame 0, mundo. Inside Out/Stick predeterminados.
- **Hook:** primeras 4 palabras no repetidas en 14 días; arranque parecido = reescribir la anomalía.
- **Guion:** similitud vs últimos ~40 ≥0,78 veto, ≥0,72 alerta; hit rehecho solo con gancho+arco nuevos.
- **Claims:** ≥1 verificable con fuente primaria en ficha/script.json; relleno ≤15%; sin fuente no se produce.
- **Visual/audio:** cambio ≤3,5 s, estático ≤4,5 s, cero slideshow, assets con origen/licencia anotados, BGM rotado (1 seguido máx., ≤3/20), master 1080x1920@30 limpio sin watermark ajeno, divulgación IA.
- **Metadatos únicos por red:** título similitud ≤0,70, prefijo repetido máx. 2, descripción ≤0,75, hashtags 3-5 por red, promesa cumplida sin spoiler.
- Umbrales sin calibrar con datos reales: ajustar con bóveda/analista, nunca aflojar para que pase un flojo. Cascada/jitter/2 mié-dom = no vigente. Trial Reel IG 16:30 = LEY desde 2026-12-18 (fallback feed si inelegible).
