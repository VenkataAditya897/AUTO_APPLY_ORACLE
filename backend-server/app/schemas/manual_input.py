from pydantic import BaseModel

class ManualInput(BaseModel):
    text: str
    auto_send: bool = True