"""Order schemas: creation (customer), tracking (customer), admin views."""
from __future__ import annotations

import uuid
from datetime import datetime
from decimal import Decimal
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import OrderStatus, PaymentMethod, PaymentStatus


# ---------- Cart items ----------
class OrderItemInput(BaseModel):
    product_id: uuid.UUID
    variant_id: uuid.UUID | None = None
    quantity: int = Field(ge=1, le=20)
    addon_ids: list[uuid.UUID] = []

    @field_validator("addon_ids")
    @classmethod
    def _dedupe_addons(cls, v):
        seen = set()
        out = []
        for a in v:
            if a not in seen:
                seen.add(a)
                out.append(a)
        return out


class OrderCreate(BaseModel):
    idempotency_key: str = Field(min_length=8, max_length=64)
    customer_name: str = Field(min_length=2, max_length=160)
    customer_phone: str = Field(min_length=10, max_length=40)
    delivery_address: str = Field(min_length=5, max_length=500)
    locality: str = Field(default="", max_length=160)
    landmark: str = Field(default="", max_length=160)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    payment_method: PaymentMethod
    customer_instructions: str = Field(default="", max_length=500)
    coupon_code: str = Field(default="", max_length=60)
    items: list[OrderItemInput] = Field(min_length=1, max_length=50)


# ---------- Reads ----------
class OrderItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    product_name_snapshot: str
    variant_name_snapshot: str
    quantity: int
    unit_price: Decimal
    selected_addons_snapshot: Any
    item_total: Decimal


class OrderRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    order_number: str
    customer_name: str
    customer_phone: str
    delivery_address: str
    locality: str
    landmark: str
    latitude: float | None
    longitude: float | None
    subtotal: Decimal
    delivery_charge: Decimal
    discount: Decimal
    total_amount: Decimal
    payment_method: PaymentMethod
    payment_status: PaymentStatus
    order_status: OrderStatus
    customer_instructions: str
    items: list[OrderItemRead] = []
    created_at: datetime


class OrderCreatedResponse(OrderRead):
    """Extra idempotent-access token returned once at creation time."""

    access_token: str


class OrderTrackRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    order_number: str
    order_status: OrderStatus
    payment_method: PaymentMethod
    payment_status: PaymentStatus
    items: list[OrderItemRead] = []
    subtotal: Decimal
    delivery_charge: Decimal
    discount: Decimal
    total_amount: Decimal
    created_at: datetime


# ---------- Admin status transitions ----------
class OrderStatusUpdate(BaseModel):
    new_status: OrderStatus
    reason: str = Field(default="", max_length=300)


class OrderCancelRequest(BaseModel):
    reason: str = Field(min_length=3, max_length=300)


class OrderSummary(BaseModel):
    """For admin list views."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    order_number: str
    customer_name: str
    customer_phone: str
    total_amount: Decimal
    order_status: OrderStatus
    payment_method: PaymentMethod
    payment_status: PaymentStatus
    created_at: datetime
