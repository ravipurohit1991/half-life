"""Seed the database with a demo user and a believable belief portfolio.

Run with:  python -m app.seed

This creates a demo account (see .env: SEED_DEMO_EMAIL / SEED_DEMO_PASSWORD)
and a set of beliefs across categories with realistic review histories and a
mix of resolved/outcomes — enough to populate the calibration and decay views
with meaningful demo data for README screenshots.

Idempotent: re-running updates the demo user's password and refreshes beliefs
only if the portfolio is empty.
"""

from datetime import date, datetime, timedelta, timezone

from sqlmodel import Session, select

from app.config import settings
from app.database import engine, init_db
from app.models import Belief, Review, User
from app.security import hash_password

TODAY = date(2026, 7, 2)  # fixed "today" so the demo is deterministic


def _dt(days_ago: int, hour: int = 9) -> datetime:
    return datetime(
        TODAY.year, TODAY.month, TODAY.day, hour, 0, 0, tzinfo=timezone.utc
    ) - timedelta(days=days_ago)


# (statement, category, confidence_at_creation, cadence_days, created_days_ago,
#  reviews: [(days_ago, confidence, note)], outcome or None, confidence_at_resolution)
DEMO_BELIEFS = [
    (
        "Our churn is driven by pricing, not onboarding friction.",
        "product",
        0.75,
        30,
        140,
        [
            (120, 0.78, "Pricing page A/B leans toward leaving."),
            (60, 0.62, "Cancellation survey: many cite onboarding."),
        ],
        True,
        0.55,
    ),
    (
        "Switching to a monorepo will speed up our delivery.",
        "engineering",
        0.80,
        30,
        130,
        [
            (110, 0.82, "Early signs positive."),
            (55, 0.70, "CI times went up after migration."),
        ],
        True,
        0.65,
    ),
    (
        "The Series B will close by end of Q3.",
        "fundraising",
        0.70,
        30,
        95,
        [(75, 0.74, "Two leads in diligence."), (45, 0.60, "One lead went quiet.")],
        True,
        0.40,
    ),
    (
        "Remote-first hiring widens our talent pool meaningfully.",
        "hiring",
        0.90,
        30,
        200,
        [
            (170, 0.90, ""),
            (110, 0.88, ""),
            (40, 0.85, "Some roles still hard to fill locally too."),
        ],
        None,
        None,
    ),
    (
        "Designing in public will attract early design partners.",
        "growth",
        0.65,
        30,
        60,
        [(30, 0.60, "Engagement modest so far.")],
        None,
        None,
    ),
    (
        "Postgres will handle our write throughput through 2027.",
        "engineering",
        0.85,
        30,
        220,
        [(190, 0.85, ""), (130, 0.84, ""), (60, 0.80, "p99 latency creeping up.")],
        None,
        None,
    ),
    (
        "Our CAC will drop below $40 this quarter.",
        "growth",
        0.55,
        30,
        80,
        [(50, 0.58, "Paid channels improving."), (20, 0.50, "CPM rising.")],
        None,
        None,
    ),
    (
        "The key customer will renew at a higher tier.",
        "sales",
        0.88,
        30,
        150,
        [
            (120, 0.88, ""),
            (60, 0.90, "Champion very engaged."),
            (10, 0.92, "Procurement friendly."),
        ],
        True,
        0.95,
    ),
    (
        "Rust is the right choice for the ingestion service.",
        "engineering",
        0.70,
        60,
        175,
        [(115, 0.78, "Throughput gains clear.")],
        None,
        None,
    ),
    (
        "We can ship v1 with a lean 3-person team.",
        "product",
        0.60,
        30,
        50,
        [(20, 0.55, "Scope is creeping.")],
        None,
        None,
    ),
    (
        "The competitor's pivot weakens them in our segment.",
        "market",
        0.72,
        45,
        110,
        [(65, 0.68, "They hired into adjacent space.")],
        None,
        None,
    ),
    (
        "Onboarding completion is the leading indicator of retention.",
        "product",
        0.92,
        30,
        160,
        [(130, 0.92, ""), (70, 0.93, "Cohort data strongly supports."), (10, 0.91, "")],
        True,
        0.95,
    ),
]


def ensure_demo_user(session: Session) -> User:
    user = session.exec(
        select(User).where(User.email == settings.SEED_DEMO_EMAIL)
    ).first()
    if user is None:
        user = User(
            email=settings.SEED_DEMO_EMAIL,
            hashed_password=hash_password(settings.SEED_DEMO_PASSWORD),
        )
        session.add(user)
        session.commit()
        session.refresh(user)
    else:
        user.hashed_password = hash_password(settings.SEED_DEMO_PASSWORD)
        session.add(user)
        session.commit()
    return user


def seed_beliefs(session: Session, user: User) -> None:
    existing = session.exec(select(Belief).where(Belief.user_id == user.id)).first()
    if existing is not None:
        print("Demo portfolio already present — leaving data untouched.")
        return

    for (
        statement,
        category,
        conf0,
        cadence,
        created_days_ago,
        reviews,
        outcome,
        conf_at_res,
    ) in DEMO_BELIEFS:
        created = _dt(created_days_ago)
        next_review = TODAY + timedelta(days=cadence)
        # Resolve a few days after the last re-rating.
        resolved_at = _dt(max(0, reviews[-1][0] - 4)) if outcome else None

        belief = Belief(
            user_id=user.id,
            statement=statement,
            category=category,
            confidence=conf_at_res if outcome else reviews[-1][1],
            evidence="",
            source_url=None,
            cadence_days=cadence,
            created_at=created,
            updated_at=_dt(reviews[-1][0]),
            next_review_at=next_review,
            outcome=outcome,
            resolved_at=resolved_at,
        )
        session.add(belief)
        session.commit()
        session.refresh(belief)

        # Initial review at creation.
        session.add(
            Review(
                belief_id=belief.id,
                confidence=conf0,
                note="Initial confidence at creation.",
                created_at=created,
            )
        )

        # Subsequent re-ratings.
        for days_ago, conf, note in reviews:
            session.add(
                Review(
                    belief_id=belief.id,
                    confidence=conf,
                    note=note,
                    created_at=_dt(days_ago),
                )
            )

        # Resolution review.
        if outcome is not None:
            session.add(
                Review(
                    belief_id=belief.id,
                    confidence=conf_at_res,
                    note="Resolved belief.",
                    resolved=True,
                    created_at=resolved_at or _dt(0),
                )
            )

    session.commit()
    print(f"Seeded {len(DEMO_BELIEFS)} demo beliefs for {user.email}.")


def main() -> None:
    init_db()
    with Session(engine) as session:
        user = ensure_demo_user(session)
        seed_beliefs(session, user)
    print("Seed complete.")
    print(f"  Login: {settings.SEED_DEMO_EMAIL} / {settings.SEED_DEMO_PASSWORD}")


if __name__ == "__main__":
    main()
