from fastapi import APIRouter
from pydantic import BaseModel
from typing import List

from app.services.form_autofill.form_mapper import (
    map_form,
    generate_single_field_answer
)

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

class RegenerateRequest(BaseModel):
    field: dict
    profile: dict
    user_hint: str = ""

@router.post("/analyze")
def analyze(req: Request):
    result = map_form(
        [f.dict() for f in req.fields],
        req.profile,
        req.context
    )

    return {
        "results": result
    }

@router.post("/regenerate")
def regenerate(req: RegenerateRequest):
    value = generate_single_field_answer(
        req.profile,
        req.field,
        req.user_hint
    )

    return {"value": value}