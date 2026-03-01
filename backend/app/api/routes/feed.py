from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query

from app.api.deps import get_current_user
from app.schemas.feed import BestWindow, TonightFeed
from app.services.forecast import get_forecast

router = APIRouter(prefix="/feed", tags=["feed"])


@router.get("/tonight", response_model=TonightFeed)
async def tonight_feed(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
    _user=Depends(get_current_user),
):
    f = await get_forecast(lat, lon, now=datetime.now(timezone.utc))
    return TonightFeed(
        generated_at=datetime.now(timezone.utc),
        lat=lat,
        lon=lon,
        aurora_probability=f.aurora_probability,
        kp_index=f.kp_index,
        cloud_cover=f.cloud_cover,
        best_window=BestWindow(start=f.window_start, end=f.window_end),
        direction_deg=f.direction_deg,
        elevation_deg=f.elevation_deg,
        summary=f.summary,
    )
