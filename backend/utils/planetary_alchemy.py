"""
Planetary Alchemy & ESMS Physics Engine - Python Implementation

Authoritative source for ESMS properties (Spirit, Essence, Matter, Substance),
Sectarian logic (Day vs Night), dynamic Ascendant positional vessel,
and geocentric distance physics (M/r^2 inertia, M/r^3 tidal pull).

Unconditionally routes through Unified Physics Model ``esms-v2.0``
(``backend.utils.physics_v2``).
"""

import math
from typing import Any, Dict, List, Optional

from backend.utils.physics_v2 import (
    PLANETARY_SECTARIAN_ESMS_V2,
    aggregate_zodiac_elementals_v2,
    calculate_alchemical_from_planets_v2,
)

# Classical + Modern 10 Bodies + Ascendant Grounding Vessel
ESMS_PLANETS = [
    "Sun",
    "Moon",
    "Mercury",
    "Venus",
    "Mars",
    "Jupiter",
    "Saturn",
    "Uranus",
    "Neptune",
    "Pluto",
]

# Baseline ESMS allocations per planet (Axiomatic synthesis signatures)
PLANETARY_ALCHEMY: Dict[str, Dict[str, float]] = {
    "Sun": {"Spirit": 1.0, "Essence": 0.0, "Matter": 0.0, "Substance": 0.0},
    "Moon": {"Spirit": 0.0, "Essence": 1.0, "Matter": 1.0, "Substance": 0.0},
    "Mercury": {"Spirit": 1.0, "Essence": 0.0, "Matter": 0.0, "Substance": 1.0},
    "Venus": {"Spirit": 0.0, "Essence": 1.0, "Matter": 1.0, "Substance": 0.0},
    "Mars": {"Spirit": 0.0, "Essence": 1.0, "Matter": 1.0, "Substance": 0.0},
    "Jupiter": {"Spirit": 1.0, "Essence": 1.0, "Matter": 0.0, "Substance": 0.0},
    "Saturn": {"Spirit": 1.0, "Essence": 0.0, "Matter": 1.0, "Substance": 0.0},
    "Uranus": {"Spirit": 0.0, "Essence": 1.0, "Matter": 1.0, "Substance": 0.0},
    "Neptune": {"Spirit": 0.0, "Essence": 1.0, "Matter": 0.0, "Substance": 1.0},
    "Pluto": {"Spirit": 0.0, "Essence": 1.0, "Matter": 1.0, "Substance": 0.0},
}

# Canonical esms-v2.0 Sectarian ESMS Allocation (dual-axis Moon + inverted Uranus)
PLANETARY_SECTARIAN_ESMS: Dict[str, Dict[str, Dict[str, float]]] = (
    PLANETARY_SECTARIAN_ESMS_V2
)

ZODIAC_ELEMENTS: Dict[str, str] = {
    "aries": "Fire",
    "taurus": "Earth",
    "gemini": "Air",
    "cancer": "Water",
    "leo": "Fire",
    "virgo": "Earth",
    "libra": "Air",
    "scorpio": "Water",
    "sagittarius": "Fire",
    "capricorn": "Earth",
    "aquarius": "Air",
    "pisces": "Water",
}

PLANET_MASS_WEIGHTS: Dict[str, float] = {
    "Sun": 333054.2532,
    "Jupiter": 317.8165,
    "Saturn": 95.1608,
    "Neptune": 17.1467,
    "Uranus": 14.5362,
    "Earth": 1.0000,
    "Venus": 0.8150,
    "Mars": 0.1070,
    "Mercury": 0.0550,
    "Moon": 0.0123,
    "Pluto": 0.0022,
}

PLANET_MEAN_GEOCENTRIC_AU: Dict[str, float] = {
    "Sun": 1.0001517506922113,
    "Moon": 0.002571016680904456,
    "Mercury": 1.0527771261580632,
    "Venus": 1.0162138470401183,
    "Mars": 1.9442585501420186,
    "Jupiter": 5.429789190115696,
    "Saturn": 9.484384119258557,
    "Uranus": 19.49876988921305,
    "Neptune": 29.88354939796314,
    "Pluto": 35.52718536398905,
}

ASCENDANT_VESSEL_WEIGHT = 1.0
_INERTIAL_LOG_MIN = math.log10(0.0022 / 10.0)
_INERTIAL_LOG_MAX = math.log10(333054.2532)


def get_inertial_mass_weight(planet: str) -> float:
    """Physical-mass log weight for the Lambda(r) tensor."""
    if planet == "Ascendant":
        return ASCENDANT_VESSEL_WEIGHT
    rel_mass = PLANET_MASS_WEIGHTS.get(planet, 1.0)
    return (math.log10(max(rel_mass, 1e-9)) - _INERTIAL_LOG_MIN) / (
        _INERTIAL_LOG_MAX - _INERTIAL_LOG_MIN
    )


def get_gravitational_inertia(
    planet: str, distance_au: Optional[float] = None
) -> float:
    """Gravitational inertia ``Lambda = diag(Mhat_k * (rbar_k / r_k)^2)``."""
    mass = get_inertial_mass_weight(planet)
    rbar = PLANET_MEAN_GEOCENTRIC_AU.get(planet)
    if rbar is None:
        return mass
    r = distance_au if (distance_au is not None and distance_au > 0) else rbar
    return mass * (rbar / r) ** 2


def get_tidal_pull(planet: str, distance_au: Optional[float] = None) -> float:
    """Tidal pull under the same RULED tensor: ``Mhat * (rbar / r)^3``."""
    mass = get_inertial_mass_weight(planet)
    rbar = PLANET_MEAN_GEOCENTRIC_AU.get(planet)
    if rbar is None:
        return mass
    r = distance_au if (distance_au is not None and distance_au > 0) else rbar
    return mass * (rbar / r) ** 3


def calculate_positional_ascendant_vessel(
    sign: str, degree: float = 0.0
) -> Dict[str, float]:
    """Calculates dynamic Ascendant Grounding Vessel based on sign element and decan."""
    sign_clean = sign.strip().lower()
    element = ZODIAC_ELEMENTS.get(sign_clean, "Earth")
    deg = max(0.0, min(29.999, float(degree)))
    decan_index = int(deg // 10)

    vessel = {"Spirit": 0.5, "Essence": 0.5, "Matter": 0.5, "Substance": 0.5}
    if element == "Fire":
        vessel["Spirit"] += 0.5
        vessel["Substance"] += 0.25
    elif element == "Earth":
        vessel["Matter"] += 0.5
        vessel["Substance"] += 0.25
    elif element == "Water":
        vessel["Essence"] += 0.5
        vessel["Matter"] += 0.25
    elif element == "Air":
        vessel["Spirit"] += 0.25
        vessel["Substance"] += 0.5

    if decan_index == 0:
        vessel["Matter"] += 0.1
    elif decan_index == 1:
        vessel["Essence"] += 0.1
    else:
        vessel["Spirit"] += 0.1
    return vessel


def calculate_alchemical_from_planets(
    planetary_positions: Dict[str, Any],
    is_diurnal: bool,
    aspects: Optional[List[Dict[str, Any]]] = None,
    inject_ascendant: bool = False,
    physics_model_version: Optional[str] = None,
) -> Dict[str, float]:
    """The canonical cross-runtime ``esms-v2.0`` ESMS engine."""
    del aspects, physics_model_version
    return calculate_alchemical_from_planets_v2(
        planetary_positions,
        is_diurnal=is_diurnal,
        inject_ascendant=inject_ascendant,
    )


def aggregate_enhanced_zodiac_elementals(
    planetary_positions: Dict[str, Any],
    is_diurnal: bool,
    physics_model_version: Optional[str] = None,
) -> Dict[str, float]:
    """Cross-runtime mirror of TS ``aggregateEnhancedZodiacElementals`` (``esms-v2.0``)."""
    del physics_model_version
    return aggregate_zodiac_elementals_v2(planetary_positions, is_diurnal)
