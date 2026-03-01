from datetime import date

from pydantic import BaseModel


class LeaderboardRow(BaseModel):
    rank: int
    user_id: int
    display_name: str
    points: int


class LeaderboardOut(BaseModel):
    scope: str  # city|squad|global
    day: date
    label: str  # city name or squad name or "Global"
    rows: list[LeaderboardRow]
