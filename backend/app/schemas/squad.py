from datetime import datetime

from pydantic import BaseModel


class SquadCreate(BaseModel):
    name: str


class SquadJoin(BaseModel):
    join_code: str


class SquadOut(BaseModel):
    id: int
    name: str
    join_code: str
    owner_user_id: int
    created_at: datetime

    class Config:
        from_attributes = True
