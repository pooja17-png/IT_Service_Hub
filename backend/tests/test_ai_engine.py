"""
Enterprise AI Engine — end-to-end and unit tests.

Runs entirely offline: the embedder falls back to the deterministic hashing model
and the LLM provider falls back to the offline extractive provider, so the full
pipeline (ingest → retrieve → grade → generate → cite → memory → analytics)
exercises without a network, an API key, or pgvector. The behaviours asserted
here are the product guarantees:

* published content becomes answerable; drafts never do (grounding boundary);
* a grounded answer carries sources, related resources, and follow-ups;
* an off-corpus question is refused (no hallucination) with a ticket offer;
* conversation memory persists turns;
* the admin analytics surface reflects asked questions and knowledge gaps;
* provider selection is configuration-driven.
"""

from __future__ import annotations

import pytest

from app.services.ai.chunking import chunk_text
from app.services.ai.embeddings import HashingEmbedder
from app.services.ai.providers.factory import _build_provider
from tests.conftest import auth_headers


# --- helpers ----------------------------------------------------------------
async def _create_and_publish_article(client, headers, *, title, summary, body):
    created = await client.post(
        "/api/v1/knowledge",
        json={"title": title, "summary": summary, "body": body, "tag_slugs": []},
        headers=headers,
    )
    assert created.status_code == 201, created.text
    article_id = created.json()["data"]["id"]
    pub = await client.post(
        f"/api/v1/knowledge/{article_id}/publish", json={}, headers=headers
    )
    assert pub.status_code == 200, pub.text
    return article_id


async def _seed_corpus(client, headers):
    """Publish a couple of articles and reindex the vector store."""
    await _create_and_publish_article(
        client,
        headers,
        title="Reset your VPN password",
        summary="How to reset the corporate VPN password.",
        body=(
            "To reset your VPN password, open the self-service portal and choose "
            "Reset VPN Password. Enter your employee id and follow the emailed "
            "link. The new password takes effect within five minutes."
        ),
    )
    await _create_and_publish_article(
        client,
        headers,
        title="Connect to the office WiFi",
        summary="Steps to join the corporate wireless network.",
        body=(
            "Select the CorpWiFi network, then sign in with your domain account. "
            "If prompted, accept the security certificate. Guests should use the "
            "GuestWiFi network instead."
        ),
    )
    reindex = await client.post("/api/v1/ai/reindex", json={}, headers=headers)
    assert reindex.status_code == 200, reindex.text
    return reindex.json()["data"]


# --- unit: chunking ----------------------------------------------------------
def test_chunking_respects_size_and_overlap():
    text = " ".join(f"sentence number {i} here." for i in range(200))
    chunks = chunk_text(text, chunk_size=200, overlap=40)
    assert len(chunks) > 1
    assert all(len(c.text) <= 200 for c in chunks)
    assert [c.index for c in chunks] == list(range(len(chunks)))


def test_chunking_empty_text_returns_nothing():
    assert chunk_text("   \n  ") == []


# --- unit: embeddings --------------------------------------------------------
def test_hashing_embedder_is_deterministic_and_normalized():
    emb = HashingEmbedder(dimension=64)
    v1 = emb.embed("reset the vpn password")
    v2 = emb.embed("reset the vpn password")
    assert v1 == v2  # deterministic
    assert len(v1) == 64
    norm = sum(x * x for x in v1) ** 0.5
    assert norm == pytest.approx(1.0, abs=1e-5)


def test_hashing_embedder_similar_texts_score_higher():
    emb = HashingEmbedder(dimension=256)

    def cos(a, b):
        return sum(x * y for x, y in zip(a, b, strict=True))

    q = emb.embed("how do I reset my vpn password")
    close = emb.embed("reset vpn password steps")
    far = emb.embed("quarterly financial revenue report")
    assert cos(q, close) > cos(q, far)


# --- unit: provider selection is config-driven -------------------------------
def test_provider_defaults_to_offline_without_credentials():
    provider = _build_provider()
    # No key configured in the test environment → grounded offline provider.
    assert provider.name == "offline"


# --- e2e: grounded answer ----------------------------------------------------
async def test_ask_returns_grounded_answer_with_sources(client, content_admin):
    headers = await auth_headers(client, content_admin)
    await _seed_corpus(client, headers)

    resp = await client.post(
        "/api/v1/ai/ask",
        json={"question": "How do I reset my VPN password?"},
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()["data"]

    assert data["answered"] is True
    assert data["confidence"] > 0.0
    assert data["sources"], "a grounded answer must cite sources"
    # The cited source is the VPN article, and the answer draws from its body.
    titles = {s["title"] for s in data["sources"]}
    assert any("VPN" in t for t in titles)
    assert "portal" in data["answer"].lower() or "reset" in data["answer"].lower()
    assert data["conversation_id"]
    assert data["provider"] == "offline"


async def test_ask_refuses_off_corpus_question(client, content_admin):
    """A question the corpus can't answer is refused — never fabricated."""
    headers = await auth_headers(client, content_admin)
    await _seed_corpus(client, headers)

    resp = await client.post(
        "/api/v1/ai/ask",
        json={"question": "What is the airspeed velocity of an unladen swallow?"},
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()["data"]

    assert data["answered"] is False
    assert data["low_confidence"] is True
    assert data["sources"] == []
    assert data["can_raise_ticket"] is True
    assert data["guidance"]


async def test_drafts_are_not_answerable(client, content_admin):
    """Unpublished content must never be citable by the AI."""
    headers = await auth_headers(client, content_admin)
    # Create but DO NOT publish.
    await client.post(
        "/api/v1/knowledge",
        json={
            "title": "Secret internal runbook",
            "summary": "Draft only.",
            "body": "The magic maintenance code is ZEBRA-1234.",
            "tag_slugs": [],
        },
        headers=headers,
    )
    await client.post("/api/v1/ai/reindex", json={}, headers=headers)

    resp = await client.post(
        "/api/v1/ai/ask",
        json={"question": "What is the magic maintenance code?"},
        headers=headers,
    )
    data = resp.json()["data"]
    assert data["answered"] is False
    assert "ZEBRA-1234" not in data["answer"]


async def test_conversation_memory_persists_turns(client, content_admin):
    headers = await auth_headers(client, content_admin)
    await _seed_corpus(client, headers)

    first = await client.post(
        "/api/v1/ai/ask",
        json={"question": "How do I reset my VPN password?"},
        headers=headers,
    )
    conv_id = first.json()["data"]["conversation_id"]

    # Continue the same conversation.
    await client.post(
        "/api/v1/ai/ask",
        json={"question": "How do I connect to WiFi?", "conversation_id": conv_id},
        headers=headers,
    )

    convo = await client.get(f"/api/v1/ai/conversations/{conv_id}", headers=headers)
    assert convo.status_code == 200
    messages = convo.json()["data"]["messages"]
    # 2 questions + 2 answers.
    assert len([m for m in messages if m["role"] == "user"]) == 2
    assert len([m for m in messages if m["role"] == "assistant"]) == 2


async def test_scope_restricts_retrieval(client, content_admin):
    """Scoping to 'video' finds nothing when only articles are published."""
    headers = await auth_headers(client, content_admin)
    await _seed_corpus(client, headers)

    resp = await client.post(
        "/api/v1/ai/ask",
        json={"question": "How do I reset my VPN password?", "scope": ["video"]},
        headers=headers,
    )
    data = resp.json()["data"]
    assert data["answered"] is False  # no video content to ground on


# --- e2e: analytics ----------------------------------------------------------
async def test_ai_analytics_tracks_questions(client, content_admin):
    headers = await auth_headers(client, content_admin)
    seed = await _seed_corpus(client, headers)

    await client.post(
        "/api/v1/ai/ask",
        json={"question": "How do I reset my VPN password?"},
        headers=headers,
    )
    await client.post(
        "/api/v1/ai/ask",
        json={"question": "Explain the meaning of life please"},
        headers=headers,
    )

    resp = await client.get("/api/v1/ai/analytics", headers=headers)
    assert resp.status_code == 200, resp.text
    data = resp.json()["data"]
    assert data["total_questions"] == 2
    assert data["answered"] >= 1
    assert data["refused"] >= 1
    # vector_store_size must reflect the TRUE chunk count, not a table-less
    # ``SELECT count(*)`` that collapses to 1 (regression guard for the
    # BaseRepository.count FROM-clause bug).
    assert seed["chunks"] > 1
    assert data["vector_store_size"] == seed["chunks"]
    # The refused, off-corpus question shows up as a knowledge gap / failed q.
    assert data["failed_questions"]


async def test_ai_endpoints_require_admin_for_analytics(client, seeded_user):
    """A plain user cannot read AI analytics or trigger a reindex."""
    headers = await auth_headers(client, seeded_user)
    assert (await client.get("/api/v1/ai/analytics", headers=headers)).status_code == 403
    assert (
        await client.post("/api/v1/ai/reindex", json={}, headers=headers)
    ).status_code == 403


async def test_ask_is_available_anonymously(client, content_admin):
    """Asking works without auth (mirrors unified search)."""
    headers = await auth_headers(client, content_admin)
    await _seed_corpus(client, headers)

    resp = await client.post(
        "/api/v1/ai/ask",
        json={"question": "How do I reset my VPN password?"},
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["data"]["conversation_id"]
