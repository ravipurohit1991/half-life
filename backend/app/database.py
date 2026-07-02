"""Database engine and session handling (SQLModel)."""

from collections.abc import Generator
from pathlib import Path

from sqlalchemy.engine.url import make_url
from sqlmodel import Session, SQLModel, create_engine

from app.config import settings


def _ensure_sqlite_dir() -> None:
    """Create the parent directory of a file-based SQLite database if missing."""
    if not settings.is_sqlite:
        return
    db_name = make_url(settings.DATABASE_URL).database
    if not db_name:
        return  # in-memory
    parent = Path(db_name).parent
    if str(parent) and not parent.exists():
        parent.mkdir(parents=True, exist_ok=True)


# SQLite needs check_same_thread=False for FastAPI's threaded use.
connect_args = {"check_same_thread": False} if settings.is_sqlite else {}

_ensure_sqlite_dir()
engine = create_engine(
    settings.DATABASE_URL,
    echo=False,
    connect_args=connect_args,
)


def init_db() -> None:
    """Create all tables. Called on app startup."""
    # Import models so SQLModel registers them before create_all.
    from app import models  # noqa: F401

    SQLModel.metadata.create_all(engine)


def get_session() -> Generator[Session, None, None]:
    with Session(engine) as session:
        yield session
