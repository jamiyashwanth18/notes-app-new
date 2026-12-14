"""US-007: Create a rich-text note. US-008: Edit a note collaboratively.

Declares GET /spaces/{id}/notes, POST /spaces/{id}/notes, GET /notes/{id} and
PUT /notes/{id}: their models and error responses are final (AC-014; AC-015,
AC-016). Moved out of app/routers/stubs.py now that US-007 and US-008 commit them
to the API spec; GET /spaces/{id} is not part of either story and stays there.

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
    NOT_PERMITTED_TO_EDIT,
    NOT_SIGNED_IN,
    NOT_SPACE_MEMBER,
    NOTE_NOT_FOUND,
    SPACE_NOT_FOUND,
    TITLE_REQUIRED,
)
from app.models import Note, User
from app.schemas import (
    NoteCreateRequest,
    NoteDeleteResponse,
    NoteListResponse,
    NoteResponse,
    NoteUpdateRequest,
)
from app.services import (
    create_note_for_member,
    delete_note_for_member,
    get_note_for_member,
    list_space_notes,
    update_note_for_member,
)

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
    """Edit a note's title, content, folder or tags (US-008, AC-015): a member
    whose role in its space permits editing may save changes, which are then shown
    to other members when they next open the note. Refused with NOTE_NOT_FOUND
    when `id` names no note, with NOT_SPACE_MEMBER when the caller does not belong
    to its space and the note is left unchanged (AC-016, NFR-001), and with
    NOT_PERMITTED_TO_EDIT when they belong to it but their role there only permits
    reading."""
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
    return _to_response(note)


@router.delete(
    "/notes/{id}",
    responses={
        NOT_SIGNED_IN[0]: {"description": NOT_SIGNED_IN[1]},
        NOTE_NOT_FOUND[0]: {"description": NOTE_NOT_FOUND[1]},
        NOT_SPACE_MEMBER[0]: {"description": NOT_SPACE_MEMBER[1]},
    },
)
def delete_note(
    id: str,
    user: Annotated[User, Depends(current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> NoteDeleteResponse:
    """Delete a note after confirmation (US-009, AC-017): any member of its space may
    remove it, and it then no longer appears in the space's listings for any member.
    Refused with NOTE_NOT_FOUND when `id` names no note, and with NOT_SPACE_MEMBER
    when the caller does not belong to the space it is in.
    """
    delete_note_for_member(db, user, id)
    db.commit()
    return NoteDeleteResponse(id=id)
