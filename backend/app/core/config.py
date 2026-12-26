"""Application configuration loaded from environment variables.

All secrets and environment-specific values are read here. Nothing sensitive is
hardcoded. Falls back to a local SQLite database so the app runs with zero external
setup (used for development and tests in this sandbox).
"""
from __future__ import annotations

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", extra="ignore", case_sensitive=False
    )

    # ---- Application ----
    PROJECT_NAME: str = "Mahalaxmi Multi Cuisine API"
    API_V1_PREFIX: str = "/api/v1"
    ENVIRONMENT: str = "development"  # development | staging | production
    VERSION: str = "0.1.0"

    # ---- Database (DB-agnostic) ----
    # Local dev/tests: sqlite:///./dev.db  |  Production: Supabase Postgres URI
    DATABASE_URL: str = "sqlite:///./dev.db"
    DB_ECHO: bool = False

    # ---- CORS ----
    # Comma-separated list of allowed frontend origins.
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # ---- Security / Auth ----
    JWT_SECRET: str = "dev-secret-change-me"  # OVERWRITE in production via env
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 12

    # ---- Push notifications (Phase 6, optional) ----
    VAPID_SUBJECT: str = "mailto:owner@mahalaxmi.example"
    VAPID_PUBLIC_KEY: str = ""
    VAPID_PRIVATE_KEY: str = ""

    # ---- Supabase (used in Phase 4/6 for storage + realtime) ----
    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""  # NEVER expose to the frontend

    # ---- Initial admin (seed only; set via env in production) ----
    INITIAL_ADMIN_USERNAME: str = "admin"
    INITIAL_ADMIN_PASSWORD: str = "admin123"
    INITIAL_ADMIN_FULL_NAME: str = "Restaurant Owner"

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.lower() == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
