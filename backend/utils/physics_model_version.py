"""Unified Alchm Physics Model version identifier and pure resolver (Decision 20).

Mirrors `src/utils/physicsModelVersion.ts`:
- `None` / omitted / unknown strings resolve to `"v1"` (immutable legacy v1.x).
- `"esms-v2.0"` resolves to `"esms-v2.0"` (Unified Physics Track B).
"""

from typing import Literal, Optional, Tuple

PhysicsModelVersion = Literal["v1", "esms-v2.0"]
PHYSICS_MODEL_VERSIONS: Tuple[PhysicsModelVersion, ...] = ("v1", "esms-v2.0")


def is_physics_model_version(raw: object) -> bool:
    return raw == "v1" or raw == "esms-v2.0"


def resolve_physics_model_version(raw: Optional[str] = None) -> PhysicsModelVersion:
    if raw == "esms-v2.0":
        return "esms-v2.0"
    return "v1"
