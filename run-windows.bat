@echo off
title Sparrowverse Housie - Web Server
cd /d "%~dp0"

if not exist "node_modules" (
  echo Installing dependencies...
  call npm install
)

echo Building latest web bundle...
call npm run build

echo Starting Sparrowverse Housie on http://localhost:4173/
start "" "http://localhost:4173/"
call npm run preview -- --host --port 4173
pause
