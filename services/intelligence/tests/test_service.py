from __future__ import annotations

import json
import unittest

from services.intelligence.config import Settings
from services.intelligence.errors import ServiceError
from services.intelligence.service import IntelligenceService
from services.intelligence.tests.support import NOW, FakeTransport

CONFIGURED = Settings(
    api_url="https://model.test/v1/chat/completions",
    api_key="test-key-not-real",
    model="test-model",
    provider_timeout=2.0,
    model_timeout=5.0,
)


def make_service(transport: FakeTransport, settings: Settings = CONFIGURED) -> IntelligenceService:
    return IntelligenceService(settings, fetch_json=transport, now=lambda: NOW)


class ServiceConfigTests(unittest.TestCase):
    def test_health_reports_configuration_without_key(self) -> None:
        configured = IntelligenceService(CONFIGURED, fetch_json=FakeTransport()).health()
        unconfigured = IntelligenceService(Settings(), fetch_json=FakeTransport()).health()
        self.assertEqual(configured["service"], "atlaspulse-intelligence")
        self.assertTrue(configured["model"]["configured"])
        self.assertFalse(unconfigured["model"]["configured"])
        self.assertNotIn("test-key-not-real", json.dumps(configured))
        self.assertNotIn("INTELLIGENCE_API_KEY", json.dumps(configured))

    def test_requires_model_configuration(self) -> None:
        transport = FakeTransport()
        service = IntelligenceService(Settings(), fetch_json=transport)
        for call in (lambda: service.answer("What is happening?"), service.briefing):
            with self.assertRaises(ServiceError) as caught:
                call()
            self.assertEqual(caught.exception.code, "NOT_CONFIGURED")
            self.assertEqual(caught.exception.status, 503)
        self.assertEqual(transport.calls, [])

    def test_validates_question_before_calling_anything(self) -> None:
        transport = FakeTransport()
        service = make_service(transport)
        for question in ("", " ", "a", None, 42):
            with self.assertRaises(ServiceError) as caught:
                service.answer(question)
            self.assertEqual(caught.exception.code, "BAD_REQUEST")
            self.assertEqual(caught.exception.status, 400)
        self.assertEqual(transport.calls, [])


class ServiceFlowTests(unittest.TestCase):
    def test_answer_grounds_facts_and_calls_model_with_key(self) -> None:
        transport = FakeTransport()
        answer = make_service(transport).answer("What changed in the news?")

        self.assertEqual(answer["mode"], "live")
        self.assertEqual(answer["summary"], "The latest news item is Fixture headline.")
        self.assertEqual(answer["facts"], [{"text": "Fixture headline (news.example)", "sourceId": "news"}])
        self.assertEqual({source["id"] for source in answer["sources"]}, {"news", "quakes", "currency", "space"})
        self.assertEqual(answer["followUps"], ["One?", "Two?", "Three?", "Four?"])

        model_calls = [call for call in transport.calls if "model.test" in call["url"]]
        self.assertEqual(len(model_calls), 1)
        model_call = model_calls[0]
        self.assertEqual(model_call["method"], "POST")
        self.assertEqual(model_call["headers"]["Authorization"], "Bearer test-key-not-real")
        self.assertEqual(model_call["timeout"], 5.0)
        request = json.loads(str(model_call["body"]))
        self.assertEqual(request["model"], "test-model")
        self.assertEqual(request["temperature"], 0.1)
        self.assertEqual(request["response_format"], {"type": "json_object"})
        self.assertEqual(request["messages"][0]["role"], "system")
        self.assertIn("Question: What changed in the news?", request["messages"][1]["content"])
        self.assertIn("Fixture headline", request["messages"][1]["content"])

        provider_calls = [call for call in transport.calls if "model.test" not in call["url"]]
        self.assertEqual(len(provider_calls), 4)
        self.assertTrue(all(call["timeout"] == 2.0 for call in provider_calls))

    def test_answer_works_when_some_sources_fail(self) -> None:
        transport = FakeTransport(fail=("gdeltproject.org",))
        answer = make_service(transport).answer("What changed in the news?")
        self.assertEqual({source["id"] for source in answer["sources"]}, {"quakes", "currency", "space"})
        self.assertTrue(all(fact["sourceId"] != "news" for fact in answer["facts"]))

    def test_model_upstream_error_is_502(self) -> None:
        transport = FakeTransport(model_error=True)
        with self.assertRaises(ServiceError) as caught:
            make_service(transport).answer("What changed in the news?")
        self.assertEqual(caught.exception.code, "UPSTREAM_ERROR")
        self.assertEqual(caught.exception.status, 502)

    def test_invalid_model_json_is_502(self) -> None:
        for content in ("not-json", "[1,2,3]", json.dumps({"wrong": "shape"})):
            transport = FakeTransport(model_content=content)
            with self.assertRaises(ServiceError) as caught:
                make_service(transport).answer("What changed in the news?")
            self.assertEqual(caught.exception.code, "INVALID_RESPONSE")
            self.assertEqual(caught.exception.status, 502)

    def test_briefing_returns_validated_sections(self) -> None:
        transport = FakeTransport()
        briefing = make_service(transport).briefing()
        self.assertEqual(briefing["mode"], "live")
        self.assertEqual(briefing["title"], "Daily briefing")
        self.assertEqual(
            briefing["sections"],
            [
                {"title": "News", "body": "Fixture headline was reported.", "sourceId": "news"},
                {"title": "Unknown", "body": "This section has an unknown source.", "sourceId": "news"},
            ],
        )
        model_calls = [call for call in transport.calls if "model.test" in call["url"]]
        request = json.loads(str(model_calls[0]["body"]))
        self.assertIn("Write a short daily briefing.", request["messages"][1]["content"])


if __name__ == "__main__":
    unittest.main()
