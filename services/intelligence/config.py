"""Environment configuration for the intelligence service.

Secrets are read from the process environment only and are never logged or
returned in responses.
"""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from typing import Mapping
from urllib.parse import urlparse

DEFAULT_ALLOWED_ORIGINS = ("http://127.0.0.1:5173", "http://localhost:5173")


def is_http_url(value: str) -> bool:
    if not isinstance(value, str):
        return False
    try:
        parsed = urlparse(value)
    except ValueError:
        return False
    return parsed.scheme in ("http", "https") and bool(parsed.netloc)


@dataclass(frozen=True)
class Settings:
    api_url: str = ""
    api_key: str = field(default="", repr=False)
    model: str = ""
    host: str = "127.0.0.1"
    port: int = 8788
    allowed_origins: tuple[str, ...] = DEFAULT_ALLOWED_ORIGINS
    provider_timeout: float = 8.0
    model_timeout: float = 30.0

    @property
    def model_configured(self) -> bool:
        return is_http_url(self.api_url) and bool(self.api_key) and bool(self.model)

    @classmethod
    def from_env(cls, environ: Mapping[str, str] | None = None) -> "Settings":
        env = os.environ if environ is None else environ

        def number(name: str, default: float, cast):
            raw = env.get(name)
            if raw is None or not str(raw).strip():
                return default
            try:
                return cast(str(raw).strip())
            except ValueError:
                return default

        origins_raw = str(env.get("ALLOWED_ORIGINS", "")).strip()
        origins = (
            tuple(origin.strip() for origin in origins_raw.split(",") if origin.strip())
            if origins_raw
            else DEFAULT_ALLOWED_ORIGINS
        )
        return cls(
            api_url=str(env.get("INTELLIGENCE_API_URL", "")).strip(),
            api_key=str(env.get("INTELLIGENCE_API_KEY", "")).strip(),
            model=str(env.get("INTELLIGENCE_MODEL", "")).strip(),
            host=str(env.get("INTELLIGENCE_HOST", "127.0.0.1")).strip() or "127.0.0.1",
            port=number("INTELLIGENCE_PORT", 8788, int),
            allowed_origins=origins,
            provider_timeout=number("INTELLIGENCE_PROVIDER_TIMEOUT", 8.0, float),
            model_timeout=number("INTELLIGENCE_MODEL_TIMEOUT", 30.0, float),
        )
