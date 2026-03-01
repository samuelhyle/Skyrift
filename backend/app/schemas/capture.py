from datetime import datetime

from pydantic import BaseModel, Field


class CaptureIn(BaseModel):
    """Legacy create (kept for backwards compatibility)."""

    lat: float
    lon: float
    score: int = 0
    media_url: str = ""


class CaptureChallengeOut(BaseModel):
    id: str
    expires_at: datetime


class CaptureOut(BaseModel):
    id: int
    quest_id: int | None
    lat: float
    lon: float
    city: str
    country: str
    heading_deg: float
    pitch_deg: float
    exposure_s: float
    iso: int
    sha256: str
    verified: bool
    score: int
    media_url: str
    created_at: datetime

    class Config:
        from_attributes = True


class CaptureUploadResponse(BaseModel):
    capture: CaptureOut
    awarded_points: int = Field(..., description="Points awarded to the user leaderboard.")
