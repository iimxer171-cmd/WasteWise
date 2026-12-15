@echo off
REM Runs the automated tests (they use a temporary database, your data is not touched).
setlocal
cd /d "%~dp0..\backend"
set "NODE=%~dp0..\runtime\node\node.exe"
if not exist "%NODE%" set "NODE=node"
"%NODE%" --test --test-concurrency=1 test/
pause
