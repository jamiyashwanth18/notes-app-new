"""Error codes the API's endpoints return.

One constant per error: its HTTP status and the message the client sees, so a route can
declare it once in its `responses=` and whoever implements the handler raises it with
`HTTPException(*ERROR)` instead of inventing the wording a second time.
"""

from fastapi import status

# GET /auth/sso/callback (AC-002): the identity provider rejected the assertion/code, or
# it accepted it but the identity it returned is not on the application's authorised
# staff list. Either way no bearer token is given and no session is created.
SSO_SIGN_IN_FAILED = (
    status.HTTP_401_UNAUTHORIZED,
    "Sign-in failed: the identity provider rejected the request, or this identity is not authorised.",
)

# GET /me: no bearer token, or one that does not resolve to a live session.
NOT_SIGNED_IN = (
    status.HTTP_401_UNAUTHORIZED,
    "Sign in first.",
)

# PUT /admin/users/{id}/role, POST /admin/users/{id}/deactivate (US-003, AC-006): the
# caller is signed in but holds only the member role, so an administrator-only action
# is refused and they are told they do not have permission.
ADMIN_ONLY = (
    status.HTTP_403_FORBIDDEN,
    "You do not have permission to perform this action.",
)

# PUT /admin/users/{id}/role (US-003, AC-005): the requested role is not one of
# "admin", "space_owner" or "member". The user's role is left unchanged.
INVALID_ROLE = (
    status.HTTP_422_UNPROCESSABLE_ENTITY,
    "role must be one of admin, space_owner, or member.",
)

# PUT /admin/users/{id}/role, POST /admin/users/{id}/deactivate: {id} does not name a
# user that exists.
USER_NOT_FOUND = (
    status.HTTP_404_NOT_FOUND,
    "User not found.",
)

# POST /spaces (US-004, AC-009): submitted with no name, or a blank one. The space is
# not created and the caller is prompted to provide a name.
NAME_REQUIRED = (
    status.HTTP_400_BAD_REQUEST,
    "Provide a name for the space.",
)
