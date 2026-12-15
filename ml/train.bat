@echo off
REM Train the scanner on the photos in dataset\, evaluate it, and export it to the website.
REM Extra options go through, e.g.  train.bat --fine-tune-epochs 5
cd /d "%~dp0"
".venv\Scripts\python.exe" train.py %*
pause
