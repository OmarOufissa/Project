#!/bin/bash
set -e
cd "$(dirname "$0")/backend"

if ! command -v node &> /dev/null; then
  echo "Node.js n'est pas installé. Téléchargez-le sur https://nodejs.org"
  exit 1
fi

if [ ! -f "dist/server.js" ] || [ ! -d "node_modules" ]; then
  echo "Fichiers de l'application introuvables."
  echo "Vérifiez que vous avez bien décompressé le dossier ENTIER avant de le lancer."
  exit 1
fi

echo "Démarrage du serveur..."
echo "Une fois prêt, ouvrez votre navigateur sur : http://localhost:4000"
echo "Pour arrêter l'application : Ctrl+C"
echo

( sleep 2; open http://localhost:4000 2>/dev/null || xdg-open http://localhost:4000 2>/dev/null || true ) &
node --no-warnings dist/server.js
