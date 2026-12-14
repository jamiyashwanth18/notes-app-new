"""US-005: Manage space membership. Unit tests for POST /spaces/{id}/members and
DELETE /spaces/{id}/members/{user_id}: the space's owner adds an authorised user as
a member (AC-010), and removes an existing member, who then loses access and the
space no longer appears in their list (AC-011).
"""

import secrets

from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import MEMBER_ROLE, ensure_user, find_user
from app.errors import ALREADY_MEMBER, MEMBERSHIP_NOT_FOUND, NOT_SPACE_OWNER, USER_NOT_FOUND
from app.main import app
from app.models import SpaceMembership
from app.services import add_member, create_space, list_spaces, remove_member


def _member(db_session: Session):
    email = f"member-{secrets.token_hex(8)}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=MEMBER_ROLE)
    db_session.flush()
    user = find_user(db_session, email)
    assert user is not None
    return user


def test_ac010_owner_adds_an_authorised_user_as_a_member(db_session: Session) -> None:
    owner = _member(db_session)
    newcomer = _member(db_session)
    space = create_space(db_session, owner, "Product Roadmap")

    membership = add_member(db_session, owner, space.id, newcomer.id)

    assert membership.user_id == newcomer.id
    assert membership.role == "member"
    row = db_session.query(SpaceMembership).filter_by(space_id=space.id, user_id=newcomer.id).one()
    assert row.role == "member"


def test_ac010_the_space_appears_in_the_new_members_list(db_session: Session) -> None:
    owner = _member(db_session)
    newcomer = _member(db_session)
    space = create_space(db_session, owner, "Product Roadmap")

    add_member(db_session, owner, space.id, newcomer.id)

    rows = list_spaces(db_session, newcomer)
    assert any(s.id == space.id for s, _role in rows)


def test_ac010_a_non_owner_cannot_add_a_member(db_session: Session) -> None:
    owner = _member(db_session)
    other_member = _member(db_session)
    newcomer = _member(db_session)
    space = create_space(db_session, owner, "Product Roadmap")
    add_member(db_session, owner, space.id, other_member.id)

    try:
        add_member(db_session, other_member, space.id, newcomer.id)
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == NOT_SPACE_OWNER[0]

    assert list_spaces(db_session, newcomer) == []


def test_ac010_adding_an_unknown_user_is_refused(db_session: Session) -> None:
    owner = _member(db_session)
    space = create_space(db_session, owner, "Product Roadmap")

    try:
        add_member(db_session, owner, space.id, "not-a-real-id")
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == USER_NOT_FOUND[0]


def test_ac010_adding_an_existing_member_is_refused_with_no_duplicate(
    db_session: Session,
) -> None:
    owner = _member(db_session)
    newcomer = _member(db_session)
    space = create_space(db_session, owner, "Product Roadmap")
    add_member(db_session, owner, space.id, newcomer.id)

    try:
        add_member(db_session, owner, space.id, newcomer.id)
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == ALREADY_MEMBER[0]

    rows = db_session.query(SpaceMembership).filter_by(space_id=space.id, user_id=newcomer.id).all()
    assert len(rows) == 1


def test_ac011_owner_removes_an_existing_member(db_session: Session) -> None:
    owner = _member(db_session)
    member = _member(db_session)
    space = create_space(db_session, owner, "Product Roadmap")
    add_member(db_session, owner, space.id, member.id)

    remove_member(db_session, owner, space.id, member.id)

    rows = db_session.query(SpaceMembership).filter_by(space_id=space.id, user_id=member.id).all()
    assert rows == []


def test_ac011_removed_member_loses_the_space_from_their_list(db_session: Session) -> None:
    owner = _member(db_session)
    member = _member(db_session)
    space = create_space(db_session, owner, "Product Roadmap")
    add_member(db_session, owner, space.id, member.id)

    remove_member(db_session, owner, space.id, member.id)

    assert list_spaces(db_session, member) == []


def test_ac011_removing_a_non_member_is_refused(db_session: Session) -> None:
    owner = _member(db_session)
    not_a_member = _member(db_session)
    space = create_space(db_session, owner, "Product Roadmap")

    try:
        remove_member(db_session, owner, space.id, not_a_member.id)
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == MEMBERSHIP_NOT_FOUND[0]


def test_ac011_a_non_owner_cannot_remove_a_member(db_session: Session) -> None:
    owner = _member(db_session)
    other_member = _member(db_session)
    member = _member(db_session)
    space = create_space(db_session, owner, "Product Roadmap")
    add_member(db_session, owner, space.id, other_member.id)
    add_member(db_session, owner, space.id, member.id)

    try:
        remove_member(db_session, other_member, space.id, member.id)
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == NOT_SPACE_OWNER[0]

    assert any(s.id == space.id for s, _role in list_spaces(db_session, member))


def test_ac010_owner_adds_a_member_through_the_route(
    auth_client: TestClient, db_session: Session
) -> None:
    owner_email = f"owner-{secrets.token_hex(8)}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=owner_email, password=pw, role=MEMBER_ROLE)
    db_session.flush()
    owner = find_user(db_session, owner_email)
    assert owner is not None
    space = create_space(db_session, owner, "Product Roadmap")
    newcomer = _member(db_session)
    db_session.commit()

    signed_in = TestClient(app)
    login = signed_in.post("/auth/login", json={"email": owner_email, "password": pw})
    assert login.status_code == 200, login.text
    signed_in.headers["Authorization"] = f"Bearer {login.json()['token']}"

    response = signed_in.post(f"/spaces/{space.id}/members", json={"userId": newcomer.id})

    assert response.status_code == 201
    body = response.json()
    assert body["userId"] == newcomer.id
    assert body["role"] == "member"


def test_ac011_owner_removes_a_member_through_the_route(
    auth_client: TestClient, db_session: Session
) -> None:
    owner_email = f"owner-{secrets.token_hex(8)}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=owner_email, password=pw, role=MEMBER_ROLE)
    db_session.flush()
    owner = find_user(db_session, owner_email)
    assert owner is not None
    space = create_space(db_session, owner, "Product Roadmap")
    member = _member(db_session)
    add_member(db_session, owner, space.id, member.id)
    db_session.commit()

    signed_in = TestClient(app)
    login = signed_in.post("/auth/login", json={"email": owner_email, "password": pw})
    assert login.status_code == 200, login.text
    signed_in.headers["Authorization"] = f"Bearer {login.json()['token']}"

    response = signed_in.delete(f"/spaces/{space.id}/members/{member.id}")

    assert response.status_code == 200
    body = response.json()
    assert body["userId"] == member.id
    assert body["removed"] is True
