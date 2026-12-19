# Nota de traspaso — plan v7 «plano-historia» (rama `claude/gallant-feynman-cu5lrz`)

Plan: `PLAN-V7.md`. Una tanda por sesión. Sin PR ni merge a main.

## Estado
| Tanda | Estado |
|---|---|
| 7a Contrato «se ve» y reparto (sin render) | **hecha** (esta nota) |
| 7b motor v7 2D · 7c biblioteca · 7d Sullivan v7 · 7e puertas · 7f 3D · 7g sonido · 7h historias · 7i producción | pendientes; siguiente: **7b** |

## Qué quedó en 7a
- `cuentas/cuentas.mjs`: `mencionables()`, `seVe()` (bloque 7 de `check` con `contrato: "ve"`), hilo ≥ 4 frases con contrato, `puntos3d()` + `reparto()` + subcomando `reparto`, `CFG.tres`.
- `cuentas/guiones/nuevo/sullivan-siete-rayos-v7.json`: texto, caps, hilo y premios idénticos al v6; `id`, `escenas: "sullivan7"`, `contrato: "ve"` y `ve` por línea según el guion gráfico de 7d.
- `cuentas/README.md`: sección del contrato y del reparto.

## Discrepancias con el plan
1. **Duración de la toma (decidido por Pablo):** L09–L10 mide 5,9 s (modelo) y 5,94 s (voz guía real), bajo el mínimo de 6 s. La toma se cuenta desde el corte de entrada (incluye la pausa previa, 0,18 s): 6,1 s. La regla dura 6–10 s no se tocó.
2. **«`check` da PASS»:** da **REVIEW**, no PASS, y no por `ve`: son los dos avisos que ya tiene el v6 con el mismo texto (L13 a 3,71 sílabas/s; variación de duraciones 0,14 < 0,15). Sin FAIL, código 0. Quitarlos pide cambiar el texto y 7a exige texto idéntico. Decide Pablo.
3. **Etiquetas de 7d que igualaban un bloque de subtítulo** (`[ve/etiqueta]`): «¿LO BUSCABAN?» → «¿A PROPÓSITO?»; «¿NO MATA SIEMPRE?» → «¿SIEMPRE MATA?»; «AL AIRE LIBRE» → «CAMPO ABIERTO». Falta actualizar el guion gráfico de 7d.
4. **Añadí `[ve/que]`** (tipo de `ve` fuera de la lista); no está en el plan.
5. **Reparto:** cada señal suma una vez por frase; el «beat» de 7a es la frase.
6. **Nombres propios:** una capitalizada al inicio de frase cuenta solo si la sigue otra capitalizada y no es palabra funcional («Roy Sullivan» sí; «Según Guinness» → «Guinness»).

## No probado
- Nada se renderizó (7a es papel). Costos 51 y 115 s por s son los del plan; el master es estimado.
- `mencionables` solo se probó con Sullivan v6 (lista exacta) y por regresión en los 10 guiones; no con textos nuevos. Revisar falsos positivos al escribir el primer guion de 7h.
- Voz 3 real y `puerta-entrega.py`: de Muse.
