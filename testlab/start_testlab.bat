@echo off
title Slime Test Lab
cd /d "%~dp0"

echo.
echo  Slime Test Lab
echo  - Close OBS (or hide the slime source) first so the webcam is free.
echo.

rem start the slime server if it is not running yet
powershell -NoProfile -Command "if (-not (Get-NetTCPConnection -LocalPort 8795 -State Listen -ErrorAction SilentlyContinue)) { exit 1 }" >nul 2>&1
if errorlevel 1 (
  echo Starting slime server...
  start "Slime server" /min /d "%~dp0.." python tracker\server.py
  timeout /t 2 /nobreak >nul
)

echo Starting test lab page on http://localhost:8796 ...
start "Slime Test Lab page" /min python -m http.server 8796 --bind 127.0.0.1
timeout /t 1 /nobreak >nul
start "" "http://localhost:8796/index.html"
exit /b
