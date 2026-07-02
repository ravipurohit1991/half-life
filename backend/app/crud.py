"""Business logic: beliefs, reviews, and stats computations."""

from datetime import date, datetime, timedelta, timezone

from sqlmodel import Session, func, select

from app.models import Belief, Review, User
from app.schemas import (
    BeliefCreate,
    BeliefRead,
    BeliefUpdate,
    BucketPoint,
    CalibrationPoint,
    DecayPoint,
    ReviewCreate,
    ReviewResolve,
    Stats,
)


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _today() -> date:
    return _now().date()


# --- Beliefs ---
def list_beliefs(db: Session, user: User) -> list[BeliefRead]:
    rows = db.exec(
        select(Belief)
        .where(Belief.user_id == user.id)
        .order_by(Belief.next_review_at, Belief.created_at.desc())
    ).all()
    return [_to_read(db, b) for b in rows]


def get_belief(db: Session, user: User, belief_id: int) -> Belief | None:
    b = db.get(Belief, belief_id)
    if b is None or b.user_id != user.id:
        return None
    return b


def create_belief(db: Session, user: User, data: BeliefCreate) -> BeliefRead:
    today = _today()
    next_review = today + timedelta(days=data.cadence_days)
    belief = Belief(
        user_id=user.id,
        statement=data.statement,
        category=data.category,
        confidence=data.confidence,
        evidence=data.evidence,
        source_url=data.source_url,
        cadence_days=data.cadence_days,
        next_review_at=next_review,
    )
    db.add(belief)
    db.commit()
    db.refresh(belief)

    # Seed an initial review so the confidence history starts at creation.
    db.add(
        Review(
            belief_id=belief.id,
            confidence=belief.confidence,
            note="Initial confidence at creation.",
        )
    )
    db.commit()
    return _to_read(db, belief)


def update_belief(
    db: Session, user: User, belief_id: int, data: BeliefUpdate
) -> BeliefRead | None:
    belief = get_belief(db, user, belief_id)
    if belief is None:
        return None
    changed = False
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None and getattr(belief, field) != value:
            setattr(belief, field, value)
            changed = True
            if field == "cadence_days":
                belief.next_review_at = _today() + timedelta(days=belief.cadence_days)
    if changed:
        belief.updated_at = _now()
        db.add(belief)
        db.commit()
        db.refresh(belief)
    return _to_read(db, belief)


def delete_belief(db: Session, user: User, belief_id: int) -> bool:
    belief = get_belief(db, user, belief_id)
    if belief is None:
        return False
    reviews = db.exec(select(Review).where(Review.belief_id == belief_id)).all()
    for r in reviews:
        db.delete(r)
    db.delete(belief)
    db.commit()
    return True


# --- Reviews ---
def list_reviews(db: Session, user: User, belief_id: int) -> list[Review]:
    belief = get_belief(db, user, belief_id)
    if belief is None:
        return []
    return list(
        db.exec(
            select(Review)
            .where(Review.belief_id == belief_id)
            .order_by(Review.created_at)
        ).all()
    )


def add_review(
    db: Session, user: User, belief_id: int, data: ReviewCreate
) -> BeliefRead | None:
    belief = get_belief(db, user, belief_id)
    if belief is None or belief.outcome is not None:
        return None  # can't review a resolved belief
    belief.confidence = data.confidence
    belief.next_review_at = _today() + timedelta(days=belief.cadence_days)
    belief.updated_at = _now()
    db.add(belief)
    db.add(
        Review(
            belief_id=belief.id,
            confidence=data.confidence,
            note=data.note,
        )
    )
    db.commit()
    db.refresh(belief)
    return _to_read(db, belief)


def resolve_belief(
    db: Session, user: User, belief_id: int, data: ReviewResolve
) -> BeliefRead | None:
    belief = get_belief(db, user, belief_id)
    if belief is None or belief.outcome is not None:
        return None  # already resolved
    belief.outcome = data.outcome
    belief.confidence = data.confidence
    belief.resolved_at = _now()
    belief.updated_at = _now()
    db.add(belief)
    db.add(
        Review(
            belief_id=belief.id,
            confidence=data.confidence,
            note=data.note,
            resolved=True,
        )
    )
    db.commit()
    db.refresh(belief)
    return _to_read(db, belief)


def reopen_belief(db: Session, user: User, belief_id: int) -> BeliefRead | None:
    belief = get_belief(db, user, belief_id)
    if belief is None or belief.outcome is None:
        return None
    belief.outcome = None
    belief.resolved_at = None
    belief.next_review_at = _today() + timedelta(days=belief.cadence_days)
    belief.updated_at = _now()
    db.add(belief)
    db.commit()
    db.refresh(belief)
    return _to_read(db, belief)


# --- Helpers ---
def _review_count(db: Session, belief_id: int) -> int:
    return db.exec(
        select(func.count(Review.id)).where(Review.belief_id == belief_id)
    ).one()


def _to_read(db: Session, belief: Belief) -> BeliefRead:
    return BeliefRead(
        id=belief.id,
        statement=belief.statement,
        category=belief.category,
        confidence=belief.confidence,
        evidence=belief.evidence,
        source_url=belief.source_url,
        cadence_days=belief.cadence_days,
        created_at=belief.created_at,
        updated_at=belief.updated_at,
        next_review_at=belief.next_review_at,
        outcome=belief.outcome,
        resolved_at=belief.resolved_at,
        review_count=_review_count(db, belief.id),
    )


def is_stale(belief: Belief) -> bool:
    return belief.outcome is None and belief.next_review_at < _today()


# --- Stats ---
def compute_stats(db: Session, user: User) -> Stats:
    beliefs = db.exec(select(Belief).where(Belief.user_id == user.id)).all()

    total = len(beliefs)
    open_beliefs = [b for b in beliefs if b.outcome is None]
    resolved = [b for b in beliefs if b.outcome is not None]
    stale = [b for b in open_beliefs if is_stale(b)]
    avg_conf = sum(b.confidence for b in beliefs) / total if total else 0.0

    # Categories tally.
    categories: dict[str, int] = {}
    for b in beliefs:
        categories[b.category] = categories.get(b.category, 0) + 1

    # Calibration: confidence-at-resolution vs actual outcome.
    calib_by_belief: list[CalibrationPoint] = []
    for b in resolved:
        # Confidence at resolution = the resolved review's confidence.
        resolved_review = db.exec(
            select(Review).where(Review.belief_id == b.id, Review.resolved.is_(True))
        ).first()
        conf_at = resolved_review.confidence if resolved_review else b.confidence
        calib_by_belief.append(
            CalibrationPoint(
                label=b.statement[:40], confidence=conf_at, outcome=b.outcome
            )
        )

    calibration = _calibration_buckets(calib_by_belief)

    # Decay: average confidence across beliefs bucketed by age in days.
    decay = _decay_curve(db, beliefs)

    return Stats(
        total_beliefs=total,
        open_beliefs=len(open_beliefs),
        resolved_beliefs=len(resolved),
        stale_beliefs=len(stale),
        avg_confidence=round(avg_conf, 3),
        calibration=calibration,
        calibration_by_belief=calib_by_belief,
        decay=decay,
        categories=categories,
    )


def _calibration_buckets(points: list[CalibrationPoint]) -> list[BucketPoint]:
    # Buckets: [0,.1), [.1,.2), ... [.9,1.0]
    edges = [round(0.1 * i, 1) for i in range(1, 11)]
    buckets: dict[float, list[bool]] = {e: [] for e in edges}
    for p in points:
        # Place into the bucket whose upper edge first exceeds confidence.
        for e in edges:
            if p.confidence < e or (e == 1.0 and p.confidence <= 1.0):
                buckets[e].append(p.outcome)
                break
    result: list[BucketPoint] = []
    for e in edges:
        outcomes = buckets[e]
        actual = (sum(1 for o in outcomes if o) / len(outcomes)) if outcomes else 0.0
        result.append(
            BucketPoint(confidence=e, actual=round(actual, 3), count=len(outcomes))
        )
    return result


def _decay_curve(db: Session, beliefs: list[Belief]) -> list[DecayPoint]:
    """Average current confidence of still-open beliefs, bucketed by age.

    A simpler, robust decay proxy: how does confidence vary with how long a
    belief has been alive? Older open beliefs that haven't been refreshed
    tend to drift, which is exactly the "freshness" signal Half-Life surfaces.
    """
    today = _today()
    buckets: dict[int, list[float]] = {}
    for b in beliefs:
        if b.outcome is not None:
            continue
        age = (today - b.created_at.date()).days
        # 30-day buckets up to 180, then "180+".
        if age < 30:
            key = 0
        elif age < 60:
            key = 30
        elif age < 90:
            key = 60
        elif age < 120:
            key = 90
        elif age < 180:
            key = 120
        else:
            key = 180
        buckets.setdefault(key, []).append(b.confidence)

    labels = {
        0: "0-30d",
        30: "30-60d",
        60: "60-90d",
        90: "90-120d",
        120: "120-180d",
        180: "180d+",
    }
    result: list[DecayPoint] = []
    for key in sorted(buckets.keys()):
        confs = buckets[key]
        avg = sum(confs) / len(confs) if confs else 0.0
        result.append(
            DecayPoint(
                label=labels.get(key, f"{key}d+"),
                age_days=key,
                confidence=round(avg, 3),
            )
        )
    return result
