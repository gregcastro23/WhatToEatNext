"""Planet-pair aspect derivation and ``esms-v2.0`` ESMS effects.

Python port of ``src/utils/aspectCalculator.ts`` plus
``src/utils/aspectESMSEffects.ts``, routed unconditionally through
``backend.utils.physics_v2``.
"""

import math
from typing import Any, Dict, List, Optional, Tuple

from backend.utils.physics_v2.aspect_synthesis_v2 import (
    compute_aspect_kinematics_state,
    resolve_body_longitude_speed,
)
from backend.utils.physics_v2.gram_matrix_and_overrides_v2 import (
    ARCHETYPAL_PAIR_OVERRIDES,
    MAJOR_ASPECT_POLARITY,
    MOTION_MULTIPLIERS,
    OP2_ETA,
    compute_gram_coupling,
    get_active_sectarian_vector_v2,
    get_unit_synthesis_signature,
    lookup_archetypal_override,
)
from backend.utils.physics_v2.sect_and_decans_v2 import resolve_canonical_v2_body


ESMS_KEYS = ("Spirit", "Essence", "Matter", "Substance")
ZODIAC_ORDER = [
    "aries",
    "taurus",
    "gemini",
    "cancer",
    "leo",
    "virgo",
    "libra",
    "scorpio",
    "sagittarius",
    "capricorn",
    "aquarius",
    "pisces",
]

ASPECT_DEFINITIONS: Dict[str, Tuple[float, float]] = {
    "conjunction": (0.0, 8.0),
    "opposition": (180.0, 8.0),
    "trine": (120.0, 8.0),
    "square": (90.0, 7.0),
    "sextile": (60.0, 6.0),
    "_quincunx": (150.0, 5.0),
    "_semisextile": (30.0, 4.0),
    "_sesquiquadrate": (135.0, 3.0),
    "_semisquare": (45.0, 3.0),
    "_quintile": (72.0, 2.0),
    "_biquintile": (144.0, 2.0),
    "_septile": (51.428, 2.0),
}

ASPECT_TYPE_ALIASES = {
    "_quincunx": "quincunx",
    "_semisextile": "semi-sextile",
    "_sesquiquadrate": "sesquisquare",
    "_semisquare": "semisquare",
    "_quintile": "quintile",
    "_biquintile": "biquintile",
}

VALID_ASPECT_TYPES = {
    "conjunction",
    "opposition",
    "trine",
    "square",
    "sextile",
    "quincunx",
    "inconjunct",
    "semi-sextile",
    "semisquare",
    "sesquisquare",
    "quintile",
    "biquintile",
}

Effect = Tuple[float, float, float, float]


def _normalize_aspect_type(aspect_type: str) -> Optional[str]:
    normalized = ASPECT_TYPE_ALIASES.get(aspect_type, aspect_type)
    return normalized if normalized in VALID_ASPECT_TYPES else None


def _longitude(position: Dict[str, Any]) -> Optional[float]:
    exact = position.get("exactLongitude")
    if isinstance(exact, (int, float)) and not isinstance(exact, bool):
        return float(exact)
    sign = str(position.get("sign", "")).lower()
    if sign not in ZODIAC_ORDER:
        return None
    degree = position.get("degree", 0.0)
    if not isinstance(degree, (int, float)) or isinstance(degree, bool):
        degree = 0.0
    return ZODIAC_ORDER.index(sign) * 30.0 + float(degree)


def calculate_aspects(
    positions: Dict[str, Any],
    physics_model_version: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Return the strongest recognized in-orb aspect for every valid pair (``esms-v2.0``)."""
    del physics_model_version
    normalized: Dict[str, Dict[str, Any]] = {}
    for planet, raw in positions.items():
        if not isinstance(raw, dict) or raw.get("sign") is None:
            continue
        normalized[planet] = raw

    aspects: List[Dict[str, Any]] = []
    planets = list(normalized.keys())
    for i, planet1 in enumerate(planets):
        for planet2 in planets[i + 1 :]:
            long1 = _longitude(normalized[planet1])
            long2 = _longitude(normalized[planet2])
            if long1 is None or long2 is None:
                continue
            diff = abs(long1 - long2)
            if diff > 180.0:
                diff = 360.0 - diff

            orb_multiplier = (
                1.2
                if (
                    planet1.lower() in {"sun", "moon"}
                    or planet2.lower() in {"sun", "moon"}
                )
                else 1.0
            )
            best: Optional[Dict[str, Any]] = None
            for aspect_type, (angle, max_orb) in ASPECT_DEFINITIONS.items():
                adjusted_max_orb = max_orb * orb_multiplier
                orb = abs(diff - angle)
                if orb <= adjusted_max_orb:
                    orb_ratio = orb / adjusted_max_orb
                    strength = (1.0 + math.cos(math.pi * orb_ratio)) / 2.0
                    if best is None or strength > best["strength"]:
                        best = {
                            "type": aspect_type,
                            "orb": orb,
                            "strength": strength,
                        }
            if best is None:
                continue
            normalized_type = _normalize_aspect_type(best["type"])
            if normalized_type is None:
                continue
            entry: Dict[str, Any] = {
                "planet1": planet1,
                "planet2": planet2,
                "type": normalized_type,
                "strength": best["strength"],
            }
            speed1 = resolve_body_longitude_speed(normalized[planet1])
            speed2 = resolve_body_longitude_speed(normalized[planet2])
            angle = ASPECT_DEFINITIONS[best["type"]][0]
            if speed1 is not None and speed2 is not None:
                kin_state = compute_aspect_kinematics_state(
                    long1, long2, angle, speed1, speed2
                )
                mult = MOTION_MULTIPLIERS[kin_state]
                entry["strength"] = best["strength"] * mult
                entry["kinematicState"] = kin_state
                entry["motionMultiplier"] = mult
            aspects.append(entry)

    return sorted(aspects, key=lambda aspect: aspect["strength"], reverse=True)


def get_aspect_esms_effect(
    planet1: str,
    planet2: str,
    aspect_type: str,
    is_diurnal: bool = False,
) -> Effect:
    """Return canonical ``esms-v2.0`` unit-strength ESMS effect for an aspect."""
    if aspect_type not in MAJOR_ASPECT_POLARITY:
        return (0.0, 0.0, 0.0, 0.0)
    body1 = resolve_canonical_v2_body(planet1)
    body2 = resolve_canonical_v2_body(planet2)
    if body1 is None or body2 is None:
        return (0.0, 0.0, 0.0, 0.0)
    override = lookup_archetypal_override(body1, body2, aspect_type)
    if override is not None:
        return override
    gram = compute_gram_coupling(
        get_unit_synthesis_signature(body1),
        get_unit_synthesis_signature(body2),
    )
    s1 = get_active_sectarian_vector_v2(body1, is_diurnal)
    s2 = get_active_sectarian_vector_v2(body2, is_diurnal)
    coeff = OP2_ETA * MAJOR_ASPECT_POLARITY[aspect_type] * gram
    return (
        coeff * 0.5 * (s1[0] + s2[0]),
        coeff * 0.5 * (s1[1] + s2[1]),
        coeff * 0.5 * (s1[2] + s2[2]),
        coeff * 0.5 * (s1[3] + s2[3]),
    )


def calculate_aspect_esms_modifications(
    aspects: List[Dict[str, Any]],
    is_diurnal: bool = False,
) -> Dict[str, float]:
    """Sum ``esms-v2.0`` aspect modifications scaled by strength."""
    totals = {key: 0.0 for key in ESMS_KEYS}
    for aspect in aspects:
        effect = get_aspect_esms_effect(
            str(aspect["planet1"]),
            str(aspect["planet2"]),
            str(aspect["type"]),
            is_diurnal=is_diurnal,
        )
        strength = float(aspect.get("strength", 1.0))
        for index, key in enumerate(ESMS_KEYS):
            totals[key] += effect[index] * strength
    return totals


__all__ = [
    "ARCHETYPAL_PAIR_OVERRIDES",
    "ASPECT_DEFINITIONS",
    "ASPECT_TYPE_ALIASES",
    "ESMS_KEYS",
    "VALID_ASPECT_TYPES",
    "ZODIAC_ORDER",
    "calculate_aspect_esms_modifications",
    "calculate_aspects",
    "get_aspect_esms_effect",
]
