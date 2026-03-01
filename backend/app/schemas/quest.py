from datetime import date

from pydantic import BaseModel


class QuestOut(BaseModel):
    id: int
    day: date
    title: str
    description: str
    points: int

    class Config:
        from_attributes = True
