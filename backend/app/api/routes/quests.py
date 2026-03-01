from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.schemas.quest import QuestOut
from app.services.quests import ensure_quests_for_day

router = APIRouter(prefix="/quests", tags=["quests"])


@router.get("/today", response_model=list[QuestOut])
def get_today_quests(
    _user=Depends(get_current_user), db: Session = Depends(get_db)
):
    return ensure_quests_for_day(db, date.today())
