@echo off
setlocal
title Slime VTuber launcher
cd /d "%~dp0"
set "PORT=8795"
set "URL=http://127.0.0.1:%PORT%"

rem --- options:  start_vtuber.bat server   (only the slime server, no studio page, no OBS - for other launchers)
set "MODE=%~1"

rem --- Python
set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY where python >nul 2>nul && set "PY=python"
if not defined PY (
  echo.
  echo  Python is not installed. Get it from https://www.python.org/downloads/
  echo  and tick "Add python.exe to PATH" while installing.
  echo.
  pause
  exit /b 1
)

rem --- OBS needs its webcam switch for the slime. If it is already open WITH it, it can simply stay open.
if /i "%MODE%"=="server" goto server
set "OBSOPEN="
tasklist /fi "imagename eq obs64.exe" | find /i "obs64.exe" >nul && set "OBSOPEN=1"
if not defined OBSOPEN goto server
powershell -NoProfile -Command "if ((Get-CimInstance Win32_Process -Filter \"Name='obs64.exe'\").CommandLine -match 'enable-media-stream') { exit 0 } else { exit 1 }"
if not errorlevel 1 goto server
echo.
echo  OBS is open without webcam access. Close OBS completely, then run this file again.
echo.
pause
exit /b 1

:server
call :health
if not errorlevel 1 (
  echo Slime server is already running.
  goto ready
)
echo Starting slime server...
start "Slime server (keep open while streaming)" /min %PY% tracker\server.py
for /l %%i in (1,1,20) do (
  call :health
  if not errorlevel 1 goto ready
  ping -n 2 127.0.0.1 >nul
)
echo.
echo  The slime server did not start. Run this to see why:   %PY% tracker\server.py
echo.
if /i not "%MODE%"=="server" pause
exit /b 1

:ready
if /i "%MODE%"=="server" exit /b 0
call :link
call :phonebox
echo Opening Slime Studio...
start "" "%URL%/tracker/control.html"

if defined OBSOPEN (
  echo OBS is already open.
  exit /b 0
)
set "OBS=%ProgramFiles%\obs-studio\bin\64bit"
if not exist "%OBS%\obs64.exe" (
  echo.
  echo  OBS was not found in %OBS%. The slime server is running; start OBS yourself with:
  echo  obs64.exe --enable-media-stream --use-fake-ui-for-media-stream
  echo.
  pause
  exit /b 1
)
echo Starting OBS with webcam access for browser sources...
cd /d "%OBS%"
start "" obs64.exe --enable-media-stream --use-fake-ui-for-media-stream
exit /b 0

rem --- is OUR server answering on the port? (not just anything that happens to use it)
:health
curl -s -m 2 "%URL%/health" 2>nul | find "slime" >nul
exit /b %errorlevel%

rem --- Slime Link: chat, Kick title, phone (a missing link never stops the slime)
:link
set "LPY=%LOCALAPPDATA%\SlimeLink\venv\Scripts\pythonw.exe"
if not exist "%LPY%" (
  echo First run: installing what Slime Link needs...
  %PY% -m venv "%LOCALAPPDATA%\SlimeLink\venv" && "%LOCALAPPDATA%\SlimeLink\venv\Scripts\python.exe" -m pip install -q -r "%~dp0link\requirements.txt"
)
if not exist "%LPY%" (
  echo  Slime Link could not be installed: no phone or Kick this time.
  exit /b 0
)
curl -s -m 3 http://localhost:8790/ 2>nul | find "Slime Link" >nul
if not errorlevel 1 (
  echo Slime Link is already running.
  exit /b 0
)
netstat -ano | findstr /r /c:"127.0.0.1:8790 .*LISTENING" /c:"0.0.0.0:8790 .*LISTENING" >nul
if not errorlevel 1 (
  echo  Port 8790 is used by the old Stream Prep: close it ^(stop.bat^) and run this again for the phone and Kick.
  exit /b 0
)
echo Starting Slime Link ^(chat, Kick title, phone^)...
start "" "%LPY%" "%~dp0link\link.py"
exit /b 0

:phonebox
tasklist /fi "imagename eq PhoneBoxAgent.exe" | find /i "PhoneBoxAgent.exe" >nul
if not errorlevel 1 exit /b 0
if not exist "%LOCALAPPDATA%\PhoneBox\app\PhoneBoxAgent.exe" exit /b 0
echo Starting PhoneBox...
start "" /d "%LOCALAPPDATA%\PhoneBox\app" "%LOCALAPPDATA%\PhoneBox\app\PhoneBoxAgent.exe"
exit /b 0
