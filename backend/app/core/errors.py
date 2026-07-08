"""
Application exception hierarchy.

A small, typed tree of exceptions that services and repositories raise instead of
constructing HTTP responses directly. This keeps the layers clean — business
code has no dependency on FastAPI's ``HTTPException`` — and the exception
handlers (``app.core.exception_handlers``) map each type to the canonical error
envelope with the right status code and machine-readable ``code``.

Every ``AppError`` carries a stable ``code`` (for the frontend to branch on),
an HTTP ``status_code``, a human ``message``, and optional field ``details``.
"""

from __future__ import annotations

from http import HTTPStatus

from app.schemas.common import ErrorDetail


class AppError(Exception):
    """Base class for all deliberately-raised application errors."""

    code: str = "error"
    status_code: int = HTTPStatus.INTERNAL_SERVER_ERROR
    message: str = "An unexpected error occurred."

    def __init__(
        self,
        message: str | None = None,
        *,
        details: list[ErrorDetail] | None = None,
        code: str | None = None,
    ) -> None:
        self.message = message or self.message
        self.details = details or []
        if code:
            self.code = code
        super().__init__(self.message)


# --- 400 family --------------------------------------------------------------
class ValidationAppError(AppError):
    code = "validation_error"
    status_code = HTTPStatus.UNPROCESSABLE_ENTITY
    message = "The request failed validation."


class BadRequestError(AppError):
    code = "bad_request"
    status_code = HTTPStatus.BAD_REQUEST
    message = "The request was invalid."


# --- 401 / 403 ---------------------------------------------------------------
class AuthenticationError(AppError):
    code = "authentication_failed"
    status_code = HTTPStatus.UNAUTHORIZED
    message = "Authentication failed."


class InvalidCredentialsError(AuthenticationError):
    code = "invalid_credentials"
    message = "Incorrect email or password."


class InactiveUserError(AuthenticationError):
    code = "inactive_user"
    message = "This account is not active."


class TokenInvalidError(AuthenticationError):
    code = "token_invalid"
    message = "The token is invalid or has expired."


class PermissionDeniedError(AppError):
    code = "permission_denied"
    status_code = HTTPStatus.FORBIDDEN
    message = "You do not have permission to perform this action."


# --- 404 / 409 ---------------------------------------------------------------
class NotFoundError(AppError):
    code = "not_found"
    status_code = HTTPStatus.NOT_FOUND
    message = "The requested resource was not found."


class ConflictError(AppError):
    code = "conflict"
    status_code = HTTPStatus.CONFLICT
    message = "The request conflicts with the current state."


# --- 429 / 503 ---------------------------------------------------------------
class RateLimitError(AppError):
    code = "rate_limited"
    status_code = HTTPStatus.TOO_MANY_REQUESTS
    message = "Too many requests. Please slow down."


class ServiceUnavailableError(AppError):
    code = "service_unavailable"
    status_code = HTTPStatus.SERVICE_UNAVAILABLE
    message = "The service is temporarily unavailable."
