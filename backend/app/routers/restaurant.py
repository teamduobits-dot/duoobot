"""Restaurant settings routes (public status + admin CRUD)."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.auth import get_current_admin
from app.core.database import get_db
from app.models import AdminUser
from app.schemas.restaurant_settings import (
    RestaurantSettingsRead,
    RestaurantSettingsUpdate,
)
from app.services.settings import ensure_settings

router = APIRouter(prefix="/restaurant", tags=["restaurant"])
admin_router = APIRouter(prefix="/admin/settings", tags=["admin"])


@router.get("/status", response_model=dict)
def restaurant_status(db: Session = Depends(get_db)):
    from app.services.settings import public_status

    return public_status(ensure_settings(db))


@admin_router.get("", response_model=RestaurantSettingsRead)
def get_settings(
    db: Session = Depends(get_db),
    _admin: AdminUser = Depends(get_current_admin),
):
    return ensure_settings(db)


@admin_router.put("", response_model=RestaurantSettingsRead)
def update_settings(
    payload: RestaurantSettingsUpdate,
    db: Session = Depends(get_db),
    _admin: AdminUser = Depends(get_current_admin),
):
    row = ensure_settings(db)
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(row, field, value)
    db.commit()
    db.refresh(row)
    return row
