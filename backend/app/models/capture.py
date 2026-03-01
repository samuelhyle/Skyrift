from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class Capture(Base):
    __tablename__ = "captures"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    quest_id: Mapped[int | None] = mapped_column(ForeignKey("quests.id"), nullable=True, index=True)
    lat: Mapped[float] = mapped_column(Float, nullable=False)
    lon: Mapped[float] = mapped_column(Float, nullable=False)
    city: Mapped[str] = mapped_column(String(120), default="", nullable=False, index=True)
    country: Mapped[str] = mapped_column(String(120), default="", nullable=False)
    heading_deg: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    pitch_deg: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    exposure_s: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    iso: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    sha256: Mapped[str] = mapped_column(String(64), default="", nullable=False, index=True)
    verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    media_url: Mapped[str] = mapped_column(String(1024), default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    user = relationship("User", backref="captures")
    quest = relationship("Quest", backref="captures")
