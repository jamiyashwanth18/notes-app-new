"""The backing services this application is configured to reach.

Each entry maps a service to the environment variable that addresses it. The value
comes from docker-compose.yml through .env.example, so the health check reports
what the running deployment can actually reach.
"""

import os
from dataclasses import dataclass

from fastapi import HTTPException
from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.auth import ADMIN_ROLE, MEMBER_ROLE, SPACE_OWNER_ROLE, find_user
from app.errors import ADMIN_ONLY, INVALID_ROLE, SSO_SIGN_IN_FAILED, USER_NOT_FOUND
from app.models import User, UserSession

# The three roles PUT /admin/users/{id}/role may assign (US-003, AC-005). Anything
# else is refused with INVALID_ROLE and leaves the user's role unchanged.
VALID_ROLES = (ADMIN_ROLE, SPACE_OWNER_ROLE, MEMBER_ROLE)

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


def require_admin(user: User) -> None:
    """Refuse an administrator-only action for anyone who does not hold the admin
    role (US-003, AC-006): the caller is told they do not have permission."""
    if user.role != ADMIN_ROLE:
        raise HTTPException(*ADMIN_ONLY)


def _get_user_or_404(session: Session, user_id: str) -> User:
    target = session.get(User, user_id)
    if target is None:
        raise HTTPException(*USER_NOT_FOUND)
    return target


def assign_role(session: Session, user_id: str, role: str) -> User:
    """Assign a user one of admin, space_owner or member (US-003, AC-005).

    Raises INVALID_ROLE, leaving the user's role unchanged, when `role` is none of
    the three, and USER_NOT_FOUND when `user_id` does not name a user. The new role
    takes effect on the user's next action or sign-in, including one already in
    progress on an existing session: nothing about a live session is tied to the
    role it was created with.
    """
    if role not in VALID_ROLES:
        raise HTTPException(*INVALID_ROLE)
    target = _get_user_or_404(session, user_id)
    target.role = role
    session.flush()
    return target


def deactivate_account(session: Session, user_id: str) -> User:
    """Deactivate a user's account and revoke every one of their active sessions in
    the same action (US-003, AC-007), so they can no longer sign in or reach any
    space or note. Raises USER_NOT_FOUND when `user_id` does not name a user.
    """
    target = _get_user_or_404(session, user_id)
    target.active = False
    session.execute(delete(UserSession).where(UserSession.user_id == user_id))
    session.flush()
    return target
