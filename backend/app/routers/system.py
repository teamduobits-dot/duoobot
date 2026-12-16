"""Public restaurant status endpoint (DB-backed)."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services.settings import ensure_settings, public_status

router = APIRouter(tags=["public"])


@router.get("/restaurant/status")
def restaurant_status(db: Session = Depends(get_db)):
    return public_status(ensure_settings(db))
