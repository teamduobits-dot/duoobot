"""FastAPI application factory for Mahalaxmi Multi Cuisine.

Phase 2 mounts the full public/admin route tree (auth, menu, restaurant, orders)
and seeds the initial admin + settings row on startup.
"""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import SessionLocal, create_all
from app.core.exceptions import add_exception_handlers
from app.routers import auth, health, menu, notifications, orders, payments, push, restaurant, system
from app.services.auth import ensure_initial_admin
from app.services.settings import ensure_settings


def _seed_on_startup() -> None:
    """Idempotent: ensure settings row + initial admin exist.

    In production the schema is managed by Alembic; this only guarantees the seed
    data exists so the frontend works out of the box. It is a no-op if already present.
    """
    from app.core.database import engine  # noqa: F401 — ensures imports

    with SessionLocal() as db:
        ensure_settings(db)
        ensure_initial_admin(db)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Only create tables on SQLite (dev/tests). Production uses Alembic.
    if settings.DATABASE_URL.startswith("sqlite"):
        create_all()
    _seed_on_startup()
    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.PROJECT_NAME,
        version=settings.VERSION,
        description="Direct food-ordering & self-delivery API for Mahalaxmi Multi Cuisine.",
        openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
        docs_url="/docs",
        lifespan=lifespan,
    )

    # CORS restricted to the frontend origin(s) only.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["*"],
    )

    add_exception_handlers(app)

    # Mount routers under the versioned prefix.
    app.include_router(health.router, prefix=settings.API_V1_PREFIX)
    app.include_router(system.router, prefix=settings.API_V1_PREFIX)
    app.include_router(auth.router, prefix=settings.API_V1_PREFIX)
    app.include_router(restaurant.router, prefix=settings.API_V1_PREFIX)
    app.include_router(restaurant.admin_router, prefix=settings.API_V1_PREFIX)
    app.include_router(menu.router, prefix=settings.API_V1_PREFIX)
    app.include_router(menu.admin_router, prefix=settings.API_V1_PREFIX)
    app.include_router(orders.router, prefix=settings.API_V1_PREFIX)
    app.include_router(orders.admin_router, prefix=settings.API_V1_PREFIX)
    app.include_router(payments.router, prefix=settings.API_V1_PREFIX)
    app.include_router(push.router, prefix=settings.API_V1_PREFIX)
    app.include_router(notifications.router, prefix=settings.API_V1_PREFIX)

    @app.get("/", tags=["root"])
    def root():
        return {
            "service": settings.PROJECT_NAME,
            "version": settings.VERSION,
            "docs": "/docs",
            "api": settings.API_V1_PREFIX,
        }

    return app


app = create_app()
