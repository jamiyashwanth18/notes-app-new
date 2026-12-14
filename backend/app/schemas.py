"""Pydantic request and response models.

One pair per entity in the approved data model, plus the placeholder every
generated route returns until it has been implemented. Every model is an ApiModel,
so its JSON uses camelCase names (app/api_model.py).
"""

from app.api_model import ApiModel


class StubResponse(ApiModel):
    """What a generated route returns until someone implements it.

    A stub that returns a typed body rather than raising keeps the service
    startable and its OpenAPI document complete, so the frontend can be built
    against the agreed shape while the handlers are still being written.
    """

    endpoint: str
    status: str = "not_implemented"
    detail: str = "Scaffolded from the approved API spec; no behaviour yet."


class UserCreate(ApiModel):
    email: str
    role: str


class UserRead(ApiModel):
    id: str
    email: str
    role: str


class SsoCallbackResponse(ApiModel):
    """What GET /auth/sso/callback returns once the IdP's assertion/code is validated and
    a server-side session has been created: an opaque bearer token for that session."""

    token: str


class CurrentUserResponse(ApiModel):
    """What GET /me returns: the signed-in user's identity and global role."""

    id: str
    email: str
    role: str


class LogoutResponse(ApiModel):
    """What POST /auth/logout returns once the current session has been revoked
    server-side (US-002, AC-003): the caller's bearer token no longer resolves to a
    live session, so any further protected request with it is rejected."""

    revoked: bool = True
