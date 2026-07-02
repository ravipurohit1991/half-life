"""Application configuration via pydantic-settings.

All values come from environment variables (or .env). No secrets are
hardcoded here — see .env.example for the full list of defaults.
"""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Database — SQLite by default for zero-friction local runs.
    DATABASE_URL: str = "sqlite:///./data/halflife.db"

    # Auth.
    SECRET_KEY: str = "change-me-in-production-please-use-a-long-random-string"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # one week
    ALGORITHM: str = "HS256"

    # CORS.
    BACKEND_CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

    # Single-user local-first: allow new registrations by default.
    ALLOW_NEW_REGISTRATIONS: bool = True

    # Demo seed credentials.
    SEED_DEMO_EMAIL: str = "demo@halflife.local"
    SEED_DEMO_PASSWORD: str = "demo1234"

    PROJECT_NAME: str = "Half-Life API"
    API_V1_STR: str = "/api/v1"

    @property
    def cors_origins(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.BACKEND_CORS_ORIGINS.split(",")
            if origin.strip()
        ]

    @property
    def is_sqlite(self) -> bool:
        return self.DATABASE_URL.startswith("sqlite")


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
