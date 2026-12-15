@echo off
REM Puts the database back to the sample data (demo account, 18 scans, leaderboard).
REM WARNING: deletes every account and scan created since. Stop WasteWise first.
setlocal
cd /d "%~dp0..\backend"
set "NODE=%~dp0..\runtime\node\node.exe"
if not exist "%NODE%" set "NODE=node"
echo This deletes all accounts and scans and restores the sample data.
choice /m "Continue"
if errorlevel 2 exit /b 0
"%NODE%" src/reset-db.js
pause
