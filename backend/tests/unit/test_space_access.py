"""US-006: Per-space access control for sensitive content. Unit tests for
GET /spaces/{id}, GET /spaces/{id}/notes and GET /notes/{id}: a non-member is
refused access to a space, its notes and any one note directly (AC-012), while a
member reads and edits according to their role (AC-013).
"""

import secrets
from uuid import uuid4

from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import MEMBER_ROLE, ensure_user, find_user
from app.errors import NOT_SPACE_MEMBER, NOTE_NOT_FOUND, SPACE_NOT_FOUND
from app.main import app
from app.models import Note
from app.services import (
    add_member,
    create_space,
    get_note_for_member,
    get_space_for_member,
    list_space_notes,
)


def _member(db_session: Session):
    email = f"member-{secrets.token_hex(8)}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=MEMBER_ROLE)
    db_session.flush()
    user = find_user(db_session, email)
    assert user is not None
    return user


def _note(db_session: Session, space_id: str, **overrides) -> Note:
    values = {
        "id": str(uuid4()),
        "space_id": space_id,
        "title": "Budget Review",
        "content": "Q3 numbers",
        "folder": None,
        "tags": [],
    }
    values.update(overrides)
    note = Note(**values)
    db_session.add(note)
    db_session.flush()
    return note


# AC-012: a non-member is refused access to the space, its notes, and any one note.


def test_ac012_non_member_cannot_open_the_space(db_session: Session) -> None:
    owner = _member(db_session)
    nate = _member(db_session)
    space = create_space(db_session, owner, "Finance")

    try:
        get_space_for_member(db_session, nate, space.id)
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == NOT_SPACE_MEMBER[0]


def test_ac012_opening_an_unknown_space_is_not_found(db_session: Session) -> None:
    nate = _member(db_session)

    try:
        get_space_for_member(db_session, nate, "not-a-real-space")
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == SPACE_NOT_FOUND[0]


def test_ac012_non_member_cannot_list_the_spaces_notes(db_session: Session) -> None:
    owner = _member(db_session)
    nate = _member(db_session)
    space = create_space(db_session, owner, "Finance")
    _note(db_session, space.id, title="Budget Review")

    try:
        list_space_notes(db_session, nate, space.id)
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == NOT_SPACE_MEMBER[0]


def test_ac012_non_member_cannot_read_a_note_directly(db_session: Session) -> None:
    owner = _member(db_session)
    nate = _member(db_session)
    space = create_space(db_session, owner, "Finance")
    note = _note(db_session, space.id, title="Budget Review")

    try:
        get_note_for_member(db_session, nate, note.id)
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == NOT_SPACE_MEMBER[0]


def test_ac012_reading_an_unknown_note_is_not_found(db_session: Session) -> None:
    nate = _member(db_session)

    try:
        get_note_for_member(db_session, nate, "not-a-real-note")
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == NOTE_NOT_FOUND[0]


def test_ac012_non_permitted_space_never_appears_in_the_callers_notes_list(
    db_session: Session,
) -> None:
    owner = _member(db_session)
    nate = _member(db_session)
    other_space = create_space(db_session, nate, "Nate's Own Space")
    space = create_space(db_session, owner, "Finance")
    _note(db_session, space.id, title="Budget Review")

    notes = list_space_notes(db_session, nate, other_space.id)

    assert notes == []


# AC-013: a member reads and edits notes according to their role in the space.


def test_ac013_member_can_open_the_space_and_see_their_role(db_session: Session) -> None:
    owner = _member(db_session)
    mia = _member(db_session)
    space = create_space(db_session, owner, "Launch")
    add_member(db_session, owner, space.id, mia.id)

    found, role = get_space_for_member(db_session, mia, space.id)

    assert found.id == space.id
    assert role == "member"


def test_ac013_member_sees_the_notes_of_their_space(db_session: Session) -> None:
    owner = _member(db_session)
    mia = _member(db_session)
    space = create_space(db_session, owner, "Launch")
    add_member(db_session, owner, space.id, mia.id)
    note = _note(db_session, space.id, title="Launch Plan")

    notes = list_space_notes(db_session, mia, space.id)

    assert [n.id for n in notes] == [note.id]


def test_ac013_notes_list_can_be_narrowed_to_one_folder(db_session: Session) -> None:
    owner = _member(db_session)
    space = create_space(db_session, owner, "Launch")
    in_folder = _note(db_session, space.id, title="Roadmap", folder="plans")
    _note(db_session, space.id, title="Random", folder=None)

    notes = list_space_notes(db_session, owner, space.id, folder="plans")

    assert [n.id for n in notes] == [in_folder.id]


def test_ac013_notes_list_can_be_narrowed_to_one_tag(db_session: Session) -> None:
    owner = _member(db_session)
    space = create_space(db_session, owner, "Launch")
    tagged = _note(db_session, space.id, title="Roadmap", tags=["urgent"])
    _note(db_session, space.id, title="Random", tags=[])

    notes = list_space_notes(db_session, owner, space.id, tag="urgent")

    assert [n.id for n in notes] == [tagged.id]


def test_ac013_member_reads_a_note_in_their_space(db_session: Session) -> None:
    owner = _member(db_session)
    owen = _member(db_session)
    space = create_space(db_session, owner, "Launch")
    add_member(db_session, owner, space.id, owen.id)
    note = _note(db_session, space.id, title="Launch Plan")

    found = get_note_for_member(db_session, owen, note.id)

    assert found.id == note.id
    assert found.title == "Launch Plan"


def _sign_in(db_session: Session) -> tuple[TestClient, object]:
    email = f"caller-{secrets.token_hex(8)}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=MEMBER_ROLE)
    db_session.flush()
    user = find_user(db_session, email)
    assert user is not None
    signed_in = TestClient(app)
    login = signed_in.post("/auth/login", json={"email": email, "password": pw})
    assert login.status_code == 200, login.text
    signed_in.headers["Authorization"] = f"Bearer {login.json()['token']}"
    return signed_in, user


def test_ac012_non_member_is_refused_through_the_space_route(db_session: Session) -> None:
    owner = _member(db_session)
    space = create_space(db_session, owner, "Finance")
    db_session.commit()

    nate_client, _nate = _sign_in(db_session)

    response = nate_client.get(f"/spaces/{space.id}")

    assert response.status_code == NOT_SPACE_MEMBER[0]


def test_ac013_member_reads_a_note_through_the_route(db_session: Session) -> None:
    owner = _member(db_session)
    mia_client, mia = _sign_in(db_session)
    space = create_space(db_session, owner, "Launch")
    add_member(db_session, owner, space.id, mia.id)
    note = _note(db_session, space.id, title="Launch Plan")
    db_session.commit()

    response = mia_client.get(f"/notes/{note.id}")

    assert response.status_code == 200
    body = response.json()
    assert body["title"] == "Launch Plan"
