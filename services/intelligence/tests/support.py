"""Shared test fixtures. No network calls are made."""

from __future__ import annotations

import datetime as dt
import json

NOW = dt.datetime(2026, 12, 17, 12, 0, tzinfo=dt.timezone.utc)

ANSWER_PAYLOAD = {
    "summary": "The latest news item is Fixture headline.",
    "facts": [
        {"text": "Fixture headline (news.example)", "sourceId": "news"},
        {"text": "An invented fact that must be dropped", "sourceId": "invented"},
    ],
    "interpretation": "Interpretation: the sample picture is calm.",
    "followUps": ["One?", "Two?", "Three?", "Four?", "Five?"],
}

BRIEFING_PAYLOAD = {
    "title": "Daily briefing",
    "summary": "Grounded summary from retrieved facts.",
    "sections": [
        {"title": "News", "body": "Fixture headline was reported.", "sourceId": "news"},
        {"title": "Unknown", "body": "This section has an unknown source.", "sourceId": "invented"},
    ],
}


class FakeTransport:
    """Deterministic stand-in for the HTTP transport."""

    def __init__(
        self,
        *,
        model_content: str | None = None,
        model_error: bool = False,
        fail: tuple[str, ...] = (),
        responses: dict[str, object] | None = None,
    ) -> None:
        self.calls: list[dict[str, object]] = []
        self.model_content = model_content
        self.model_error = model_error
        self.fail = tuple(fail)
        self.responses = dict(responses or {})

    def __call__(
        self,
        url: str,
        *,
        method: str = "GET",
        headers: dict[str, str] | None = None,
        body: str | None = None,
        timeout: float = 8.0,
    ):
        self.calls.append(
            {
                "url": url,
                "method": method,
                "headers": dict(headers or {}),
                "body": body,
                "timeout": timeout,
            }
        )
        if any(token in url for token in self.fail):
            raise ConnectionError(f"simulated failure for {url}")
        if "model.test" in url:
            if self.model_error:
                raise ConnectionError("model is down")
            content = self.model_content
            if content is None:
                content = json.dumps(
                    BRIEFING_PAYLOAD if body and "short daily briefing" in body else ANSWER_PAYLOAD
                )
            return {"choices": [{"message": {"content": content}}]}
        for token, value in self.responses.items():
            if token in url:
                return value
        if "gdeltproject.org" in url:
            return {
                "articles": [
                    {"title": "Fixture headline", "domain": "news.example"},
                    {"title": "Second headline", "domain": "news.example"},
                ]
            }
        if "earthquake.usgs.gov" in url:
            return {
                "features": [
                    {"properties": {"mag": 5.4, "place": "North of Sumatra"}},
                    {"properties": {"mag": 4.6, "place": "Other place"}},
                ]
            }
        if "frankfurter.dev" in url:
            return {"date": "2026-12-16", "base": "EUR", "quote": "USD", "rate": 1.08}
        if "science.nasa.gov" in url:
            return [{"date": "2026-12-17", "title": "Andromeda skies"}]
        raise AssertionError(f"unexpected URL: {url}")
