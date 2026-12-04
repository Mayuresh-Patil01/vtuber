@echo off
rem Stops the slime server and Slime Link (not OBS, not PhoneBox). Only touches our own two programs.
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.Name -like 'python*.exe' -and ($_.CommandLine -match 'tracker.server\.py' -or $_.CommandLine -match 'link.link\.py') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force; 'stopped ' + $_.CommandLine }"
ping -n 3 127.0.0.1 >nul
