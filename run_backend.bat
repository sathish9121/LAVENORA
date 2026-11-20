@echo off
echo ========================================================
echo   LAVENORA CORE BACKEND - STARTING FASTAPI GATEWAY
echo   Tagline: IMAGINE - CREATE - BEYOND
echo ========================================================
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
pause
