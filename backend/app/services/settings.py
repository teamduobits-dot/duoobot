"""Restaurant settings access.

The restaurant has a single settings row (``id == 1``). This service guarantees the row
exists and is the only place that creates it (idempotently). All public/customer
reads go through here; nothing is hardcoded in routers or the frontend.
"""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.models import RestaurantSettings

SETTINGS_ID = 1


def get_settings(db: Session) -> RestaurantSettings:
    """Return the singleton settings row, creating defaults if missing."""
    row = db.get(RestaurantSettings, SETTINGS_ID)
    if row is None:
        row = RestaurantSettings(id=SETTINGS_ID)
        db.add(row)
        db.commit()
        db.refresh(row)
    return row


def ensure_settings(db: Session) -> RestaurantSettings:
    """Ensure the settings row exists (used on startup and before writes)."""
    return get_settings(db)


def public_status(row: RestaurantSettings) -> dict:
    """Public-facing status payload. Never exposes internal fields beyond delivery/contact."""
    return {
        "name": row.name,
        "is_open": row.is_open,
        "location": row.address or "Chikhali, Pimpri-Chinchwad, Pune, Maharashtra, India",
        "delivery": {
            "available": True,
            "radius_km": float(row.delivery_radius_km),
            "base_fee": float(row.delivery_base_fee),
            "free_delivery_threshold": float(row.free_delivery_threshold)
            if row.free_delivery_threshold is not None
            else None,
            "min_order_value": float(row.min_order_value),
        },
        "payment_methods": ["COD", "UPI"],
        "upi_id": row.upi_id,
        "contact": {"phone": row.contact_phone, "email": row.contact_email},
        "currency": row.currency,
    }
