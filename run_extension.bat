
echo Starting Extensions...

call venv\Scripts\activate

:: ================= BACKEND =================
cd backend-server

start /B uvicorn app.main:app --reload

echo All Extensions started.
