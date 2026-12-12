@echo off
cd /d "%~dp0"
echo Starting Agri Nexus API at http://localhost:8002
python -m uvicorn main:app --host 127.0.0.1 --port 8002
pause
