@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 24 first, then run this file again.
  pause
  exit /b 1
)
if not defined PORT set PORT=4205
start "" http://localhost:%PORT%/
node scripts/local-preview.mjs
pause
