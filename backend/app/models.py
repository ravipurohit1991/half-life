"""SQLModel table definitions.

A Belief is a claim you hold to be true, rated by confidence (0..1) and
treated as perishable inventory. Each re-rating is a Review record, so the
history of confidence over time is what powers decay and calibration views.
"""

from datetime import date, datetime, timezone

from sqlmodel import Field, SQLModel


def _now() -> datetime:
    return datetime.now(timezone.utc)


class User(SQLModel, table=True):
    __tablename__ = "user"

    id: int | None = Field(default=None, primary_key=True)
    email: str = Field(index=True, unique=True, nullable=False)
    hashed_password: str = Field(nullable=False)
    is_active: bool = Field(default=True, nullable=False)
    is_superuser: bool = Field(default=False, nullable=False)
    created_at: datetime = Field(default_factory=_now, nullable=False)


class Belief(SQLModel, table=True):
    __tablename__ = "belief"

    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", nullable=False, index=True)

    statement: str = Field(nullable=False)
    category: str = Field(default="general", nullable=False, index=True)

    # Current confidence, 0..1. Updated on every Review.
    confidence: float = Field(default=0.5, nullable=False)

    evidence: str = Field(default="", nullable=False)
    source_url: str | None = Field(default=None)

    # Review cadence in days; the app surfaces stale beliefs using this.
    cadence_days: int = Field(default=30, nullable=False)

    created_at: datetime = Field(default_factory=_now, nullable=False)
    updated_at: datetime = Field(default_factory=_now, nullable=False)
    next_review_at: date = Field(nullable=False, index=True)

    # Resolution state. outcome is None while the belief is still "open".
    outcome: bool | None = Field(default=None)
    resolved_at: datetime | None = Field(default=None)


class Review(SQLModel, table=True):
    __tablename__ = "review"

    id: int | None = Field(default=None, primary_key=True)
    belief_id: int = Field(foreign_key="belief.id", nullable=False, index=True)

    # Confidence recorded at this review moment (0..1).
    confidence: float = Field(nullable=False)
    note: str = Field(default="", nullable=False)

    # True when this review resolved the belief (sets outcome).
    resolved: bool = Field(default=False, nullable=False)

    created_at: datetime = Field(default_factory=_now, nullable=False, index=True)
