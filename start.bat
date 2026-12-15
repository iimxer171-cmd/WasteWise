@echo off
REM ===========================================================================
REM  WasteWise - double-click to start. Opens http://localhost:4000 in the browser.
REM  Close this window (or press Ctrl+C) to stop WasteWise.
REM  No internet needed.
REM ===========================================================================
setlocal
title WasteWise
cd /d "%~dp0"

REM --- Node.js: the copy in this folder, otherwise one installed on the computer
set "NODE=%~dp0runtime\node\node.exe"
if not exist "%NODE%" (
  where node >nul 2>nul || (
    echo.
    echo  Node.js was not found. The folder runtime\node is missing and Node.js is not installed.
    echo  Copy the complete WasteWise folder again, or install Node.js 22.13 or newer.
    echo.
    pause
    exit /b 1
  )
  set "NODE=node"
)

REM --- Settings file
if not exist "backend\.env" copy /y "backend\.env.example" "backend\.env" >nul

REM --- Port (PORT= in backend\.env, default 4000)
set "PORT=4000"
for /f "tokens=1,* delims==" %%a in ('findstr /b /c:"PORT=" "backend\.env"') do set "PORT=%%b"

REM --- Everything present?
if not exist "backend\node_modules\express\package.json" (
  echo.
  echo  The back end's packages ^(backend\node_modules^) are missing.
  echo  Copy the complete WasteWise folder again, including the node_modules folders.
  echo.
  pause
  exit /b 1
)
if not exist "frontend\dist\index.html" (
  if exist "frontend\node_modules\vite\bin\vite.js" (
    echo Building the website, one moment...
    pushd frontend
    "%NODE%" node_modules\vite\bin\vite.js build --logLevel error
    popd
  )
)
if not exist "frontend\dist\index.html" (
  echo.
  echo  The website files ^(frontend\dist^) are missing. Copy the complete WasteWise folder again.
  echo.
  pause
  exit /b 1
)

echo.
echo  Starting WasteWise on http://localhost:%PORT% ...
echo  Keep this window open while you use the site. Close it to stop WasteWise.
echo.

REM --- Open the browser as soon as the server answers (in the background)
if not defined WASTEWISE_NO_BROWSER start "" /b powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command ^
  "for ($i = 0; $i -lt 120; $i++) { try { Invoke-WebRequest -UseBasicParsing 'http://localhost:%PORT%/api/health' -TimeoutSec 1 | Out-Null; Start-Process 'http://localhost:%PORT%%WASTEWISE_OPEN_PATH%'; break } catch { Start-Sleep -Milliseconds 500 } }"

cd backend
"%NODE%" --env-file-if-exists=.env src/server.js
echo.
echo  WasteWise has stopped.
pause
