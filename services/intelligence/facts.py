"""Collect public facts for grounded answers.

Only retrieved values are summarised. A failed or empty source is listed in
``unavailable`` and never replaced with an invented fact.
"""

from __future__ import annotations

import datetime as dt
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from typing import Any, Callable, Mapping

from .errors import ServiceError
from .sources import SOURCE_BY_ID

FetchJson = Callable[..., Any]


@dataclass(frozen=True)
class FactTask:
    id: str
    label: str
    provider: str
    url: str
    summarize: Callable[[Any], str | None]


def _as_list(value: Any) -> list[Any]:
    return list(value) if isinstance(value, list) else []


def _as_dict(value: Any) -> Mapping[str, Any]:
    return value if isinstance(value, Mapping) else {}


def build_tasks(now: dt.datetime) -> list[FactTask]:
    utc_now = now.astimezone(dt.timezone.utc)
    compact_date = utc_now.strftime("%y%m%d")
    usgs_start = (utc_now - dt.timedelta(hours=24)).strftime("%Y-%m-%dT%H:%M:%SZ")

    def summarize_news(data: Any) -> str | None:
        articles = [item for item in _as_list(_as_dict(data).get("articles"))[:4] if isinstance(item, Mapping)]
        if not articles:
            return None
        parts = []
        for article in articles:
            title = article.get("title")
            domain = article.get("domain") or "source"
            if isinstance(title, str) and title.strip():
                parts.append(f"{title.strip()} ({domain})")
        if not parts:
            return None
        return "Recent headlines: " + "; ".join(parts) + "."

    def summarize_quakes(data: Any) -> str | None:
        features = [item for item in _as_list(_as_dict(data).get("features")) if isinstance(item, Mapping)]
        if not features:
            return "No magnitude 4.5 or greater events in the last 24 hours were returned by USGS."
        strongest = None
        strongest_mag = float("-inf")
        for feature in features:
            props = _as_dict(feature.get("properties"))
            magnitude = props.get("mag")
            if isinstance(magnitude, (int, float)) and magnitude > strongest_mag:
                strongest = feature
                strongest_mag = float(magnitude)
        if strongest is None:
            return None
        props = _as_dict(strongest.get("properties"))
        return (
            f"{len(features)} magnitude 4.5+ events in the last 24 hours. "
            f"Largest: magnitude {props.get('mag')} at {props.get('place')}."
        )

    def summarize_currency(data: Any) -> str | None:
        payload = _as_dict(data)
        rate = payload.get("rate")
        if isinstance(rate, (int, float)) and not isinstance(rate, bool):
            return f"Reference rate: 1 EUR = {rate} USD, dated {payload.get('date')}."
        return None

    def summarize_space(data: Any) -> str | None:
        entry = _as_dict(_as_list(data)[0]) if isinstance(data, list) and data else _as_dict(data)
        title = entry.get("title")
        date = entry.get("date")
        if isinstance(title, str) and title.strip():
            return f"NASA APOD for {date}: {title.strip()}."
        return None

    return [
        FactTask(
            id="news",
            label="Global news",
            provider="GDELT Context 2.0",
            url="https://api.gdeltproject.org/api/v2/context/context?query=world&format=json&maxrecords=5&timespan=24h",
            summarize=summarize_news,
        ),
        FactTask(
            id="quakes",
            label="Earthquakes",
            provider="USGS",
            url=(
                "https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson"
                f"&starttime={usgs_start}&minmagnitude=4.5&limit=20&orderby=time&eventtype=earthquake"
            ),
            summarize=summarize_quakes,
        ),
        FactTask(
            id="currency",
            label="Reference rates",
            provider="Frankfurter",
            url="https://api.frankfurter.dev/v2/rate/EUR/USD?expand=providers",
            summarize=summarize_currency,
        ),
        FactTask(
            id="space",
            label="Space",
            provider="NASA APOD",
            url=f"https://science.nasa.gov/wp-json/wp/v2/apod-basic/{compact_date}",
            summarize=summarize_space,
        ),
    ]


def _source_entry(task_id: str, provider: str, label: str) -> dict[str, object]:
    base = SOURCE_BY_ID.get(task_id, {"id": task_id, "label": label, "provider": provider, "detail": "", "live": True})
    return {
        "id": str(base["id"]),
        "label": str(base["label"]),
        "provider": provider or str(base["provider"]),
        "detail": "Retrieved by the AtlasPulse Python service",
        "live": True,
    }


def collect_public_facts(
    fetch_json: FetchJson,
    *,
    timeout: float = 8.0,
    now: dt.datetime | None = None,
) -> dict[str, object]:
    """Fetch public sources concurrently and build the grounding context."""

    current = now or dt.datetime.now(dt.timezone.utc)

    def run(task: FactTask) -> tuple[FactTask, Any]:
        try:
            return task, fetch_json(task.url, timeout=timeout)
        except Exception:  # noqa: BLE001 - any upstream failure becomes unavailable
            return task, None

    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(run, build_tasks(current)))

    sources: list[dict[str, object]] = []
    facts: list[dict[str, str]] = []
    unavailable: list[str] = []
    for task, data in results:
        if data is None:
            unavailable.append(task.label)
            continue
        try:
            text = task.summarize(data)
        except Exception:  # noqa: BLE001 - malformed shape becomes unavailable
            text = None
        if not text:
            unavailable.append(task.label)
            continue
        sources.append(_source_entry(task.id, task.provider, task.label))
        facts.append({"text": text, "sourceId": task.id})

    return {
        "sources": sources,
        "facts": facts,
        "unavailable": unavailable,
        "fetchedAt": current.astimezone(dt.timezone.utc).isoformat().replace("+00:00", "Z"),
    }


__all__ = ["FactTask", "build_tasks", "collect_public_facts", "ServiceError"]
