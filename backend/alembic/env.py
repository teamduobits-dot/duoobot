"""Alembic migration environment.

The connection URL is read from the application settings (``app.core.config``),
so the same migrations run against local SQLite and Supabase Postgres. The
``sqlalchemy.url`` in alembic.ini is only a fallback.
"""
from __future__ import annotations

from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool

# Import the app so models are registered on Base.metadata.
from app.core.config import settings as app_settings
from app.core.database import Base
from app import models  # noqa: F401  (ensure all models are imported)

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Use the app's configured URL (Postgres in production, SQLite locally).
config.set_main_option("sqlalchemy.url", app_settings.DATABASE_URL)

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
