"""Review endpoints: re-rate a belief, resolve it, or reopen it."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session

from app import crud
from app.deps import get_current_user, get_db
from app.models import User
from app.schemas import BeliefRead, ReviewCreate, ReviewRead, ReviewResolve

router = APIRouter(prefix="/beliefs", tags=["reviews"])


@router.get("/{belief_id}/reviews", response_model=list[ReviewRead])
def list_reviews(
    belief_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if crud.get_belief(db, user, belief_id) is None:
        raise HTTPException(status_code=404, detail="Belief not found")
    return crud.list_reviews(db, user, belief_id)


@router.post("/{belief_id}/reviews", response_model=BeliefRead)
def add_review(
    belief_id: int,
    payload: ReviewCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = crud.add_review(db, user, belief_id, payload)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Belief is resolved or not found.",
        )
    return result


@router.post("/{belief_id}/resolve", response_model=BeliefRead)
def resolve_belief(
    belief_id: int,
    payload: ReviewResolve,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = crud.resolve_belief(db, user, belief_id, payload)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Belief is already resolved or not found.",
        )
    return result


@router.post("/{belief_id}/reopen", response_model=BeliefRead)
def reopen_belief(
    belief_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = crud.reopen_belief(db, user, belief_id)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Belief is not resolved or not found.",
        )
    return result
