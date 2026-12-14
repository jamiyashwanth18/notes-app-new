"""US-001: Sign in through corporate SSO. US-002: sessions expire and sign-out ends access.

Unit tests for the SSO login redirect, the callback's success and failure paths
(app/services.py's `authenticate_sso`, app/auth.py's session helpers), /me's
resolution of a signed-in identity from its session token, and (US-002) logout
revocation and idle session expiry.
"""

import secrets
from datetime import UTC, datetime, timedelta

from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import (
    SSO_SESSION_LIFETIME,
    USER_ROLE,
    create_sso_session,
    current_sso_user,
    ensure_staff_user,
    resolve_sso_session,
    revoke_sso_session,
)
from app.errors import SSO_SIGN_IN_FAILED
from app.models import UserSession
from app.routers.sso_auth import IDP_AUTHORIZE_URL
from app.services import authenticate_sso


def test_ac001_sso_login_redirects_to_the_corporate_idp(client: TestClient) -> None:
    response = client.get("/auth/sso/login", follow_redirects=False)

    assert response.status_code == 302
    assert response.headers["location"] == IDP_AUTHORIZE_URL


def test_ac001_a_valid_assertion_for_an_authorised_staff_member_is_authenticated(
    db_session: Session,
) -> None:
    ensure_staff_user(db_session, email="priya@example.com", role=USER_ROLE)

    user = authenticate_sso(db_session, assertion="valid-saml-assertion-001", code=None)

    assert user.email == "priya@example.com"
    assert user.role == USER_ROLE


def test_ac002_a_rejected_assertion_raises_sso_sign_in_failed(db_session: Session) -> None:
    try:
        authenticate_sso(db_session, assertion="expired-assertion-002", code=None)
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == SSO_SIGN_IN_FAILED[0]


def test_ac002_an_authenticated_but_unauthorised_identity_is_refused(
    db_session: Session,
) -> None:
    """elena@example.com authenticates successfully with the IdP (per the fixture) but
    is not provisioned as an authorised staff member, so sign-in is still refused."""
    try:
        authenticate_sso(db_session, assertion="valid-assertion-unauthorised-003", code=None)
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == SSO_SIGN_IN_FAILED[0]


def test_ac002_a_missing_assertion_and_code_is_refused(db_session: Session) -> None:
    try:
        authenticate_sso(db_session, assertion=None, code=None)
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == SSO_SIGN_IN_FAILED[0]


def test_ac002_an_unknown_assertion_is_refused(db_session: Session) -> None:
    try:
        authenticate_sso(db_session, assertion="not-a-real-assertion", code=None)
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == SSO_SIGN_IN_FAILED[0]


def test_ac001_a_session_token_resolves_back_to_its_user(db_session: Session) -> None:
    created = ensure_staff_user(db_session, email="priya@example.com", role=USER_ROLE)
    assert created
    user = authenticate_sso(db_session, assertion="valid-saml-assertion-001", code=None)

    tok = create_sso_session(db_session, user)

    resolved = resolve_sso_session(db_session, tok)
    assert resolved is not None
    assert resolved.email == "priya@example.com"


def test_ac002_an_unknown_token_resolves_to_no_user(db_session: Session) -> None:
    assert resolve_sso_session(db_session, secrets.token_urlsafe(32)) is None


def test_ac001_me_returns_the_signed_in_identity(db_session: Session, client: TestClient) -> None:
    ensure_staff_user(db_session, email="priya@example.com", role=USER_ROLE)
    user = authenticate_sso(db_session, assertion="valid-saml-assertion-001", code=None)
    tok = create_sso_session(db_session, user)
    db_session.commit()

    response = client.get("/me", headers={"Authorization": f"Bearer {tok}"})

    assert response.status_code == 200
    body = response.json()
    assert body["email"] == "priya@example.com"
    assert body["role"] == USER_ROLE


def test_ac002_me_without_a_token_is_refused(client: TestClient) -> None:
    assert client.get("/me").status_code == 401


def test_ac002_current_sso_user_refuses_a_bad_token(db_session: Session) -> None:
    try:
        current_sso_user(credentials=None, session=db_session)
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == 401


def test_ac003_logout_revokes_the_session(db_session: Session, client: TestClient) -> None:
    ensure_staff_user(db_session, email="priya@example.com", role=USER_ROLE)
    user = authenticate_sso(db_session, assertion="valid-saml-assertion-001", code=None)
    tok = create_sso_session(db_session, user)
    db_session.commit()

    revoked = revoke_sso_session(db_session, tok)

    assert revoked is True
    assert resolve_sso_session(db_session, tok) is None


def test_ac003_logout_then_reusing_the_token_is_refused(
    db_session: Session, client: TestClient
) -> None:
    ensure_staff_user(db_session, email="priya@example.com", role=USER_ROLE)
    user = authenticate_sso(db_session, assertion="valid-saml-assertion-001", code=None)
    tok = create_sso_session(db_session, user)
    db_session.commit()

    first = client.post("/auth/logout", headers={"Authorization": f"Bearer {tok}"})
    assert first.status_code == 200

    second = client.post("/auth/logout", headers={"Authorization": f"Bearer {tok}"})
    assert second.status_code == 401

    me_after = client.get("/me", headers={"Authorization": f"Bearer {tok}"})
    assert me_after.status_code == 401


def test_ac003_revoking_an_unknown_token_is_refused(db_session: Session) -> None:
    assert revoke_sso_session(db_session, secrets.token_urlsafe(32)) is False


def test_ac003_revoking_an_already_expired_session_is_refused(db_session: Session) -> None:
    ensure_staff_user(db_session, email="priya@example.com", role=USER_ROLE)
    user = authenticate_sso(db_session, assertion="valid-saml-assertion-001", code=None)
    tok = create_sso_session(db_session, user)
    db_session.flush()
    row = db_session.query(UserSession).filter_by(user_id=user.id).one()
    row.expires_at = datetime.now(UTC) - timedelta(minutes=1)
    db_session.flush()

    assert revoke_sso_session(db_session, tok) is False


def test_ac004_a_session_idle_beyond_the_configured_lifetime_is_rejected(
    db_session: Session,
) -> None:
    ensure_staff_user(db_session, email="priya@example.com", role=USER_ROLE)
    user = authenticate_sso(db_session, assertion="valid-saml-assertion-001", code=None)
    tok = create_sso_session(db_session, user)
    db_session.flush()
    row = db_session.query(UserSession).filter_by(user_id=user.id).one()
    row.expires_at = datetime.now(UTC) - (SSO_SESSION_LIFETIME + timedelta(minutes=1))
    db_session.flush()

    assert resolve_sso_session(db_session, tok) is None


def test_ac004_a_session_within_the_configured_lifetime_still_resolves(
    db_session: Session,
) -> None:
    ensure_staff_user(db_session, email="priya@example.com", role=USER_ROLE)
    user = authenticate_sso(db_session, assertion="valid-saml-assertion-001", code=None)
    tok = create_sso_session(db_session, user)
    db_session.flush()
    row = db_session.query(UserSession).filter_by(user_id=user.id).one()
    row.expires_at = datetime.now(UTC) + timedelta(minutes=1)
    db_session.flush()

    resolved = resolve_sso_session(db_session, tok)
    assert resolved is not None
    assert resolved.email == "priya@example.com"


def test_ac004_resolving_a_live_session_slides_its_expiry_forward(
    db_session: Session,
) -> None:
    ensure_staff_user(db_session, email="priya@example.com", role=USER_ROLE)
    user = authenticate_sso(db_session, assertion="valid-saml-assertion-001", code=None)
    tok = create_sso_session(db_session, user)
    db_session.flush()
    row = db_session.query(UserSession).filter_by(user_id=user.id).one()
    row.expires_at = datetime.now(UTC) + timedelta(minutes=1)
    db_session.flush()

    assert resolve_sso_session(db_session, tok) is not None

    db_session.flush()
    refreshed = db_session.query(UserSession).filter_by(user_id=user.id).one()
    assert refreshed.expires_at > datetime.now(UTC) + timedelta(minutes=5)
