"""Product add-ons / extras (e.g. Extra Cheese, Peri Peri) with extra price."""
from __future__ import annotations

import uuid
from decimal import Decimal

from sqlalchemy import Boolean, ForeignKey, Integer, Numeric, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class ProductAddon(Base):
    __tablename__ = "product_addons"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    product_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("products.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(120))
    additional_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0"))
    is_available: Mapped[bool] = mapped_column(Boolean(), default=True)
    is_required: Mapped[bool] = mapped_column(Boolean(), default=False)
    max_select: Mapped[int] = mapped_column(Integer(), default=1)

    product: Mapped["Product"] = relationship("Product", back_populates="addons")
