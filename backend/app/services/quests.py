from __future__ import annotations

from datetime import date
import hashlib

from sqlalchemy.orm import Session

from app.models.quest import Quest

TEMPLATES = [
    ("Sky Watch", "Spend 10 minutes looking {dir} and log a check-in.", 50),
    ("ISS Spotter", "Catch an ISS pass or a bright satellite and note the time.", 75),
    ("Darkness Scout", "Move 1 km away from your last spot (or to a darker place).", 60),
    ("Jupiter Hunt", "Find Jupiter in the sky and take a steady photo.", 70),
    ("Aurora Proof", "Capture any visible aurora band or glow.", 120),
    ("Cloud Gap", "Find a clear patch of sky and take a 10-second exposure.", 80),
]


def _seed(day: date) -> int:
    digest = hashlib.sha256(day.isoformat().encode("utf-8")).digest()
    return int.from_bytes(digest[:8], "big")


def ensure_quests_for_day(db: Session, day: date, lat: float | None = None) -> list[Quest]:
    existing = db.query(Quest).filter(Quest.day == day).all()
    if existing:
        return existing

    # Use latitude to determine hemisphere-appropriate direction
    direction = "north" if (lat is None or lat >= 0) else "south"

    s = _seed(day)
    picks = []
    for i in range(5):
        idx = (s >> (i * 8)) % len(TEMPLATES)
        picks.append(TEMPLATES[idx])

    created: list[Quest] = []
    for title, desc, points in picks:
        q = Quest(day=day, title=title, description=desc.format(dir=direction), points=points)
        db.add(q)
        created.append(q)

    db.commit()
    for q in created:
        db.refresh(q)
    return created
