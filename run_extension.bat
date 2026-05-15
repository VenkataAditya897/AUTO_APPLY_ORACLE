
echo Starting Extensions...

call venv\Scripts\activate

:: ================= BACKEND =================
cd backend

start /B uvicorn app.main:app --reload

echo All Extensions started.
