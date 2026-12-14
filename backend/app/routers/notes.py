"""US-007: Create a rich-text note.

Declares GET /spaces/{id}/notes, POST /spaces/{id}/notes and GET /notes/{id}: their
models and error responses are final (AC-014). Moved out of app/routers/stubs.py
now that US-007 commits them to the API spec; PUT /notes/{id} and GET /spaces/{id}
are not part of this story and stay there.

Every route shares the `current_user` dependency, so the session rules US-002 and
US-003 already enforce (an expired, revoked, or deactivated-account session is
refused) apply here exactly as they do to every other protected route.
"""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.errors import (
    NOT_SIGNED_IN,
    NOT_SPACE_MEMBER,
    NOTE_NOT_FOUND,
    SPACE_NOT_FOUND,
    TITLE_REQUIRED,
)
from app.models import Note, User
from app.schemas import NoteCreateRequest, NoteListResponse, NoteResponse
from app.services import create_note_for_member, get_note_for_member, list_space_notes

router = APIRouter(tags=["Notes"])


def _to_response(note: Note) -> NoteResponse:
    return NoteResponse(
        id=note.id,
        space_id=note.space_id,
        title=note.title,
        content=note.content,
        folder=note.folder,
        tags=list(note.tags or []),
    )


@router.get(
    "/spaces/{id}/notes",
    responses={
        NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]},
        SPACE_NOT_FOUND[0]: {"description": SPACE_NOT_FOUND[1]},
        NOT_SPACE_MEMBER[0]: {"description": NOT_SPACE_MEMBER[1]},
    },
)
def list_space_notes_route(
    id: str,
    user: Annotated[User, Depends(current_user)],
    db: Annotated[Session, Depends(get_db)],
    folder: str | None = None,
    tag: str | None = None,
) -> NoteListResponse:
    """List the notes of a space, optionally narrowed to one `folder` or `tag`
    (US-007, AC-014). Refused with SPACE_NOT_FOUND when `id` names no space, and
    with NOT_SPACE_MEMBER when the caller does not belong to it."""
    notes = list_space_notes(db, user, id, folder=folder, tag=tag)
    return NoteListResponse(notes=[_to_response(note) for note in notes])


@router.post(
    "/spaces/{id}/notes",
    status_code=201,
    responses={
        NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]},
        SPACE_NOT_FOUND[0]: {"description": SPACE_NOT_FOUND[1]},
        NOT_SPACE_MEMBER[0]: {"description": NOT_SPACE_MEMBER[1]},
        TITLE_REQUIRED[0]: {"description": TITLE_REQUIRED[1]},
    },
)
def create_space_note(
    id: str,
    body: NoteCreateRequest,
    user: Annotated[User, Depends(current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> NoteResponse:
    """Create a rich-text note in a space (US-007, AC-014): any member of the space
    may add one, with its formatting preserved. Refused with TITLE_REQUIRED when
    `title` is blank, with SPACE_NOT_FOUND when `id` names no space, and with
    NOT_SPACE_MEMBER when the caller does not belong to it."""
    note = create_note_for_member(
        db,
        user,
        id,
        title=body.title,
        content=body.content,
        folder=body.folder,
        tags=body.tags,
    )
    db.commit()
    return _to_response(note)


@router.get(
    "/notes/{id}",
    responses={
        NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]},
        NOTE_NOT_FOUND[0]: {"description": NOTE_NOT_FOUND[1]},
        NOT_SPACE_MEMBER[0]: {"description": NOT_SPACE_MEMBER[1]},
    },
)
def get_note(
    id: str,
    user: Annotated[User, Depends(current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> NoteResponse:
    """Read a note, with its rich-text formatting preserved (US-007, AC-014).
    Refused with NOTE_NOT_FOUND when `id` names no note, and with NOT_SPACE_MEMBER
    when the caller does not belong to the space it is in."""
    note = get_note_for_member(db, user, id)
    return _to_response(note)
