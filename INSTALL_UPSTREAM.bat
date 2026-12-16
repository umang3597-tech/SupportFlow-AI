@echo off
cd /d "%~dp0"
echo This optional step downloads original ai-employees kits from npm.
echo Review the upstream repository and installer before continuing.
pause
call npx ai-employees hire chief-of-staff --to "%CD%\upstream\chief-of-staff"
if errorlevel 1 echo Chief of Staff installation needs attention.
call npx ai-employees hire customer-satisfaction --to "%CD%\upstream\customer-satisfaction"
if errorlevel 1 echo Customer Satisfaction installation needs attention.
echo Inspect both upstream folders for genuine .installed.json receipts.
pause
