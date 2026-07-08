"""Unit tests for the security primitives (hashing, JWT, policy)."""

from __future__ import annotations

import pytest

from app.core.security.password import (
    PasswordPolicyError,
    hash_password,
    validate_password_policy,
    verify_password,
)
from app.core.security.tokens import (
    TokenError,
    TokenType,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_refresh_token,
)


def test_password_hash_roundtrip():
    hashed = hash_password("Str0ng!Passw0rd")
    assert hashed != "Str0ng!Passw0rd"
    assert verify_password("Str0ng!Passw0rd", hashed) is True
    assert verify_password("wrong", hashed) is False


def test_verify_password_handles_missing_hash():
    assert verify_password("anything", None) is False


def test_password_policy_rejects_weak():
    with pytest.raises(PasswordPolicyError) as exc:
        validate_password_policy("weak")
    assert exc.value.reasons  # aggregated reasons present


def test_password_policy_accepts_strong():
    validate_password_policy("Str0ng!Passw0rd")  # must not raise


def test_access_token_roundtrip():
    token = create_access_token(subject="user-1", roles=["admin"], permissions=["user:read"])
    payload = decode_token(token, expected_type=TokenType.ACCESS)
    assert payload["sub"] == "user-1"
    assert payload["roles"] == ["admin"]
    assert payload["permissions"] == ["user:read"]


def test_decode_rejects_tampered_token():
    token = create_access_token(subject="user-1")
    with pytest.raises(TokenError):
        decode_token(token + "tampered")


def test_refresh_token_hash_is_deterministic():
    raw, token_hash, _ = create_refresh_token()
    assert hash_refresh_token(raw) == token_hash
    assert len(token_hash) == 64
