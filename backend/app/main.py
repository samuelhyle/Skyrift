import asyncio
from contextlib import asynccontextmanager
from datetime import datetime, timezone
import logging
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.db.session import engine, SessionLocal
from app.db.base import Base
# Import models so SQLAlchemy registers tables
from app.models import user, quest, capture, squad, capture_challenge  # noqa: F401
from app.models.capture_challenge import CaptureChallenge

from app.api.routes.auth import router as auth_router
from app.api.routes.feed import router as feed_router
from app.api.routes.quests import router as quests_router
from app.api.routes.captures import router as captures_router
from app.api.routes.users import router as users_router
from app.api.routes.squads import router as squads_router
from app.api.routes.leaderboards import router as leaderboards_router

logger = logging.getLogger("skyrift")


async def _cleanup_expired_challenges():
    """Periodically delete expired challenge tokens to prevent table bloat."""
    while True:
        await asyncio.sleep(300)  # every 5 minutes
        try:
            db = SessionLocal()
            deleted = (
                db.query(CaptureChallenge)
                .filter(CaptureChallenge.expires_at < datetime.now(timezone.utc))
                .delete(synchronize_session=False)
            )
            db.commit()
            if deleted:
                logger.info("Cleaned up %d expired challenges", deleted)
        except Exception:
            logger.exception("Challenge cleanup failed")
        finally:
            db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    os.makedirs(settings.media_dir, exist_ok=True)
    cleanup_task = asyncio.create_task(_cleanup_expired_challenges())
    yield
    cleanup_task.cancel()


def create_app() -> FastAPI:
    app = FastAPI(title="SkyRift API", version="0.1.0", lifespan=lifespan)

    origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins or ["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Serve uploaded media (dev-friendly). In production, put this behind a CDN.
    app.mount("/media", StaticFiles(directory=settings.media_dir), name="media")

    app.include_router(auth_router)
    app.include_router(users_router)
    app.include_router(feed_router)
    app.include_router(quests_router)
    app.include_router(captures_router)
    app.include_router(squads_router)
    app.include_router(leaderboards_router)

    @app.get("/health")
    def health():
        return {"status": "ok", "version": "0.1.0"}

    return app


app = create_app()
