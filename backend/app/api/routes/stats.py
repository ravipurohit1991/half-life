"""Stats endpoint: calibration, decay, and portfolio summary."""

from fastapi import APIRouter, Depends
from sqlmodel import Session

from app import crud
from app.deps import get_current_user, get_db
from app.models import User
from app.schemas import Stats

router = APIRouter(prefix="/stats", tags=["stats"])


@router.get("", response_model=Stats)
def get_stats(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return crud.compute_stats(db, user)
