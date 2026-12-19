"""Orchestration for answers and the Daily Briefing."""

from __future__ import annotations

import datetime as dt
from typing import Any, Callable

from .config import Settings
from .errors import ServiceError
from .facts import collect_public_facts
from .grounding import build_prompts, parse_live_answer, parse_live_briefing
from .model import call_model
from .transport import request_json

FetchJson = Callable[..., Any]

NOT_CONFIGURED_MESSAGE = (
    "No AI model is configured on the Python AtlasPulse Intelligence service. "
    "Set INTELLIGENCE_API_URL, INTELLIGENCE_API_KEY and INTELLIGENCE_MODEL on the service. "
    "The browser uses AtlasPulse Intelligence Demo Mode until then."
)


class IntelligenceService:
    def __init__(
        self,
        settings: Settings,
        *,
        fetch_json: FetchJson | None = None,
        now: Callable[[], dt.datetime] | None = None,
    ) -> None:
        self.settings = settings
        self._fetch: FetchJson = fetch_json or request_json
        self._now: Callable[[], dt.datetime] = now or (lambda: dt.datetime.now(dt.timezone.utc))

    def health(self) -> dict[str, Any]:
        return {
            "status": "ok",
            "service": "atlaspulse-intelligence",
            "model": {
                "configured": self.settings.model_configured,
                "mode": "server-key",
            },
        }

    def _require_model(self) -> None:
        if not self.settings.model_configured:
            raise ServiceError("NOT_CONFIGURED", 503, NOT_CONFIGURED_MESSAGE)

    def answer(self, question: Any) -> dict[str, Any]:
        if not isinstance(question, str):
            raise ServiceError("BAD_REQUEST", 400, "Send a question with at least two characters.")
        trimmed = question.strip()
        if len(trimmed) < 2:
            raise ServiceError("BAD_REQUEST", 400, "Send a question with at least two characters.")
        self._require_model()
        context = collect_public_facts(
            self._fetch,
            timeout=self.settings.provider_timeout,
            now=self._now(),
        )
        system, user = build_prompts(trimmed[:1000], is_briefing=False, context=context)
        parsed = call_model(self.settings, system, user, self._fetch)
        return parse_live_answer(parsed, context)

    def briefing(self) -> dict[str, Any]:
        self._require_model()
        context = collect_public_facts(
            self._fetch,
            timeout=self.settings.provider_timeout,
            now=self._now(),
        )
        system, user = build_prompts("", is_briefing=True, context=context)
        parsed = call_model(self.settings, system, user, self._fetch)
        return parse_live_briefing(parsed, context)


__all__ = ["IntelligenceService", "NOT_CONFIGURED_MESSAGE"]
