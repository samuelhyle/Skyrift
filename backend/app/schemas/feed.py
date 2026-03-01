from datetime import datetime
from pydantic import BaseModel


class BestWindow(BaseModel):
    start: datetime
    end: datetime


class TonightFeed(BaseModel):
    generated_at: datetime
    lat: float
    lon: float
    aurora_probability: float
    kp_index: float
    cloud_cover: float
    best_window: BestWindow
    direction_deg: float
    elevation_deg: float
    summary: str
