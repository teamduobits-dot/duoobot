"""Admin authentication dependency.

Routers depend on ``get_current_admin`` to be protected. The frontend sends the
JWT bearer token; the backend validates it and never exposes credential helpers.
"""
from __future__ import annotations

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.exceptions import unauthorized
from app.core.security import decode_access_token
from app.models import AdminUser

bearer = HTTPBearer(auto_error=False, description="Admin JWT (Authorization: Bearer <token>)")


def get_current_admin(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> AdminUser:
    if credentials is None or not credentials.credentials:
        raise unauthorized("Missing authorization token")

    payload = decode_access_token(credentials.credentials)
    if payload is None:
        raise unauthorized("Invalid or expired token")

    username = payload.get("sub")
    if not username:
        raise unauthorized("Invalid token payload")

    admin = db.query(AdminUser).filter(AdminUser.username == username).first()
    if admin is None or not admin.is_active:
        raise unauthorized("Account not found or inactive")

    return admin
