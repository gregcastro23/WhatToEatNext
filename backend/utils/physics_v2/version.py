"""Unified Alchm Physics Model version resolver (Decision 20)."""

from typing import Optional, Tuple

PHYSICS_MODEL_VERSIONS: Tuple[str, str] = ("v1", "esms-v2.0")


def is_physics_model_version(raw: object) -> bool:
    return raw in PHYSICS_MODEL_VERSIONS


def resolve_physics_model_version(raw: Optional[str] = None) -> str:
    """Map NULL / omitted / unknown strings to immutable legacy ``"v1"``."""
    return "esms-v2.0" if raw == "esms-v2.0" else "v1"
