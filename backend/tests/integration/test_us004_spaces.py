"""US-004: Create a team space.

Covers POST /spaces and GET /spaces: a signed-in member of staff creates a named space,
becomes its owner, and finds it in their list of spaces (AC-008); submitting no name
creates no space and prompts for one (AC-009).

Both routes depend on `current_sso_user` (app/auth.py), the same dependency `/me` and
`/spaces/{id}` use elsewhere in this sprint (see test_admin.py): signing in is done
through the SSO callback, the way those tests already do, rather than through
`auth_client` (which signs in through `/auth/login`, a different session path).
"""

from fastapi.testclient import TestClient


def _sso_sign_in(client: TestClient, assertion: str) -> str:
    """Complete SSO sign-in with the given assertion and return the bearer token."""
    response = client.get("/auth/sso/callback", params={"assertion": assertion})
    assert response.status_code == 200, response.text
    tok = response.json()["token"]
    assert tok
    return tok


# AC-008: creating a named space makes the caller its owner and it appears in their list.


def test_tc027_create_a_named_space_and_confirm_ownership_and_listing(
    client: TestClient,
) -> None:
    tok = _sso_sign_in(client, "valid-saml-assertion-us004-marketing")
    headers = {"Authorization": f"Bearer {tok}"}

    create_response = client.post("/spaces", json={"name": "Marketing Team"}, headers=headers)
    assert create_response.status_code == 201, create_response.text
    created = create_response.json()
    assert created["name"] == "Marketing Team"
    assert created["role"] == "owner"

    list_response = client.get("/spaces", headers=headers)
    assert list_response.status_code == 200, list_response.text
    names = [space["name"] for space in list_response.json()["spaces"]]
    assert "Marketing Team" in names


# AC-009: submitting no name creates no space and prompts the caller for one.


def test_tc029_reject_space_creation_when_no_name_is_given(client: TestClient) -> None:
    tok = _sso_sign_in(client, "valid-saml-assertion-us004-noname")
    headers = {"Authorization": f"Bearer {tok}"}

    create_response = client.post("/spaces", json={"name": ""}, headers=headers)
    assert create_response.status_code == 400, create_response.text
    assert "name" in create_response.text.lower()

    list_response = client.get("/spaces", headers=headers)
    assert list_response.status_code == 200, list_response.text
    names = [space["name"] for space in list_response.json()["spaces"]]
    assert "" not in names
