"""Sign-in, proved on the test database. Part of the scaffold's test kit.

The `auth_client` fixture (tests/conftest.py) signs in the same way, so a failure here
explains a failure in every test that uses it.
"""

import secrets
from datetime import datetime, timedelta
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user
from app.models import UserSession
from app.seed import seed


def test_a_signed_in_user_reads_their_profile(auth_client: TestClient) -> None:
    response = auth_client.get("/auth/me")

    assert response.status_code == 200
    assert response.json()["role"] == USER_ROLE


def test_without_a_token_the_profile_is_refused(client: TestClient) -> None:
    assert client.get("/auth/me").status_code == 401


def _email() -> str:
    """A new address per test: the database may already hold users the app seeded."""
    return f"kit-{uuid4().hex[:12]}@example.com"


def test_a_wrong_password_is_refused(client: TestClient, db_session: Session) -> None:
    email = _email()
    ensure_user(db_session, email=email, password=secrets.token_urlsafe(), role=USER_ROLE)

    response = client.post(
        "/auth/login", json={"email": email, "password": secrets.token_urlsafe()}
    )

    assert response.status_code == 401


def test_the_seed_makes_its_users_once(db_session: Session) -> None:
    settings = {
        "BOOTSTRAP_ADMIN_EMAIL": _email(),
        "BOOTSTRAP_ADMIN_PASSWORD": secrets.token_urlsafe(),
        "SMOKE_TEST_EMAIL": _email(),
        "SMOKE_TEST_PASSWORD": secrets.token_urlsafe(),
    }

    assert seed(db_session, settings) == 2
    assert seed(db_session, settings) == 0


# US-001: Sign in through corporate SSO -----------------------------------------------


def test_tc001_successful_sso_sign_in_creates_session_and_recognised_identity(
    client: TestClient,
) -> None:
    login_response = client.get("/auth/sso/login", follow_redirects=False)
    assert login_response.status_code in (302, 303, 307, 308)
    assert login_response.headers.get("location")

    callback_response = client.get(
        "/auth/sso/callback", params={"assertion": "valid-saml-assertion-001"}
    )
    assert callback_response.status_code == 200
    tok = callback_response.json()["token"]
    assert tok

    me_response = client.get("/me", headers={"Authorization": f"Bearer {tok}"})
    assert me_response.status_code == 200
    me_body = me_response.json()
    assert me_body["email"] == "priya@example.com"
    assert me_body["role"]

    home_response = client.get("/home", headers={"Authorization": f"Bearer {tok}"})
    assert home_response.status_code == 200


def test_tc003_rejected_sso_assertion_creates_no_session(client: TestClient) -> None:
    login_response = client.get("/auth/sso/login", follow_redirects=False)
    assert login_response.status_code in (302, 303, 307, 308)
    assert login_response.headers.get("location")

    callback_response = client.get(
        "/auth/sso/callback", params={"assertion": "expired-assertion-002"}
    )
    assert callback_response.status_code != 200
    assert "token" not in callback_response.text

    me_response = client.get("/me")
    assert me_response.status_code == 401


def test_tc005_successful_idp_auth_for_unauthorised_user_creates_no_session(
    client: TestClient,
) -> None:
    login_response = client.get("/auth/sso/login", follow_redirects=False)
    assert login_response.status_code in (302, 303, 307, 308)
    assert login_response.headers.get("location")

    callback_response = client.get(
        "/auth/sso/callback", params={"assertion": "valid-assertion-unauthorised-003"}
    )
    assert callback_response.status_code != 200
    assert "token" not in callback_response.text

    me_response = client.get("/me")
    assert me_response.status_code == 401


# US-002: Sessions expire and signing out ends access ----------------------------------
#
# Each signed-in user below is a fresh identity authorised for SSO sign-in the same way
# `priya@example.com` is (app/services.py, app/seed.py): the assertion token is this
# sprint's addition for each named user in the test cases, following the
# `valid-saml-assertion-...` naming the kit already uses for US-001's `priya`.


def _sso_sign_in(client: TestClient, assertion: str) -> str:
    """Complete SSO sign-in with the given assertion and return the bearer token."""
    response = client.get("/auth/sso/callback", params={"assertion": assertion})
    assert response.status_code == 200, response.text
    tok = response.json()["token"]
    assert tok
    return tok


def _latest_session(db_session: Session, user_id: str) -> UserSession:
    row = (
        db_session.query(UserSession)
        .filter_by(user_id=user_id)
        .order_by(UserSession.created_at.desc())
        .first()
    )
    assert row is not None, "expected a session row for this user"
    return row


def test_tc007_sign_out_revokes_the_session_and_blocks_further_access(
    client: TestClient,
) -> None:
    tok = _sso_sign_in(client, "valid-saml-assertion-alice")

    me_response = client.get("/me", headers={"Authorization": f"Bearer {tok}"})
    assert me_response.status_code == 200
    assert me_response.json()["email"] == "alice@example.com"

    logout_response = client.post("/auth/logout", headers={"Authorization": f"Bearer {tok}"})
    assert logout_response.status_code == 200

    reused_me_response = client.get("/me", headers={"Authorization": f"Bearer {tok}"})
    assert reused_me_response.status_code == 401


def test_tc009_a_session_already_signed_out_cannot_be_signed_out_again(
    client: TestClient,
) -> None:
    tok = _sso_sign_in(client, "valid-saml-assertion-bob")

    first_logout_response = client.post("/auth/logout", headers={"Authorization": f"Bearer {tok}"})
    assert first_logout_response.status_code == 200

    second_logout_response = client.post("/auth/logout", headers={"Authorization": f"Bearer {tok}"})
    assert second_logout_response.status_code == 401


def test_tc010_admin_deactivation_immediately_ends_session_and_blocks_sign_in(
    client: TestClient, admin_client: TestClient
) -> None:
    tok = _sso_sign_in(client, "valid-saml-assertion-frank")

    me_response = client.get("/me", headers={"Authorization": f"Bearer {tok}"})
    assert me_response.status_code == 200
    me_body = me_response.json()
    assert me_body["email"] == "frank@example.com"
    frank_id = me_body["id"]

    deactivate_response = admin_client.post(f"/admin/users/{frank_id}/deactivate")
    assert deactivate_response.status_code == 200

    revoked_me_response = client.get("/me", headers={"Authorization": f"Bearer {tok}"})
    assert revoked_me_response.status_code == 401

    retry_callback_response = client.get(
        "/auth/sso/callback", params={"assertion": "valid-saml-assertion-frank"}
    )
    assert retry_callback_response.status_code != 200
    assert "token" not in retry_callback_response.text


def test_tc011_idle_session_beyond_the_configured_lifetime_is_rejected(
    client: TestClient, db_session: Session
) -> None:
    tok = _sso_sign_in(client, "valid-saml-assertion-carla")

    me_response = client.get("/me", headers={"Authorization": f"Bearer {tok}"})
    assert me_response.status_code == 200
    user_id = me_response.json()["id"]

    session_row = _latest_session(db_session, user_id)
    session_row.expires_at = datetime.utcnow() - timedelta(minutes=1)
    db_session.commit()

    expired_me_response = client.get("/me", headers={"Authorization": f"Bearer {tok}"})
    assert expired_me_response.status_code == 401


def test_tc013_a_session_within_the_configured_lifetime_still_works(
    client: TestClient, db_session: Session
) -> None:
    tok = _sso_sign_in(client, "valid-saml-assertion-eve")

    me_response = client.get("/me", headers={"Authorization": f"Bearer {tok}"})
    assert me_response.status_code == 200
    user_id = me_response.json()["id"]

    session_row = _latest_session(db_session, user_id)
    session_row.expires_at = datetime.utcnow() + timedelta(minutes=1)
    db_session.commit()

    still_valid_me_response = client.get("/me", headers={"Authorization": f"Bearer {tok}"})
    assert still_valid_me_response.status_code == 200
    assert still_valid_me_response.json()["email"] == "eve@example.com"
