"""US-003: Role-based permissions.

Covers the admin role-assignment and deactivation endpoints end to end: a role change
taking effect on an existing session (AC-005), a member being refused an
administrator-only action (AC-006), and a deactivated or signed-out user's former
session no longer reaching a space or note (AC-007).

A few steps in these cases (`POST /spaces`, `GET /spaces/{id}`, `GET /notes/{id}`) name
endpoints that are not in this sprint's API spec (`frontend/src/api/openapi.json`): spaces
and notes belong to a later story. The tests still call them exactly as their cases say;
see the task report for how that is expected to resolve.
"""

from datetime import datetime, timedelta

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models import UserSession


def _sso_sign_in(client: TestClient, assertion: str) -> str:
    """Complete SSO sign-in with the given assertion and return the bearer token."""
    response = client.get("/auth/sso/callback", params={"assertion": assertion})
    assert response.status_code == 200, response.text
    tok = response.json()["token"]
    assert tok
    return tok


def _me(client: TestClient, tok: str) -> dict:
    response = client.get("/me", headers={"Authorization": f"Bearer {tok}"})
    assert response.status_code == 200, response.text
    return response.json()


def _latest_session(db_session: Session, user_id: str) -> UserSession:
    row = (
        db_session.query(UserSession)
        .filter_by(user_id=user_id)
        .order_by(UserSession.created_at.desc())
        .first()
    )
    assert row is not None, "expected a session row for this user"
    return row


# AC-005: a role change takes effect on the user's next action, including one already in
# progress on an existing session. ---------------------------------------------------


def test_tc014_space_owner_role_takes_effect_immediately_for_existing_session(
    client: TestClient, admin_client: TestClient
) -> None:
    noah_tok = _sso_sign_in(client, "valid-saml-assertion-noah")
    noah_id = _me(client, noah_tok)["id"]

    role_response = admin_client.put(f"/admin/users/{noah_id}/role", json={"role": "space_owner"})
    assert role_response.status_code == 200, role_response.text
    assert role_response.json()["role"] == "space_owner"

    space_response = client.post(
        "/spaces",
        json={"name": "Noah Research Space"},
        headers={"Authorization": f"Bearer {noah_tok}"},
    )
    assert space_response.status_code == 201, space_response.text
    assert space_response.json()["name"] == "Noah Research Space"
    assert space_response.json()["role"] == "owner"


def test_tc015_admin_role_takes_effect_immediately_for_existing_session(
    client: TestClient, admin_client: TestClient
) -> None:
    priya_tok = _sso_sign_in(client, "valid-saml-assertion-priya-us003")
    priya_id = _me(client, priya_tok)["id"]

    mia_tok = _sso_sign_in(client, "valid-saml-assertion-mia")
    mia_id = _me(client, mia_tok)["id"]

    promote_response = admin_client.put(f"/admin/users/{priya_id}/role", json={"role": "admin"})
    assert promote_response.status_code == 200, promote_response.text
    assert promote_response.json()["role"] == "admin"

    delegated_response = client.put(
        f"/admin/users/{mia_id}/role",
        json={"role": "space_owner"},
        headers={"Authorization": f"Bearer {priya_tok}"},
    )
    assert delegated_response.status_code == 200, delegated_response.text
    assert delegated_response.json()["role"] == "space_owner"


def test_tc016_assigning_an_unrecognised_role_is_rejected(
    client: TestClient, admin_client: TestClient
) -> None:
    dev_tok = _sso_sign_in(client, "valid-saml-assertion-dev")
    dev_id = _me(client, dev_tok)["id"]

    role_response = admin_client.put(f"/admin/users/{dev_id}/role", json={"role": "superuser"})
    assert role_response.status_code == 422, role_response.text

    me_response = client.get("/me", headers={"Authorization": f"Bearer {dev_tok}"})
    assert me_response.status_code == 200
    assert me_response.json()["role"] == "member"


# AC-006: a member is refused an administrator-only action and told they lack permission.


def test_tc018_member_blocked_from_managing_another_users_role(client: TestClient) -> None:
    ethan_tok = _sso_sign_in(client, "valid-saml-assertion-ethan")
    ian_tok = _sso_sign_in(client, "valid-saml-assertion-ian")
    ian_id = _me(client, ian_tok)["id"]

    role_response = client.put(
        f"/admin/users/{ian_id}/role",
        json={"role": "member"},
        headers={"Authorization": f"Bearer {ethan_tok}"},
    )
    assert role_response.status_code == 403, role_response.text

    me_response = client.get("/me", headers={"Authorization": f"Bearer {ian_tok}"})
    assert me_response.status_code == 200
    assert me_response.json()["role"] == "member"


def test_tc019_member_blocked_from_deactivating_another_users_account(
    client: TestClient,
) -> None:
    ethan_tok = _sso_sign_in(client, "valid-saml-assertion-ethan-2")
    mia_tok = _sso_sign_in(client, "valid-saml-assertion-mia-2")
    mia_id = _me(client, mia_tok)["id"]

    deactivate_response = client.post(
        f"/admin/users/{mia_id}/deactivate",
        headers={"Authorization": f"Bearer {ethan_tok}"},
    )
    assert deactivate_response.status_code == 403, deactivate_response.text

    me_response = client.get("/me", headers={"Authorization": f"Bearer {mia_tok}"})
    assert me_response.status_code == 200
    assert me_response.json()["active"] is True


# AC-007: deactivating a user ends their active sessions immediately; they can no longer
# sign in or reach any space or note. --------------------------------------------------


def test_tc021_deactivation_revokes_an_active_session_immediately(
    client: TestClient, admin_client: TestClient
) -> None:
    zara_tok = _sso_sign_in(client, "valid-saml-assertion-zara")
    zara_id = _me(client, zara_tok)["id"]

    before_response = client.get("/spaces/S-500", headers={"Authorization": f"Bearer {zara_tok}"})
    assert before_response.status_code == 200, before_response.text

    deactivate_response = admin_client.post(f"/admin/users/{zara_id}/deactivate")
    assert deactivate_response.status_code == 200, deactivate_response.text
    assert deactivate_response.json()["active"] is False

    after_response = client.get("/spaces/S-500", headers={"Authorization": f"Bearer {zara_tok}"})
    assert after_response.status_code == 401, after_response.text


def test_tc022_deactivated_user_is_refused_access_to_a_note(
    client: TestClient, admin_client: TestClient
) -> None:
    zara_tok = _sso_sign_in(client, "valid-saml-assertion-zara-2")
    zara_id = _me(client, zara_tok)["id"]

    deactivate_response = admin_client.post(f"/admin/users/{zara_id}/deactivate")
    assert deactivate_response.status_code == 200, deactivate_response.text

    note_response = client.get("/notes/N-700", headers={"Authorization": f"Bearer {zara_tok}"})
    assert note_response.status_code == 401, note_response.text


def test_tc024_signing_out_revokes_the_session_immediately(client: TestClient) -> None:
    felix_tok = _sso_sign_in(client, "valid-saml-assertion-felix")

    before_response = client.get("/spaces/S-510", headers={"Authorization": f"Bearer {felix_tok}"})
    assert before_response.status_code == 200, before_response.text

    logout_response = client.post("/auth/logout", headers={"Authorization": f"Bearer {felix_tok}"})
    assert logout_response.status_code == 200, logout_response.text

    note_response = client.get("/notes/N-710", headers={"Authorization": f"Bearer {felix_tok}"})
    assert note_response.status_code == 401, note_response.text


def test_tc025_session_rejected_after_the_configured_inactivity_period(
    client: TestClient, db_session: Session
) -> None:
    grace_tok = _sso_sign_in(client, "valid-saml-assertion-grace")
    grace_id = _me(client, grace_tok)["id"]

    session_row = _latest_session(db_session, grace_id)
    session_row.expires_at = datetime.utcnow() - timedelta(minutes=1)
    db_session.commit()

    space_response = client.get("/spaces/S-520", headers={"Authorization": f"Bearer {grace_tok}"})
    assert space_response.status_code == 401, space_response.text

    login_response = client.get("/auth/sso/login", follow_redirects=False)
    assert login_response.status_code in (302, 303, 307, 308)
    assert login_response.headers.get("location")
