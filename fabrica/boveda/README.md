# Bóveda de estadísticas — Ahora ya lo sabes ($0)

Copia propia de métricas para no depender de la ventana de 30/31 días de Buffer/Metricool.

## Uso

```bash
python3 ~/workspace/ahora-ya-lo-sabes/boveda/boveda.py
```

Solo lectura: usa el helper `custom.buffer` (credencial en bóveda segura, nunca en archivos).
Lee cuenta → organizaciones → canales → posts `sent` con métricas, paginando.

## Salidas

- `latest.json` — snapshot más reciente.
- `snapshots/YYYY-MM-DD.json` — snapshot diario (fecha America/Bogota).
- `index.json` — índice de snapshots.
- `videos/<plataforma>/<post_id>/latest.json` — último estado por video.
- `videos/<plataforma>/<post_id>/snapshots/day-{1,3,7,14,30}.json` — primera copia al alcanzar cada hito; no se pisa.

## Derivadas (solo si el campo existe; si no, `null`)

- `retention_pct`: campo directo de retención, o `averageTimeWatched / duration`.
- `completion_pct`: campo directo de video completo.
- `shares_per_1000_views`, `followers_per_1000_views`.
- Sin posts enviados: `videos: {}` y `total_videos: 0`. Nada se inventa ni se estima.

Buffer refresca métricas a diario; un video nuevo puede tardar ~24 h en mostrar números.

## Pendiente

- Cron diario (ej. 07:00 America/Bogota) que corra `boveda.py` y avise solo si falla.
- Respaldo a Drive de esta carpeta (sin duplicados) tras cada snapshot.
- Sumar fuentes TikTok MCP oficial / YouTube Analytics / Metricool MCP cuando queden autorizadas.
