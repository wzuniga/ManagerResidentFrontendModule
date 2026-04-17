#!/bin/bash

set -e  # Detiene el script si ocurre un error

cd ManagerResidentFrontendModule

echo "1 — Bajando cambios..."
git pull origin main

echo "2 — Instalando dependencias..."
npm install

if [[ "$1" == "--build" ]]; then
  
  echo "3 — Compilando proyecto..."
  npm run build

else
  echo "⚠ No se ejecutó build. Usa --build para instalar y compilar."
fi

echo "4 — Publicando..."
cp -r dist/* /var/www/manager-resident/dist/

echo "✔ Build y publicación completados."
