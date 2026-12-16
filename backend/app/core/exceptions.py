"""Unified error handling.

A single ``AppError`` type lets route code raise domain errors with an HTTP status,
and the handler returns a consistent JSON body to the frontend.
"""
from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from starlette.status import (
    HTTP_400_BAD_REQUEST,
    HTTP_401_UNAUTHORIZED,
    HTTP_403_FORBIDDEN,
    HTTP_404_NOT_FOUND,
    HTTP_409_CONFLICT,
    HTTP_422_UNPROCESSABLE_CONTENT,
    HTTP_429_TOO_MANY_REQUESTS,
    HTTP_500_INTERNAL_SERVER_ERROR,
)


class AppError(Exception):
    def __init__(self, status_code: int, message: str, *, code: str | None = None):
        self.status_code = status_code
        self.message = message
        self.code = code or "error"
        super().__init__(message)


def add_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def _handle_app_error(_: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"error": {"code": exc.code, "message": exc.message}},
        )

    @app.exception_handler(Exception)
    async def _handle_unexpected(_: Request, exc: Exception) -> JSONResponse:
        # Never leak internals in production.
        from app.core.config import settings

        detail = str(exc) if not settings.is_production else "Internal server error"
        return JSONResponse(
            status_code=HTTP_500_INTERNAL_SERVER_ERROR,
            content={"error": {"code": "internal_error", "message": detail}},
        )


# Convenience constructors
def bad_request(message: str, code: str = "bad_request") -> AppError:
    return AppError(HTTP_400_BAD_REQUEST, message, code=code)


def unauthorized(message: str = "Not authenticated") -> AppError:
    return AppError(HTTP_401_UNAUTHORIZED, message, code="unauthorized")


def forbidden(message: str = "Not allowed") -> AppError:
    return AppError(HTTP_403_FORBIDDEN, message, code="forbidden")


def not_found(message: str = "Not found") -> AppError:
    return AppError(HTTP_404_NOT_FOUND, message, code="not_found")


def conflict(message: str) -> AppError:
    return AppError(HTTP_409_CONFLICT, message, code="conflict")


def unprocessable(message: str) -> AppError:
    return AppError(HTTP_422_UNPROCESSABLE_CONTENT, message, code="validation_error")


def too_many_requests(message: str = "Too many requests") -> AppError:
    return AppError(HTTP_429_TOO_MANY_REQUESTS, message, code="rate_limited")
