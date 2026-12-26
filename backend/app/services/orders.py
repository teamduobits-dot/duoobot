"""Order domain service: creation, status transitions, tracking.

All price math happens here (never in the frontend). Status transitions are
validated here too. Idempotency is enforced by a unique key on orders.
"""
from __future__ import annotations

import secrets
import uuid
from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP

from sqlalchemy.orm import Session

from app.core.exceptions import bad_request, conflict, not_found, unprocessable
from app.models import (
    Coupon,
    Order,
    OrderItem,
    OrderStatus,
    Payment,
    PaymentMethod,
    PaymentStatus,
    Product,
    ProductAddon,
    ProductVariant,
    RestaurantSettings,
)
from app.schemas.orders import OrderCreate
from app.services import pricing
from app.services.geo import haversine_km
from app.services.notifications import create_notification, send_pending_for_order
from app.services.settings import ensure_settings


def _money(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def _generate_order_number(db: Session) -> str:
    """Human-friendly unique order number: MHX-YYYYMMDD-XXXXXX."""
    today = datetime.now(timezone.utc).strftime("%Y%m%d")
    # Survives exactly-once via the unique constraint on order_number.
    for _ in range(10):
        candidate = f"MHX-{today}-{secrets.randbelow(1000000):06d}"
        existing = db.query(Order).filter(Order.order_number == candidate).first()
        if existing is None:
            return candidate
    # Extremely unlikely fallback.
    return f"MHX-{today}-{uuid.uuid4().hex[:6].upper()}"


def _generate_access_token() -> str:
    """Random token so a guest can track an order without exposing the order number."""
    return secrets.token_urlsafe(32)


def _load_and_validate(db: Session, items) -> list[dict]:
    """Resolve + validate every cart line against the DB. Returns snapshotted items."""
    resolved = []
    seen_keys = set()
    for line in items:
        key = (str(line.product_id), str(line.variant_id), tuple(sorted(str(a) for a in line.addon_ids)))
        if key in seen_keys:
            raise unprocessable("Duplicate cart line; please merge them")
        seen_keys.add(key)

        product = db.get(Product, line.product_id)
        if product is None:
            raise unprocessable("A selected product no longer exists")
        if not product.is_available:
            raise unprocessable(f"'{product.name}' is currently unavailable")

        variant = None
        if line.variant_id is not None:
            variant = db.get(ProductVariant, line.variant_id)
            if variant is None or variant.product_id != product.id:
                raise unprocessable("Selected variant does not belong to the product")
            if not variant.is_available:
                raise unprocessable("Selected variant is currently unavailable")

        addons = []
        if line.addon_ids:
            for addon_id in line.addon_ids:
                addon = db.get(ProductAddon, addon_id)
                if addon is None or addon.product_id != product.id:
                    raise unprocessable("Selected add-on does not belong to the product")
                if not addon.is_available:
                    raise unprocessable(f"Add-on '{addon.name}' is currently unavailable")
                addons.append(addon)
            if len(addons) > len(set(a.id for a in addons)):
                raise unprocessable("Duplicate add-on selected")
            # Validate required add-ons are present
            for required in [a for a in product.addons if a.is_required and a.is_available]:
                if required.id not in {a.id for a in addons}:
                    raise unprocessable(f"Add-on '{required.name}' is required")
            # An addon is selected at most once per cart line (enforced by dedupe above).

        unit_price, item_total, addon_snapshot = pricing.calculate_item_total(
            product, variant, addons, line.quantity
        )

        resolved.append(
            {
                "product": product,
                "variant": variant,
                "addons": addons,
                "quantity": line.quantity,
                "unit_price": unit_price,
                "item_total": item_total,
                "addon_snapshot": addon_snapshot,
                "variant_name": (variant.name if variant else ""),
            }
        )
    return resolved


def create_order(db: Session, payload: OrderCreate) -> tuple[Order, OrderItem]:
    """Idempotent order creation. Returns (order, created_flag)."""
    # Idempotency: reuse an existing order for the same key.
    existing = db.query(Order).filter(Order.idempotency_key == payload.idempotency_key).first()
    if existing is not None:
        return existing, False

    settings = ensure_settings(db)
    if not settings.is_open:
        raise unprocessable("Restaurant is currently closed")

    # Delivery radius check (server-side). Skipped when either the restaurant or
    # the customer position is missing — the admin always has the final say.
    if (
        payload.latitude is not None
        and payload.longitude is not None
        and settings.latitude is not None
        and settings.longitude is not None
    ):
        distance = haversine_km(
            settings.latitude, settings.longitude, payload.latitude, payload.longitude
        )
        radius = float(settings.delivery_radius_km)
        if distance > radius:
            raise unprocessable(
                f"Delivery is only available within {radius:.1f} km (you are {distance:.1f} km away)"
            )

    resolved = _load_and_validate(db, payload.items)

    subtotal = sum((r["item_total"] for r in resolved), Decimal("0"))
    subtotal = _money(subtotal)
    if subtotal < settings.min_order_value:
        raise unprocessable(
            f"Minimum order value is ₹{settings.min_order_value}"
        )

    # Coupon
    discount = Decimal("0")
    if payload.coupon_code:
        coupon = (
            db.query(Coupon)
            .filter(
                Coupon.code == payload.coupon_code.strip().upper(),
                Coupon.is_active.is_(True),
            )
            .first()
        )
        if coupon is None:
            raise unprocessable("Invalid coupon code")
        discount, after_coupon_subtotal = pricing.apply_coupon(subtotal, coupon)
        coupon.used_count += 1
    else:
        after_coupon_subtotal = subtotal

    delivery_charge = pricing.calculate_delivery_charge(settings, after_coupon_subtotal)
    total = _money(after_coupon_subtotal + delivery_charge)

    order = Order(
        order_number=_generate_order_number(db),
        customer_name=payload.customer_name.strip(),
        customer_phone=payload.customer_phone.strip(),
        delivery_address=payload.delivery_address.strip(),
        locality=payload.locality.strip(),
        landmark=payload.landmark.strip(),
        latitude=payload.latitude,
        longitude=payload.longitude,
        subtotal=subtotal,
        delivery_charge=delivery_charge,
        discount=discount,
        total_amount=total,
        payment_method=payload.payment_method,
        payment_status=PaymentStatus.PENDING if payload.payment_method == PaymentMethod.UPI else PaymentStatus.UNPAID,
        order_status=OrderStatus.PLACED,
        customer_instructions=payload.customer_instructions.strip(),
        idempotency_key=payload.idempotency_key,
        access_token=_generate_access_token(),
    )
    db.add(order)
    db.flush()

    # Line items: store full snapshots so history is stable across product edits.
    for r in resolved:
        item = OrderItem(
            order_id=order.id,
            product_id=r["product"].id,
            product_name_snapshot=r["product"].name,
            variant_name_snapshot=r["variant_name"],
            quantity=r["quantity"],
            unit_price=r["unit_price"],
            selected_addons_snapshot=r["addon_snapshot"],
            item_total=r["item_total"],
        )
        db.add(item)

    # Initial payment row
    payment = Payment(
        order_id=order.id,
        payment_method=payload.payment_method,
        amount=total,
        payment_status=order.payment_status,
    )
    db.add(payment)

    db.commit()
    db.refresh(order)

    # Notify the owner of a new order (outbox — never blocks the order).
    try:
        notif = create_notification(
            db,
            order_id=order.id,
            notification_type="NEW_ORDER",
            title="New order received",
            message=f"{order.order_number} · {order.customer_name} · ₹{order.total_amount}",
        )
        send_pending_for_order(db, order, notif)
    except Exception:
        # A failed notification must never lose the order.
        pass

    return order, True


# ---------- Status transitions ----------
TRANSITIONS: dict[OrderStatus, set[OrderStatus]] = {
    OrderStatus.PLACED: {OrderStatus.ACCEPTED, OrderStatus.REJECTED, OrderStatus.CANCELLED},
    OrderStatus.ACCEPTED: {OrderStatus.PREPARING, OrderStatus.REJECTED, OrderStatus.CANCELLED},
    OrderStatus.PREPARING: {OrderStatus.READY, OrderStatus.CANCELLED},
    OrderStatus.READY: {OrderStatus.OUT_FOR_DELIVERY, OrderStatus.CANCELLED},
    OrderStatus.OUT_FOR_DELIVERY: {OrderStatus.DELIVERED},
    OrderStatus.DELIVERED: set(),
    OrderStatus.REJECTED: set(),
    OrderStatus.CANCELLED: set(),
}


def _transition_allowed(from_status: OrderStatus, to_status: OrderStatus) -> bool:
    return to_status in TRANSITIONS.get(from_status, set())


def transition_order(
    db: Session, order: Order, new_status: OrderStatus, reason: str = ""
) -> Order:
    if order.order_status == new_status:
        return order  # idempotent
    if not _transition_allowed(order.order_status, new_status):
        raise bad_request(
            f"Cannot move order from {order.order_status.value} to {new_status.value}"
        )
    order.order_status = new_status
    if new_status == OrderStatus.REJECTED and reason:
        order.rejected_reason = reason
    db.commit()
    db.refresh(order)

    # Notify the customer of the status change (outbox — never blocks).
    try:
        notif = create_notification(
            db,
            order_id=order.id,
            notification_type="STATUS_CHANGE",
            title=f"Order {order.order_number}",
            message=f"Your order is now {new_status.value.replace('_', ' ').lower()}",
        )
        send_pending_for_order(db, order, notif)
    except Exception:
        pass

    return order


def track_order(db: Session, order_number: str, access_token: str) -> Order:
    """Return an order only if the access token matches (never trust order_number alone)."""
    order = (
        db.query(Order)
        .filter(Order.order_number == order_number, Order.access_token == access_token)
        .first()
    )
    if order is None:
        raise not_found("Order not found")
    return order
