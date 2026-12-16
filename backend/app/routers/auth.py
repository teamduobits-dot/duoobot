"""Admin authentication routes."""
from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import forbidden
from app.schemas.auth import AdminLoginRequest, AdminLoginResponse, AdminRead
from app.services.auth import authenticate_admin, issue_admin_token

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=AdminLoginResponse)
def login(payload: AdminLoginRequest, db: Session = Depends(get_db)):
    admin = authenticate_admin(db, payload.username, payload.password)
    token, expires_minutes = issue_admin_token(admin)
    return AdminLoginResponse(
        access_token=token,
        expires_in_minutes=expires_minutes,
        admin=AdminRead(
            id=str(admin.id),
            username=admin.username,
            full_name=admin.full_name,
            role=admin.role.value,
            is_active=admin.is_active,
        ),
    )
