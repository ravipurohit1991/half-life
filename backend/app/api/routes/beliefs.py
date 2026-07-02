"""Belief CRUD endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session

from app import crud
from app.deps import get_current_user, get_db
from app.models import User
from app.schemas import BeliefCreate, BeliefRead, BeliefUpdate

router = APIRouter(prefix="/beliefs", tags=["beliefs"])


@router.get("", response_model=list[BeliefRead])
def list_beliefs(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return crud.list_beliefs(db, user)


@router.post("", response_model=BeliefRead, status_code=status.HTTP_201_CREATED)
def create_belief(
    payload: BeliefCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return crud.create_belief(db, user, payload)


@router.get("/{belief_id}", response_model=BeliefRead)
def get_belief(
    belief_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    belief = crud.get_belief(db, user, belief_id)
    if belief is None:
        raise HTTPException(status_code=404, detail="Belief not found")
    return crud._to_read(db, belief)  # noqa: SLF001


@router.patch("/{belief_id}", response_model=BeliefRead)
def update_belief(
    belief_id: int,
    payload: BeliefUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    updated = crud.update_belief(db, user, belief_id, payload)
    if updated is None:
        raise HTTPException(status_code=404, detail="Belief not found")
    return updated


@router.delete("/{belief_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_belief(
    belief_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if not crud.delete_belief(db, user, belief_id):
        raise HTTPException(status_code=404, detail="Belief not found")
    return None
