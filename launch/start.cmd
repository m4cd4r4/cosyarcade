@echo off
rem Cosy Arcade: one click starts the offline server and opens the games full screen.
rem No tabs, no address bar. Close with Alt+F4 (a parent's key); the server stops with it.
rem   start.cmd          normal start
rem   start.cmd --dry    print what would run, start nothing
setlocal
set "PORT=4180"
set "HERE=%~dp0"
set "URL=http://localhost:%PORT%/index.html"
set "PROFILE=%LOCALAPPDATA%\CosyArcade\browser"

set "BROWSER="
for %%B in (
  "%ProgramFiles%\BraveSoftware\Brave-Browser\Application\brave.exe"
  "%LOCALAPPDATA%\BraveSoftware\Brave-Browser\Application\brave.exe"
  "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
  "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
  "%ProgramFiles%\Google\Chrome\Application\chrome.exe"
) do if not defined BROWSER if exist %%B set "BROWSER=%%~B"
if not defined BROWSER (
  echo No Brave, Edge or Chrome found.
  pause
  exit /b 1
)

set "FLAGS=--kiosk %URL% --user-data-dir="%PROFILE%" --no-first-run --no-default-browser-check --disable-pinch --overscroll-history-navigation=0 --autoplay-policy=no-user-gesture-required"

if /i "%~1"=="--dry" (
  echo server: powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%HERE%serve.ps1" -Port %PORT%
  echo browser: "%BROWSER%" %FLAGS%
  exit /b 0
)

rem Start the server hidden, then wait until it answers (up to about 10 seconds).
start "" /min powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%HERE%serve.ps1" -Port %PORT%
set /a TRIES=0
:wait
powershell -NoProfile -Command "try { (Invoke-WebRequest -UseBasicParsing -TimeoutSec 1 '%URL%') | Out-Null; exit 0 } catch { exit 1 }" >nul 2>&1
if not errorlevel 1 goto open
set /a TRIES+=1
if %TRIES% geq 20 (
  echo The game server did not start.
  pause
  exit /b 1
)
timeout /t 1 /nobreak >nul
goto wait

:open
rem Its own browser profile, so this waits until the kiosk window is closed.
"%BROWSER%" %FLAGS%

rem Stop the server: the PowerShell process running serve.ps1 on this port.
powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='powershell.exe'\" | Where-Object { $_.CommandLine -like '*serve.ps1*-Port %PORT%*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }"
endlocal
