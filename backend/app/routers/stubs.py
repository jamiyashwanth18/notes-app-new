"""Stub routes for endpoints a later story owns (EPIC-006/US-014, per
docs/sdlc/architecture/api/openapi.yaml): the home view.

Also declares US-006's remaining space and note routes (GET /spaces/{id},
PUT /notes/{id}): their models and error responses are final, but their bodies
remain stubs until the membership checks are implemented. GET /spaces/{id}/notes,
POST /spaces/{id}/notes and GET /notes/{id} moved to app/routers/notes.py once
US-007 committed them to the API spec.

Generated the same way every other route in this application starts (app/main.py's
docstring): a typed placeholder, so the service's OpenAPI document is complete and a
signed-in session can already reach these endpoints, before a single handler of their
own story is implemented. In particular, the session rules US-002 and US-003 already
enforce (an expired, revoked, or deactivated-account session is refused) apply to these
endpoints exactly as they do to every other protected route, because they share the
same `current_sso_user` dependency.
"""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api_model import ApiModel
from app.auth import current_user
from app.database import get_db
from app.errors import (
    NOT_PERMITTED_TO_EDIT,
    NOT_SIGNED_IN,
    NOT_SPACE_MEMBER,
    NOTE_NOT_FOUND,
    SPACE_NOT_FOUND,
)
from app.models import Note, User
from app.schemas import NoteResponse, SpaceResponse
from app.services import get_space_for_member, update_note_for_member


class NoteUpdateRequest(ApiModel):
    """What PUT /notes/{id} takes: the fields of a note to change (US-006, AC-013).
    Not part of this sprint's committed API spec yet (see
    tests/integration/test_us006_access_control.py's docstring). Only a member whose
    role in the note's space permits editing may use this; a viewer-only member is
    refused with NOT_PERMITTED_TO_EDIT, and a non-member with NOT_SPACE_MEMBER
    (AC-012)."""

    title: str | None = None
    content: str | None = None
    folder: str | None = None
    tags: list[str] | None = None


router = APIRouter(tags=["Stubs"])


class HomeResponse(ApiModel):
    """Placeholder for GET /home (US-014) until spaces and recently viewed notes
    exist to scope it to: an empty home view for the signed-in caller."""

    spaces: list[str] = []
    recent_notes: list[str] = []


@router.get("/home", responses={NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]}})
def home(user: Annotated[User, Depends(current_user)]) -> HomeResponse:
    """Home view scoped to the caller's spaces and recently viewed notes (US-014).

    Not yet implemented beyond the empty placeholder every signed-in caller sees for
    now; refused the same way any other protected route is when the session does not
    resolve (US-002, US-003).
    """
    return HomeResponse()


@router.get(
    "/spaces/{id}",
    responses={
        NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]},
        SPACE_NOT_FOUND[0]: {"description": SPACE_NOT_FOUND[1]},
        NOT_SPACE_MEMBER[0]: {"description": NOT_SPACE_MEMBER[1]},
    },
)
def get_space(
    id: str,
    user: Annotated[User, Depends(current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> SpaceResponse:
    """Read a space (US-006, AC-012, AC-013). Refused with SPACE_NOT_FOUND when `id`
    names no space, and with NOT_SPACE_MEMBER when the caller does not belong to it."""
    space, role = get_space_for_member(db, user, id)
    return SpaceResponse(id=space.id, name=space.name, role=role)


@router.put(
    "/notes/{id}",
    responses={
        NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]},
        NOTE_NOT_FOUND[0]: {"description": NOTE_NOT_FOUND[1]},
        NOT_SPACE_MEMBER[0]: {"description": NOT_SPACE_MEMBER[1]},
        NOT_PERMITTED_TO_EDIT[0]: {"description": NOT_PERMITTED_TO_EDIT[1]},
    },
)
def edit_note(
    id: str,
    body: NoteUpdateRequest,
    user: Annotated[User, Depends(current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> NoteResponse:
    """Edit a note (US-006, AC-013): a member whose role in its space permits
    editing may change its title, content, folder or tags. Refused with
    NOTE_NOT_FOUND when `id` names no note, NOT_SPACE_MEMBER when the caller does
    not belong to its space (AC-012), and NOT_PERMITTED_TO_EDIT when they belong to
    it but their role there only permits reading."""
    note = update_note_for_member(
        db,
        user,
        id,
        title=body.title,
        content=body.content,
        folder=body.folder,
        tags=body.tags,
    )
    db.commit()
    return _to_note_response(note)


def _to_note_response(note: Note) -> NoteResponse:
    return NoteResponse(
        id=note.id,
        space_id=note.space_id,
        title=note.title,
        content=note.content,
        folder=note.folder,
        tags=list(note.tags or []),
    )
