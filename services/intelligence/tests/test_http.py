from __future__ import annotations

import http.client
import json
import threading
import unittest
from contextlib import contextmanager

from services.intelligence.config import Settings
from services.intelligence.http_server import create_server
from services.intelligence.service import IntelligenceService
from services.intelligence.tests.support import NOW, FakeTransport

CONFIGURED = Settings(
    api_url="https://model.test/v1/chat/completions",
    api_key="test-key-not-real",
    model="test-model",
    allowed_origins=("http://127.0.0.1:5173",),
)


@contextmanager
def running_server(service: IntelligenceService, allowed_origins=("http://127.0.0.1:5173",)):
    settings = Settings(port=0, allowed_origins=allowed_origins)
    server = create_server(settings, service, host="127.0.0.1", port=0)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield server.server_address[1]
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)


def request(port: int, method: str, path: str, body=None, headers=None):
    connection = http.client.HTTPConnection("127.0.0.1", port, timeout=10)
    try:
        payload = None
        request_headers = dict(headers or {})
        if body is not None:
            payload = body if isinstance(body, (bytes, str)) else json.dumps(body)
            request_headers.setdefault("Content-Type", "application/json")
        connection.request(method, path, body=payload, headers=request_headers)
        response = connection.getresponse()
        raw = response.read().decode("utf-8")
        parsed = json.loads(raw) if raw else None
        return response.status, response.getheader("Content-Type"), response.getheaders(), parsed
    finally:
        connection.close()


def header(headers, name: str):
    for key, value in headers:
        if key.lower() == name.lower():
            return value
    return None


class HttpServerTests(unittest.TestCase):
    def test_health_endpoint_reports_status_without_key(self) -> None:
        service = IntelligenceService(Settings(), fetch_json=FakeTransport())
        with running_server(service) as port:
            for path in ("/health", "/api/health"):
                status, content_type, headers, body = request(port, "GET", path)
                self.assertEqual(status, 200)
                self.assertIn("application/json", content_type or "")
                self.assertEqual(header(headers, "Cache-Control"), "no-store")
                self.assertEqual(header(headers, "X-Content-Type-Options"), "nosniff")
                self.assertEqual(body["status"], "ok")
                self.assertEqual(body["service"], "atlaspulse-intelligence")
                self.assertFalse(body["model"]["configured"])
                self.assertNotIn("test-key", json.dumps(body))

    def test_unconfigured_requests_return_json_503(self) -> None:
        service = IntelligenceService(Settings(), fetch_json=FakeTransport())
        with running_server(service) as port:
            status, _, _, body = request(port, "POST", "/api/intelligence", {"question": "What is happening?"})
            self.assertEqual(status, 503)
            self.assertEqual(body["error"], "NOT_CONFIGURED")
            self.assertIn("INTELLIGENCE_API_URL", body["message"])

            status, _, _, body = request(port, "POST", "/api/briefing", {})
            self.assertEqual(status, 503)
            self.assertEqual(body["error"], "NOT_CONFIGURED")

    def test_bad_requests_and_routes_return_json_errors(self) -> None:
        service = IntelligenceService(Settings(), fetch_json=FakeTransport())
        with running_server(service) as port:
            status, content_type, _, body = request(port, "POST", "/api/intelligence", "{not json")
            self.assertEqual(status, 400)
            self.assertIn("application/json", content_type or "")
            self.assertEqual(body["error"], "BAD_REQUEST")

            status, _, _, body = request(port, "POST", "/api/intelligence", {})
            self.assertEqual(status, 400)
            self.assertEqual(body["error"], "BAD_REQUEST")

            status, _, _, body = request(port, "POST", "/api/unknown", {"question": "Hi"})
            self.assertEqual(status, 404)
            self.assertEqual(body["error"], "NOT_FOUND")

            status, _, _, body = request(port, "GET", "/api/intelligence")
            self.assertEqual(status, 405)
            self.assertEqual(body["error"], "METHOD_NOT_ALLOWED")

            status, _, _, body = request(port, "DELETE", "/api/briefing")
            self.assertEqual(status, 405)
            self.assertEqual(body["error"], "METHOD_NOT_ALLOWED")

            status, _, _, body = request(port, "GET", "/not-a-route")
            self.assertEqual(status, 404)
            self.assertEqual(body["error"], "NOT_FOUND")

    def test_cors_allows_configured_origin_only(self) -> None:
        service = IntelligenceService(Settings(), fetch_json=FakeTransport())
        with running_server(service) as port:
            status, _, headers, _ = request(
                port, "OPTIONS", "/api/intelligence", headers={"Origin": "http://127.0.0.1:5173"}
            )
            self.assertEqual(status, 204)
            self.assertEqual(header(headers, "Access-Control-Allow-Origin"), "http://127.0.0.1:5173")
            self.assertIn("POST", header(headers, "Access-Control-Allow-Methods") or "")
            self.assertIn("Content-Type", header(headers, "Access-Control-Allow-Headers") or "")

            status, _, headers, _ = request(
                port, "OPTIONS", "/api/intelligence", headers={"Origin": "https://evil.example"}
            )
            self.assertEqual(status, 204)
            self.assertIsNone(header(headers, "Access-Control-Allow-Origin"))

            status, _, headers, _ = request(
                port, "GET", "/health", headers={"Origin": "http://127.0.0.1:5173"}
            )
            self.assertEqual(status, 200)
            self.assertEqual(header(headers, "Access-Control-Allow-Origin"), "http://127.0.0.1:5173")

            status, _, headers, _ = request(
                port, "GET", "/health", headers={"Origin": "https://evil.example"}
            )
            self.assertEqual(status, 200)
            self.assertIsNone(header(headers, "Access-Control-Allow-Origin"))

    def test_configured_service_answers_and_briefs(self) -> None:
        transport = FakeTransport()
        service = IntelligenceService(CONFIGURED, fetch_json=transport, now=lambda: NOW)
        with running_server(service) as port:
            status, _, _, body = request(
                port, "POST", "/api/intelligence", {"question": "What changed in the news?"}, headers={"Origin": "http://127.0.0.1:5173"}
            )
            self.assertEqual(status, 200)
            self.assertEqual(body["mode"], "live")
            self.assertEqual(body["facts"], [{"text": "Fixture headline (news.example)", "sourceId": "news"}])
            self.assertEqual(body["summary"], "The latest news item is Fixture headline.")

            status, _, _, body = request(port, "POST", "/api/intelligence", {"type": "briefing"})
            self.assertEqual(status, 200)
            self.assertEqual(body["mode"], "live")
            self.assertEqual(body["title"], "Daily briefing")
            self.assertEqual(len(body["sections"]), 2)

            status, _, _, body = request(port, "POST", "/api/briefing", {})
            self.assertEqual(status, 200)
            self.assertEqual(body["mode"], "live")
            self.assertEqual(body["title"], "Daily briefing")


if __name__ == "__main__":
    unittest.main()
