@echo off
cd /d %~dp0
where node >nul 2>nul || (echo Install Node.js LTS from https://nodejs.org first & pause & exit /b)
if not exist .env copy .env.example .env >nul
if not exist node_modules call npm install
if not exist .next\prerender-manifest.json (
  call npm run build
  if errorlevel 1 exit /b 1
)
start "" http://localhost:3000
call npm start
