@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nao encontrado. Instale a versao LTS em https://nodejs.org
  pause
  exit /b 1
)
if exist .env goto baixar
set "CHAVE="
set /p "CHAVE=Cole a chave da YouTube Data API v3 e aperte Enter: "
if not defined CHAVE exit /b
>.env echo YOUTUBE_API_KEY=%CHAVE%
:baixar
node --env-file=.env atualizar-catalogo.mjs
pause
