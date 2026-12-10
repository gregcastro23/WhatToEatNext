"""Cross-runtime parity for ``esms-v2.0`` OP2 Gram-matrix & archetypal overrides."""

import json
import os

from backend.utils.aspect_esms_effects import (
    ARCHETYPAL_PAIR_OVERRIDES,
    get_aspect_esms_effect,
)
from backend.utils.dignity_manifest import DIGNITY_POINTS, DIGNITY_SCORE_DIVISOR
from backend.utils.physics_v2 import (
    GRAM_TOTAL,
    MOTION_MULTIPLIERS,
    OP2_ETA,
    compute_gram_coupling,
)

CONF_V2_PATH = os.path.join(
    os.path.dirname(__file__), "..", "..", "docs", "physics", "esms_conformance_v2.json"
)
with open(CONF_V2_PATH, encoding="utf-8") as handle:
    CONF_V2 = json.load(handle)


def test_op2_invariants_match_conformance_v2_fixture():
    invariants = CONF_V2["invariants"]
    assert OP2_ETA == invariants["op2_eta"]
    assert GRAM_TOTAL[2][3] == 0.0
    assert GRAM_TOTAL[3][2] == 0.0
    assert compute_gram_coupling((0.0, 0.0, 1.0, 0.0), (0.0, 0.0, 0.0, 1.0)) == float(
        invariants["substance_matter_gram_coupling"]
    )
    for key, val in invariants["motion_multipliers"].items():
        assert MOTION_MULTIPLIERS[key] == float(val)


def test_ten_archetypal_overrides_match_expected_vectors():
    assert sorted(ARCHETYPAL_PAIR_OVERRIDES.keys()) == [
        "Jupiter-Mercury",
        "Mars-Venus",
        "Moon-Sun",
        "Saturn-Sun",
    ]
    total = sum(len(v) for v in ARCHETYPAL_PAIR_OVERRIDES.values())
    assert total == 10

    for pair, by_type in ARCHETYPAL_PAIR_OVERRIDES.items():
        body_a, body_b = pair.split("-")
        for aspect_type, expected in by_type.items():
            assert get_aspect_esms_effect(body_a, body_b, aspect_type) == expected
            assert get_aspect_esms_effect(body_b, body_a, aspect_type) == expected


def test_minor_aspects_return_zero_delta_under_v2():
    assert get_aspect_esms_effect("Sun", "Moon", "quincunx") == (0.0, 0.0, 0.0, 0.0)
    assert get_aspect_esms_effect("Mars", "Venus", "quintile") == (0.0, 0.0, 0.0, 0.0)


def test_dignity_manifest_anchors():
    assert DIGNITY_POINTS["domicile"] == 5
    assert DIGNITY_SCORE_DIVISOR == 50
