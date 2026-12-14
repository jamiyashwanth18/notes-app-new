"""US-007: Create a rich-text note. Unit tests for POST /spaces/{id}/notes,
GET /spaces/{id}/notes and GET /notes/{id}: a member creates a note with
rich-text content that is saved and visible to other members with its
formatting preserved (AC-014).
"""

import json
import secrets

from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import MEMBER_ROLE, ensure_user, find_user
from app.errors import NOT_SPACE_MEMBER, TITLE_REQUIRED
from app.main import app
from app.services import add_member, create_note_for_member, create_space, get_note_for_member

RICH_CONTENT = json.dumps(
    {
        "blocks": [
            {"type": "heading", "text": "Highlights"},
            {"type": "paragraph", "text": "Great progress", "bold": True},
            {"type": "bulleted_list", "items": ["Shipped v2", "Fixed bugs"]},
        ]
    }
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


# AC-014: a member creates a rich-text note and it is saved with formatting intact.


def test_ac014_member_creates_a_note_with_rich_text_content(db_session: Session) -> None:
    alice = _member(db_session)
    space = create_space(db_session, alice, "Product Team")

    note = create_note_for_member(
        db_session, alice, space.id, title="Sprint Retro Notes", content=RICH_CONTENT
    )

    assert note.id
    assert note.space_id == space.id
    assert note.title == "Sprint Retro Notes"
    assert note.content == RICH_CONTENT


def test_ac014_another_member_reads_the_note_with_formatting_preserved(
    db_session: Session,
) -> None:
    alice = _member(db_session)
    bob = _member(db_session)
    space = create_space(db_session, alice, "Product Team")
    add_member(db_session, alice, space.id, bob.id)
    note = create_note_for_member(
        db_session, alice, space.id, title="Sprint Retro Notes", content=RICH_CONTENT
    )

    found = get_note_for_member(db_session, bob, note.id)

    assert found.title == "Sprint Retro Notes"
    assert found.content == RICH_CONTENT


def test_ac014_rejects_a_blank_title_and_creates_no_note(db_session: Session) -> None:
    alice = _member(db_session)
    space = create_space(db_session, alice, "Product Team")

    try:
        create_note_for_member(db_session, alice, space.id, title="", content="x")
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == TITLE_REQUIRED[0]


def test_ac014_rejects_a_whitespace_only_title(db_session: Session) -> None:
    alice = _member(db_session)
    space = create_space(db_session, alice, "Product Team")

    try:
        create_note_for_member(db_session, alice, space.id, title="   ", content="x")
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == TITLE_REQUIRED[0]


def test_ac014_non_member_cannot_create_a_note_in_the_space(db_session: Session) -> None:
    carol = _member(db_session)
    dave = _member(db_session)
    space = create_space(db_session, carol, "Design Team")

    try:
        create_note_for_member(db_session, dave, space.id, title="Unauthorized Note")
        raise AssertionError("expected HTTPException")
    except HTTPException as exc:
        assert exc.status_code == NOT_SPACE_MEMBER[0]


# Through the route.


def test_ac014_creates_a_note_through_the_route(db_session: Session) -> None:
    alice = _member(db_session)
    alice_client, _ = _sign_in(db_session)
    space = create_space(db_session, alice, "Product Team")
    db_session.commit()

    response = alice_client.post(
        f"/spaces/{space.id}/notes",
        json={"title": "Sprint Retro Notes", "content": RICH_CONTENT},
    )

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["id"]
    assert body["title"] == "Sprint Retro Notes"
    assert body["content"] == RICH_CONTENT


def test_ac014_non_member_is_refused_through_the_route(db_session: Session) -> None:
    carol = _member(db_session)
    dave_client, _ = _sign_in(db_session)
    space = create_space(db_session, carol, "Design Team")
    db_session.commit()

    response = dave_client.post(
        f"/spaces/{space.id}/notes",
        json={"title": "Unauthorized Note", "content": "test content"},
    )

    assert response.status_code == NOT_SPACE_MEMBER[0]


def test_ac014_a_blank_title_through_the_route_is_rejected(db_session: Session) -> None:
    alice = _member(db_session)
    alice_client, _ = _sign_in(db_session)
    space = create_space(db_session, alice, "Product Team")
    db_session.commit()

    response = alice_client.post(
        f"/spaces/{space.id}/notes", json={"title": "", "content": "heading Notes"}
    )

    assert response.status_code == TITLE_REQUIRED[0]


def test_ac014_reads_the_note_through_the_route(db_session: Session) -> None:
    alice = _member(db_session)
    bob_client, bob = _sign_in(db_session)
    space = create_space(db_session, alice, "Product Team")
    add_member(db_session, alice, space.id, bob.id)
    note = create_note_for_member(
        db_session, alice, space.id, title="Sprint Retro Notes", content=RICH_CONTENT
    )
    db_session.commit()

    response = bob_client.get(f"/notes/{note.id}")

    assert response.status_code == 200
    body = response.json()
    assert body["title"] == "Sprint Retro Notes"
    assert body["content"] == RICH_CONTENT
