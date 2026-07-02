"""FastAPI dependencies: DB session and current-user extraction."""

from collections.abc import Generator

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlmodel import Session, select

from app.database import get_session
from app.models import User
from app.security import decode_access_token

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")


def get_db() -> Generator[Session, None, None]:
    yield from get_session()


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    credentials_exc = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    user_id = decode_access_token(token)
    if user_id is None:
        raise credentials_exc
    try:
        uid = int(user_id)
    except ValueError as exc:
        raise credentials_exc from exc

    user = db.get(User, uid)
    if user is None or not user.is_active:
        raise credentials_exc
    return user


def require_registration_allowed() -> None:
    """Block registration when ALLOW_NEW_REGISTRATIONS is false."""
    from app.config import settings

    if not settings.ALLOW_NEW_REGISTRATIONS:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="New registrations are disabled on this instance.",
        )


def get_user_by_email(db: Session, email: str) -> User | None:
    return db.exec(select(User).where(User.email == email)).first()
