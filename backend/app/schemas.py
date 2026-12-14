"""Pydantic request and response models.

One pair per entity in the approved data model, plus the placeholder every
generated route returns until it has been implemented. Every model is an ApiModel,
so its JSON uses camelCase names (app/api_model.py).
"""

from app.api_model import ApiModel


class StubResponse(ApiModel):
    """What a generated route returns until someone implements it.

    A stub that returns a typed body rather than raising keeps the service
    startable and its OpenAPI document complete, so the frontend can be built
    against the agreed shape while the handlers are still being written.
    """

    endpoint: str
    status: str = "not_implemented"
    detail: str = "Scaffolded from the approved API spec; no behaviour yet."


class UserCreate(ApiModel):
    email: str
    role: str


class UserRead(ApiModel):
    id: str
    email: str
    role: str


class SsoCallbackResponse(ApiModel):
    """What GET /auth/sso/callback returns once the IdP's assertion/code is validated and
    a server-side session has been created: an opaque bearer token for that session."""

    token: str


class CurrentUserResponse(ApiModel):
    """What GET /me returns: the signed-in user's identity, global role, and whether
    their account is still active (US-003, AC-007): once an administrator deactivates
    the account, this turns false and their session can no longer resolve at all."""

    id: str
    email: str
    role: str
    active: bool = True


class LogoutResponse(ApiModel):
    """What POST /auth/logout returns once the current session has been revoked
    server-side (US-002, AC-003): the caller's bearer token no longer resolves to a
    live session, so any further protected request with it is rejected."""

    revoked: bool = True


class RoleAssignmentRequest(ApiModel):
    """What PUT /admin/users/{id}/role takes: the role an administrator assigns a user
    (US-003, AC-005). Must be one of "admin", "space_owner" or "member"; anything else
    is refused with INVALID_ROLE (AC-005) and leaves the user's role unchanged."""

    role: str


class UserRoleResponse(ApiModel):
    """What PUT /admin/users/{id}/role returns: the user's identity and their role as
    it stands once the assignment is applied (US-003, AC-005). The new role takes
    effect on the user's next action or sign-in, including one already in progress on
    an existing session."""

    id: str
    email: str
    role: str


class DeactivateUserResponse(ApiModel):
    """What POST /admin/users/{id}/deactivate returns once an administrator deactivates
    a user (US-003, AC-007): the user's identity and that their account is no longer
    active. All of that user's sessions are revoked immediately, so they can no longer
    sign in or reach any space or note until an administrator reactivates them."""

    id: str
    email: str
    active: bool = False


class SpaceCreateRequest(ApiModel):
    """What POST /spaces takes: the name of the space to create (US-004, AC-008). A
    blank name is refused with NAME_REQUIRED and no space is created (AC-009)."""

    name: str


class SpaceResponse(ApiModel):
    """A space as its caller sees it (US-004): what POST /spaces returns once the
    space is created, and what each entry of GET /spaces' list is. `role` is the
    caller's own membership role in this space, "owner" for the one who created it
    (AC-008)."""

    id: str
    name: str
    role: str


class SpaceListResponse(ApiModel):
    """What GET /spaces returns: every space the caller belongs to (US-004, AC-008),
    including one they have just created."""

    spaces: list[SpaceResponse]


class AddMemberRequest(ApiModel):
    """What POST /spaces/{id}/members takes: the id of the authorised user the space's
    owner adds as a member (US-005, AC-010). Unknown ids are refused with
    USER_NOT_FOUND, and an id already a member is refused with ALREADY_MEMBER."""

    user_id: str


class SpaceMemberResponse(ApiModel):
    """What POST /spaces/{id}/members returns once the user is added: the new
    member's identity and their membership role in the space (US-005, AC-010), which
    is "member" for everyone the owner adds this way. The space now appears in that
    user's own list of spaces (GET /spaces)."""

    space_id: str
    user_id: str
    email: str
    role: str = "member"


class RemoveMemberResponse(ApiModel):
    """What DELETE /spaces/{id}/members/{user_id} returns once the member is removed
    (US-005, AC-011): confirmation that they are no longer a member. They lose access
    to the space and its notes, and the space no longer appears in their list."""

    space_id: str
    user_id: str
    removed: bool = True


class NoteCreateRequest(ApiModel):
    """What POST /spaces/{id}/notes takes: a title and rich-text content for a new
    note in that space (US-007, AC-014). `content` carries the note's formatting
    (headings, bold, lists, ...) as the editor serialises it, preserved exactly as
    submitted. A blank `title` is refused with TITLE_REQUIRED and no note is created
    (AC-014); a caller who is not a member of the space is refused with
    NOT_SPACE_MEMBER."""

    title: str
    content: str = ""
    folder: str | None = None
    tags: list[str] = []


class NoteResponse(ApiModel):
    """A note as a space member sees it (US-006, US-007): what GET /notes/{id} and
    POST /spaces/{id}/notes return, and what each entry of GET /spaces/{id}/notes'
    list is. `content` carries the note's rich-text formatting (headings, bold,
    lists, ...) exactly as it was created (AC-014). Refused with NOTE_NOT_FOUND when
    `id` names no note, and with NOT_SPACE_MEMBER when the caller does not belong to
    the space the note is in (AC-012); a member sees the note according to their
    role in the space (AC-013)."""

    id: str
    space_id: str
    title: str
    content: str
    folder: str | None = None
    tags: list[str] = []


class NoteUpdateRequest(ApiModel):
    """What PUT /notes/{id} takes: the fields of a note to change (US-008, AC-015).
    Only a member whose role in the note's space permits editing may use this; a
    signed-in user who is not a member of the space is refused with
    NOT_SPACE_MEMBER and the note is left unchanged (AC-016)."""

    title: str | None = None
    content: str | None = None
    folder: str | None = None
    tags: list[str] | None = None


class NoteDeleteResponse(ApiModel):
    """What DELETE /notes/{id} returns once the note is removed (US-009, AC-017):
    confirmation that it is gone. It no longer appears in GET /spaces/{id}/notes'
    list for any member, and GET /notes/{id} for this id now returns NOTE_NOT_FOUND.
    Refused with NOTE_NOT_FOUND when `id` already names no note, and with
    NOT_SPACE_MEMBER when the caller does not belong to the space it is in."""

    id: str
    deleted: bool = True


class NoteListResponse(ApiModel):
    """What GET /spaces/{id}/notes returns: the notes of that space the caller
    belongs to (US-006, AC-013; US-007, AC-014), optionally narrowed to one
    `folder` or `tag`. Refused with NOT_SPACE_MEMBER when the caller is not a
    member of the space (AC-012), and with SPACE_NOT_FOUND when `id` names no
    space."""

    notes: list[NoteResponse]
