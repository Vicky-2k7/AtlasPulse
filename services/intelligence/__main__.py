"""Run the AtlasPulse Intelligence service: ``python -m services.intelligence``."""

from __future__ import annotations

import logging

from .config import Settings
from .http_server import create_server
from .service import IntelligenceService

LOGGER = logging.getLogger("atlaspulse.intelligence")


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    settings = Settings.from_env()
    service = IntelligenceService(settings)
    server = create_server(settings, service)
    host, port = server.server_address[:2]
    LOGGER.info(
        "AtlasPulse Intelligence service listening on http://%s:%s (model %s)",
        host,
        port,
        "configured" if settings.model_configured else "not configured",
    )
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
