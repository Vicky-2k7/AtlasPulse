from __future__ import annotations

import unittest

from services.intelligence.errors import ServiceError
from services.intelligence.grounding import build_prompts, parse_live_answer, parse_live_briefing

CONTEXT = {
    "sources": [
        {"id": "news", "label": "Global news", "provider": "GDELT Context 2.0", "detail": "Retrieved by test", "live": True},
        {"id": "quakes", "label": "Earthquakes", "provider": "USGS", "detail": "Retrieved by test", "live": True},
    ],
    "facts": [
        {"text": "Fixture headline (news.example)", "sourceId": "news"},
        {"text": "Largest: magnitude 5.4 at North of Sumatra.", "sourceId": "quakes"},
    ],
    "unavailable": ["Space"],
    "fetchedAt": "2026-12-17T12:00:00Z",
}


class PromptTests(unittest.TestCase):
    def test_question_prompt_contains_facts_and_source_ids(self) -> None:
        system, user = build_prompts("What changed in the news?", is_briefing=False, context=CONTEXT)
        self.assertIn("Never invent", system)
        self.assertIn("news, quakes", system)
        self.assertIn("Question: What changed in the news?", user)
        self.assertIn("Fixture headline", user)
        self.assertIn("Space", user)
        self.assertNotIn("Write a short daily briefing", user)

    def test_briefing_prompt_asks_for_briefing_json(self) -> None:
        system, user = build_prompts("", is_briefing=True, context=CONTEXT)
        self.assertIn('"sections"', system)
        self.assertIn("Write a short daily briefing.", user)


class AnswerParsingTests(unittest.TestCase):
    def test_keeps_only_grounded_facts_and_context_sources(self) -> None:
        parsed = parse_live_answer(
            {
                "summary": "Summary text.",
                "interpretation": "Interpretation text.",
                "facts": [
                    {"text": "Valid fact.", "sourceId": "news"},
                    {"text": "Unknown fact.", "sourceId": "invented"},
                    {"text": "Second valid.", "sourceId": "quakes"},
                    {"sourceId": "news"},
                ],
                "followUps": ["A", "B", "C", "D", "E"],
                "sources": [{"id": "fake", "label": "Fake"}],
            },
            CONTEXT,
        )
        self.assertEqual(parsed["mode"], "live")
        self.assertTrue(parsed["id"].startswith("live-"))
        self.assertEqual(parsed["summary"], "Summary text.")
        self.assertEqual(parsed["interpretation"], "Interpretation text.")
        self.assertEqual(
            parsed["facts"],
            [
                {"text": "Valid fact.", "sourceId": "news"},
                {"text": "Second valid.", "sourceId": "quakes"},
            ],
        )
        self.assertEqual([source["id"] for source in parsed["sources"]], ["news", "quakes"])
        self.assertEqual(parsed["followUps"], ["A", "B", "C", "D"])
        self.assertIn("interpretation is marked separately", parsed["disclaimer"])
        self.assertIsInstance(parsed["createdAt"], int)

    def test_rejects_wrong_shape(self) -> None:
        for payload in (
            None,
            [],
            {"interpretation": "x", "facts": []},
            {"summary": "x", "interpretation": "x", "facts": "not-a-list"},
            {"summary": "x", "facts": []},
        ):
            with self.assertRaises(ServiceError) as caught:
                parse_live_answer(payload, CONTEXT)
            self.assertEqual(caught.exception.code, "INVALID_RESPONSE")
            self.assertEqual(caught.exception.status, 502)


class BriefingParsingTests(unittest.TestCase):
    def test_maps_unknown_source_and_filters_sections(self) -> None:
        parsed = parse_live_briefing(
            {
                "title": "Morning briefing",
                "summary": "Brief summary.",
                "sections": [
                    {"title": "News", "body": "Body one.", "sourceId": "news"},
                    {"title": "Unknown", "body": "Body two.", "sourceId": "invented"},
                    {"title": "Broken", "body": 7, "sourceId": "news"},
                ],
            },
            CONTEXT,
        )
        self.assertEqual(parsed["mode"], "live")
        self.assertEqual(parsed["title"], "Morning briefing")
        self.assertEqual(parsed["summary"], "Brief summary.")
        self.assertEqual(
            parsed["sections"],
            [
                {"title": "News", "body": "Body one.", "sourceId": "news"},
                {"title": "Unknown", "body": "Body two.", "sourceId": "news"},
            ],
        )
        self.assertEqual([source["id"] for source in parsed["sources"]], ["news", "quakes"])
        self.assertIsInstance(parsed["generatedAt"], int)

    def test_falls_back_to_platform_source_and_default_title(self) -> None:
        parsed = parse_live_briefing(
            {"summary": "Only summary.", "sections": [{"title": "T", "body": "B", "sourceId": "x"}]},
            {"sources": [], "facts": [], "unavailable": [], "fetchedAt": "now"},
        )
        self.assertEqual(parsed["title"], "Daily briefing")
        self.assertEqual(parsed["sections"][0]["sourceId"], "platform")

    def test_rejects_wrong_shape(self) -> None:
        for payload in (None, [], {"summary": "x"}, {"sections": []}):
            with self.assertRaises(ServiceError) as caught:
                parse_live_briefing(payload, CONTEXT)
            self.assertEqual(caught.exception.code, "INVALID_RESPONSE")


if __name__ == "__main__":
    unittest.main()
