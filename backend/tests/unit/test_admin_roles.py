"""US-003: Role-based permissions. Unit tests for PUT /admin/users/{id}/role: an
administrator assigning a user one of admin, space_owner or member (AC-005), and the
action being refused for anyone who is not an administrator (AC-006).
"""

import secrets

from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import ADMIN_ROLE, MEMBER_ROLE, SPACE_OWNER_ROLE, ensure_user, find_user
from app.errors import ADMIN_ONLY, INVALID_ROLE, USER_NOT_FOUND
from app.models import User
from app.services import assign_role, require_admin


def _member(db_session: Session) -> str:
    email = f"member-{secrets.token_hex(8)}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=MEMBER_ROLE)
    db_session.flush()
    user = find_user(db_session, email)
    assert user is not None
    return user.id


def test_ac005_admin_assigns_the_space_owner_role(db_session: Session) -> None:
    user_id = _member(db_session)

    target = assign_role(db_session, user_id, SPACE_OWNER_ROLE)

    assert target.role == SPACE_OWNER_ROLE


def test_ac005_admin_assigns_the_admin_role(db_session: Session) -> None:
    user_id = _member(db_session)

    target = assign_role(db_session, user_id, ADMIN_ROLE)

    assert target.role == ADMIN_ROLE


def test_ac005_rejects_an_unrecognised_role_and_leaves_the_role_unchanged(
    db_session: Session,
) -> None:
    user_id = _member(db_session)

    try:
        assign_role(db_session, user_id, "superuser")
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == INVALID_ROLE[0]

    assert db_session.get(User, user_id).role == MEMBER_ROLE


def test_ac005_assigning_a_role_to_an_unknown_user_is_refused(db_session: Session) -> None:
    try:
        assign_role(db_session, "not-a-real-id", ADMIN_ROLE)
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == USER_NOT_FOUND[0]


def test_ac006_require_admin_refuses_a_member(db_session: Session) -> None:
    member = User(id="member-x", email="m@example.com", role=MEMBER_ROLE, active=True)

    try:
        require_admin(member)
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == ADMIN_ONLY[0]


def test_ac006_require_admin_allows_an_admin(db_session: Session) -> None:
    admin = User(id="admin-x", email="a@example.com", role=ADMIN_ROLE, active=True)

    require_admin(admin)  # does not raise


def test_ac006_a_non_admin_caller_is_refused_through_the_route(
    auth_client: TestClient, db_session: Session
) -> None:
    target_id = _member(db_session)
    db_session.commit()

    response = auth_client.put(f"/admin/users/{target_id}/role", json={"role": MEMBER_ROLE})

    assert response.status_code == ADMIN_ONLY[0]


def test_ac005_an_admin_assigns_a_role_through_the_route(
    admin_client: TestClient, db_session: Session
) -> None:
    target_id = _member(db_session)
    db_session.commit()

    response = admin_client.put(f"/admin/users/{target_id}/role", json={"role": SPACE_OWNER_ROLE})

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == target_id
    assert body["role"] == SPACE_OWNER_ROLE


def test_ac005_an_invalid_role_through_the_route_is_rejected(
    admin_client: TestClient, db_session: Session
) -> None:
    target_id = _member(db_session)
    db_session.commit()

    response = admin_client.put(f"/admin/users/{target_id}/role", json={"role": "superuser"})

    assert response.status_code == INVALID_ROLE[0]
