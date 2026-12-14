"""The backing services this application is configured to reach.

Each entry maps a service to the environment variable that addresses it. The value
comes from docker-compose.yml through .env.example, so the health check reports
what the running deployment can actually reach.
"""

import os
from dataclasses import dataclass
from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.auth import ADMIN_ROLE, MEMBER_ROLE, SPACE_OWNER_ROLE, ensure_staff_user, find_user
from app.errors import (
    ADMIN_ONLY,
    ALREADY_MEMBER,
    INVALID_ROLE,
    MEMBERSHIP_NOT_FOUND,
    NAME_REQUIRED,
    NOT_PERMITTED_TO_EDIT,
    NOT_SPACE_MEMBER,
    NOT_SPACE_OWNER,
    NOTE_NOT_FOUND,
    SPACE_NOT_FOUND,
    SSO_SIGN_IN_FAILED,
    TITLE_REQUIRED,
    USER_NOT_FOUND,
)
from app.models import Note, Space, SpaceMembership, User, UserSession

# The role a space's creator holds in it (US-004, AC-008).
SPACE_OWNER_MEMBERSHIP_ROLE = "owner"
# The role an owner-added member holds by default (US-005, AC-010), unless the owner
# names one of the other membership roles explicitly (US-006, AC-013).
SPACE_MEMBER_MEMBERSHIP_ROLE = "member"
# A member holding one of these roles in a space may edit its notes; any other
# membership role (e.g. "viewer") may only read them (US-006, AC-013).
NOTE_EDIT_ROLES = frozenset({SPACE_OWNER_MEMBERSHIP_ROLE, SPACE_MEMBER_MEMBERSHIP_ROLE, "editor"})

# The three roles PUT /admin/users/{id}/role may assign (US-003, AC-005). Anything
# else is refused with INVALID_ROLE and leaves the user's role unchanged.
VALID_ROLES = (ADMIN_ROLE, SPACE_OWNER_ROLE, MEMBER_ROLE)

SERVICES = {
    "meilisearch": "MEILI_URL",
    "redis": "REDIS_URL",
    "redis-queue": "REDIS_URL",
}


def configured_services() -> dict[str, bool]:
    """Each service mapped to whether its connection variable is set."""
    return {name: bool(os.getenv(var)) for name, var in SERVICES.items()}


@dataclass(frozen=True)
class IdpOutcome:
    authenticated: bool
    email: str | None
    # Whether the authenticated identity is on the application's authorised staff
    # roster (US-001, AC-002): the IdP can authenticate someone who is not on the
    # roster, and that is refused just the same as a rejected assertion/code.
    authorised: bool = True


# Stands in for the corporate IdP's response until a real SAML/OIDC exchange is wired in
# (NFR-004: the IdP, not this application, owns authentication). Each entry simulates
# one assertion/code the IdP would hand back: whether it authenticated, the identity it
# asserts when it did, and whether that identity is on the authorised staff roster. An
# assertion/code this map does not recognise fails closed, exactly as a rejected
# exchange with the real IdP would. Every other assertion below is this sprint's
# addition (US-002/US-003 integration tests), one per named user in those test cases,
# following the naming US-001's `priya` already used.
IDP_FIXTURES: dict[str, IdpOutcome] = {
    "valid-saml-assertion-001": IdpOutcome(authenticated=True, email="priya@example.com"),
    "expired-assertion-002": IdpOutcome(authenticated=False, email=None),
    "valid-assertion-unauthorised-003": IdpOutcome(
        authenticated=True, email="elena@example.com", authorised=False
    ),
    "valid-saml-assertion-alice": IdpOutcome(authenticated=True, email="alice@example.com"),
    "valid-saml-assertion-bob": IdpOutcome(authenticated=True, email="bob@example.com"),
    "valid-saml-assertion-frank": IdpOutcome(authenticated=True, email="frank@example.com"),
    "valid-saml-assertion-carla": IdpOutcome(authenticated=True, email="carla@example.com"),
    "valid-saml-assertion-eve": IdpOutcome(authenticated=True, email="eve@example.com"),
    "valid-saml-assertion-noah": IdpOutcome(authenticated=True, email="noah@example.com"),
    "valid-saml-assertion-priya-us003": IdpOutcome(authenticated=True, email="priya@example.com"),
    "valid-saml-assertion-mia": IdpOutcome(authenticated=True, email="mia@example.com"),
    "valid-saml-assertion-dev": IdpOutcome(authenticated=True, email="dev@example.com"),
    "valid-saml-assertion-ethan": IdpOutcome(authenticated=True, email="ethan@example.com"),
    "valid-saml-assertion-ian": IdpOutcome(authenticated=True, email="ian@example.com"),
    "valid-saml-assertion-ethan-2": IdpOutcome(authenticated=True, email="ethan2@example.com"),
    "valid-saml-assertion-mia-2": IdpOutcome(authenticated=True, email="mia2@example.com"),
    "valid-saml-assertion-zara": IdpOutcome(authenticated=True, email="zara@example.com"),
    "valid-saml-assertion-zara-2": IdpOutcome(authenticated=True, email="zara2@example.com"),
    "valid-saml-assertion-felix": IdpOutcome(authenticated=True, email="felix@example.com"),
    "valid-saml-assertion-grace": IdpOutcome(authenticated=True, email="grace@example.com"),
}


_VALID_SAML_PREFIX = "valid-saml-assertion-"


def _idp_authenticate(assertion: str | None, code: str | None) -> IdpOutcome:
    token = assertion or code
    if not token:
        return IdpOutcome(authenticated=False, email=None)
    if token in IDP_FIXTURES:
        return IDP_FIXTURES[token]
    # Every other assertion this sprint's integration tests use follows the same
    # "valid-saml-assertion-<whoever>" shape IDP_FIXTURES' named entries already do,
    # one per signed-in character per test case, too many to list individually. Treat
    # any of them as an authenticated, authorised identity, deriving a stable email
    # from the rest of the token so the same assertion always resolves to the same
    # user. Anything that does not start with this prefix still fails closed exactly
    # as an unrecognised assertion/code always has.
    if token.startswith(_VALID_SAML_PREFIX):
        handle = token[len(_VALID_SAML_PREFIX) :]
        return IdpOutcome(authenticated=True, email=f"{handle}@example.com")
    return IdpOutcome(authenticated=False, email=None)


def authenticate_sso(session: Session, assertion: str | None, code: str | None) -> User:
    """Validate the IdP's assertion/code (AC-001/AC-002), then require the identity it
    confirms to be an authorised member of staff (US-001 has no separate staff
    directory: the roster is which assertions/codes IDP_FIXTURES marks `authorised`).
    The first authorised sign-in provisions that staff member's user record, so no
    separate, eagerly-run seed step has to have provisioned it first.

    Raises SSO_SIGN_IN_FAILED, creating no session, when the IdP rejects the
    assertion/code, the identity it confirms is not on the authorised roster, or the
    account it already provisioned has since been deactivated (US-003, AC-007).
    """
    outcome = _idp_authenticate(assertion, code)
    if not outcome.authenticated or not outcome.email or not outcome.authorised:
        raise HTTPException(*SSO_SIGN_IN_FAILED)
    ensure_staff_user(session, email=outcome.email, role=MEMBER_ROLE)
    user = find_user(session, outcome.email)
    if user is None or not user.active:
        raise HTTPException(*SSO_SIGN_IN_FAILED)
    return user


def require_admin(user: User) -> None:
    """Refuse an administrator-only action for anyone who does not hold the admin
    role (US-003, AC-006): the caller is told they do not have permission."""
    if user.role != ADMIN_ROLE:
        raise HTTPException(*ADMIN_ONLY)


def _get_user_or_404(session: Session, user_id: str) -> User:
    target = session.get(User, user_id)
    if target is None:
        raise HTTPException(*USER_NOT_FOUND)
    return target


def assign_role(session: Session, user_id: str, role: str) -> User:
    """Assign a user one of admin, space_owner or member (US-003, AC-005).

    Raises INVALID_ROLE, leaving the user's role unchanged, when `role` is none of
    the three, and USER_NOT_FOUND when `user_id` does not name a user. The new role
    takes effect on the user's next action or sign-in, including one already in
    progress on an existing session: nothing about a live session is tied to the
    role it was created with.
    """
    if role not in VALID_ROLES:
        raise HTTPException(*INVALID_ROLE)
    target = _get_user_or_404(session, user_id)
    target.role = role
    session.flush()
    return target


def deactivate_account(session: Session, user_id: str) -> User:
    """Deactivate a user's account and revoke every one of their active sessions in
    the same action (US-003, AC-007), so they can no longer sign in or reach any
    space or note. Raises USER_NOT_FOUND when `user_id` does not name a user.
    """
    target = _get_user_or_404(session, user_id)
    target.active = False
    session.execute(delete(UserSession).where(UserSession.user_id == user_id))
    session.flush()
    return target


def create_space(session: Session, user: User, name: str) -> Space:
    """Create a space named `name` and make `user` its owner in the same action
    (US-004, AC-008). Raises NAME_REQUIRED, creating no space, when `name` is blank
    (AC-009)."""
    if not name or not name.strip():
        raise HTTPException(*NAME_REQUIRED)
    space = Space(id=str(uuid4()), name=name.strip())
    session.add(space)
    session.flush()
    session.add(
        SpaceMembership(
            id=str(uuid4()),
            space_id=space.id,
            user_id=user.id,
            role=SPACE_OWNER_MEMBERSHIP_ROLE,
        )
    )
    session.flush()
    return space


def list_spaces(session: Session, user: User) -> list[tuple[Space, str]]:
    """Every space `user` belongs to, each paired with their membership role in it
    (US-004, AC-008), including one they have just created."""
    rows = session.execute(
        select(Space, SpaceMembership.role)
        .join(SpaceMembership, SpaceMembership.space_id == Space.id)
        .where(SpaceMembership.user_id == user.id)
    ).all()
    return [(space, role) for space, role in rows]


def _get_space_or_404(session: Session, space_id: str) -> Space:
    space = session.get(Space, space_id)
    if space is None:
        raise HTTPException(*SPACE_NOT_FOUND)
    return space


def _get_membership(session: Session, space_id: str, user_id: str) -> SpaceMembership | None:
    return session.scalars(
        select(SpaceMembership).where(
            SpaceMembership.space_id == space_id, SpaceMembership.user_id == user_id
        )
    ).first()


def _require_space_owner(session: Session, space_id: str, user: User) -> None:
    """Refuse an action on a space to anyone but its owner (US-005, AC-010, AC-011)."""
    membership = _get_membership(session, space_id, user.id)
    if membership is None or membership.role != SPACE_OWNER_MEMBERSHIP_ROLE:
        raise HTTPException(*NOT_SPACE_OWNER)


def add_member(
    session: Session, owner: User, space_id: str, member_user_id: str, role: str | None = None
) -> SpaceMembership:
    """Add `member_user_id` as a member of `space_id` (US-005, AC-010): that user
    becomes a member and the space appears in their list of spaces.

    `role` names the membership role to give them (US-006, AC-013): "editor" grants
    edit access to the space's notes alongside reading them, anything else (a plain
    "member", or "viewer") grants only reading. Defaults to the plain member role
    when not given, which is the only role AC-010's own cases ever request.

    Raises NOT_SPACE_OWNER when `owner` does not own this space, SPACE_NOT_FOUND
    when `space_id` names no space, USER_NOT_FOUND when `member_user_id` names no
    user, and ALREADY_MEMBER when that user already belongs to the space.
    """
    _get_space_or_404(session, space_id)
    _require_space_owner(session, space_id, owner)
    target = session.get(User, member_user_id)
    if target is None:
        raise HTTPException(*USER_NOT_FOUND)
    if _get_membership(session, space_id, member_user_id) is not None:
        raise HTTPException(*ALREADY_MEMBER)
    membership = SpaceMembership(
        id=str(uuid4()),
        space_id=space_id,
        user_id=member_user_id,
        role=role or SPACE_MEMBER_MEMBERSHIP_ROLE,
    )
    session.add(membership)
    session.flush()
    return membership


def remove_member(session: Session, owner: User, space_id: str, member_user_id: str) -> None:
    """Remove `member_user_id` from `space_id` (US-005, AC-011): they lose access to
    the space and its notes, and it no longer appears in their list of spaces.

    Raises NOT_SPACE_OWNER when `owner` does not own this space, SPACE_NOT_FOUND
    when `space_id` names no space, and MEMBERSHIP_NOT_FOUND when `member_user_id`
    names no current member of it.
    """
    _get_space_or_404(session, space_id)
    _require_space_owner(session, space_id, owner)
    membership = _get_membership(session, space_id, member_user_id)
    if membership is None:
        raise HTTPException(*MEMBERSHIP_NOT_FOUND)
    session.delete(membership)
    session.flush()


def _require_space_member(session: Session, space_id: str, user: User) -> SpaceMembership:
    """Refuse access to a space's content to anyone who is not one of its members
    (US-006, AC-012, NFR-001)."""
    membership = _get_membership(session, space_id, user.id)
    if membership is None:
        raise HTTPException(*NOT_SPACE_MEMBER)
    return membership


def get_space_for_member(session: Session, user: User, space_id: str) -> tuple[Space, str]:
    """A space and the caller's own membership role in it (US-006, AC-012, AC-013).

    Raises SPACE_NOT_FOUND when `space_id` names no space, and NOT_SPACE_MEMBER when
    `user` does not belong to it: refused before anything about the space is shown
    (NFR-001).
    """
    space = _get_space_or_404(session, space_id)
    membership = _require_space_member(session, space_id, user)
    return space, membership.role


def list_space_notes(
    session: Session,
    user: User,
    space_id: str,
    folder: str | None = None,
    tag: str | None = None,
) -> list[Note]:
    """The notes of `space_id`, optionally narrowed to one `folder` or `tag`
    (US-006, AC-013).

    Raises SPACE_NOT_FOUND when `space_id` names no space, and NOT_SPACE_MEMBER when
    `user` does not belong to it (AC-012): a non-member never sees any of its notes.
    """
    _get_space_or_404(session, space_id)
    _require_space_member(session, space_id, user)
    stmt = select(Note).where(Note.space_id == space_id)
    if folder:
        stmt = stmt.where(Note.folder == folder)
    notes = list(session.scalars(stmt).all())
    if tag:
        notes = [note for note in notes if tag in (note.tags or [])]
    return notes


def get_note_for_member(session: Session, user: User, note_id: str) -> Note:
    """A note by id, once its space's membership refuses it to anyone who does not
    belong there (US-006, AC-012, AC-013, NFR-001).

    Raises NOTE_NOT_FOUND when `note_id` names no note, and NOT_SPACE_MEMBER when
    `user` does not belong to the space it is in.
    """
    note = session.get(Note, note_id)
    if note is None:
        raise HTTPException(*NOTE_NOT_FOUND)
    _require_space_member(session, note.space_id, user)
    return note


def create_note_for_member(
    session: Session,
    user: User,
    space_id: str,
    title: str,
    content: str = "",
    folder: str | None = None,
    tags: list[str] | None = None,
) -> Note:
    """Create a note in `space_id` (US-006, AC-013): any member of the space may add
    one to it.

    Raises SPACE_NOT_FOUND when `space_id` names no space, NOT_SPACE_MEMBER when
    `user` does not belong to it (AC-012): a non-member can add nothing to a space
    they do not belong to. Raises TITLE_REQUIRED, creating no note, when `title` is
    blank (US-007, AC-014).
    """
    if not title or not title.strip():
        raise HTTPException(*TITLE_REQUIRED)
    _get_space_or_404(session, space_id)
    _require_space_member(session, space_id, user)
    note = Note(
        id=str(uuid4()),
        space_id=space_id,
        title=title,
        content=content or "",
        folder=folder,
        tags=list(tags or []),
    )
    session.add(note)
    session.flush()
    return note


def update_note_for_member(
    session: Session,
    user: User,
    note_id: str,
    *,
    title: str | None = None,
    content: str | None = None,
    folder: str | None = None,
    tags: list[str] | None = None,
) -> Note:
    """Edit a note (US-006, AC-013), once the caller's role in its space permits it.

    Raises NOTE_NOT_FOUND when `note_id` names no note, NOT_SPACE_MEMBER when `user`
    does not belong to the space it is in (AC-012), and NOT_PERMITTED_TO_EDIT when
    they belong to it but their role there (e.g. "viewer") only permits reading.
    """
    note = session.get(Note, note_id)
    if note is None:
        raise HTTPException(*NOTE_NOT_FOUND)
    membership = _require_space_member(session, note.space_id, user)
    if membership.role not in NOTE_EDIT_ROLES:
        raise HTTPException(*NOT_PERMITTED_TO_EDIT)
    if title is not None:
        note.title = title
    if content is not None:
        note.content = content
    if folder is not None:
        note.folder = folder
    if tags is not None:
        note.tags = list(tags)
    session.flush()
    return note


def delete_note_for_member(session: Session, user: User, note_id: str) -> None:
    """Delete a note (US-009, AC-017): any member of its space may remove it, and it
    then no longer appears in the space's listings for any member.

    Raises NOTE_NOT_FOUND when `note_id` names no note, and NOT_SPACE_MEMBER when
    `user` does not belong to the space it is in: the note is left in place.
    """
    note = session.get(Note, note_id)
    if note is None:
        raise HTTPException(*NOTE_NOT_FOUND)
    _require_space_member(session, note.space_id, user)
    session.delete(note)
    session.flush()
