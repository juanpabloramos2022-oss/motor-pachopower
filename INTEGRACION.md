# Integración en el motor real · tanda 2 motion

Guía para pacho. Cada paso es independiente y reversible: si una pieza falla, se quita su import y el video sale igual que hoy. **Nada se publica sin el OK exacto de pablo.**

## 0 · Qué va dónde

| archivo del ZIP | destino en el proyecto | depende de |
|---|---|---|
| `kit-visual/motion.js` | `src/core/motion.js` | `lib.js` (ctx, clamp, lerp, rnd) |
| `kit-visual/skills-motion.js` | `src/core/skills-motion.js` | `lib.js`, `motion.js` |
| `kit-visual/continuidad.js` | `src/core/continuidad.js` | `lib.js`, `motion.js`, `caption-zone.js` |
| `kit-visual/enfoque.js` | `src/core/enfoque.js` | `lib.js`, `motion.js` |
| `kit-visual/figura.js` | `src/core/figura.js` | `lib.js` (ctx, C, TAU, clamp, lerp, rnd), `fx.js` (talkMouth), `motion.js` |
| `kit-visual/fx-rapido.js` | `src/core/fx-rapido.js` | `lib.js` |
| `pipeline/capture-v2.mjs` | `tools/capture-v2.mjs` (junto a `capture.mjs`) | nada (Node 22+, sin npm) |

`fx.js`, `fx-capas.js` y `caption-zone.js` del ZIP son los tuyos, sin cambios: no hace falta copiarlos. Las piezas usan los mismos nombres de `lib.js` que ya importa tu `fx.js`.

## 1 · Semana 1: render más rápido (sin tocar un píxel)

```bash
cp pipeline/capture-v2.mjs proyecto/tools/
cd proyecto
node tools/capture.mjs    video renders/a.mp4                 # como hoy
node tools/capture-v2.mjs video renders/b.mp4 --workers=1 --check-md5
```
- Mismos argumentos que `capture.mjs` (`[start end]`, `--draft`), más:
  - `--workers=auto|1|2`. Con `auto` (por defecto) usa 2 si hay más de 1,8 GB de `MemAvailable`; si no, 1.
  - `--transport=jpeg|rgba|cdp`. `cdp` es el método de hoy; `rgba` vale la pena probarlo con ffmpeg 8.1.
- Verificar: la duración y el audio iguales, y el tiempo ≥25 % menor. `--check-md5` deja `b.mp4.md5.txt` con el md5 de cada JPEG, para comparar entre corridas y entre 1 y 2 workers: deben ser idénticos.
- Si falla: seguir con `capture.mjs`. No comparten nada.

**Viñeta horneada** (opcional, −1 a −3 ms/fotograma), en `main.js`:
```js
import { vinetaRapida } from './core/fx-rapido.js';
// antes: if (FX.vignette) vignette(FX.vignette);
if (FX.vignette) vinetaRapida(FX.vignette);
```

## 2 · Tokens de motion (sin inventar duraciones)

```js
import { timeline } from './core/motion.js';
// dentro del shot: at en segundos locales o 'w:palabra'
const tl = timeline(id, [
  { el: 'puño', tipo: 'entrar', at: 'w:tamaño', from: [1000, 1500], to: [700, 820], energia: 'golpe', bend: -0.22 },
  { el: 'puño', tipo: 'enfatizar', at: 'w:puño' },
], { word: (w) => Wd(w, line) - shotAt });
const st = tl.st('puño', lt, { x: 700, y: 820, s: 1 });   // {x, y, s, rot, a}
```
Tipos y tiempos: tabla 2 de `PLAN-MOTION-PACHOPOWER.md`. Energía: `calma`, `normal` o `golpe`.

## 3 · Continuidad entre escenas

1. Cada shot declara `entrega:{x,y,s}` (dónde queda su protagonista) y el siguiente `puente:'sigue'` + `recibe:{x,y,s}`. Para entrar a un objeto: `puente:'atraviesa'`, con `color` en la entrega de A. Opcional: `fondo:{a,b}`.
2. En el `draw(t)` de `main.js`, reemplazar la cámara del shot actual por la vista de continuidad (patrón completo en `banco-motion/main.js` → `drawMotion`):
```js
import { aplicarVista, veloPuente, fondoMundo, checkContinuidad, checkViajeSubtitulo } from './core/continuidad.js';
ctx.save();
aplicarVista(S, i, lt, d);      // en lugar de push-in/drift del shot
fondoMundo(S, i, lt);           // si los shots declaran fondo
sh.draw(lt, d, t);
ctx.restore();
veloPuente(S, i, lt, d);        // velo de color de 'atraviesa'
```
3. Antes de renderizar, junto a `check-captions.mjs`: `checkContinuidad(S)` y `checkViajeSubtitulo(S)`. Si hay un FAIL, no se renderiza.
4. El bucle: la escena 0 nunca lleva puente (el validador lo marca FAIL), así la costura del bucle sigue sin transición.

## 4 · Foco por palabra

```js
import { makeFoco, focoAt, focoLuz, escalaFoco, miradaFn, atenuar, checkFoco, checkFocoCortes } from './core/enfoque.js';
// declaración en el shot:
foco: [{ w: 'late', el: 'heart', canales: ['mirada', 'luz', 'escala', 'mano'] }, { w: '100.000', el: 'heart', canales: ['mirada', 'luz'] }],
els: (lt, d) => ({ heart: { x, y, r }, heroe: { x, y, r } }),   // posiciones de lo que se puede señalar
// al construir los shots:
S.forEach((sh) => { sh._F = makeFoco(sh, (w, line) => Wd(w, line)); });
// dentro del draw del shot, después de dibujar el mundo y ANTES del subtítulo:
const st = focoAt(sh._F, lt, sh.els(lt, d));
focoLuz(st);
const k = escalaFoco(sh._F, 'heart', lt);  // escala solo del elemento; devuelve 1 para 'heroe' o con { esHeroe: true }
```
- Mirada del héroe: `heroeInsideOut(t, x, y, s, poseFn, { mirada: miradaFn(F, els, reposo) })`.
- Para heredar el foco en un corte con puente: `focoHereda: 'heart'`.
- Ejemplos completos en `banco-motion/escenas-motion.js` (B1–B4).

## 5 · Figuras v2 y materiales

`heroeInsideOut` y `heroeStick` reciben la misma `poseFn` (ver `poseBase` en `figura.js` y la prueba de transferencia en `banco-motion/figuras.js`). La identidad queda constante porque el rig es uno solo. Props: `corazon(x, y, s, latido, lado)` y `puno(x, y, s)`. Materiales: `materialTile('metal'|'piedra'|'agua'|'piel')` + `fillMaterial(...)`.

## 6 · Banco de pruebas (para medir en tu VM)

```bash
cd banco                                  # carpeta raíz del ZIP
npm i playwright                          # solo para render.mjs; capture-v2 y bench-pipeline no lo necesitan
node banco-motion/render.mjs checks
node banco-motion/render.mjs bench 120    # ms/fotograma A vs B y por pieza → lo que cuenta es la diferencia
CHROME=/ruta/chrome node pipeline/bench-pipeline.mjs todo
```
En `render.mjs`, si playwright no encuentra su navegador, se lanza con `executablePath` (ver la nota en el README).

## 7 · Reglas que siguen igual

- Estilos por defecto Inside Out y Stick Story. Prohibidos: Deep Dive, Night File, Tall Tale 3D, Stickman genérico, KazChart, plantilla repetida.
- Subtítulo 1:1 con su veto. Bucle «ahora ya sabes que…» sin transición en la costura.
- Anti-pulso: el pulso va solo en el elemento; el héroe respira lento y aparte.
- Primer payoff antes del segundo 15. Master a 1080.
- Nada se publica sin el OK exacto de pablo.
