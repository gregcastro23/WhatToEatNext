"""
Natal Alchemy & ESMS Physics Calculation Engine - Python Backend

Calculates authoritative ESMS quantities (Spirit, Essence, Matter, Substance)
for a natal or transit chart using planet identity, sect, dignity, aspects, and
continuous gravitational inertia. Purges phantom points (North Node).
"""

import math
from typing import Any, Dict, Optional

from backend.utils.physics_v2 import (
    aggregate_zodiac_elementals_v2,
    calculate_alchemical_from_planets_detailed_v2,
    get_gravitational_inertia_v2,
    resolve_physics_model_version,
)
from backend.utils.planetary_alchemy import (
    ESMS_PLANETS,
    ZODIAC_ELEMENTS,
    calculate_alchemical_from_planets,
    get_gravitational_inertia,
    get_inertial_mass_weight,
    get_tidal_pull,
)


def _extract_natal_model_version(
    planetary_positions: Dict[str, Any],
    physics_model_version: Optional[str],
) -> str:
    candidate = physics_model_version
    if candidate is None:
        raw_v = planetary_positions.get("physicsVersion")
        if isinstance(raw_v, str):
            candidate = raw_v
        else:
            raw_col = planetary_positions.get("physics_model_version")
            if isinstance(raw_col, str):
                candidate = raw_col
    return resolve_physics_model_version(candidate)


def _calculate_natal_alchemical_quantities_v2(
    planetary_positions: Dict[str, Any],
    is_diurnal: bool,
) -> Dict[str, Any]:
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


def calculate_natal_alchemical_quantities(
    planetary_positions: Dict[str, Any],
    is_diurnal: bool,
    physics_model_version: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Calculates authoritatively unified Alchemical Quantities (Spirit, Essence, Matter, Substance)
    based on planetary positions, sect (diurnal vs nocturnal), and geocentric distance physics.
    """
    if _extract_natal_model_version(planetary_positions, physics_model_version) == "esms-v2.0":
        return _calculate_natal_alchemical_quantities_v2(planetary_positions, is_diurnal)
    # The ESMS vector comes from the one canonical three-layer engine. This
    # wrapper adds elementals and derived thermodynamic diagnostics only.
    esms_totals = calculate_alchemical_from_planets(
        planetary_positions,
        is_diurnal=is_diurnal,
        inject_ascendant=True,
    )
    elements_raw = {"Fire": 0.0, "Earth": 0.0, "Air": 0.0, "Water": 0.0}
    
    total_inertia = 0.0
    total_tidal_pull = 0.0
    
    # Process strictly valid planetary bodies (Purging North Node and phantom points)
    for body, pos in planetary_positions.items():
        if not isinstance(pos, dict):
            continue
            
        body_clean = body.strip().title()
        if body_clean not in ESMS_PLANETS:
            continue  # Exclude North Node, MC, Chiron, etc.
            
        sign = str(pos.get("sign", "")).strip().lower()
        distance_au = pos.get("distance", None)
        if distance_au is not None:
            try:
                distance_au = float(distance_au)
            except (ValueError, TypeError):
                distance_au = None

        # Elemental placement, on the SAME inertial-mass scale as the ESMS
        # vector above. This function used to weight elementals by the orbital-
        # period scale while its ESMS came from the inertial-mass scale — two
        # roughly ANTI-correlated scales in one output (period privileges outer
        # planets, mass privileges Sun/Jupiter).
        element = ZODIAC_ELEMENTS.get(sign, "Earth")
        alchm_weight = get_inertial_mass_weight(body_clean)
        inertia = get_gravitational_inertia(body_clean, distance_au)
        tidal_pull = get_tidal_pull(body_clean, distance_au)
        
        elements_raw[element] += alchm_weight
        total_inertia += inertia
        total_tidal_pull += tidal_pull
        
    # The natal wrapper always carries a grounding vessel, supplied by the
    # chart or injected by the canonical engine for a legacy chart.
    asc_inertia = get_gravitational_inertia("Ascendant")
    total_inertia += asc_inertia

    # Normalize elements
    total_elem = sum(elements_raw.values())
    if total_elem > 0:
        elemental_balance = {k: round(v / total_elem, 4) for k, v in elements_raw.items()}
    else:
        elemental_balance = {"Fire": 0.25, "Earth": 0.25, "Air": 0.25, "Water": 0.25}

    # Absolute ESMS scores — FULL PRECISION, deliberately un-rounded.
    # §6 rule 2 of the quantization contract: all upstream math stays float64,
    # and display roundings MUST NOT feed the quantizer. The old round(..., 4)
    # here silently pre-quantized every downstream consumer at 1e-4 — including
    # the mint boundary — and capped cross-runtime parity checks at 5e-4.
    # Display formatting is the caller's concern.
    spirit = esms_totals["Spirit"]
    essence = esms_totals["Essence"]
    matter = esms_totals["Matter"]
    substance = esms_totals["Substance"]

    # Reactivity: Strictly (Matter + Earth)^2
    earth_val = elemental_balance.get("Earth", 0.25)
    reactivity_denom = (matter + earth_val) ** 2
    reactivity = round(reactivity_denom, 4)

    # Monica Equilibrium Observable Phi (spec: ESMS_WAVE_FUNCTION_SPECIFICATION.md §4)
    #   Phi = 1.618 · ln((Spirit+Essence+ε)/(Matter+Substance+ε))
    # DISAMBIGUATION: this is spec-Φ, NOT canonical monica. Canonical monica
    # (−gregsEnergy / (reactivity · ln kalchm), thermodynamics.compute_kalchm_monica)
    # is a DIFFERENT quantity that keeps the name `monica`. This quantity's code
    # name is `phi`; its historical wire key "monica" is frozen for compatibility
    # and the response dual-emits both keys with the same value.
    ln_arg = (spirit + essence + 0.05) / (matter + substance + 0.05)
    phi = round(1.618 * math.log(max(ln_arg, 1e-6)), 4)

    return {
        "spirit": spirit,
        "essence": essence,
        "matter": matter,
        "substance": substance,
        "elemental_balance": elemental_balance,
        "reactivity": reactivity,
        "inertia": round(total_inertia, 4),
        "tidal_pull": round(total_tidal_pull, 4),
        "monica": phi,  # legacy serialization — the wire key "monica" is frozen; value IS spec-Φ
        "phi": phi,
        "is_diurnal": is_diurnal,
    }
