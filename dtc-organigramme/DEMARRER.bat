@echo off
setlocal
title Organigramme DTC
cd /d "%~dp0backend"

echo ============================================
echo   ORGANIGRAMME DTC - Demarrage
echo ============================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo ERREUR : Node.js n'est pas installe sur cet ordinateur.
  echo.
  echo Telechargez-le ^(gratuit^) sur https://nodejs.org
  echo puis relancez ce fichier.
  echo.
  pause
  exit /b 1
)

if not exist "dist\server.js" (
  echo ERREUR : fichier "dist\server.js" introuvable.
  echo Verifiez que vous avez bien decompresse le dossier ENTIER du zip
  echo ^(et pas seulement ce fichier^) avant de le lancer.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo ERREUR : dossier "node_modules" introuvable.
  echo Verifiez que vous avez bien decompresse le dossier ENTIER du zip
  echo ^(et pas seulement ce fichier^) avant de le lancer.
  echo.
  pause
  exit /b 1
)

echo Version de Node.js detectee :
node --version
echo.
echo Demarrage du serveur, veuillez patienter quelques secondes...
echo.
echo Une fois le message "API Organigramme DTC demarree" affiche ci-dessous,
echo ouvrez votre navigateur ^(Chrome, Edge, Firefox...^) a l'adresse :
echo.
echo     http://localhost:4000
echo.
echo Pour arreter l'application : fermez cette fenetre.
echo ============================================
echo.

node --no-warnings dist\server.js
set CODE=%errorlevel%

echo.
echo ============================================
if "%CODE%"=="0" (
  echo L'application s'est arretee normalement.
) else (
  echo L'application s'est arretee avec une erreur ^(code %CODE%^).
  echo Si vous avez besoin d'aide, faites une capture de cet ecran.
)
echo ============================================
echo.
pause
