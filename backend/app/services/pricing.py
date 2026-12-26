"""Server-side pricing.

NEVER trust client-supplied prices. Every checkout recomputes the full price
breakdown from the DB (product base price + variant delta + addons) and applies
the restaurant's delivery fee and coupon discounts.
"""
from __future__ import annotations

import uuid
from decimal import Decimal, ROUND_HALF_UP

from app.core.exceptions import unprocessable
from app.models import (
    Coupon,
    Product,
    ProductAddon,
    ProductVariant,
    RestaurantSettings,
)


def _money(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def calculate_item_total(
    product: Product,
    variant: ProductVariant | None,
    addons: list[ProductAddon],
    quantity: int,
) -> tuple[Decimal, Decimal, list[dict]]:
    """Return (unit_price, item_total, addon_snapshot) for one cart line."""
    base = product.base_price if variant is None else variant.price
    unit_price = base

    addon_total = Decimal("0")
    addon_snapshot = []
    for addon in addons:
        if not addon.is_available:
            raise unprocessable(f"Add-on '{addon.name}' is no longer available")
        addon_total += addon.additional_price
        addon_snapshot.append(
            {
                "id": str(addon.id),
                "name": addon.name,
                "price": float(addon.additional_price),
            }
        )

    unit_with_addons = base + addon_total
    return _money(unit_with_addons), _money(unit_with_addons * quantity), addon_snapshot


def apply_coupon(subtotal: Decimal, coupon: Coupon) -> tuple[Decimal, Decimal]:
    """Validate + compute the discount. Returns (discount_amount, remaining_subtotal)."""
    if not coupon.is_active:
        raise unprocessable("Coupon is no longer active")
    if coupon.usage_limit is not None and coupon.used_count >= coupon.usage_limit:
        raise unprocessable("Coupon usage limit reached")
    if subtotal < coupon.min_order_value:
        raise unprocessable(
            f"Minimum order value for this coupon is ₹{coupon.min_order_value}"
        )

    discount = Decimal("0")
    if coupon.discount_type == "PERCENT":
        discount = subtotal * (coupon.discount_value / Decimal("100"))
        if coupon.max_discount is not None:
            discount = min(discount, coupon.max_discount)
    elif coupon.discount_type == "FIXED":
        discount = coupon.discount_value
    else:
        raise unprocessable("Unsupported coupon type")

    discount = _money(min(discount, subtotal))  # never discount more than the subtotal
    return discount, _money(subtotal - discount)


def calculate_delivery_charge(
    row: RestaurantSettings, subtotal: Decimal
) -> Decimal:
    """Compute delivery charge from settings + coupon-adjusted subtotal."""
    if subtotal <= 0:
        return Decimal("0")
    if (
        row.free_delivery_threshold is not None
        and subtotal >= row.free_delivery_threshold
    ):
        return Decimal("0")
    return _money(row.delivery_base_fee)
