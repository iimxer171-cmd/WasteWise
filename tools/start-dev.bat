@echo off
REM For editing the code: the back end restarts on every save, and the website reloads instantly
REM (http://localhost:5173). Not needed to use or present WasteWise; use start.bat for that.
setlocal
cd /d "%~dp0.."
set "NODE=%~dp0..\runtime\node\node.exe"
if not exist "%NODE%" set "NODE=node"
start "WasteWise back end (dev)" cmd /k "cd backend && "%NODE%" --watch --env-file-if-exists=.env src/server.js"
start "WasteWise website (dev)" cmd /k "cd frontend && "%NODE%" node_modules\vite\bin\vite.js"
timeout /t 5 >nul
start http://localhost:5173
