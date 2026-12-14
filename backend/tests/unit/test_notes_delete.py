"""US-009: Delete a note. Unit tests for DELETE /notes/{id}: a member of the
note's space can delete it and it then no longer appears in the space's
listings for any member (AC-017), a non-member is refused, and deleting a note
that no longer exists is refused with NOTE_NOT_FOUND.
"""

import secrets

from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import MEMBER_ROLE, ensure_user, find_user
from app.errors import NOT_SPACE_MEMBER, NOTE_NOT_FOUND
from app.main import app
from app.services import (
    add_member,
    create_note_for_member,
    create_space,
    delete_note_for_member,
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


# AC-017: a member deletes a note and it no longer appears in the space's
# listings for any member.


def test_ac017_member_deletes_a_note(db_session: Session) -> None:
    alice = _member(db_session)
    space = create_space(db_session, alice, "Marketing Space")
    note = create_note_for_member(db_session, alice, space.id, title="Q4 Plan")

    delete_note_for_member(db_session, alice, note.id)

    assert db_session.get(type(note), note.id) is None


def test_ac017_deleted_note_no_longer_appears_in_the_space_listing(db_session: Session) -> None:
    alice = _member(db_session)
    priya = _member(db_session)
    space = create_space(db_session, alice, "Marketing Space")
    add_member(db_session, alice, space.id, priya.id)
    note = create_note_for_member(db_session, alice, space.id, title="Q4 Plan")
    other = create_note_for_member(db_session, alice, space.id, title="Keep Me")

    delete_note_for_member(db_session, alice, note.id)

    notes = list_space_notes(db_session, priya, space.id)
    ids = [n.id for n in notes]
    assert note.id not in ids
    assert other.id in ids


def test_ac017_non_member_cannot_delete_the_note(db_session: Session) -> None:
    alice = _member(db_session)
    bob = _member(db_session)
    space = create_space(db_session, alice, "Marketing Space")
    note = create_note_for_member(db_session, alice, space.id, title="Budget Notes")

    try:
        delete_note_for_member(db_session, bob, note.id)
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == NOT_SPACE_MEMBER[0]

    still_there = list_space_notes(db_session, alice, space.id)
    assert note.id in [n.id for n in still_there]


def test_ac017_deleting_an_already_deleted_note_is_not_found(db_session: Session) -> None:
    alice = _member(db_session)
    space = create_space(db_session, alice, "Marketing Space")
    note = create_note_for_member(db_session, alice, space.id, title="Old Draft")
    delete_note_for_member(db_session, alice, note.id)

    try:
        delete_note_for_member(db_session, alice, note.id)
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == NOTE_NOT_FOUND[0]


def test_ac017_deleting_an_unknown_note_is_not_found(db_session: Session) -> None:
    alice = _member(db_session)

    try:
        delete_note_for_member(db_session, alice, "does-not-exist")
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == NOTE_NOT_FOUND[0]


# Through the route.


def test_ac017_deletes_the_note_through_the_route(db_session: Session) -> None:
    alice_client, alice = _sign_in(db_session)
    space = create_space(db_session, alice, "Marketing Space")
    note = create_note_for_member(db_session, alice, space.id, title="Q4 Plan")
    db_session.commit()

    response = alice_client.delete(f"/notes/{note.id}")

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["id"] == note.id
    assert body["deleted"] is True

    listing = alice_client.get(f"/spaces/{space.id}/notes")
    assert listing.status_code == 200, listing.text
    ids = [n["id"] for n in listing.json()["notes"]]
    assert note.id not in ids


def test_ac017_non_member_is_refused_through_the_route(db_session: Session) -> None:
    alice = _member(db_session)
    bob_client, _ = _sign_in(db_session)
    space = create_space(db_session, alice, "Marketing Space")
    note = create_note_for_member(db_session, alice, space.id, title="Budget Notes")
    db_session.commit()

    response = bob_client.delete(f"/notes/{note.id}")

    assert response.status_code == NOT_SPACE_MEMBER[0]

    still_there = list_space_notes(db_session, alice, space.id)
    assert note.id in [n.id for n in still_there]


def test_ac017_deleting_an_already_deleted_note_is_not_found_through_the_route(
    db_session: Session,
) -> None:
    alice_client, alice = _sign_in(db_session)
    space = create_space(db_session, alice, "Marketing Space")
    note = create_note_for_member(db_session, alice, space.id, title="Old Draft")
    db_session.commit()

    first = alice_client.delete(f"/notes/{note.id}")
    assert first.status_code == 200, first.text

    second = alice_client.delete(f"/notes/{note.id}")
    assert second.status_code == NOTE_NOT_FOUND[0]
