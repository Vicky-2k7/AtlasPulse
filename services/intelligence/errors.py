"""Error type shared by the intelligence service layers."""

from __future__ import annotations


class ServiceError(Exception):
    """An error with a safe public code, HTTP status and message."""

    def __init__(self, code: str, status: int, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.status = status
        self.message = message
