"""Pydantic request/response schemas (kept separate from table models)."""

from datetime import date, datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, confloat

# Local-first email type: validates the shape without DNS/MX lookups, so the
# demo account (demo@halflife.local) works and tests are deterministic offline.
Email = Annotated[str, StringConstraints(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")]


# --- Auth ---
class UserCreate(BaseModel):
    email: Email
    password: str = Field(min_length=6, max_length=128)


class UserLogin(BaseModel):
    email: Email
    password: str


class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: Email
    created_at: datetime


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic


# --- Belief ---
class BeliefBase(BaseModel):
    statement: str = Field(min_length=1, max_length=500)
    category: str = Field(default="general", max_length=40)
    confidence: confloat(ge=0.0, le=1.0) = 0.5
    evidence: str = Field(default="", max_length=4000)
    source_url: str | None = Field(default=None, max_length=2000)
    cadence_days: int = Field(default=30, ge=1, le=365)


class BeliefCreate(BeliefBase):
    pass


class BeliefUpdate(BaseModel):
    statement: str | None = Field(default=None, min_length=1, max_length=500)
    category: str | None = Field(default=None, max_length=40)
    evidence: str | None = Field(default=None, max_length=4000)
    source_url: str | None = Field(default=None, max_length=2000)
    cadence_days: int | None = Field(default=None, ge=1, le=365)


class BeliefRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    statement: str
    category: str
    confidence: float
    evidence: str
    source_url: str | None
    cadence_days: int
    created_at: datetime
    updated_at: datetime
    next_review_at: date
    outcome: bool | None
    resolved_at: datetime | None
    review_count: int = 0


# --- Review ---
class ReviewCreate(BaseModel):
    confidence: confloat(ge=0.0, le=1.0)
    note: str = Field(default="", max_length=4000)


class ReviewResolve(BaseModel):
    outcome: bool
    confidence: confloat(ge=0.0, le=1.0) = 0.5
    note: str = Field(default="", max_length=4000)


class ReviewRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    confidence: float
    note: str
    resolved: bool
    created_at: datetime


# --- Stats ---
class BucketPoint(BaseModel):
    confidence: float  # upper edge of bucket (0.1, 0.2, ...)
    actual: float  # fraction that came true in this bucket
    count: int


class CalibrationPoint(BaseModel):
    label: str
    confidence: float  # the confidence assigned at resolution time
    outcome: bool


class DecayPoint(BaseModel):
    label: str
    age_days: int  # days since creation
    confidence: float  # latest confidence at that point


class Stats(BaseModel):
    total_beliefs: int
    open_beliefs: int
    resolved_beliefs: int
    stale_beliefs: int  # past next_review_at and not resolved
    avg_confidence: float
    calibration: list[BucketPoint]
    calibration_by_belief: list[CalibrationPoint]
    decay: list[DecayPoint]
    categories: dict[str, int]
