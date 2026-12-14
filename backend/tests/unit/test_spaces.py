"""US-004: Create a team space. Unit tests for POST /spaces and GET /spaces: a
signed-in member of staff creates a named space and becomes its owner (AC-008), and
creating one without a name is refused and creates nothing (AC-009).
"""

import secrets

from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import MEMBER_ROLE, ensure_user, find_user
from app.errors import NAME_REQUIRED
from app.models import SpaceMembership
from app.services import create_space, list_spaces


def _member(db_session: Session):
    email = f"member-{secrets.token_hex(8)}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=MEMBER_ROLE)
    db_session.flush()
    user = find_user(db_session, email)
    assert user is not None
    return user


def test_ac008_creating_a_space_makes_the_caller_its_owner(db_session: Session) -> None:
    user = _member(db_session)

    space = create_space(db_session, user, "Marketing Team")

    assert space.name == "Marketing Team"
    membership = (
        db_session.query(SpaceMembership).filter_by(space_id=space.id, user_id=user.id).one()
    )
    assert membership.role == "owner"


def test_ac008_a_created_space_appears_in_the_callers_list(db_session: Session) -> None:
    user = _member(db_session)

    space = create_space(db_session, user, "Marketing Team")

    rows = list_spaces(db_session, user)
    assert any(s.id == space.id and role == "owner" for s, role in rows)


def test_ac009_rejects_a_blank_name_and_creates_no_space(db_session: Session) -> None:
    user = _member(db_session)

    try:
        create_space(db_session, user, "")
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == NAME_REQUIRED[0]

    assert list_spaces(db_session, user) == []


def test_ac009_rejects_a_whitespace_only_name(db_session: Session) -> None:
    user = _member(db_session)

    try:
        create_space(db_session, user, "   ")
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == NAME_REQUIRED[0]


def test_ac008_creates_a_space_through_the_route(
    auth_client: TestClient, db_session: Session
) -> None:
    db_session.commit()

    response = auth_client.post("/spaces", json={"name": "Marketing Team"})

    assert response.status_code == 201
    body = response.json()
    assert body["name"] == "Marketing Team"
    assert body["role"] == "owner"

    listed = auth_client.get("/spaces")
    assert listed.status_code == 200
    assert any(s["name"] == "Marketing Team" for s in listed.json()["spaces"])


def test_ac009_a_blank_name_through_the_route_is_rejected(auth_client: TestClient) -> None:
    response = auth_client.post("/spaces", json={"name": ""})

    assert response.status_code == NAME_REQUIRED[0]
