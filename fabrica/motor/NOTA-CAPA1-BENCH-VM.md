# Capa 1 luz — gimnasio 2026-12-18 (autorizado pablo 00:21)
Bench VM (90 fotogramas, Chromium sin GPU): piloto 80.8, luz 96.3 (+15.5), partículas 82.0 (+1.2), foco 121.4 (+40.6), focofijo 98.8, cámara 80.1, actuación 82.1, todo 141.0 (+60.2) ms/fotograma. Determinista SI bytes idénticos.
Nota: VM ~2.4x más lenta que la de Claude (base 34). Luz +15.5ms => ~+28s en master 1821 fotogramas si va en todo el video (estimado lineal, no medido master completo).
Integrado: fx-capas.js en kit-visual/ y copia piloto gimnasio; capa1 en gancho, dentro pecho (12s), contracción (34.5s), noche luna (50.5s). Producción no tocada.
Ojo propio: rim derecho visible en corazón/héroe, luna ilumina cobija/cabeza lado correcto, pecho aclara con latido, contorno héroe estable ráfaga 0.70/0.86/1.10. Riesgo: bounce/glow lava un poco el corazón grande; bajar alpha en producción o aplicar solo superficies. ShadeVolumeL con clip elipse dejaba burbuja: retirado en corazones grandes.
