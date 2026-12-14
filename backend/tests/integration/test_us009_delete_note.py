"""US-009: Delete a note.

Covers DELETE /notes/{id}: a member of a space deletes a note and it is removed from the
space and no longer appears in its listings for any member (AC-017).

Sign-in follows test_us007_notes.py and test_us008_edit_note.py: through the SSO
callback (`/auth/sso/callback`), since `/spaces` and its sub-routes depend on
`current_sso_user`, not `auth_client` (which signs in through `/auth/login`, a different
session path).

DELETE /notes/{id} is not yet in the committed API spec (frontend/src/api/openapi.json
only documents GET /spaces/{id}/notes and GET /notes/{id}); the cases below still call it
exactly as written.
"""

from fastapi.testclient import TestClient


def _sso_sign_in(client: TestClient, assertion: str) -> str:
    """Complete SSO sign-in with the given assertion and return the bearer token."""
    response = client.get("/auth/sso/callback", params={"assertion": assertion})
    assert response.status_code == 200, response.text
    tok = response.json()["token"]
    assert tok
    return tok


def _headers(tok: str) -> dict:
    return {"Authorization": f"Bearer {tok}"}


def _create_space(client: TestClient, owner_tok: str, name: str) -> str:
    response = client.post("/spaces", json={"name": name}, headers=_headers(owner_tok))
    assert response.status_code == 201, response.text
    created = response.json()
    assert created["role"] == "owner"
    return created["id"]


def _create_note(client: TestClient, tok: str, space_id: str, title: str, content: str) -> str:
    response = client.post(
        f"/spaces/{space_id}/notes",
        json={"title": title, "content": content},
        headers=_headers(tok),
    )
    assert response.status_code == 201, response.text
    return response.json()["id"]


# AC-017: deleting a note removes it from the space and it no longer appears in its
# listings for any member. ------------------------------------------------------------


def test_tc057_member_deletes_a_note_and_it_disappears_from_the_space_listing(
    client: TestClient,
) -> None:
    alice_tok = _sso_sign_in(client, "valid-saml-assertion-us009-alice-tc057")

    space_id = _create_space(client, alice_tok, "Marketing Space")
    note_id = _create_note(client, alice_tok, space_id, "Q4 Plan", "Plan content")

    delete_response = client.delete(f"/notes/{note_id}", headers=_headers(alice_tok))
    assert delete_response.status_code in (200, 204), delete_response.text

    list_response = client.get(f"/spaces/{space_id}/notes", headers=_headers(alice_tok))
    assert list_response.status_code == 200, list_response.text
    note_ids = [note["id"] for note in list_response.json()["notes"]]
    assert note_id not in note_ids


def test_tc058_delete_is_refused_for_a_non_member(client: TestClient) -> None:
    alice_tok = _sso_sign_in(client, "valid-saml-assertion-us009-alice-tc058")
    bob_tok = _sso_sign_in(client, "valid-saml-assertion-us009-bob-tc058")

    space_id = _create_space(client, alice_tok, "Marketing Space")
    note_id = _create_note(client, alice_tok, space_id, "Budget Notes", "Budget content")

    delete_response = client.delete(f"/notes/{note_id}", headers=_headers(bob_tok))
    assert delete_response.status_code == 403, delete_response.text

    list_response = client.get(f"/spaces/{space_id}/notes", headers=_headers(alice_tok))
    assert list_response.status_code == 200, list_response.text
    note_ids = [note["id"] for note in list_response.json()["notes"]]
    assert note_id in note_ids


def test_tc059_deleting_an_already_deleted_note_fails(client: TestClient) -> None:
    alice_tok = _sso_sign_in(client, "valid-saml-assertion-us009-alice-tc059")

    space_id = _create_space(client, alice_tok, "Marketing Space")
    note_id = _create_note(client, alice_tok, space_id, "Old Draft", "Draft content")

    first_delete_response = client.delete(f"/notes/{note_id}", headers=_headers(alice_tok))
    assert first_delete_response.status_code in (200, 204), first_delete_response.text

    second_delete_response = client.delete(f"/notes/{note_id}", headers=_headers(alice_tok))
    assert second_delete_response.status_code == 404, second_delete_response.text
