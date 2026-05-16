from fastapi import APIRouter
from pydantic import BaseModel
from typing import List
from fastapi.responses import FileResponse
import os

from app.services.google_form_autofill.form_mapper import map_form

router = APIRouter()

class Field(BaseModel):
    id: str
    label: str
    type: str
    options: list = []

class Request(BaseModel):
    fields: List[Field]
    profile: dict
    context: str = ""

@router.post("/analyze")
def analyze(req: Request):
    result = map_form(
        [f.dict() for f in req.fields],
        req.profile,
        req.context
    )

    return {
        "results": result,
        "profile": req.profile
    }

@router.get("/resume")
def get_resume():
    file_path = os.path.join("uploads", "1_VenkataAditya_Resume_m12.pdf")
    return FileResponse(file_path)