"""Web Push sender (VAPID).

Deliberately defensive: a failed push must never crash the order flow. The
outbox (``notifications``) keeps every order-notification row so retries are
cheap. Delivery is best-effort; the source of truth is the database.
"""
from __future__ import annotations

import json

from app.core.config import settings
from app.models import PushSubscription


def is_configured() -> bool:
    return bool(settings.VAPID_PUBLIC_KEY and settings.VAPID_PRIVATE_KEY)


def send_push(subscription: PushSubscription, title: str, message: str, url: str = "/") -> str:
    """Attempt a push. Returns 'sent', 'failed' or 'not_configured'."""
    if not is_configured():
        return "not_configured"

    try:
        from pywebpush import webpush

        payload = {
            "title": title,
            "body": message,
            "icon": "/icons/logo.svg",
            "data": {"url": url},
        }
        webpush(
            subscription_info={
                "endpoint": subscription.endpoint,
                "keys": {"p256dh": subscription.p256dh, "auth": subscription.auth},
            },
            data=json.dumps(payload),
            vapid_private_key=settings.VAPID_PRIVATE_KEY,
            vapid_claims={"sub": settings.VAPID_SUBJECT},
        )
        return "sent"
    except Exception:
        # Never raise from the outbox — the notification stays in the DB.
        return "failed"
