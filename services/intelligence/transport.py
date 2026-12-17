"""Small JSON HTTP transport built on the standard library."""

from __future__ import annotations

import json
import urllib.error
import urllib.request

MAX_RESPONSE_BYTES = 1_000_000


class TransportError(Exception):
    """A safe error message for a failed upstream request."""


def request_json(
    url: str,
    *,
    method: str = "GET",
    headers: dict[str, str] | None = None,
    body: str | None = None,
    timeout: float = 8.0,
):
    """Fetch JSON from an upstream URL. Raises TransportError on failure."""

    request_headers = {
        "Accept": "application/json",
        "User-Agent": "AtlasPulse-Intelligence/1.0",
    }
    if headers:
        request_headers.update(headers)
    data = body.encode("utf-8") if isinstance(body, str) else None
    request = urllib.request.Request(url, data=data, method=method, headers=request_headers)
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            status = response.status
            raw = response.read(MAX_RESPONSE_BYTES + 1)
    except urllib.error.HTTPError as error:
        raise TransportError(f"upstream HTTP {error.code}") from error
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        raise TransportError("upstream request failed") from error
    if status < 200 or status >= 300:
        raise TransportError(f"upstream HTTP {status}")
    if len(raw) > MAX_RESPONSE_BYTES:
        raise TransportError("upstream response is too large")
    try:
        return json.loads(raw.decode("utf-8"))
    except (ValueError, UnicodeDecodeError) as error:
        raise TransportError("upstream returned invalid JSON") from error
