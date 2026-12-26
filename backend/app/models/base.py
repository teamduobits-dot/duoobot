"""Base ORM declarations: declarative Base, timestamp mixin and enum column helper."""
from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, Enum as SAEnum, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.enums import OrderStatus, PaymentMethod, PaymentStatus, UserRole


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )


def enum_column(enum_cls: type):
    """Portable enum type (stored as VARCHAR on every backend).

    Used as the first positional argument to ``mapped_column(...)``.
    """
    return SAEnum(enum_cls, native_enum=False, length=32, validate_strings=True)


__all__ = [
    "Base",
    "TimestampMixin",
    "enum_column",
    "OrderStatus",
    "PaymentStatus",
    "PaymentMethod",
    "UserRole",
]
