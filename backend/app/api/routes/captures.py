from __future__ import annotations

from datetime import datetime, timedelta, timezone
import hashlib
import os
from pathlib import Path
from typing import Optional

import aiofiles
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.db.session import get_db
from app.models.capture import Capture
from app.models.capture_challenge import CaptureChallenge
from app.models.quest import Quest
from app.schemas.capture import (
    CaptureChallengeOut,
    CaptureIn,
    CaptureOut,
    CaptureUploadResponse,
)
from app.services.forecast import get_forecast

router = APIRouter(prefix="/captures", tags=["captures"])

MAX_UPLOAD_BYTES = 25 * 1024 * 1024  # 25 MB


@router.get("/me", response_model=list[CaptureOut])
def list_my_captures(user=Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(Capture)
        .filter(Capture.user_id == user.id)
        .order_by(Capture.created_at.desc())
        .limit(200)
        .all()
    )


@router.post("", response_model=CaptureOut)
def create_capture_legacy(payload: CaptureIn, user=Depends(get_current_user), db: Session = Depends(get_db)):
    """Legacy JSON create (kept so old clients don't crash)."""
    cap = Capture(
        user_id=user.id,
        lat=payload.lat,
        lon=payload.lon,
        score=payload.score,
        media_url=payload.media_url,
        verified=False,
    )
    db.add(cap)
    db.commit()
    db.refresh(cap)
    return cap


@router.post("/challenge", response_model=CaptureChallengeOut)
def create_challenge(user=Depends(get_current_user), db: Session = Depends(get_db)):
    # Rate limit: max 10 active challenges per user
    active_count = (
        db.query(CaptureChallenge)
        .filter(
            CaptureChallenge.user_id == user.id,
            CaptureChallenge.expires_at > datetime.now(timezone.utc),
        )
        .count()
    )
    if active_count >= 10:
        raise HTTPException(status_code=429, detail="Too many active challenges. Wait for existing ones to expire.")

    expires_at = datetime.now(timezone.utc) + timedelta(minutes=5)
    ch = CaptureChallenge(user_id=user.id, expires_at=expires_at)
    db.add(ch)
    db.commit()
    db.refresh(ch)
    return CaptureChallengeOut(id=ch.id, expires_at=ch.expires_at)


async def _save_upload(file: UploadFile, dst: Path) -> str:
    """Save uploaded file asynchronously and return its SHA-256 hex digest."""
    dst.parent.mkdir(parents=True, exist_ok=True)
    h = hashlib.sha256()
    total = 0
    async with aiofiles.open(dst, "wb") as out:
        while True:
            chunk = await file.read(1024 * 1024)
            if not chunk:
                break
            total += len(chunk)
            if total > MAX_UPLOAD_BYTES:
                # Clean up partial file
                await out.close()
                dst.unlink(missing_ok=True)
                raise HTTPException(status_code=413, detail=f"File too large (max {MAX_UPLOAD_BYTES // (1024*1024)} MB)")
            await out.write(chunk)
            h.update(chunk)
    return h.hexdigest()


def _score_from_live(lat: float, lon: float, aurora_probability: float, cloud_cover: float, kp_index: float) -> int:
    p = 60.0 * aurora_probability
    c = 35.0 * (1.0 - cloud_cover)
    k = 20.0 * (kp_index / 9.0)
    lat_bonus = 5.0 * min(1.0, max(0.0, (abs(lat) - 45.0) / 25.0))
    return int(round(max(0.0, p + c + k + lat_bonus)))


@router.post("/upload", response_model=CaptureUploadResponse)
async def upload_capture(
    file: UploadFile = File(...),
    challenge_id: str = Form(...),
    lat: float = Form(...),
    lon: float = Form(...),
    city: str = Form(""),
    country: str = Form(""),
    heading_deg: float = Form(0.0),
    pitch_deg: float = Form(0.0),
    exposure_s: float = Form(0.0),
    iso: int = Form(0),
    quest_id: Optional[int] = Form(None),
    client_sha256: str = Form(""),
    user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Verify challenge
    ch = (
        db.query(CaptureChallenge)
        .filter(CaptureChallenge.id == challenge_id)
        .filter(CaptureChallenge.user_id == user.id)
        .first()
    )
    if not ch:
        raise HTTPException(status_code=404, detail="challenge not found")
    if datetime.now(timezone.utc) > ch.expires_at:
        db.delete(ch)
        db.commit()
        raise HTTPException(status_code=400, detail="challenge expired")

    # Resolve quest if provided
    quest: Quest | None = None
    if quest_id is not None:
        quest = db.query(Quest).filter(Quest.id == quest_id).first()
        if not quest:
            raise HTTPException(status_code=404, detail="quest not found")

    # Validate file extension
    safe_ext = os.path.splitext(file.filename or "capture.jpg")[1].lower()
    if safe_ext not in {".jpg", ".jpeg", ".png", ".heic"}:
        safe_ext = ".jpg"
    rel = f"u{user.id}/{challenge_id}{safe_ext}"
    dst = Path(settings.media_dir) / rel
    server_sha = await _save_upload(file, dst)

    verified = True
    if client_sha256 and client_sha256.lower() != server_sha.lower():
        verified = False

    # Burn the challenge (one-time)
    db.delete(ch)
    db.commit()

    # Compute score using forecast
    f = await get_forecast(lat, lon, now=datetime.now(timezone.utc))
    score = _score_from_live(lat, lon, f.aurora_probability, f.cloud_cover, f.kp_index)
    if quest:
        score += int(quest.points)

    cap = Capture(
        user_id=user.id,
        quest_id=quest.id if quest else None,
        lat=lat,
        lon=lon,
        city=(city or "").strip()[:120],
        country=(country or "").strip()[:120],
        heading_deg=float(heading_deg),
        pitch_deg=float(pitch_deg),
        exposure_s=float(exposure_s),
        iso=int(iso),
        sha256=server_sha,
        verified=bool(verified),
        score=int(score),
        media_url=f"/media/{rel}",
    )
    db.add(cap)
    db.commit()
    db.refresh(cap)
    return CaptureUploadResponse(capture=cap, awarded_points=cap.score)
