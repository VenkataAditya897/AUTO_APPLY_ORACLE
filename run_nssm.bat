@echo off


:: ================= WSL =================
echo Starting WSL...

start "" wsl

timeout /t 5 >nul

echo Starting AutoApply AI...

:: Activate venv
call venv\Scripts\activate

:: ================= BACKEND =================
cd backend

start /B uvicorn app.main:app
start /B python worker_email.py
start /B python worker_linkedin.py

:: start /B python worker_telegram.py

:: ================= FRONTEND =================
cd ..
cd frontend

start /B npm run dev


echo All services started.





