"""Shared schema helpers."""
from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict


class ORMBase(BaseModel):
    """Settings shared by all response schemas."""

    model_config = ConfigDict(from_attributes=True)


class PageMeta(BaseModel):
    page: int
    page_size: int
    total: int

    def to_dict(self) -> dict[str, Any]:
        return self.model_dump()
