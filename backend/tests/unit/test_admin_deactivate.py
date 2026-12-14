"""US-003: Role-based permissions. Unit tests for POST /admin/users/{id}/deactivate:
an administrator deactivating a user revokes that user's active sessions immediately,
so they can no longer sign in or reach any space or note (AC-007), and the action is
refused for anyone who is not an administrator (AC-006).
"""

import secrets

from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import (
    MEMBER_ROLE,
    create_sso_session,
    ensure_staff_user,
    find_user,
    resolve_sso_session,
)
from app.errors import ADMIN_ONLY, USER_NOT_FOUND
from app.services import deactivate_account


def _member_with_session(db_session: Session) -> tuple[str, str]:
    email = f"member-{secrets.token_hex(8)}@example.com"
    ensure_staff_user(db_session, email=email, role=MEMBER_ROLE)
    db_session.flush()
    user = find_user(db_session, email)
    assert user is not None
    tok = create_sso_session(db_session, user)
    db_session.flush()
    return user.id, tok


def test_ac007_deactivating_marks_the_account_inactive(db_session: Session) -> None:
    user_id, _ = _member_with_session(db_session)

    target = deactivate_account(db_session, user_id)

    assert target.active is False


def test_ac007_deactivating_revokes_the_users_sessions(db_session: Session) -> None:
    user_id, tok = _member_with_session(db_session)

    deactivate_account(db_session, user_id)

    assert resolve_sso_session(db_session, tok) is None


def test_ac007_deactivating_an_unknown_user_is_refused(db_session: Session) -> None:
    try:
        deactivate_account(db_session, "not-a-real-id")
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == USER_NOT_FOUND[0]


def test_ac006_a_non_admin_caller_cannot_deactivate_through_the_route(
    auth_client: TestClient, db_session: Session
) -> None:
    user_id, _ = _member_with_session(db_session)
    db_session.commit()

    response = auth_client.post(f"/admin/users/{user_id}/deactivate")

    assert response.status_code == ADMIN_ONLY[0]


def test_ac007_an_admin_deactivates_a_user_through_the_route(
    admin_client: TestClient, db_session: Session
) -> None:
    user_id, tok = _member_with_session(db_session)
    db_session.commit()

    response = admin_client.post(f"/admin/users/{user_id}/deactivate")

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == user_id
    assert body["active"] is False
    assert resolve_sso_session(db_session, tok) is None
