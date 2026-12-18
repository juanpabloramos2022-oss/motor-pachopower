#!/bin/sh
# armar-entrega.sh — arma la entrega de la tanda 3 en entrega/ desde lo commiteado (HEAD), en dos ZIP separados:
#   codigo-tanda3.zip      solo código, tests, datos y bancos + motor de afinamiento y stubs que importan (sin ningún .md)
#   documentos-tanda3.zip  informe, README y LEEME de cada frente
# Muestras (videos/imagenes) quedan fuera de ambos: viven en muestras/tanda3/.
set -eu
cd "$(dirname "$0")"
mkdir -p entrega
rm -f entrega/codigo-tanda3.zip entrega/documentos-tanda3.zip
CODIGO=$(git ls-files kit-visual sonido guionista portadas mapas series banco-cine tests afinamiento banco-motion/lib-stub.js banco-motion/captions.js armar-entrega.sh .gitignore | grep -v '\.md$')
DOCS=$(git ls-files PLAN-TANDA3-MEJORAS.md README.md guionista/LEEME.md series/LEEME.md series/plan-animales-que-rompen-una-regla.md)
git archive --format=zip -o entrega/codigo-tanda3.zip HEAD $CODIGO
git archive --format=zip -o entrega/documentos-tanda3.zip HEAD $DOCS
ls -la entrega
