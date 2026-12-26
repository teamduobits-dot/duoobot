"""In-app notification history (customer-facing, access-token gated).

The notifications table is the durable outbox: each order-event notification stays
here even if push delivery fails. The track page can render this as a history.
"""
from __future__ import annotations

from pydantic import BaseModel
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import Notification
from app.services.orders import track_order

router = APIRouter(tags=["notifications"])


class NotificationRead(BaseModel):
    id: str
    notification_type: str
    title: str
    message: str
    delivery_status: str
    created_at: str


@router.get("/orders/{order_number}/notifications", response_model=list[NotificationRead])
def list_order_notifications(
    order_number: str,
    access_token: str = Query(..., description="Opaque token returned at order creation"),
    db: Session = Depends(get_db),
):
    order = track_order(db, order_number, access_token)
    notifications = (
        db.query(Notification)
        .filter(Notification.order_id == order.id)
        .order_by(Notification.created_at.desc())
        .all()
    )
    return [
        NotificationRead(
            id=str(n.id),
            notification_type=n.notification_type,
            title=n.title,
            message=n.message,
            delivery_status=n.delivery_status,
            created_at=n.created_at.isoformat(),
        )
        for n in notifications
    ]
