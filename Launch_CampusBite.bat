@echo off
title CampusBite - College Canteen Pre-Order System
cd /d "%~dp0backend"
echo Starting CampusBite server on http://127.0.0.1:8000 (and LAN 0.0.0.0:8000) ...
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://127.0.0.1:8000"
".venv\Scripts\python.exe" -m uvicorn app.main:app --host 0.0.0.0 --port 8000
pause
