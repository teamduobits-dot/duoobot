"""Web Push subscription routes.

Customers register their browser's push subscription so the owner/customer can be
notified of order events. The VAPID public key is public-by-design; the private
key never leaves the backend.
"""
from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.models import PushSubscription

router = APIRouter(prefix="/push", tags=["push"])


class SubscriptionPayload(BaseModel):
    endpoint: str = Field(min_length=10)
    p256dh: str = Field(min_length=10)
    auth: str = Field(min_length=10)
    user_agent: str = ""


class PublicKeyResponse(BaseModel):
    public_key: str
    configured: bool


@router.get("/public-key", response_model=PublicKeyResponse)
def get_public_key():
    """Return the VAPID public key (or an empty one + configured=False)."""
    key = settings.VAPID_PUBLIC_KEY or ""
    return PublicKeyResponse(public_key=key, configured=bool(key and settings.VAPID_PRIVATE_KEY))


@router.post("/subscriptions", status_code=201)
def register_subscription(payload: SubscriptionPayload, db: Session = Depends(get_db)):
    """Register (or refresh) a browser push subscription."""
    existing = db.query(PushSubscription).filter(PushSubscription.endpoint == payload.endpoint).first()
    if existing:
        existing.p256dh = payload.p256dh
        existing.auth = payload.auth
        existing.user_agent = payload.user_agent
        db.commit()
        return {"status": "refreshed", "id": str(existing.id)}

    sub = PushSubscription(
        endpoint=payload.endpoint,
        p256dh=payload.p256dh,
        auth=payload.auth,
        user_agent=payload.user_agent,
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return {"status": "registered", "id": str(sub.id)}


@router.delete("/subscriptions")
def unregister_subscription(endpoint: str, db: Session = Depends(get_db)):
    sub = db.query(PushSubscription).filter(PushSubscription.endpoint == endpoint).first()
    if sub:
        db.delete(sub)
        db.commit()
    return Response(status_code=204)
