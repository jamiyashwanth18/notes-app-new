"""US-008: Edit a note collaboratively.

Covers PUT /notes/{id}: a space member edits a note's content and the stored content is
updated and shown to other members when they next open the note (AC-015), while a
signed-in user who is not a member of the note's space is refused when attempting to edit
and the note is left unchanged (AC-016).

Sign-in follows test_us006_access_control.py and test_us007_notes.py: through the SSO
callback (`/auth/sso/callback`), since `/spaces` and its sub-routes depend on
`current_sso_user`, not `auth_client` (which signs in through `/auth/login`, a different
session path).

POST /spaces/{id}/notes and PUT /notes/{id} are not yet in the committed API spec
(frontend/src/api/openapi.json only documents GET /spaces/{id}/notes and GET
/notes/{id}); the cases below still call them exactly as written, with the field names
the cases give.
"""

from fastapi.testclient import TestClient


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


def _headers(tok: str) -> dict:
    return {"Authorization": f"Bearer {tok}"}


def _create_space(client: TestClient, owner_tok: str, name: str) -> str:
    response = client.post("/spaces", json={"name": name}, headers=_headers(owner_tok))
    assert response.status_code == 201, response.text
    created = response.json()
    assert created["role"] == "owner"
    return created["id"]


def _add_member(client: TestClient, owner_tok: str, space_id: str, user_id: str) -> None:
    response = client.post(
        f"/spaces/{space_id}/members",
        json={"userId": user_id},
        headers=_headers(owner_tok),
    )
    assert response.status_code == 201, response.text


def _create_note(client: TestClient, tok: str, space_id: str, title: str, content: str) -> str:
    response = client.post(
        f"/spaces/{space_id}/notes",
        json={"title": title, "content": content},
        headers=_headers(tok),
    )
    assert response.status_code == 201, response.text
    return response.json()["id"]


# AC-015: a member's edit of a note's content is stored and shown to other members when
# they next open the note. ----------------------------------------------------------


def test_tc053_member_edits_note_content_and_change_is_visible_to_another_member(
    client: TestClient,
) -> None:
    alice_tok = _sso_sign_in(client, "valid-saml-assertion-us008-alice-tc053")
    priya_tok = _sso_sign_in(client, "valid-saml-assertion-us008-priya-tc053")
    priya_id = _me(client, priya_tok)["id"]

    space_id = _create_space(client, alice_tok, "S-500")
    _add_member(client, alice_tok, space_id, priya_id)
    note_id = _create_note(client, alice_tok, space_id, "Team Agenda", "Draft agenda")

    edit_response = client.put(
        f"/notes/{note_id}",
        json={"content": "Updated agenda for Q1 planning"},
        headers=_headers(alice_tok),
    )
    assert edit_response.status_code == 200, edit_response.text
    assert edit_response.json()["content"] == "Updated agenda for Q1 planning"

    read_response = client.get(f"/notes/{note_id}", headers=_headers(priya_tok))
    assert read_response.status_code == 200, read_response.text
    assert read_response.json()["content"] == "Updated agenda for Q1 planning"


# AC-016: a signed-in user who is not a member of the space is refused when attempting to
# edit a note, and the note is not changed. ------------------------------------------


def test_tc055_non_member_is_refused_when_attempting_to_edit_a_note(client: TestClient) -> None:
    bob_tok = _sso_sign_in(client, "valid-saml-assertion-us008-bob-tc055")
    carol_tok = _sso_sign_in(client, "valid-saml-assertion-us008-carol-tc055")

    space_id = _create_space(client, bob_tok, "S-600")
    note_id = _create_note(client, bob_tok, space_id, "Confidential Plan", "Confidential plan")

    edit_response = client.put(
        f"/notes/{note_id}",
        json={"content": "Hacked content"},
        headers=_headers(carol_tok),
    )
    assert edit_response.status_code == 403, edit_response.text
    assert "Hacked content" not in edit_response.text

    read_response = client.get(f"/notes/{note_id}", headers=_headers(bob_tok))
    assert read_response.status_code == 200, read_response.text
    assert read_response.json()["content"] == "Confidential plan"
