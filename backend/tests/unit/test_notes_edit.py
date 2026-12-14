"""US-008: Edit a note collaboratively. Unit tests for PUT /notes/{id}: a member
whose role in the note's space permits editing saves changes that are then shown
to other members (AC-015), and a signed-in user who is not a member of the space
is refused and the note is left unchanged (AC-016).
"""

import secrets

from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import MEMBER_ROLE, ensure_user, find_user
from app.errors import NOT_SPACE_MEMBER
from app.main import app
from app.services import (
    add_member,
    create_note_for_member,
    create_space,
    get_note_for_member,
    update_note_for_member,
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


# AC-015: a member edits a note's content and it is stored and shown to other
# members when they next open the note.


def test_ac015_member_edits_the_notes_content(db_session: Session) -> None:
    alice = _member(db_session)
    space = create_space(db_session, alice, "Team Space")
    note = create_note_for_member(
        db_session, alice, space.id, title="Team Agenda", content="Draft agenda"
    )

    updated = update_note_for_member(
        db_session, alice, note.id, content="Updated agenda for Q1 planning"
    )

    assert updated.id == note.id
    assert updated.content == "Updated agenda for Q1 planning"


def test_ac015_another_member_sees_the_updated_content(db_session: Session) -> None:
    alice = _member(db_session)
    priya = _member(db_session)
    space = create_space(db_session, alice, "Team Space")
    add_member(db_session, alice, space.id, priya.id)
    note = create_note_for_member(
        db_session, alice, space.id, title="Team Agenda", content="Draft agenda"
    )

    update_note_for_member(db_session, alice, note.id, content="Updated agenda for Q1 planning")
    found = get_note_for_member(db_session, priya, note.id)

    assert found.content == "Updated agenda for Q1 planning"


def test_ac015_can_update_title_folder_and_tags_together(db_session: Session) -> None:
    alice = _member(db_session)
    space = create_space(db_session, alice, "Team Space")
    note = create_note_for_member(
        db_session, alice, space.id, title="Team Agenda", content="Draft agenda"
    )

    updated = update_note_for_member(
        db_session,
        alice,
        note.id,
        title="Q1 Agenda",
        folder="Planning",
        tags=["q1", "planning"],
    )

    assert updated.title == "Q1 Agenda"
    assert updated.folder == "Planning"
    assert updated.tags == ["q1", "planning"]


# AC-016: a signed-in user who is not a member of the note's space is refused,
# and the note is left unchanged.


def test_ac016_non_member_cannot_edit_the_note(db_session: Session) -> None:
    bob = _member(db_session)
    carol = _member(db_session)
    space = create_space(db_session, bob, "Confidential Space")
    note = create_note_for_member(
        db_session, bob, space.id, title="Confidential Plan", content="Confidential plan"
    )

    try:
        update_note_for_member(db_session, carol, note.id, content="Hacked content")
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == NOT_SPACE_MEMBER[0]

    unchanged = get_note_for_member(db_session, bob, note.id)
    assert unchanged.content == "Confidential plan"


# Through the route.


def test_ac015_edits_the_note_through_the_route(db_session: Session) -> None:
    alice_client, alice = _sign_in(db_session)
    space = create_space(db_session, alice, "Team Space")
    note = create_note_for_member(
        db_session, alice, space.id, title="Team Agenda", content="Draft agenda"
    )
    db_session.commit()

    response = alice_client.put(
        f"/notes/{note.id}", json={"content": "Updated agenda for Q1 planning"}
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["content"] == "Updated agenda for Q1 planning"


def test_ac016_non_member_is_refused_through_the_route(db_session: Session) -> None:
    bob = _member(db_session)
    carol_client, _ = _sign_in(db_session)
    space = create_space(db_session, bob, "Confidential Space")
    note = create_note_for_member(
        db_session, bob, space.id, title="Confidential Plan", content="Confidential plan"
    )
    db_session.commit()

    response = carol_client.put(f"/notes/{note.id}", json={"content": "Hacked content"})

    assert response.status_code == NOT_SPACE_MEMBER[0]

    check = get_note_for_member(db_session, bob, note.id)
    assert check.content == "Confidential plan"
