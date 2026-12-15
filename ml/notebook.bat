@echo off
REM Opens the training notebook in JupyterLab (in your browser, runs offline).
cd /d "%~dp0"
".venv\Scripts\python.exe" -m jupyter lab WasteWise_Scanner_Training.ipynb
