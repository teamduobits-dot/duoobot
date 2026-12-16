"""Admin authentication service (login + initial admin seeding)."""
from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import create_access_token, hash_password, verify_password
from app.core.exceptions import unauthorized
from app.models import AdminUser, UserRole


def authenticate_admin(db: Session, username: str, password: str) -> AdminUser:
    admin = db.query(AdminUser).filter(AdminUser.username == username).first()
    if admin is None or not admin.is_active:
        raise unauthorized("Invalid username or password")
    if not verify_password(password, admin.hashed_password):
        raise unauthorized("Invalid username or password")
    return admin


def issue_admin_token(admin: AdminUser) -> tuple[str, int]:
    token = create_access_token(
        subject=admin.username,
        extra={"role": admin.role.value, "sub_id": str(admin.id)},
    )
    return token, settings.ACCESS_TOKEN_EXPIRE_MINUTES


def ensure_initial_admin(db: Session) -> AdminUser:
    """Create the first admin from env settings if none exists."""
    existing = db.query(AdminUser).first()
    if existing is not None:
        return existing

    admin = AdminUser(
        username=settings.INITIAL_ADMIN_USERNAME,
        hashed_password=hash_password(settings.INITIAL_ADMIN_PASSWORD),
        full_name=settings.INITIAL_ADMIN_FULL_NAME,
        role=UserRole.OWNER,
        is_active=True,
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return admin
