"""Shared enumerations for order/payment/admin domains.

These are plain Python enums. Columns will store them as portable VARCHAR (using
SQLAlchemy ``Enum`` with ``native_enum=False``) so the schema works identically on
SQLite (local/tests) and Postgres (production).
"""
from __future__ import annotations

from enum import Enum


class OrderStatus(str, Enum):
    PLACED = "PLACED"
    ACCEPTED = "ACCEPTED"
    PREPARING = "PREPARING"
    READY = "READY"
    OUT_FOR_DELIVERY = "OUT_FOR_DELIVERY"
    DELIVERED = "DELIVERED"
    REJECTED = "REJECTED"
    CANCELLED = "CANCELLED"

    @classmethod
    def _terminal(cls) -> set["OrderStatus"]:
        return {cls.DELIVERED, cls.REJECTED, cls.CANCELLED}

    def is_terminal(self) -> bool:
        return self in self._terminal()


class PaymentStatus(str, Enum):
    PENDING = "PENDING"      # UPI submitted, awaiting admin verification
    UNPAID = "UNPAID"        # COD placed, cash not yet collected
    PAID = "PAID"
    FAILED = "FAILED"
    REFUNDED = "REFUNDED"


class PaymentMethod(str, Enum):
    COD = "COD"
    UPI = "UPI"
    # Reserved for future gateway integration (Razorpay etc.)
    RAZORPAY = "RAZORPAY"


class UserRole(str, Enum):
    OWNER = "OWNER"
    ADMIN = "ADMIN"
    STAFF = "STAFF"
