@echo off
cd /d "%~dp0"
where py >nul 2>&1
if %ERRORLEVEL%==0 (
  start "AngelMech local server" cmd /k py -3 -m http.server 8000 --bind 127.0.0.1
) else (
  where python >nul 2>&1
  if errorlevel 1 (
    echo Python 3 is not installed. Open CG-EXP01A-START.html directly or use a local web server.
    pause
    exit /b 1
  )
  start "AngelMech local server" cmd /k python -m http.server 8000 --bind 127.0.0.1
)
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8000/CG-EXP01A-START.html"
