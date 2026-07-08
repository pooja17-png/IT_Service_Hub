"""
Gemini LLM provider — the initial provider for the AI engine.

A thin adapter over the ``google-genai`` SDK that maps the engine's neutral
:class:`LLMMessage` list onto Gemini's ``contents`` format and the system
instruction / generation controls onto ``GenerateContentConfig``. The SDK client
is created once and reused; generation runs on the SDK's async surface
(``client.aio``) so it never blocks the event loop.

Construction requires an API key — the factory only builds this provider when
one is configured, and otherwise selects the offline provider, so the engine
always has a working generator.
"""

from __future__ import annotations

import logging

from app.services.ai.providers.base import LLMCompletion, LLMMessage

logger = logging.getLogger(__name__)


class GeminiProvider:
    """Generate completions with Google Gemini."""

    name = "gemini"

    def __init__(self, api_key: str, model: str) -> None:
        if not api_key:
            raise ValueError("GeminiProvider requires an API key.")
        # Imported here so the SDK is only needed when Gemini is actually selected.
        from google import genai

        self._client = genai.Client(api_key=api_key)
        self._model = model

    async def complete(
        self,
        *,
        system: str,
        messages: list[LLMMessage],
        temperature: float,
        max_output_tokens: int,
    ) -> LLMCompletion:
        from google.genai import types

        # Gemini uses role "model" for assistant turns; map ours across.
        contents = [
            types.Content(
                role="model" if m.role == "assistant" else "user",
                parts=[types.Part.from_text(text=m.content)],
            )
            for m in messages
        ]
        config = types.GenerateContentConfig(
            system_instruction=system,
            temperature=temperature,
            max_output_tokens=max_output_tokens,
        )
        response = await self._client.aio.models.generate_content(
            model=self._model, contents=contents, config=config
        )
        text = (response.text or "").strip()
        usage: dict[str, int] = {}
        meta = getattr(response, "usage_metadata", None)
        if meta is not None:
            usage = {
                "prompt_tokens": getattr(meta, "prompt_token_count", 0) or 0,
                "completion_tokens": getattr(meta, "candidates_token_count", 0) or 0,
            }
        return LLMCompletion(
            text=text, provider=self.name, model=self._model, usage=usage
        )
