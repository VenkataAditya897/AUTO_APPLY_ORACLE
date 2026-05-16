from pydantic import BaseModel

class ManualInput(BaseModel):
    text: str