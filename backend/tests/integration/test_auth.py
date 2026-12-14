"""Sign-in, proved on the test database. Part of the scaffold's test kit.

The `auth_client` fixture (tests/conftest.py) signs in the same way, so a failure here
explains a failure in every test that uses it.
"""

import secrets
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user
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
