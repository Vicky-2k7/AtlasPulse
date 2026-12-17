"""HTTP interface for the Python AtlasPulse Intelligence service.

The browser (or the optional Node worker proxy) sends JSON over HTTP. Responses
match the contract in ``src/features/intelligence/engine.ts``.
"""

from __future__ import annotations

import json
import logging
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any
from urllib.parse import urlparse

from .config import Settings
from .errors import ServiceError
from .service import IntelligenceService

LOGGER = logging.getLogger("atlaspulse.intelligence")
MAX_BODY_BYTES = 16_384
KNOWN_PATHS = frozenset({"/api/intelligence", "/api/briefing"})
HEALTH_PATHS = frozenset({"/health", "/api/health"})


def make_handler(service: IntelligenceService, allowed_origins: tuple[str, ...]):
    origins = tuple(allowed_origins)
    allow_any = "*" in origins

    class IntelligenceHandler(BaseHTTPRequestHandler):
        server_version = "AtlasPulseIntelligence/1.0"

        def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
            LOGGER.info("%s %s", self.address_string(), format % args)

        def _cors_origin(self) -> str | None:
            origin = self.headers.get("Origin")
            if not origin:
                return None
            if allow_any:
                return "*"
            return origin if origin in origins else None

        def _send_json(self, status: int, payload: Any) -> None:
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            cors = self._cors_origin()
            if cors:
                self.send_header("Access-Control-Allow-Origin", cors)
                if cors != "*":
                    self.send_header("Vary", "Origin")
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)

        def _send_error_json(self, status: int, code: str, message: str) -> None:
            self._send_json(status, {"error": code, "message": message})

        def do_OPTIONS(self) -> None:  # noqa: N802
            cors = self._cors_origin()
            self.send_response(204)
            self.send_header("Content-Length", "0")
            if cors:
                self.send_header("Access-Control-Allow-Origin", cors)
                if cors != "*":
                    self.send_header("Vary", "Origin")
                self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
                self.send_header("Access-Control-Allow-Headers", "Content-Type, Accept")
                self.send_header("Access-Control-Max-Age", "600")
            self.end_headers()

        def do_GET(self) -> None:  # noqa: N802
            path = urlparse(self.path).path
            if path in HEALTH_PATHS:
                self._send_json(200, service.health())
            elif path in KNOWN_PATHS:
                self._send_error_json(405, "METHOD_NOT_ALLOWED", "Use POST.")
            else:
                self._send_error_json(404, "NOT_FOUND", "Unknown API route. Check the path and method.")

        def _read_json_body(self) -> dict[str, Any]:
            raw_length = self.headers.get("Content-Length")
            if raw_length is None:
                raise ServiceError("BAD_REQUEST", 400, "Send a JSON body.")
            try:
                length = int(raw_length)
            except ValueError as error:
                raise ServiceError("BAD_REQUEST", 400, "Send a JSON body.") from error
            if length <= 0:
                raise ServiceError("BAD_REQUEST", 400, "Send a JSON body.")
            if length > MAX_BODY_BYTES:
                raise ServiceError("PAYLOAD_TOO_LARGE", 413, "The request body is too large.")
            raw = self.rfile.read(length)
            try:
                payload = json.loads(raw.decode("utf-8"))
            except (ValueError, UnicodeDecodeError) as error:
                raise ServiceError("BAD_REQUEST", 400, "Send a JSON body.") from error
            if not isinstance(payload, dict):
                raise ServiceError("BAD_REQUEST", 400, "Send a JSON body.")
            return payload

        def do_POST(self) -> None:  # noqa: N802
            path = urlparse(self.path).path
            if path not in KNOWN_PATHS:
                self._send_error_json(404, "NOT_FOUND", "Unknown API route. Check the path and method.")
                return
            try:
                body = self._read_json_body()
            except ServiceError as error:
                self._send_error_json(error.status, error.code, error.message)
                return
            try:
                if path == "/api/briefing" or body.get("type") == "briefing":
                    payload = service.briefing()
                else:
                    payload = service.answer(body.get("question"))
            except ServiceError as error:
                self._send_error_json(error.status, error.code, error.message)
            except Exception as error:  # noqa: BLE001 - never leak internals
                LOGGER.error("intelligence request failed: %s", type(error).__name__)
                self._send_error_json(500, "INTERNAL_ERROR", "The intelligence service failed.")
            else:
                self._send_json(200, payload)

        def _other_method(self) -> None:
            path = urlparse(self.path).path
            if path in HEALTH_PATHS:
                self._send_error_json(405, "METHOD_NOT_ALLOWED", "Use GET.")
            elif path in KNOWN_PATHS:
                self._send_error_json(405, "METHOD_NOT_ALLOWED", "Use POST.")
            else:
                self._send_error_json(404, "NOT_FOUND", "Unknown API route. Check the path and method.")

        do_PUT = _other_method  # noqa: N815
        do_PATCH = _other_method  # noqa: N815
        do_DELETE = _other_method  # noqa: N815
        do_HEAD = _other_method  # noqa: N815

    return IntelligenceHandler


def create_server(
    settings: Settings,
    service: IntelligenceService | None = None,
    *,
    host: str | None = None,
    port: int | None = None,
) -> ThreadingHTTPServer:
    """Create a threaded HTTP server for the intelligence service."""

    bound_host = settings.host if host is None else host
    bound_port = settings.port if port is None else port
    active_service = service or IntelligenceService(settings)
    handler = make_handler(active_service, settings.allowed_origins)
    server = ThreadingHTTPServer((bound_host, bound_port), handler)
    server.daemon_threads = True
    return server


__all__ = ["create_server", "make_handler"]
