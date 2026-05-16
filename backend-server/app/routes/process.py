# app/routes/process.py

from fastapi import APIRouter
import subprocess
import os

router = APIRouter()

@router.post("/process-today")
def process_today():
    backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))

    subprocess.Popen(
        [
            os.path.join(
                backend_dir,
                "..",
                "venv",
                "Scripts",
                "python.exe"
            ),
            "process_today_jobs.py"
        ],
        cwd=backend_dir
    )

    return {"message": "Processing started"}