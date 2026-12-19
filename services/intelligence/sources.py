"""Source catalogue shared by facts, prompts and answers."""

from __future__ import annotations

SOURCES: tuple[dict[str, object], ...] = (
    {
        "id": "news",
        "label": "Global news",
        "provider": "GDELT Context 2.0",
        "detail": "Headlines and matched sentences",
        "live": True,
    },
    {
        "id": "weather",
        "label": "Weather",
        "provider": "Open-Meteo",
        "detail": "Current conditions and forecasts",
        "live": True,
    },
    {
        "id": "quakes",
        "label": "Earthquakes",
        "provider": "USGS",
        "detail": "Recent seismic events",
        "live": True,
    },
    {
        "id": "currency",
        "label": "Reference rates",
        "provider": "Frankfurter",
        "detail": "Daily blended official rates",
        "live": True,
    },
    {
        "id": "countries",
        "label": "Country profiles",
        "provider": "REST Countries v5",
        "detail": "Needs a server key in live mode",
        "live": False,
    },
    {
        "id": "air",
        "label": "Air quality",
        "provider": "OpenAQ",
        "detail": "Needs a server key in live mode",
        "live": False,
    },
    {
        "id": "space",
        "label": "Space",
        "provider": "NASA APOD",
        "detail": "Astronomy picture of the day",
        "live": True,
    },
)

SOURCE_BY_ID: dict[str, dict[str, object]] = {str(item["id"]): dict(item) for item in SOURCES}


def context_source(source_id: str) -> dict[str, object]:
    source = SOURCE_BY_ID.get(source_id)
    if source is not None:
        return dict(source)
    return {
        "id": source_id,
        "label": source_id,
        "provider": "AtlasPulse",
        "detail": "Platform dataset",
        "live": False,
    }
