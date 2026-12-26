"""Products and their variants / add-ons. Prices are authoritative in the DB."""
from __future__ import annotations

import uuid
from decimal import Decimal

from sqlalchemy import Boolean, ForeignKey, Numeric, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin


class Product(Base, TimestampMixin):
    __tablename__ = "products"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    category_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("categories.id", ondelete="RESTRICT"), index=True
    )
    name: Mapped[str] = mapped_column(String(160))
    description: Mapped[str] = mapped_column(Text(), default="")
    image_url: Mapped[str] = mapped_column(String(512), default="")
    base_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0"))
    is_available: Mapped[bool] = mapped_column(Boolean(), default=True)
    is_bestseller: Mapped[bool] = mapped_column(Boolean(), default=False)
    is_vegetarian: Mapped[bool | None] = mapped_column(Boolean(), nullable=True)
    display_order: Mapped[int] = mapped_column(default=0)

    category: Mapped["Category"] = relationship("Category", back_populates="products")
    variants: Mapped[list["ProductVariant"]] = relationship(
        "ProductVariant", back_populates="product", cascade="all, delete-orphan"
    )
    addons: Mapped[list["ProductAddon"]] = relationship(
        "ProductAddon", back_populates="product", cascade="all, delete-orphan"
    )
