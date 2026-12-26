"""Admin payment routes (manual verification — UPI/COD never auto-verifies).

Admins verify/reject payments after checking the transaction reference (UTR) in the
bank app. The customer never marks their own payment successful.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.auth import get_current_admin
from app.core.database import get_db
from app.core.exceptions import bad_request, not_found
from app.models import AdminUser, Order, Payment, PaymentStatus
from app.schemas.payments import PaymentRead, PaymentVerify

router = APIRouter(prefix="/admin/orders", tags=["admin"])


def _get_payment_for_order(db: Session, order_id: uuid.UUID) -> Payment:
    payment = db.query(Payment).filter(Payment.order_id == order_id).first()
    if payment is None:
        raise not_found("Payment not found for this order")
    return payment


def _sync_order_payment_status(db: Session, order: Order, status: PaymentStatus) -> None:
    order.payment_status = status


@router.get("/{order_id}/payment", response_model=PaymentRead)
def get_payment(
    order_id: uuid.UUID,
    db: Session = Depends(get_db),
    _admin: AdminUser = Depends(get_current_admin),
):
    return _get_payment_for_order(db, order_id)


@router.post("/{order_id}/payment/verify", response_model=PaymentRead)
def verify_payment(
    order_id: uuid.UUID,
    payload: PaymentVerify,
    db: Session = Depends(get_db),
    admin: AdminUser = Depends(get_current_admin),
):
    order = db.get(Order, order_id)
    if order is None:
        raise not_found("Order not found")
    payment = _get_payment_for_order(db, order_id)

    if payment.payment_status == PaymentStatus.PAID:
        # Idempotent: already verified. Return as-is.
        return payment

    if payload.action == "verify":
        # Admin confirmed the payment (e.g. UTR checked in the bank app).
        payment.payment_status = PaymentStatus.PAID
        payment.transaction_reference = payload.transaction_reference or payment.transaction_reference
        payment.verified_by = admin.id
        payment.verified_at = datetime.now(timezone.utc)
        _sync_order_payment_status(db, order, PaymentStatus.PAID)
    elif payload.action == "reject":
        # Payment was not valid / not received. Order remains actionable.
        payment.payment_status = PaymentStatus.FAILED
        _sync_order_payment_status(db, order, PaymentStatus.FAILED)
    else:
        raise bad_request("Unknown payment action")

    db.commit()
    db.refresh(payment)
    return payment
