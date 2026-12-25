@echo off
title Red Pen
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Red Pen needs Node.js. Install the LTS version from the page that opens, then run this again.
  start "" https://nodejs.org
  pause
  exit /b
)
if not exist .env copy .env.example .env >nul
findstr /i /r /c:"^SARVAM_API_KEY=[a-z0-9]" .env >nul
if errorlevel 1 (
  echo Paste your key right after SARVAM_API_KEY= then save the file.
  start "" notepad .env
  echo.
  echo Come back here when it is saved.
  pause
)
if not exist sarvam-check.txt (
  echo.
  echo Testing every Sarvam product once. This takes a few minutes, mostly for dubbing.
  call npm run live
  call npm run narrate
)
start "" http://localhost:3000
call npm start
pause
