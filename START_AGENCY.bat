@echo off
cd /d "%~dp0"
if not exist .env copy .env.example .env >nul
start "SupportFlow Dashboard" /b cmd /c "timeout /t 2 /nobreak >nul & start http://127.0.0.1:3000"
node --env-file-if-exists=.env scripts/server.mjs
pause
