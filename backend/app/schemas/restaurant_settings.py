"""Restaurant settings schemas (singleton configuration)."""
from __future__ import annotations

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class RestaurantSettingsRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    address: str
    latitude: float | None
    longitude: float | None
    is_open: bool
    delivery_radius_km: Decimal
    delivery_base_fee: Decimal
    free_delivery_threshold: Decimal | None
    min_order_value: Decimal
    upi_id: str
    currency: str
    contact_phone: str
    contact_email: str


class RestaurantSettingsUpdate(BaseModel):
    name: str | None = None
    address: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    is_open: bool | None = None
    delivery_radius_km: Decimal | None = Field(default=None, ge=0, le=50)
    delivery_base_fee: Decimal | None = Field(default=None, ge=0)
    free_delivery_threshold: Decimal | None = Field(default=None, ge=0)
    min_order_value: Decimal | None = Field(default=None, ge=0)
    upi_id: str | None = None
    currency: str | None = None
    contact_phone: str | None = None
    contact_email: str | None = None


class RestaurantPublicStatus(BaseModel):
    """Public-facing status (never exposes internal settings)."""

    name: str
    is_open: bool
    location: str
    delivery: dict
    payment_methods: list[str]
    upi_id: str
    contact: dict
