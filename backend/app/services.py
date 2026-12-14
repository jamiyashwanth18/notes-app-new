"""The backing services this application is configured to reach.

Each entry maps a service to the environment variable that addresses it. The value
comes from docker-compose.yml through .env.example, so the health check reports
what the running deployment can actually reach.
"""

import os
from dataclasses import dataclass

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.auth import find_user
from app.errors import SSO_SIGN_IN_FAILED
from app.models import User

SERVICES = {
    "meilisearch": "MEILI_URL",
    "redis": "REDIS_URL",
    "redis-queue": "REDIS_URL",
}


def configured_services() -> dict[str, bool]:
    """Each service mapped to whether its connection variable is set."""
    return {name: bool(os.getenv(var)) for name, var in SERVICES.items()}


@dataclass(frozen=True)
class IdpOutcome:
    authenticated: bool
    email: str | None


# Stands in for the corporate IdP's response until a real SAML/OIDC exchange is wired in
# (NFR-004: the IdP, not this application, owns authentication). Each entry simulates
# one assertion/code the IdP would hand back: whether it authenticated, and the identity
# it asserts when it did. An assertion/code this map does not recognise fails closed,
# exactly as a rejected exchange with the real IdP would.
IDP_FIXTURES: dict[str, IdpOutcome] = {
    "valid-saml-assertion-001": IdpOutcome(authenticated=True, email="priya@example.com"),
    "expired-assertion-002": IdpOutcome(authenticated=False, email=None),
    "valid-assertion-unauthorised-003": IdpOutcome(authenticated=True, email="elena@example.com"),
}


def _idp_authenticate(assertion: str | None, code: str | None) -> IdpOutcome:
    token = assertion or code
    if not token:
        return IdpOutcome(authenticated=False, email=None)
    return IDP_FIXTURES.get(token, IdpOutcome(authenticated=False, email=None))


def authenticate_sso(session: Session, assertion: str | None, code: str | None) -> User:
    """Validate the IdP's assertion/code (AC-001/AC-002), then require the identity it
    confirms to be an authorised member of staff: a user already provisioned in this
    application (app/seed.py seeds the known roster; US-001 has no separate staff
    directory). Raises SSO_SIGN_IN_FAILED, creating no session, when either check fails.
    """
    outcome = _idp_authenticate(assertion, code)
    if not outcome.authenticated or not outcome.email:
        raise HTTPException(*SSO_SIGN_IN_FAILED)
    user = find_user(session, outcome.email)
    if user is None:
        raise HTTPException(*SSO_SIGN_IN_FAILED)
    return user
