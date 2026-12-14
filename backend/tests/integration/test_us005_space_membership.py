"""US-005: Manage space membership.

Covers POST /spaces/{id}/members and DELETE /spaces/{id}/members/{user_id}: the space's
owner adds an authorised user as a member, who then gains access and sees the space in
their list (AC-010); the owner removes a member, who then loses access and the space
disappears from their list (AC-011).

Sign-in follows test_admin.py and test_us004_spaces.py: through the SSO callback
(`/auth/sso/callback`), not `auth_client` (which signs in through `/auth/login`, a
different session path), since `/spaces` and its sub-routes depend on `current_sso_user`.

GET /spaces/{id} (app/routers/stubs.py) is still a placeholder this sprint: its own
description says it is "refused when the session does not resolve... which is the only
behaviour this sprint's tests need from it", i.e. it does not yet enforce space
membership. The cases below still call it exactly as written and assert the access
control the case expects; see the task report for how that is expected to resolve.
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


def _space_names(client: TestClient, tok: str) -> list[str]:
    response = client.get("/spaces", headers=_headers(tok))
    assert response.status_code == 200, response.text
    return [space["name"] for space in response.json()["spaces"]]


def _space_ids(client: TestClient, tok: str) -> list[str]:
    response = client.get("/spaces", headers=_headers(tok))
    assert response.status_code == 200, response.text
    return [space["id"] for space in response.json()["spaces"]]


# AC-010: adding an authorised user as a member makes them a member, and the space
# appears in their list of spaces. -----------------------------------------------------


def test_tc031_owner_adds_an_authorised_user_as_a_member(client: TestClient) -> None:
    priya_tok = _sso_sign_in(client, "valid-saml-assertion-us005-priya-tc031")
    noah_tok = _sso_sign_in(client, "valid-saml-assertion-us005-noah-tc031")
    noah_id = _me(client, noah_tok)["id"]

    space_id = _create_space(client, priya_tok, "Product Roadmap")

    add_response = client.post(
        f"/spaces/{space_id}/members",
        json={"userId": noah_id},
        headers=_headers(priya_tok),
    )
    assert add_response.status_code == 201, add_response.text
    added = add_response.json()
    assert added["spaceId"] == space_id
    assert added["userId"] == noah_id

    assert "Product Roadmap" in _space_names(client, noah_tok)

    get_response = client.get(f"/spaces/{space_id}", headers=_headers(noah_tok))
    assert get_response.status_code == 200, get_response.text
    assert get_response.json()["name"] == "Product Roadmap"


def test_tc032_non_owner_cannot_add_a_member(client: TestClient) -> None:
    priya_tok = _sso_sign_in(client, "valid-saml-assertion-us005-priya-tc032")
    omar_tok = _sso_sign_in(client, "valid-saml-assertion-us005-omar-tc032")
    omar_id = _me(client, omar_tok)["id"]
    noah_tok = _sso_sign_in(client, "valid-saml-assertion-us005-noah-tc032")
    noah_id = _me(client, noah_tok)["id"]

    space_id = _create_space(client, priya_tok, "Product Roadmap")

    # Omar is a member, but not the owner, of the space.
    owner_add_response = client.post(
        f"/spaces/{space_id}/members",
        json={"userId": omar_id},
        headers=_headers(priya_tok),
    )
    assert owner_add_response.status_code == 201, owner_add_response.text

    add_response = client.post(
        f"/spaces/{space_id}/members",
        json={"userId": noah_id},
        headers=_headers(omar_tok),
    )
    assert add_response.status_code == 403, add_response.text

    assert "Product Roadmap" not in _space_names(client, noah_tok)


def test_tc033_owner_cannot_add_a_user_that_does_not_exist(client: TestClient) -> None:
    priya_tok = _sso_sign_in(client, "valid-saml-assertion-us005-priya-tc033")

    space_id = _create_space(client, priya_tok, "Product Roadmap")

    add_response = client.post(
        f"/spaces/{space_id}/members",
        json={"userId": "no-such-user-U-999"},
        headers=_headers(priya_tok),
    )
    assert add_response.status_code == 404, add_response.text


def test_tc036_owner_cannot_add_a_user_who_is_already_a_member(client: TestClient) -> None:
    priya_tok = _sso_sign_in(client, "valid-saml-assertion-us005-priya-tc036")
    noah_tok = _sso_sign_in(client, "valid-saml-assertion-us005-noah-tc036")
    noah_id = _me(client, noah_tok)["id"]

    space_id = _create_space(client, priya_tok, "Product Roadmap")

    first_add_response = client.post(
        f"/spaces/{space_id}/members",
        json={"userId": noah_id},
        headers=_headers(priya_tok),
    )
    assert first_add_response.status_code == 201, first_add_response.text

    second_add_response = client.post(
        f"/spaces/{space_id}/members",
        json={"userId": noah_id},
        headers=_headers(priya_tok),
    )
    assert second_add_response.status_code == 409, second_add_response.text

    get_response = client.get(f"/spaces/{space_id}", headers=_headers(noah_tok))
    assert get_response.status_code == 200, get_response.text

    # No duplicate membership: the space appears exactly once in Noah's list.
    assert _space_ids(client, noah_tok).count(space_id) == 1


# AC-011: removing a member revokes their access and removes the space from their list.


def test_tc037_owner_removes_an_existing_member(client: TestClient) -> None:
    priya_tok = _sso_sign_in(client, "valid-saml-assertion-us005-priya-tc037")
    noah_tok = _sso_sign_in(client, "valid-saml-assertion-us005-noah-tc037")
    noah_id = _me(client, noah_tok)["id"]

    space_id = _create_space(client, priya_tok, "Product Roadmap")

    add_response = client.post(
        f"/spaces/{space_id}/members",
        json={"userId": noah_id},
        headers=_headers(priya_tok),
    )
    assert add_response.status_code == 201, add_response.text

    remove_response = client.delete(
        f"/spaces/{space_id}/members/{noah_id}",
        headers=_headers(priya_tok),
    )
    assert remove_response.status_code == 200, remove_response.text
    removed = remove_response.json()
    assert removed["spaceId"] == space_id
    assert removed["userId"] == noah_id

    get_response = client.get(f"/spaces/{space_id}", headers=_headers(noah_tok))
    assert get_response.status_code == 403, get_response.text

    assert "Product Roadmap" not in _space_names(client, noah_tok)


def test_tc038_owner_cannot_remove_a_user_who_is_not_a_member(client: TestClient) -> None:
    priya_tok = _sso_sign_in(client, "valid-saml-assertion-us005-priya-tc038")
    noah_tok = _sso_sign_in(client, "valid-saml-assertion-us005-noah-tc038")
    noah_id = _me(client, noah_tok)["id"]

    space_id = _create_space(client, priya_tok, "Product Roadmap")

    remove_response = client.delete(
        f"/spaces/{space_id}/members/{noah_id}",
        headers=_headers(priya_tok),
    )
    assert remove_response.status_code == 404, remove_response.text


def test_tc039_non_owner_cannot_remove_a_member(client: TestClient) -> None:
    priya_tok = _sso_sign_in(client, "valid-saml-assertion-us005-priya-tc039")
    omar_tok = _sso_sign_in(client, "valid-saml-assertion-us005-omar-tc039")
    omar_id = _me(client, omar_tok)["id"]
    noah_tok = _sso_sign_in(client, "valid-saml-assertion-us005-noah-tc039")
    noah_id = _me(client, noah_tok)["id"]

    space_id = _create_space(client, priya_tok, "Product Roadmap")

    owner_add_omar_response = client.post(
        f"/spaces/{space_id}/members",
        json={"userId": omar_id},
        headers=_headers(priya_tok),
    )
    assert owner_add_omar_response.status_code == 201, owner_add_omar_response.text

    owner_add_noah_response = client.post(
        f"/spaces/{space_id}/members",
        json={"userId": noah_id},
        headers=_headers(priya_tok),
    )
    assert owner_add_noah_response.status_code == 201, owner_add_noah_response.text

    remove_response = client.delete(
        f"/spaces/{space_id}/members/{noah_id}",
        headers=_headers(omar_tok),
    )
    assert remove_response.status_code == 403, remove_response.text

    get_response = client.get(f"/spaces/{space_id}", headers=_headers(noah_tok))
    assert get_response.status_code == 200, get_response.text
