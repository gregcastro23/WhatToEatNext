"""
Natal Alchemy & ESMS Physics Calculation Engine - Python Backend

Calculates authoritative ``esms-v2.0`` ESMS quantities (Spirit, Essence, Matter,
Substance) for a natal or transit chart using planet identity, sect, dignity,
45-pair OP2 Gram-matrix + override aspects, OP1 attribution, and continuous
geocentric inertia.
"""

import math
from typing import Any, Dict, Optional

from backend.utils.physics_v2 import (
    aggregate_zodiac_elementals_v2,
    calculate_alchemical_from_planets_detailed_v2,
    get_gravitational_inertia_v2,
)
from backend.utils.planetary_alchemy import (
    ESMS_PLANETS,
    get_tidal_pull,
)


def calculate_natal_alchemical_quantities(
    planetary_positions: Dict[str, Any],
    is_diurnal: bool,
    physics_model_version: Optional[str] = None,
) -> Dict[str, Any]:
    """Calculates authoritative ``esms-v2.0`` alchemical quantities for a chart."""
    del physics_model_version
    detail = calculate_alchemical_from_planets_detailed_v2(
        planetary_positions,
        is_diurnal=is_diurnal,
        inject_ascendant=True,
    )
    elem_positions = dict(planetary_positions)
    if detail["ascendantInjected"]:
        elem_positions["Ascendant"] = {"sign": "aries", "degree": 0.0}
    elemental_balance = aggregate_zodiac_elementals_v2(elem_positions, is_diurnal)

    total_inertia = 0.0
    total_tidal_pull = 0.0
    for body, pos in planetary_positions.items():
        if not isinstance(pos, dict):
            continue
        body_clean = body.strip().title()
        if body_clean not in ESMS_PLANETS:
            continue
        distance_au = pos.get("distance", pos.get("distanceAu"))
        if distance_au is not None:
            try:
                distance_au = float(distance_au)
            except (ValueError, TypeError):
                distance_au = None
        total_inertia += get_gravitational_inertia_v2(body_clean, distance_au)
        total_tidal_pull += get_tidal_pull(body_clean, distance_au)

    total_inertia += get_gravitational_inertia_v2("Ascendant")

    esms_totals = detail["totals"]
    spirit = esms_totals["Spirit"]
    essence = esms_totals["Essence"]
    matter = esms_totals["Matter"]
    substance = esms_totals["Substance"]

    earth_val = elemental_balance.get("Earth", 0.25)
    reactivity = round((matter + earth_val) ** 2, 4)
    ln_arg = (spirit + essence + 0.05) / (matter + substance + 0.05)
    phi = round(1.618 * math.log(max(ln_arg, 1e-6)), 4)

    return {
        "physics_model_version": "esms-v2.0",
        "spirit": spirit,
        "essence": essence,
        "matter": matter,
        "substance": substance,
        "raw_totals": detail["rawTotals"],
        "residual": detail["residual"],
        "aspect_modifications": detail["aspectModifications"],
        "per_planet": detail["perPlanet"],
        "elemental_balance": elemental_balance,
        "reactivity": reactivity,
        "inertia": round(total_inertia, 4),
        "tidal_pull": round(total_tidal_pull, 4),
        "monica": phi,
        "phi": phi,
        "is_diurnal": is_diurnal,
    }
