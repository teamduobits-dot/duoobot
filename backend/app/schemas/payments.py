"""Order payments schemas."""
from __future__ import annotations

import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import PaymentMethod, PaymentStatus


class PaymentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    order_id: uuid.UUID
    payment_method: PaymentMethod
    amount: Decimal
    transaction_reference: str
    payment_status: PaymentStatus
    verified_by: uuid.UUID | None
    verified_at: datetime | None


class PaymentSubmitUPI(BaseModel):
    transaction_reference: str = Field(min_length=6, max_length=120)


class PaymentVerify(BaseModel):
    transaction_reference: str | None = Field(default=None, max_length=120)
    action: str = Field(pattern="^(verify|reject)$")
