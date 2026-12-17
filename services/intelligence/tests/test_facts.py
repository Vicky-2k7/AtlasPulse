from __future__ import annotations

import unittest

from services.intelligence.facts import collect_public_facts
from services.intelligence.tests.support import NOW, FakeTransport


class CollectFactsTests(unittest.TestCase):
    def test_collects_all_public_sources_in_order(self) -> None:
        transport = FakeTransport()
        context = collect_public_facts(transport, timeout=3.5, now=NOW)

        self.assertEqual([item["id"] for item in context["sources"]], ["news", "quakes", "currency", "space"])
        self.assertEqual([fact["sourceId"] for fact in context["facts"]], ["news", "quakes", "currency", "space"])
        self.assertEqual(context["unavailable"], [])
        self.assertEqual(context["fetchedAt"], "2026-12-17T12:00:00Z")
        self.assertTrue(all(source["live"] is True for source in context["sources"]))

        texts = {fact["sourceId"]: fact["text"] for fact in context["facts"]}
        self.assertIn("Fixture headline (news.example)", texts["news"])
        self.assertIn("2 magnitude 4.5+ events", texts["quakes"])
        self.assertIn("Largest: magnitude 5.4 at North of Sumatra", texts["quakes"])
        self.assertEqual(texts["currency"], "Reference rate: 1 EUR = 1.08 USD, dated 2026-12-16.")
        self.assertEqual(texts["space"], "NASA APOD for 2026-12-17: Andromeda skies.")

        urls = [call["url"] for call in transport.calls]
        self.assertTrue(any("starttime=2026-12-16T12:00:00Z" in url for url in urls))
        self.assertTrue(any(url.endswith("/apod-basic/261217") for url in urls))
        self.assertTrue(all(call["timeout"] == 3.5 for call in transport.calls))

    def test_failed_source_is_unavailable_and_never_invented(self) -> None:
        transport = FakeTransport(
            fail=("gdeltproject.org", "frankfurter.dev"),
            responses={"science.nasa.gov": [{"date": "2026-12-17"}]},
        )
        context = collect_public_facts(transport, now=NOW)

        self.assertEqual([item["id"] for item in context["sources"]], ["quakes"])
        self.assertEqual([fact["sourceId"] for fact in context["facts"]], ["quakes"])
        self.assertEqual(context["unavailable"], ["Global news", "Reference rates", "Space"])
        for fact in context["facts"]:
            self.assertEqual(fact["sourceId"], "quakes")

    def test_empty_usgs_returns_explicit_no_events_statement(self) -> None:
        transport = FakeTransport(responses={"earthquake.usgs.gov": {"features": []}})
        context = collect_public_facts(transport, now=NOW)
        quake_facts = [fact for fact in context["facts"] if fact["sourceId"] == "quakes"]
        self.assertEqual(len(quake_facts), 1)
        self.assertIn("No magnitude 4.5 or greater events", quake_facts[0]["text"])

    def test_malformed_shapes_become_unavailable(self) -> None:
        def fetch(url: str, **kwargs):
            del kwargs
            if "gdeltproject.org" in url:
                return {"articles": "not-a-list"}
            if "earthquake.usgs.gov" in url:
                return {"features": [{"properties": {"mag": "strong"}}]}
            if "frankfurter.dev" in url:
                return {"rate": "not-a-number"}
            return {"unexpected": True}

        context = collect_public_facts(fetch, now=NOW)
        self.assertEqual(context["facts"], [])
        self.assertEqual(context["sources"], [])
        self.assertEqual(context["unavailable"], ["Global news", "Earthquakes", "Reference rates", "Space"])


if __name__ == "__main__":
    unittest.main()
