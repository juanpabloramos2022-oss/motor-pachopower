# pachopower 😎 — motor visual propio (las 7 mejoras + parpadeo)

**pachopower** es la capa visual propia de pacho/pablo, construida por nosotros sobre el kit Faceless: es nuestro motor. Nombre puesto por pablo el 2026-12-17 10:37 Bogotá; calidad aprobada ese día 10:34. Estándar obligatorio desde el 2026-12-18: de mañana en adelante todos los videos salen bajo pachopower. Los videos del 2026-12-17 quedan exentos por aprobación previa y no se tocan. El nombre pachopower es la marca del motor/capa; los archivos de código conservan su nombre (`fx.js`) para no romper imports.

Capa reutilizable sobre el motor Faceless actual. Desde la aprobación del piloto v2 es la calidad POR DEFECTO de toda producción futura del canal (no opt-in): se aplica siempre que la escena la admita; solo se apaga una pieza en una escena si se ve mal ahí, con motivo anotado. Verificación por fotogramas obligatoria (hoja + ráfaga en picos de pulso/transición). No es motor nuevo:
`draw(t)` sigue puro y determinista, sin GPU, $0. Piloto que lo prueba:
`~/workspace/ahora-ya-lo-sabes/piloto-mejoras-visuales-2026-12-17/` (Inside Out, corazón).
Informe origen: `~/workspace/ahora-ya-lo-sabes/investigacion-motor-visual-2026-12-17.md`.

## Cómo se activa en un video futuro
1. Copiar `kit-visual/fx.js` → `proyecto/src/core/fx.js`.
2. `main.js`: importar `{ transition, grain, channelTint, vignette, loadAmp }` de `./core/fx.js`,
   llamar `await loadAmp()` tras `loadTiming()`, y en `draw(t)`:
   - si la escena declara `trans: {type, dur, cx, cy}` y `lt < dur`, dibujar con `transition(...)`
     escena anterior (en su último instante) → entrante; sin `trans` = corte de siempre.
   - tras la escena y antes del subtítulo: `channelTint()`, `vignette(script.fx.vignette)`,
     `grain(script.fx.grain, frame)` según `script.json` → `"fx": {"grain":0.09,"tint":true,"vignette":0.32}`.
   (Plantilla: `main-fx-template.js`. OJO auditoría 2026-12-18: el `main.js` del piloto llama `drawCaption(t)` SIN `captionYAt` = subtítulo fijo abajo, la causa del caso Lewisuchus; no copiarlo como plantilla.)
3. `kit.js`: importar `{ talkMouth, shadeVolume }`; boca `mouth:'talk'` + `talk: ampAt(t)` en `man()`;
   `shadeVolume(pathFn, x, y, r)` tras rellenar órganos/props para volumen.
4. `tools/build_audio.py` del piloto genera además `data/amp.json` (amplitud RMS cada 40 ms)
   que alimenta los visemas. Sin amp.json la boca queda cerrada, no rompe.
5. En `shots.js` importar las piezas que la escena usa; por defecto van las 7 + parpadeo.

## Las 7 piezas (qué es · dónde vive · cómo se usa)
1. **Luz/atmósfera** — `glow()`, `vignette()`, `atmosphere()`, `lightCone()`, `shadeVolume()` en fx.js.
   Gradientes pre-difuminados + multiply/screen estáticos. Ej: `glow(780,430,560,'#FFD98A',0.5)`.
2. **Sombra de contacto + suelo** — `contactShadow(x,y,w,alpha,lift)` (lift = en el aire, se achica)
   y `floorDepth(y)` suelo con fuga. Llamar bajo todo personaje/prop que pise.
3. **Parallax + fondo blur** — `layer(depth, cam, fn)` depth 0.25 fondo / 0.65 medio / 1.1 frente;
   `prerender(key, fn, {blur:14})` + `drawPrerender()` paga el desenfoque una sola vez.
4. **Actuación** — `act(x, piesY, amt, fn)` squash/stretch anclado en pies, `jumpPose(p)` anticipación→
   estira→aplasta, `follow(fn,t)` seguimiento con retraso, easings `eBack/eElastic/eBounce/eSpring`,
   `blink(t,seed)` parpadeo determinista ~130 ms cada 3,4 s (sin parpadeo el héroe se lee muñeco).
   REGLA (ojo de pablo 2026-12-17): nunca aplicar el pulso de un elemento (latido, parpadeo,
   vibración) al cuerpo entero del personaje: el pulso va solo en el elemento y su glow; la
   actuación del héroe es independiente (respiración lenta y sutil, p. ej. `sin(t*1.5)*0.04`).
5. **Boca que habla** — `talkMouth(x,y,amp)` visemas por amplitud + `ampAt(t)` desde `data/amp.json`
   (envolvente ataque rápido/caída suave + umbral: la boca cierra en pausas, no queda siempre abierta).
   En el kit: `man({mouth:'talk', talk: ampAt(t)})`. No es lip-sync fonético: amplitud + forma.
6. **Transiciones** — escena declara `trans:{type:'circle'|'fade'|'wipe'|'zoom', dur:0.35-0.45}`;
   `morph(x,y,p,aFn,bFn)` transforma un objeto en otro dentro de la escena.
   La costura del bucle (última→primera) NUNCA lleva transición.
7. **Grano + color de canal** — `grain(0.09, 7) fijo` tile de ruido pre-renderizado fijo (overlay; animado por fotograma disparó el master a 157 MB, medido)
   + `channelTint()` cálido/frío sutil en canvas; grade del encode con ffmpeg
   `eq=contrast=1.04:saturation=1.08:brightness=0.005` al pasar master→liviano y en el master final
   si se re-encodea. Viñeta en canvas o en encode, no en ambos.

## Reglas que no cambian
Voz 3 frase por frase, subtítulo verbatim una capa, bucle «ahora ya sabes que...» + primera línea,
una frase = una escena, tercio inferior vivo, nada publicar sin OK de pablo.
Si una pieza se ve mal en una escena, se apaga solo en esa escena y se anota el motivo: producción nunca queda rehén, pero la calidad nueva es la regla.

## Subtítulos que nunca tapan la acción (orden de pablo 2026-12-17, desde 2026-12-18)
Caso origen: Lewisuchus publicado, «Se llama Lewisuchus» sobre el dinosaurio y «cabía junto a»
sobre el fósil con el cielo vacío. Causa: subtítulo fijo en y=1400 centrado ancho 900.
Pieza: `caption-zone.js` + `captions-template.js` + veto `check-captions.mjs`.
1. Copiar `caption-zone.js` → `proyecto/src/core/`, `captions-template.js` → `src/core/captions.js`,
   `check-captions.mjs` → `tools/`. `main.js`: `drawCaption(t, captionYAt(t, S))` (plantilla ya lo trae).
2. Cada escena declara dónde vive su protagonista/dato: `hero:{x,y,w,h}` (o `heroes:[...]`,
   `dataBox:{...}` para fósil/mapa/cifra) en px 1080x1920, y opcional `capZone:'top'|'bottom'|'auto'`.
   En script.json va por línea con los mismos campos.
3. Regla: acción abajo → subtítulo arriba (cy 405, bajo el buscador); acción arriba → subtítulo
   abajo (cy 1360, sobre la descripción); ambas libres → alterna contra la escena anterior.
   Centro corrido a x=470, ancho máx 800: el borde derecho nunca entra al rail de botones.
   Al cambiar de zona viaja en 0,28 s smoothstep, sin salto brusco.
4. Veto antes de renderizar: `node tools/check-captions.mjs script.json`. Si la caja del subtítulo
   intersecta protagonista, dato o UI (buscador arriba, rail derecha, descripción abajo) = FAIL,
   no se renderiza: se recompone la escena. Sin hero declarado también es FAIL.
Prueba de transferencia (corazón, tema distinto): `prueba-subtitulos/` fotogramas t1.5 arriba,
t4.5 abajo, t7.5 arriba, mirados; veto probado FAIL declarado tapando / OK en auto.
