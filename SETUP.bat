@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22 LTS from https://nodejs.org/ & pause & exit /b 1)
node -e "if(+process.versions.node.split('.')[0]<22)process.exit(1)" || (echo Node.js 22 or later required. & pause & exit /b 1)
if not exist .env copy .env.example .env >nul
node --test scripts/test.mjs scripts/test-live.mjs
if errorlevel 1 (echo Tests failed. & pause & exit /b 1)
echo Setup complete. Double-click START_AGENCY.bat. Live mode is enabled for new configurations. For existing configurations run ENABLE_LIVE_MODE.bat.
pause
