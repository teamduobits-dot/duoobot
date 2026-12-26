"""Notification outbox.

Every customer-visible event (new order, status change) writes a Notification row.
The outbox sender pushes to registered subscriptions. Failures are recorded, not
lost — a later retry can re-send pending notifications.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models import Notification, Order, PushSubscription
from app.services import push


def create_notification(
    db: Session,
    *,
    order_id: uuid.UUID | None,
    notification_type: str,
    title: str,
    message: str,
) -> Notification:
    row = Notification(
        order_id=order_id,
        notification_type=notification_type,
        title=title,
        message=message,
        delivery_status="PENDING",
        attempts=0,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def send_pending_for_order(db: Session, order: Order, notification: Notification) -> str:
    """Send the notification to all registered subscriptions. Returns 'sent'/'failed'/'not_configured'."""
    subscriptions = db.query(PushSubscription).all()
    if not subscriptions:
        return "not_configured"  # nothing to deliver to — keep it PENDING for a later retry

    results = [push.send_push(s, notification.title, notification.message, f"/track/{order.order_number}") for s in subscriptions]
    if "sent" in results:
        notification.delivery_status = "SENT"
    elif "failed" in results:
        notification.delivery_status = "FAILED"
    else:
        notification.delivery_status = "PENDING"  # nothing configured / no subscribers
    notification.attempts = 1
    notification.last_attempt_at = datetime.now(timezone.utc)
    db.commit()
    return notification.delivery_status
