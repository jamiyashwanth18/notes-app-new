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

# POST /spaces/{id}/members, DELETE /spaces/{id}/members/{user_id}: {id} does not name
# a space that exists.
SPACE_NOT_FOUND = (
    status.HTTP_404_NOT_FOUND,
    "Space not found.",
)

# POST /spaces/{id}/members, DELETE /spaces/{id}/members/{user_id} (US-005, AC-010,
# AC-011): the caller is signed in and may even be a member, but is not this space's
# owner, so adding or removing a member is refused.
NOT_SPACE_OWNER = (
    status.HTTP_403_FORBIDDEN,
    "Only the space's owner can manage its members.",
)

# POST /spaces/{id}/members (US-005, AC-010): user_id already names a member of this
# space. No duplicate membership is created.
ALREADY_MEMBER = (
    status.HTTP_409_CONFLICT,
    "This user is already a member of the space.",
)

# DELETE /spaces/{id}/members/{user_id} (US-005, AC-011): user_id does not name a
# current member of this space, so there is nothing to remove.
MEMBERSHIP_NOT_FOUND = (
    status.HTTP_404_NOT_FOUND,
    "This user is not a member of the space.",
)

# GET /spaces/{id}, GET /spaces/{id}/notes, GET /notes/{id} (US-006, AC-012): the
# caller is signed in but is not a member of the space the space or note belongs to.
# No space details, note list or note content is returned.
NOT_SPACE_MEMBER = (
    status.HTTP_403_FORBIDDEN,
    "You are not a member of this space.",
)

# GET /notes/{id} (US-006): id does not name a note that exists.
NOTE_NOT_FOUND = (
    status.HTTP_404_NOT_FOUND,
    "Note not found.",
)

# POST /spaces/{id}/notes (US-007, AC-014): submitted with no title, or a blank one.
# The note is not created and the caller is prompted to provide a title.
TITLE_REQUIRED = (
    status.HTTP_400_BAD_REQUEST,
    "Provide a title for the note.",
)

# PUT /notes/{id} (US-008, AC-015, AC-016): the caller belongs to the note's space,
# but their role in it (e.g. "viewer") does not permit editing, only reading.
NOT_PERMITTED_TO_EDIT = (
    status.HTTP_403_FORBIDDEN,
    "Your role in this space does not permit editing its notes.",
)
