"""Menu (categories / products / variants / addons) schemas."""
from __future__ import annotations

import uuid
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


# ---------- Add-ons ----------
class ProductAddonCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    additional_price: Decimal = Field(ge=0)
    is_available: bool = True
    is_required: bool = False
    max_select: int = Field(default=1, ge=1, le=20)


class ProductAddonRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    additional_price: Decimal
    is_available: bool
    is_required: bool
    max_select: int


# ---------- Variants ----------
class ProductVariantCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    price: Decimal = Field(ge=0)
    is_available: bool = True


class ProductVariantRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    price: Decimal
    is_available: bool


# ---------- Products ----------
class ProductCreate(BaseModel):
    category_id: uuid.UUID
    name: str = Field(min_length=1, max_length=160)
    description: str = ""
    image_url: str = ""
    base_price: Decimal = Field(ge=0)
    is_available: bool = True
    is_bestseller: bool = False
    is_vegetarian: bool | None = None
    display_order: int = 0
    variants: list[ProductVariantCreate] = []
    addons: list[ProductAddonCreate] = []


class ProductUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    image_url: str | None = None
    base_price: Decimal | None = Field(default=None, ge=0)
    is_available: bool | None = None
    is_bestseller: bool | None = None
    is_vegetarian: bool | None = None
    display_order: int | None = None


class ProductRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    category_id: uuid.UUID
    name: str
    description: str
    image_url: str
    base_price: Decimal
    is_available: bool
    is_bestseller: bool
    is_vegetarian: bool | None
    display_order: int
    variants: list[ProductVariantRead] = []
    addons: list[ProductAddonRead] = []


class ProductSummary(BaseModel):
    """Lightweight shape for listings (no addon/variant detail)."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    category_id: uuid.UUID
    name: str
    description: str
    image_url: str
    base_price: Decimal
    is_available: bool
    is_bestseller: bool
    is_vegetarian: bool | None
    display_order: int
    min_variant_price: Decimal | None = None


# ---------- Categories ----------
class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    slug: str | None = None
    description: str = ""
    image_url: str = ""
    display_order: int = 0
    is_active: bool = True


class CategoryUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    image_url: str | None = None
    display_order: int | None = None
    is_active: bool | None = None


class CategoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    slug: str
    description: str
    image_url: str
    display_order: int
    is_active: bool
    product_count: int = 0


class MenuCategoryWithProducts(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    description: str
    image_url: str
    display_order: int
    products: list[ProductSummary] = []
