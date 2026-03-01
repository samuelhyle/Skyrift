from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.squad import Squad
from app.schemas.squad import SquadCreate, SquadJoin, SquadOut

router = APIRouter(prefix="/squads", tags=["squads"])


@router.get("/me", response_model=SquadOut | None)
def my_squad(user=Depends(get_current_user), db: Session = Depends(get_db)):
    if not user.squad_id:
        return None
    s = db.query(Squad).filter(Squad.id == user.squad_id).first()
    return s


@router.post("", response_model=SquadOut)
def create_squad(payload: SquadCreate, user=Depends(get_current_user), db: Session = Depends(get_db)):
    name = (payload.name or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="name required")
    squad = Squad(name=name, owner_user_id=user.id)
    db.add(squad)
    db.commit()
    db.refresh(squad)

    user.squad_id = squad.id
    db.add(user)
    db.commit()
    return squad


@router.post("/join", response_model=SquadOut)
def join_squad(payload: SquadJoin, user=Depends(get_current_user), db: Session = Depends(get_db)):
    code = (payload.join_code or "").strip().upper()
    if not code:
        raise HTTPException(status_code=400, detail="join_code required")
    squad = db.query(Squad).filter(Squad.join_code == code).first()
    if not squad:
        raise HTTPException(status_code=404, detail="squad not found")
    user.squad_id = squad.id
    db.add(user)
    db.commit()
    return squad


@router.post("/leave")
def leave_squad(user=Depends(get_current_user), db: Session = Depends(get_db)):
    user.squad_id = None
    db.add(user)
    db.commit()
    return {"left": True}
