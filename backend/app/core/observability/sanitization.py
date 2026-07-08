"""
Input sanitization utilities.

Defense-in-depth on top of Pydantic validation. Pydantic guarantees *shape* and
*type*; these helpers neutralize *dangerous byte content* that is technically a
valid string but has no business in user input:

* **Null bytes** (``\\x00``) — can truncate C-backed string handling and corrupt
  logs / downstream stores.
* **Other C0 control characters** — except the ordinary whitespace ``\\t \\n \\r``,
  which are legitimate in text bodies.

The functions are pure and reusable: the sanitization middleware applies them to
inbound bodies, and services/schemas can call :func:`sanitize_text` on any field
that should never carry control characters (e.g. names, titles, search queries).

Note: this is intentionally *not* HTML escaping. Output encoding is the
renderer's job (the SPA escapes by default); stripping HTML here would corrupt
legitimate content such as code snippets in knowledge articles.
"""

from __future__ import annotations

# Allowed whitespace control chars that must survive sanitization.
_ALLOWED_CONTROL = {"\t", "\n", "\r"}


def contains_control_characters(text: str) -> bool:
    """Whether ``text`` contains a null byte or a disallowed C0 control char."""
    return any(ord(ch) < 0x20 and ch not in _ALLOWED_CONTROL for ch in text)


def sanitize_text(text: str) -> str:
    """Return ``text`` with null bytes and disallowed control characters removed.

    Ordinary whitespace (tab, newline, carriage return) is preserved. Idempotent.
    """
    if not contains_control_characters(text):
        return text
    return "".join(
        ch for ch in text if ord(ch) >= 0x20 or ch in _ALLOWED_CONTROL
    )
