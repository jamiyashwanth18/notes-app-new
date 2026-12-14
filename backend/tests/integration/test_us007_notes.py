"""US-007: Create a rich-text note.

Covers POST /spaces/{id}/notes, GET /spaces/{id}/notes and GET /notes/{id}: a space
member creates a note with rich-text content (a heading, bold text and a bulleted list)
and it is saved with its formatting preserved, visible to other members of the space
(AC-014).

Sign-in follows test_us005_space_membership.py and test_us006_access_control.py: through
the SSO callback (`/auth/sso/callback`), since `/spaces` and its sub-routes depend on
`current_sso_user`, not `auth_client` (which signs in through `/auth/login`, a different
session path).

POST /spaces/{id}/notes is not yet in the committed API spec (frontend/src/api/openapi.json
documents only the two GET routes this story lists, same as test_us006_access_control.py
notes); the cases below still call it exactly as written, with the field names the cases
give. NoteResponse.content is a plain string, so the rich-text content is submitted and
checked as one formatted string carrying the heading, bold text and bulleted list.
"""

from fastapi.testclient import TestClient

RICH_CONTENT = "# Highlights\n\n**Great progress**\n\n- Shipped v2\n- Fixed bugs"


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


# AC-014: a note with rich-text content is saved with its formatting preserved and is
# visible to other members of the space. ------------------------------------------------


def test_tc062_create_rich_text_note_and_read_it_as_another_member(client: TestClient) -> None:
    alice_tok = _sso_sign_in(client, "valid-saml-assertion-us007-alice-tc062")
    bob_tok = _sso_sign_in(client, "valid-saml-assertion-us007-bob-tc062")
    bob_id = _me(client, bob_tok)["id"]

    space_id = _create_space(client, alice_tok, "Product Team")
    _add_member(client, alice_tok, space_id, bob_id)

    create_response = client.post(
        f"/spaces/{space_id}/notes",
        json={"title": "Sprint Retro Notes", "content": RICH_CONTENT},
        headers=_headers(alice_tok),
    )
    assert create_response.status_code == 201, create_response.text
    created = create_response.json()
    assert created["id"]
    assert created["content"] == RICH_CONTENT
    assert "Highlights" in created["content"]
    assert "**Great progress**" in created["content"]
    assert "Shipped v2" in created["content"]
    assert "Fixed bugs" in created["content"]

    note_id = created["id"]

    read_response = client.get(f"/notes/{note_id}", headers=_headers(bob_tok))
    assert read_response.status_code == 200, read_response.text
    read = read_response.json()
    assert read["title"] == "Sprint Retro Notes"
    assert read["content"] == RICH_CONTENT


def test_tc063_non_member_cannot_create_a_note_in_a_space(client: TestClient) -> None:
    carol_tok = _sso_sign_in(client, "valid-saml-assertion-us007-carol-tc063")
    dave_tok = _sso_sign_in(client, "valid-saml-assertion-us007-dave-tc063")

    space_id = _create_space(client, carol_tok, "Design Team")

    create_response = client.post(
        f"/spaces/{space_id}/notes",
        json={"title": "Unauthorized Note", "content": "test content"},
        headers=_headers(dave_tok),
    )
    assert create_response.status_code == 403, create_response.text

    list_response = client.get(f"/spaces/{space_id}/notes", headers=_headers(carol_tok))
    assert list_response.status_code == 200, list_response.text
    titles = [note["title"] for note in list_response.json()["notes"]]
    assert "Unauthorized Note" not in titles


def test_tc064_creating_a_note_without_a_title_is_rejected(client: TestClient) -> None:
    alice_tok = _sso_sign_in(client, "valid-saml-assertion-us007-alice-tc064")

    space_id = _create_space(client, alice_tok, "Product Team")

    create_response = client.post(
        f"/spaces/{space_id}/notes",
        json={"title": "", "content": "# Notes"},
        headers=_headers(alice_tok),
    )
    assert create_response.status_code == 400, create_response.text

    list_response = client.get(f"/spaces/{space_id}/notes", headers=_headers(alice_tok))
    assert list_response.status_code == 200, list_response.text
    assert list_response.json()["notes"] == []


def test_tc065_non_member_cannot_read_a_note_in_a_space_they_do_not_belong_to(
    client: TestClient,
) -> None:
    alice_tok = _sso_sign_in(client, "valid-saml-assertion-us007-alice-tc065")
    dave_tok = _sso_sign_in(client, "valid-saml-assertion-us007-dave-tc065")

    space_id = _create_space(client, alice_tok, "Product Team")

    create_response = client.post(
        f"/spaces/{space_id}/notes",
        json={"title": "Sprint Retro Notes", "content": RICH_CONTENT},
        headers=_headers(alice_tok),
    )
    assert create_response.status_code == 201, create_response.text
    note_id = create_response.json()["id"]

    read_response = client.get(f"/notes/{note_id}", headers=_headers(dave_tok))
    assert read_response.status_code in (403, 404), read_response.text
    assert "Sprint Retro Notes" not in read_response.text
    assert "Highlights" not in read_response.text

    unchanged_response = client.get(f"/notes/{note_id}", headers=_headers(alice_tok))
    assert unchanged_response.status_code == 200, unchanged_response.text
    assert unchanged_response.json()["title"] == "Sprint Retro Notes"
