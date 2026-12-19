"""OpenAI-compatible chat completions client.

The model vendor and key stay on the server. No model response is trusted
before grounding validation.
"""

from __future__ import annotations

import json
from typing import Any, Callable

from .config import Settings
from .errors import ServiceError

FetchJson = Callable[..., Any]


def call_model(
    settings: Settings,
    system_prompt: str,
    user_prompt: str,
    fetch_json: FetchJson,
) -> dict[str, Any]:
    """Ask the configured model for a JSON object and return the parsed object."""

    body = json.dumps(
        {
            "model": settings.model,
            "temperature": 0.1,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        }
    )
    try:
        response = fetch_json(
            settings.api_url,
            method="POST",
            headers={
                "Content-Type": "application/json",
                "Accept": "application/json",
                "Authorization": f"Bearer {settings.api_key}",
            },
            body=body,
            timeout=settings.model_timeout,
        )
    except Exception as error:  # noqa: BLE001 - upstream error is reported safely
        raise ServiceError("UPSTREAM_ERROR", 502, "The model provider did not answer. Please retry.") from error

    content: Any = None
    if isinstance(response, dict):
        choices = response.get("choices")
        if isinstance(choices, list) and choices and isinstance(choices[0], dict):
            message = choices[0].get("message")
            if isinstance(message, dict):
                content = message.get("content")
    if not isinstance(content, str):
        raise ServiceError("INVALID_RESPONSE", 502, "The model did not return valid JSON.")
    try:
        parsed = json.loads(content)
    except ValueError as error:
        raise ServiceError("INVALID_RESPONSE", 502, "The model did not return valid JSON.") from error
    if not isinstance(parsed, dict):
        raise ServiceError("INVALID_RESPONSE", 502, "The model did not return valid JSON.")
    return parsed


__all__ = ["call_model"]
