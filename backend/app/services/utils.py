"""Small utilities."""
from __future__ import annotations

import re


def slugify(text: str) -> str:
    """URL-safe slug from a display name."""
    text = text.strip().lower()
    text = re.sub(r"[^a-z0-9]+", "-", text)
    text = re.sub(r"-{2,}", "-", text).strip("-")
    return text or "item"
