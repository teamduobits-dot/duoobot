"""ORM package: import every model so SQLAlchemy's metadata is complete."""
from app.models.base import Base, TimestampMixin, enum_column
from app.models.enums import OrderStatus, PaymentMethod, PaymentStatus, UserRole

from app.models.restaurant_settings import RestaurantSettings
from app.models.admin_users import AdminUser
from app.models.categories import Category
from app.models.products import Product
from app.models.product_variants import ProductVariant
from app.models.product_addons import ProductAddon
from app.models.customers import Customer
from app.models.customer_addresses import CustomerAddress
from app.models.orders import Order
from app.models.order_items import OrderItem
from app.models.payments import Payment
from app.models.notifications import Notification
from app.models.push_subscriptions import PushSubscription
from app.models.coupons import Coupon
from app.models.audit_logs import AuditLog

__all__ = [
    "Base",
    "TimestampMixin",
    "enum_column",
    "OrderStatus",
    "PaymentStatus",
    "PaymentMethod",
    "UserRole",
    "RestaurantSettings",
    "AdminUser",
    "Category",
    "Product",
    "ProductVariant",
    "ProductAddon",
    "Customer",
    "CustomerAddress",
    "Order",
    "OrderItem",
    "Payment",
    "Notification",
    "PushSubscription",
    "Coupon",
    "AuditLog",
]
