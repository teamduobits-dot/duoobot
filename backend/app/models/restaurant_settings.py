"""Single-row restaurant configuration (delivery radius/charge, UPI, open/closed, etc.)."""
from __future__ import annotations

from decimal import Decimal

from sqlalchemy import Boolean, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin


class RestaurantSettings(Base, TimestampMixin):
    __tablename__ = "restaurant_settings"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)  # singleton (id=1)
    name: Mapped[str] = mapped_column(String(120), default="Mahalaxmi Multi Cuisine")
    address: Mapped[str] = mapped_column(Text(), default="")
    latitude: Mapped[float | None] = mapped_column(nullable=True)
    longitude: Mapped[float | None] = mapped_column(nullable=True)

    is_open: Mapped[bool] = mapped_column(Boolean(), default=True)

    # Delivery configuration
    delivery_radius_km: Mapped[Decimal] = mapped_column(Numeric(6, 2), default=Decimal("5"))
    delivery_base_fee: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0"))
    free_delivery_threshold: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    min_order_value: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0"))

    # Payments
    upi_id: Mapped[str] = mapped_column(String(120), default="")
    currency: Mapped[str] = mapped_column(String(8), default="INR")

    # Contact
    contact_phone: Mapped[str] = mapped_column(String(40), default="")
    contact_email: Mapped[str] = mapped_column(String(120), default="")
