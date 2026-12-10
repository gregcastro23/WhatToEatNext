"""Tests for Decision 20 physics_model_version resolver."""

from backend.utils.physics_model_version import (
    CANONICAL_PHYSICS_MODEL_VERSION,
    PHYSICS_MODEL_VERSIONS,
    is_physics_model_version,
    resolve_physics_model_version,
)


def test_physics_model_versions_tuple():
    assert CANONICAL_PHYSICS_MODEL_VERSION == "esms-v2.0"
    assert PHYSICS_MODEL_VERSIONS == ("esms-v2.0",)


def test_is_physics_model_version_strict():
    assert is_physics_model_version("esms-v2.0") is True
    assert is_physics_model_version("v1") is False
    assert is_physics_model_version(None) is False
    assert is_physics_model_version("") is False
    assert is_physics_model_version("v2") is False
    assert is_physics_model_version(2) is False


def test_resolve_physics_model_version_defaults_to_v2():
    assert resolve_physics_model_version() == "esms-v2.0"
    assert resolve_physics_model_version(None) == "esms-v2.0"
    assert resolve_physics_model_version("") == "esms-v2.0"
    assert resolve_physics_model_version("v1") == "esms-v2.0"
    assert resolve_physics_model_version("v1.0") == "esms-v2.0"
    assert resolve_physics_model_version("unknown") == "esms-v2.0"
    assert resolve_physics_model_version("esms-v2.0") == "esms-v2.0"
