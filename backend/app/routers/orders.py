"""Order routes: customer checkout/tracking + admin order management."""
from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.auth import get_current_admin
from app.core.database import get_db
from app.core.exceptions import not_found
from app.models import AdminUser, Order, OrderStatus, Payment
from app.schemas.orders import (
    OrderCreatedResponse,
    OrderCreate,
    OrderRead,
    OrderStatusUpdate,
    OrderSummary,
    OrderTrackRead,
)
from app.schemas.payments import PaymentSubmitUPI
from app.services.orders import create_order, track_order, transition_order

router = APIRouter(tags=["orders"])
admin_router = APIRouter(prefix="/admin/orders", tags=["admin"])


# ===================== Public =====================
@router.post("/orders", response_model=OrderCreatedResponse, status_code=201)
def place_order(payload: OrderCreate, db: Session = Depends(get_db)):
    order, created = create_order(db, payload)
    response = OrderCreatedResponse.model_validate(order)
    response.access_token = order.access_token
    return response


@router.get("/orders/{order_number}", response_model=OrderTrackRead)
def get_order(
    order_number: str,
    access_token: str = Query(..., description="Opaque token returned at order creation"),
    db: Session = Depends(get_db),
):
    return track_order(db, order_number, access_token)


@router.post("/orders/{order_number}/payments/submit")
def submit_payment_utr(
    order_number: str,
    payload: PaymentSubmitUPI,
    access_token: str = Query(..., description="Opaque token returned at order creation"),
    db: Session = Depends(get_db),
):
    """Customer submits the UPI transaction reference (UTR) after paying.

    The payment is NOT marked successful here — it stays PENDING until an admin
    verifies it manually. This endpoint only records the UTR for the owner.
    """
    order = track_order(db, order_number, access_token)
    payment = db.query(Payment).filter(Payment.order_id == order.id).first()
    if payment is None:
        raise not_found("Payment not found for this order")

    payment.transaction_reference = payload.transaction_reference
    db.commit()
    db.refresh(payment)
    return {
        "order_number": order.order_number,
        "transaction_reference": payment.transaction_reference,
        "payment_status": payment.payment_status.value,
        "message": "UTR recorded. The owner will verify your payment shortly.",
    }


# ===================== Admin =====================
@admin_router.get("", response_model=list[OrderSummary])
def list_orders(
    status: OrderStatus | None = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    _admin: AdminUser = Depends(get_current_admin),
):
    query = db.query(Order)
    if status is not None:
        query = query.filter(Order.order_status == status)
    query = query.order_by(Order.created_at.desc()).offset(offset).limit(limit)
    return query.all()


@admin_router.get("/stats")
def order_stats(
    db: Session = Depends(get_db),
    _admin: AdminUser = Depends(get_current_admin),
):
    total_orders = db.query(func.count(Order.id)).scalar() or 0
    pending = (
        db.query(func.count(Order.id))
        .filter(Order.order_status.in_([OrderStatus.PLACED, OrderStatus.ACCEPTED, OrderStatus.PREPARING]))
        .scalar()
        or 0
    )
    today_start = db.query(func.min(Order.created_at)).scalar()
    # Compute today's revenue from delivered orders
    delivered = (
        db.query(func.count(Order.id))
        .filter(Order.order_status == OrderStatus.DELIVERED)
        .scalar()
        or 0
    )
    revenue_total = (
        db.query(func.coalesce(func.sum(Order.total_amount), 0))
        .filter(Order.order_status == OrderStatus.DELIVERED)
        .scalar()
        or 0
    )
    return {
        "total_orders": total_orders,
        "pending_orders": pending,
        "delivered_orders": delivered,
        "total_revenue": float(revenue_total),
    }


@admin_router.get("/{order_id}", response_model=OrderRead)
def get_order_admin(
    order_id: uuid.UUID,
    db: Session = Depends(get_db),
    _admin: AdminUser = Depends(get_current_admin),
):
    order = db.get(Order, order_id)
    if order is None:
        raise not_found("Order not found")
    return order


@admin_router.patch("/{order_id}/status", response_model=OrderRead)
def update_order_status(
    order_id: uuid.UUID,
    payload: OrderStatusUpdate,
    db: Session = Depends(get_db),
    _admin: AdminUser = Depends(get_current_admin),
):
    order = db.get(Order, order_id)
    if order is None:
        raise not_found("Order not found")
    return transition_order(db, order, payload.new_status, payload.reason)
