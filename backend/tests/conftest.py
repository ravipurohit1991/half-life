"""Pytest fixtures: a fresh in-memory SQLite FastAPI client per test."""

import os

os.environ.setdefault("DATABASE_URL", "sqlite://")
os.environ.setdefault("SECRET_KEY", "test-secret-not-for-production")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402
from sqlmodel import Session, SQLModel, create_engine  # noqa: E402

import app.database as dbmod  # noqa: E402
import app.main as mainmod  # noqa: E402
from app.main import app  # noqa: E402


def _make_engine():
    # StaticPool keeps a single connection so the in-memory DB is shared
    # across requests within one test, and is rebuilt fresh each test.
    return create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )


@pytest.fixture()
def client():
    engine = _make_engine()
    SQLModel.metadata.create_all(engine)

    dbmod.engine = engine
    mainmod.init_db = lambda: SQLModel.metadata.create_all(engine)

    def override_session():
        with Session(engine) as s:
            yield s

    app.dependency_overrides[dbmod.get_session] = override_session
    yield TestClient(app)
    app.dependency_overrides.clear()
    SQLModel.metadata.drop_all(engine)
