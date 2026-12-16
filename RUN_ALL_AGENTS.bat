@echo off
cd /d "%~dp0"
if not exist .env copy .env.example .env >nul
echo Use only when dashboard server is CLOSED to avoid concurrent state writes.
node --env-file-if-exists=.env scripts/run.mjs
pause
