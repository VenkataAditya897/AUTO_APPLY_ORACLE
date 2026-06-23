from pydantic import BaseModel


class ScraperJobRequest(BaseModel):
    message_text: str
    source: str