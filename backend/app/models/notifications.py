"""Notification outbox. Orders are never lost if push delivery fails (retry later)."""
from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin


class Notification(Base, TimestampMixin):
    __tablename__ = "notifications"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    order_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("orders.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    notification_type: Mapped[str] = mapped_column(String(60))  # NEW_ORDER, STATUS_CHANGE, ...
    title: Mapped[str] = mapped_column(String(200))
    message: Mapped[str] = mapped_column(Text(), default="")
    delivery_status: Mapped[str] = mapped_column(String(30), default="PENDING")  # PENDING/SENT/FAILED
    attempts: Mapped[int] = mapped_column(Integer(), default=0)
    last_attempt_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    order: Mapped["Order"] = relationship("Order", back_populates="notifications")
