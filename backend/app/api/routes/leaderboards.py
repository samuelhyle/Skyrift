from datetime import date, datetime, time, timedelta, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.capture import Capture
from app.models.squad import Squad
from app.models.user import User
from app.schemas.leaderboard import LeaderboardOut, LeaderboardRow

router = APIRouter(prefix="/leaderboards", tags=["leaderboards"])


def _day_bounds(d: date) -> tuple[datetime, datetime]:
    start = datetime.combine(d, time.min).replace(tzinfo=timezone.utc)
    end = start + timedelta(days=1)
    return start, end


def _rows_from_query(db: Session, q, limit: int) -> list[LeaderboardRow]:
    rows = q.limit(limit).all()
    out: list[LeaderboardRow] = []
    for i, (uid, name, pts) in enumerate(rows, start=1):
        out.append(
            LeaderboardRow(
                rank=i,
                user_id=int(uid),
                display_name=(name or f"User {uid}"),
                points=int(pts or 0),
            )
        )
    return out


@router.get("/city", response_model=LeaderboardOut)
def city_leaderboard(
    day: date | None = Query(None),
    city: str | None = Query(None),
    limit: int = Query(25, ge=1, le=100),
    user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    d = day or datetime.now(timezone.utc).date()
    label = (city or user.city or "").strip()
    if not label:
        label = "Unknown"
    start, end = _day_bounds(d)

    q = (
        db.query(Capture.user_id, User.display_name, func.coalesce(func.sum(Capture.score), 0).label("pts"))
        .join(User, User.id == Capture.user_id)
        .filter(Capture.created_at >= start, Capture.created_at < end)
        .filter(Capture.city == label)
        .group_by(Capture.user_id, User.display_name)
        .order_by(func.sum(Capture.score).desc())
    )
    return LeaderboardOut(scope="city", day=d, label=label, rows=_rows_from_query(db, q, limit))


@router.get("/squad", response_model=LeaderboardOut)
def squad_leaderboard(
    day: date | None = Query(None),
    limit: int = Query(25, ge=1, le=100),
    user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    d = day or datetime.now(timezone.utc).date()
    start, end = _day_bounds(d)

    squad_name = "No Squad"
    if user.squad_id:
        squad = db.query(Squad).filter(Squad.id == user.squad_id).first()
        if squad:
            squad_name = squad.name

    if not user.squad_id:
        return LeaderboardOut(scope="squad", day=d, label=squad_name, rows=[])

    q = (
        db.query(Capture.user_id, User.display_name, func.coalesce(func.sum(Capture.score), 0).label("pts"))
        .join(User, User.id == Capture.user_id)
        .filter(Capture.created_at >= start, Capture.created_at < end)
        .filter(User.squad_id == user.squad_id)
        .group_by(Capture.user_id, User.display_name)
        .order_by(func.sum(Capture.score).desc())
    )
    return LeaderboardOut(scope="squad", day=d, label=squad_name, rows=_rows_from_query(db, q, limit))


@router.get("/global", response_model=LeaderboardOut)
def global_leaderboard(
    day: date | None = Query(None),
    limit: int = Query(25, ge=1, le=100),
    _user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    d = day or datetime.now(timezone.utc).date()
    start, end = _day_bounds(d)
    q = (
        db.query(Capture.user_id, User.display_name, func.coalesce(func.sum(Capture.score), 0).label("pts"))
        .join(User, User.id == Capture.user_id)
        .filter(Capture.created_at >= start, Capture.created_at < end)
        .group_by(Capture.user_id, User.display_name)
        .order_by(func.sum(Capture.score).desc())
    )
    return LeaderboardOut(scope="global", day=d, label="Global", rows=_rows_from_query(db, q, limit))
